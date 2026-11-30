import { useEffect, useState } from 'react'
import { ArrowRight, Pause, Play, RotateCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import TaxonomySelect, { type TaxonomyOption } from '../../components/TaxonomySelect'
import { buildRoadmapActivities, curatedLearningResources } from '../../lib/roadmapGeneration'

type Roadmap = { id: string; target_role: string; available_weekly_hours: number; status: string }
type RoadmapItem = { id: string; phase: string; title: string; description: string; skill_code: string | null; status: string; effort_minutes: number | null; resource_url: string | null; resource_source: string | null; due_at: string | null }

type SkillOption = { skill_code: string; description: string | null; evidence_type: string; proficiency_level: number | null }
type RoleSkill = { uri: string; label: string; kind: string }

function cadenceFor(hours: number) {
  const sessions = hours <= 2 ? 1 : hours <= 5 ? 2 : 3
  const each = Math.round((hours / sessions) * 10) / 10
  return { sessions, each, label: `${sessions} focused session${sessions === 1 ? '' : 's'} per week · about ${each} hours each` }
}

export default function Roadmap() {
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null)
  const [items, setItems] = useState<RoadmapItem[]>([])
  const [skills, setSkills] = useState<SkillOption[]>([])
  const [roleSkills, setRoleSkills] = useState<RoleSkill[]>([])
  const [roleSource, setRoleSource] = useState('')
  const [roleSkillsStatus, setRoleSkillsStatus] = useState('')
  const [goal, setGoal] = useState('')
  const [focus, setFocus] = useState<TaxonomyOption[]>([])
  const [hours, setHours] = useState(5)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function reload() {
    if (!supabase) throw new Error('Learning storage is unavailable.')
    const [profile, skillRows, roadmaps] = await Promise.all([
      supabase.from('orvex_profiles').select('career_goals,weekly_study_hours').maybeSingle(),
      supabase.from('orvex_evidence').select('skill_code,description,evidence_type,proficiency_level').order('created_at', { ascending: false }).limit(100),
      supabase.from('orvex_roadmaps').select('id,target_role,available_weekly_hours,status').order('created_at', { ascending: false }).limit(1),
    ])
    const failed = profile.error || skillRows.error || roadmaps.error
    if (failed) throw new Error('Roadmap records could not be loaded. Check your connection and try again.')
    const goals = Array.isArray(profile.data?.career_goals) ? profile.data.career_goals as {title?: string}[] : []
    const nextGoal = goals.find((item) => item.title)?.title || ''
    setGoal(nextGoal)
    const profileHours = Number(profile.data?.weekly_study_hours)
    if (Number.isFinite(profileHours) && profileHours >= 1 && profileHours <= 80) setHours(profileHours)
    setSkills((skillRows.data ?? []) as SkillOption[])
    if (nextGoal) {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
        const search = await fetch(`${apiUrl}/api/v1/careers?query=${encodeURIComponent(nextGoal)}`)
        const searchData = search.ok ? await search.json() : null
        const occupation = Array.isArray(searchData?.items) ? searchData.items[0] : null
        if (occupation?.uri) {
          const profileResponse = await fetch(`${apiUrl}/api/v1/careers/profile?uri=${encodeURIComponent(occupation.uri)}`)
          const profileData = profileResponse.ok ? await profileResponse.json() : null
          if (profileData) { setRoleSkills(profileData.essential_skills ?? []); setRoleSource(profileData.source_url || ''); setRoleSkillsStatus('ESCO taxonomy links · may not represent local entry requirements') }
          else setRoleSkillsStatus('Source-linked skill suggestions are unavailable.')
        } else setRoleSkillsStatus('No matching source taxonomy record was found.')
      } catch { setRoleSkillsStatus('Source-linked skill suggestions are unavailable while the taxonomy is offline.') }
    } else setRoleSkillsStatus('Add a career direction to see source-linked skill suggestions.')
    const active = ((roadmaps.data ?? [])[0] ?? null) as Roadmap | null
    setRoadmap(active)
    if (active) {
      setHours(Number(active.available_weekly_hours))
      const { data, error: itemsError } = await supabase.from('orvex_roadmap_items').select('*').eq('roadmap_id', active.id).order('sort_order')
      if (itemsError) throw new Error('Roadmap activities could not be loaded.')
      setItems((data ?? []) as RoadmapItem[])
    } else setItems([])
  }

  useEffect(() => { let active = true; void reload().catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Roadmap is unavailable.') }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [])

  async function createRoadmap(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    const targetSkill = focus[0]?.name || ''
    const targetRole = goal.trim() || String(new FormData(event.currentTarget).get('target_role') || '').trim()
    if (!targetSkill || !targetRole) { setError('Choose a catalog skill and confirm your career direction before creating a roadmap. Unknown skills need clarification first.'); return }
    setBusy(true); setError(''); setMessage('')
    try {
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) throw new Error('Sign in again to create a roadmap.')
      const drafts = buildRoadmapActivities(focus[0], targetRole)
      if (!drafts) throw new Error('Choose a canonical skill and a career direction before generating activities.')
      const created = await supabase.from('orvex_roadmaps').insert({ user_id: auth.user.id, target_role: targetRole, available_weekly_hours: hours }).select('id,target_role,available_weekly_hours,status').single()
      if (created.error || !created.data) throw new Error('The roadmap could not be saved.')
      const activities = drafts.map((item) => ({ ...item, roadmap_id: created.data.id, user_id: auth.user!.id }))
      const inserted = await supabase.from('orvex_roadmap_items').insert(activities)
      if (inserted.error) throw new Error('The roadmap was created, but its activities could not be saved. Refresh to continue.')
      await reload(); setMessage('Your roadmap is saved. Activities begin as planned; mark each one when you complete it.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to create your roadmap.') }
    finally { setBusy(false) }
  }

  async function updateItem(item: RoadmapItem, status: string) {
    if (!supabase || !roadmap) return
    setBusy(true); setError('')
    const { error: updateError } = await supabase.from('orvex_roadmap_items').update({ status, completed_at: status === 'complete' ? new Date().toISOString() : null }).eq('id', item.id)
    if (updateError) setError('Activity status was not saved.')
    else {
      const nextItems = items.map((entry) => entry.id === item.id ? { ...entry, status } : entry)
      const allComplete = nextItems.length > 0 && nextItems.every((entry) => entry.status === 'complete')
      const roadmapStatus = allComplete ? 'complete' : roadmap.status === 'complete' ? 'active' : roadmap.status
      const { error: roadmapError } = await supabase.from('orvex_roadmaps').update({ status: roadmapStatus, updated_at: new Date().toISOString() }).eq('id', roadmap.id)
      if (roadmapError) setError('Activity was saved, but roadmap status could not be updated.')
      await reload().catch(() => setError('The updated roadmap could not be refreshed.'))
    }
    setBusy(false)
  }

  async function updateRoadmap(updates: Partial<Pick<Roadmap, 'status' | 'available_weekly_hours'>>) {
    if (!supabase || !roadmap) return
    setBusy(true); setError('')
    const { error: updateError } = await supabase.from('orvex_roadmaps').update(updates).eq('id', roadmap.id)
    if (updateError) setError('Roadmap settings were not saved.')
    else await reload().catch(() => setError('Roadmap settings changed but could not refresh.'))
    setBusy(false)
  }

  async function updateDueAt(item: RoadmapItem, dueAt: string) {
    if (!supabase) return
    setBusy(true); setError(''); setMessage('')
    const { error: updateError } = await supabase.from('orvex_roadmap_items').update({ due_at: dueAt || null }).eq('id', item.id)
    if (updateError) setError('Learning target date was not saved.')
    else { setMessage('Learning target date saved. Reminders use the date you selected.'); await reload().catch(() => setError('Date was saved but the roadmap could not be refreshed.')) }
    setBusy(false)
  }

  return <section className="roadmap-workspace">
    <div className="roadmap-lead"><p className="eyebrow">Adaptive learning · saved activity</p><h2>Learn with a direction.<br/><em>Adjust the pace.</em></h2><p>Activities are generated from the career direction and skill you choose. Resource links are shown only for curated first-party documentation; other skills have no assumed resource.</p></div>
    {loading ? <p className="records-state" aria-live="polite">Loading your roadmap…</p> : !roadmap ? <form className="record-form roadmap-create" onSubmit={(event) => void createRoadmap(event)}><p className="eyebrow">Build a first sequence</p><h3>{goal ? `Toward ${goal}` : 'Choose a career direction'}</h3>{!goal && <label>Target career<input name="target_role" required placeholder="Role or field you want to explore"/></label>}{roleSkills.length > 0 && <aside className="roadmap-role-suggestions"><b>Source-linked skill focus</b><p>{roleSkillsStatus}</p>{roleSkills.slice(0,12).map((skill) => { const hasExact = skills.some((saved) => (saved.description || saved.skill_code).trim().toLowerCase() === skill.label.trim().toLowerCase()); return <button key={skill.uri} type="button" className="small-link" onClick={() => setFocus([])}>{skill.label} · {hasExact ? 'select its canonical match below' : 'needs canonical skill selection'} <ArrowRight size={12}/></button> })}<a href={roleSource} target="_blank" rel="noreferrer">Inspect taxonomy source</a></aside>}{!roleSkills.length && roleSkillsStatus && <p className="records-state">{roleSkillsStatus}</p>}<TaxonomySelect kind="skill" label="Canonical skill to practice" value={focus} onChange={value => setFocus(value.slice(-1))} placeholder="Search skills (for example, pytin)" help={`Only catalog-confirmed skills can generate learning activities. ${skills.length} saved skill records are available; unknown legacy/custom entries need clarification.`} max={1}/><label>Hours available each week<input type="number" min="1" max="80" value={hours} onChange={(event) => setHours(Number(event.target.value))}/></label><p className="roadmap-cadence"><b>Suggested cadence</b><span>{cadenceFor(hours).label}</span><small>Planning guidance based on your available time; not an estimate of course or project duration.</small></p><button className="button button-blue" disabled={busy}>{busy ? 'Building your sequence…' : 'Create learning sequence'} <ArrowRight size={15}/></button>{error && <p role="alert" className="form-error">{error}</p>}</form> : <><header className="roadmap-controls"><div><p className="eyebrow">Current direction</p><h3>{roadmap.target_role}</h3><span>{items.length ? `${items.filter((item) => item.status === 'complete').length} of ${items.length} activities complete` : 'No activities yet'}</span><p className="roadmap-cadence"><b>Suggested cadence</b> · {cadenceFor(hours).label}<small>Planning guidance, not a duration estimate.</small></p></div><label>Hours / week<input aria-label="Available study hours per week" type="number" min="1" max="80" value={hours} onChange={(event) => setHours(Number(event.target.value))} onBlur={() => void updateRoadmap({ available_weekly_hours: hours })}/></label><button className="button button-quiet" disabled={busy} onClick={() => void updateRoadmap({ status: roadmap.status === 'paused' ? 'active' : 'paused' })}>{roadmap.status === 'paused' ? <Play size={15}/> : <Pause size={15}/>} {roadmap.status === 'paused' ? 'Resume' : 'Pause'}</button></header>{roadmap.status === 'paused' && <p className="records-state">This roadmap is paused. Your saved activities are unchanged.</p>}<div className="roadmap-items">{items.map((item, index) => {
        const resource = item.resource_url
          ? { url: item.resource_url, source: item.resource_source || 'Open resource' }
          : item.skill_code ? curatedLearningResources[item.skill_code] : undefined
        return <article className={`roadmap-item ${item.status === 'complete' ? 'complete' : ''}`} key={item.id}><span className="roadmap-step">{String(index + 1).padStart(2, '0')}</span><div><p className="eyebrow">{item.phase} · {item.status.replaceAll('_', ' ')}</p><h3>{item.title}</h3><p>{item.description}</p>{resource && <a href={resource.url} target="_blank" rel="noreferrer">{resource.source}</a>}<label className="milestone-date-field">Target date for this activity<input type="date" min={new Date().toLocaleDateString('en-CA')} value={item.due_at || ''} disabled={busy || item.status === 'complete'} onChange={(event) => void updateDueAt(item, event.target.value)}/></label></div><button className="small-link" disabled={busy} onClick={() => void updateItem(item, item.status === 'complete' ? 'in_progress' : 'complete')}>{item.status === 'complete' ? <RotateCw size={14}/> : <ArrowRight size={14}/>} {item.status === 'complete' ? 'Reopen' : 'Mark complete'}</button></article>
      })}</div></>}
    {error && roadmap && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
  </section>
}
