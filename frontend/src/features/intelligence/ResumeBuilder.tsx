import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Download, ShieldCheck } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { downloadTextPdf } from '../../lib/pdf'

type ResumeVersion = { id: string; title: string; target_role: string | null; resume_content: { lines: string[]; sources: {table: string; id: string}[] }; source_refs: {table: string; id: string}[]; approved_at: string | null; created_at: string }
type ResumeProject = { id: string; title: string; summary: string | null; skills: string[]; status: string }

export default function ResumeBuilder() {
  const [versions, setVersions] = useState<ResumeVersion[]>([])
  const [projects, setProjects] = useState<ResumeProject[]>([])
  const [selected, setSelected] = useState<ResumeVersion | null>(null)
  const [goal, setGoal] = useState('')
  const [role, setRole] = useState('')
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [resumeConsent, setResumeConsent] = useState(false)
  const [aiProvider, setAiProvider] = useState<'auto' | 'gemini' | 'openrouter' | 'groq'>('auto')
  const [aiBullet, setAiBullet] = useState<{bullet: string; requires_more_detail: boolean; reason: string; provider: string; model: string; sourceProjectId: string} | null>(null)
  const [lines, setLines] = useState<string[]>([])
  const [sources, setSources] = useState<{table: string; id: string}[]>([])
  const [missing, setMissing] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function reload() {
    if (!supabase) throw new Error('Resume records are unavailable.')
    const [profile, evidence, projects, learning, roadmapItems, saved] = await Promise.all([
      supabase.from('orvex_profiles').select('career_goals,degree_program,institution,academic_year,location').maybeSingle(),
      supabase.from('orvex_evidence').select('id,skill_code,description,evidence_type,proficiency_level,occurred_at').order('created_at', { ascending: false }).limit(200),
      supabase.from('orvex_projects').select('id,title,summary,skills,status,url').order('created_at', { ascending: false }).limit(200),
      supabase.from('orvex_learning_items').select('id,title,provider,status,url').order('created_at', { ascending: false }).limit(200),
      supabase.from('orvex_roadmap_items').select('id,title,phase,status,resource_source,resource_url').order('created_at', { ascending: false }).limit(200),
      supabase.from('orvex_resume_versions').select('*').order('created_at', { ascending: false }).limit(30),
    ])
    if ([profile, evidence, projects, learning, roadmapItems, saved].some((result) => result.error)) throw new Error('Resume records could not be loaded.')
    const goals = Array.isArray(profile.data?.career_goals) ? profile.data.career_goals as {title?: string}[] : []
    const savedGoal = goals.find((item) => item.title)?.title || ''
    setGoal(savedGoal)
    if (!role) setRole(savedGoal)
    setProjects((projects.data ?? []) as ResumeProject[])
    setSources([
      ...(evidence.data ?? []).map((row) => ({ table: 'orvex_evidence', id: row.id })),
      ...(projects.data ?? []).map((row) => ({ table: 'orvex_projects', id: row.id })),
      ...(learning.data ?? []).map((row) => ({ table: 'orvex_learning_items', id: row.id })),
      ...(roadmapItems.data ?? []).map((row) => ({ table: 'orvex_roadmap_items', id: row.id })),
      ...(profile.data ? [{ table: 'orvex_profiles', id: (await supabase.auth.getUser()).data.user?.id || '' }] : []),
    ].filter((source) => source.id))
    const location = profile.data?.location && typeof profile.data.location === 'object' ? profile.data.location as Record<string, string> : {}
    const nextMissing: string[] = []
    const nextLines = ['CAREER DIRECTION', goals.find((item) => item.title)?.title || 'Not provided', '', 'EDUCATION', [profile.data?.degree_program, profile.data?.institution, profile.data?.academic_year, location.city, location.state].filter(Boolean).join(' · ') || 'No education record saved', '', 'SKILLS & EVIDENCE']
    if (!profile.data?.degree_program && !profile.data?.institution) nextMissing.push('Add your degree or institution to your profile.')
    if (evidence.data?.length) {
      for (const item of evidence.data) nextLines.push(`• ${item.description || item.skill_code} — ${String(item.evidence_type).replaceAll('_', ' ')}${item.proficiency_level !== null ? ` · declared level ${item.proficiency_level}/4` : ''}`)
    } else { nextLines.push('No skill evidence saved.'); nextMissing.push('Add a skill record or complete an assessment.') }
    nextLines.push('', 'PROJECTS')
    if (projects.data?.length) {
      for (const item of projects.data) nextLines.push(`• ${item.title}${item.summary ? ` — ${item.summary}` : ''} · ${String(item.status).replaceAll('_', ' ')}`)
    } else { nextLines.push('No project record saved.'); nextMissing.push('Add project work relevant to your target role.') }
    nextLines.push('', 'LEARNING')
    if (learning.data?.length) {
      for (const item of learning.data) nextLines.push(`• ${item.title}${item.provider ? ` — ${item.provider}` : ''} · ${String(item.status).replaceAll('_', ' ')}`)
    }
    for (const item of roadmapItems.data ?? []) nextLines.push(`• ${item.title} — ${item.phase} · ${String(item.status).replaceAll('_', ' ')}${item.resource_source ? ` · ${item.resource_source}` : ''}`)
    if (!learning.data?.length && !roadmapItems.data?.length) { nextLines.push('No learning activity saved.'); nextMissing.push('Record relevant learning, including its completion status.') }
    nextLines.push('', 'Review every claim against its linked source record before sharing.')
    setLines(nextLines); setMissing(nextMissing)
    const savedVersions = (saved.data ?? []) as ResumeVersion[]
    setVersions(savedVersions)
    if (selected) setSelected(savedVersions.find((version) => version.id === selected.id) ?? null)
  }

  useEffect(() => { let active = true; void reload().catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Resume records are unavailable.') }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [])

  const previewLines = useMemo(() => selected?.resume_content?.lines || lines, [selected, lines])
  function editSavedDraft(value: string) {
    const editedLines = value.split('\n')
    setLines(editedLines)
    if (selected) setSelected({ ...selected, resume_content: { ...selected.resume_content, lines: editedLines }, approved_at: null })
  }
  function buildDraft() {
    setSelected(null); setRole(goal); setMessage('Draft assembled only from saved ORVEX records. Review the source records before approval.'); setError('')
  }
  async function saveDraft() {
    if (!supabase || !role.trim()) { setError('Add a target role before saving this version.'); return }
    setBusy(true); setError(''); setMessage('')
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) { setError('Sign in again to save this draft.'); setBusy(false); return }
    const title = `Resume for ${role.trim()}`
    const { data, error: insertError } = await supabase.from('orvex_resume_versions').insert({ user_id: auth.user.id, target_role: role.trim(), title, resume_content: { lines, sources }, source_refs: sources }).select('*').single()
    if (insertError || !data) setError('Resume version could not be saved.')
    else { setSelected(data as ResumeVersion); setVersions((current) => [data as ResumeVersion, ...current]); setMessage('Saved as a new, unapproved resume version.') }
    setBusy(false)
  }
  async function approve() {
    if (!supabase || !selected) return
    setBusy(true); setError('')
    const now = new Date().toISOString()
    const { error: updateError } = await supabase.from('orvex_resume_versions').update({ approved_at: now, updated_at: now }).eq('id', selected.id)
    if (updateError) setError('Approval could not be recorded.')
    else { setSelected({ ...selected, approved_at: now }); setVersions((current) => current.map((item) => item.id === selected.id ? { ...item, approved_at: now } : item)); setMessage('Your review approval is recorded. PDF export is now available.') }
    setBusy(false)
  }
  async function saveSavedDraft() {
    if (!supabase || !selected) return
    setBusy(true); setError(''); setMessage('')
    const { error: updateError } = await supabase.from('orvex_resume_versions').update({ resume_content: { ...selected.resume_content, lines }, approved_at: null, updated_at: new Date().toISOString() }).eq('id', selected.id)
    if (updateError) setError('Resume edits could not be saved.')
    else {
      const updated = { ...selected, resume_content: { ...selected.resume_content, lines }, approved_at: null }
      setSelected(updated); setVersions((items) => items.map((item) => item.id === updated.id ? updated : item))
      setMessage('Edits saved. Review and approve this version again before export.')
    }
    setBusy(false)
  }
  async function improveBullet() {
    if (!supabase || !resumeConsent || !selectedProjectId || role.trim().length < 2) return
    setBusy(true); setError(''); setMessage(''); setAiBullet(null)
    try {
      const { data: session } = await supabase.auth.getSession()
      if (!session.session) throw new Error('Sign in again to continue.')
      const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
      const response = await fetch(`${apiUrl}/api/v1/ai/resume-bullet`, {
        method: 'POST', headers: { Authorization: `Bearer ${session.session.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ consent_to_ai: true, project_id: selectedProjectId, target_role: role.trim(), provider: aiProvider }), signal: AbortSignal.timeout(25000),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body?.detail?.message || body?.detail || 'AI resume assistance is unavailable.')
      setAiBullet({ ...body.improvement, provider: body.usage.provider, model: body.usage.model, sourceProjectId: body.source_project_id })
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'AI resume assistance failed.') }
    finally { setBusy(false) }
  }
  function useAiBullet() {
    if (!aiBullet || aiBullet.requires_more_detail) return
    setLines((current) => [...current, '', 'ROLE-TARGETED PROJECT BULLET', `• ${aiBullet.bullet}`])
    setMessage('Bullet added to this draft. Review it against the linked source record before saving or approving.')
    setAiBullet(null); setResumeConsent(false)
  }
  function exportPdf() {
    if (!selected?.approved_at) return
    downloadTextPdf(`ORVEX · ${selected.title}`, previewLines, `orvex-resume-${(selected.target_role || 'draft').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`)
  }

  return <section className="resume-builder"><div className="resume-builder-lead"><p className="eyebrow">Resume intelligence · source-linked draft</p><h2>Make every line<br/><em>trace back to your work.</em></h2><p>ORVEX assembles a role-targeted version from persisted education, evidence, projects and learning. Nothing is invented or auto-approved.</p></div>
    {loading ? <p className="records-state" aria-live="polite">Gathering your saved records…</p> : error && !selected ? <p className="records-state error" role="alert">{error}</p> : <>
      <div className="resume-version-bar"><label>Saved versions<select value={selected?.id || ''} onChange={(event) => { const version = versions.find((item) => item.id === event.target.value) ?? null; setSelected(version); if (version) setLines(version.resume_content.lines) }}><option value="">Current records</option>{versions.map((item) => <option key={item.id} value={item.id}>{item.title} · {new Date(item.created_at).toLocaleDateString('en-IN')}</option>)}</select></label><button className="button button-quiet" onClick={buildDraft} disabled={busy}>Create targeted version</button></div>
      {!selected && <><div className="resume-target"><label>Target role<input value={role} onChange={(event) => setRole(event.target.value)} placeholder={goal || 'Add a role you are applying for'} maxLength={100}/></label><button className="button button-blue" onClick={() => void saveDraft()} disabled={busy || !role.trim()}>Save resume version <ArrowRight size={15}/></button></div><section className="resume-ai-assist"><p className="eyebrow">Optional AI-assisted wording · completed projects only</p><div className="resume-ai-fields"><label>Completed project<select value={selectedProjectId} onChange={(event) => setSelectedProjectId(event.target.value)}><option value="">Select a completed project</option>{projects.filter((project) => ['complete','demonstrated'].includes(project.status)).map((project) => <option key={project.id} value={project.id}>{project.title} · {project.status}</option>)}</select></label><label>Target role<input value={role} onChange={(event) => setRole(event.target.value)} placeholder="Role for this resume version" maxLength={100}/></label><label>AI provider<select value={aiProvider} onChange={(event) => setAiProvider(event.target.value as typeof aiProvider)}><option value="auto">Automatic · free eligible providers</option><option value="gemini">Gemini · selected only</option><option value="openrouter">OpenRouter · selected only</option><option value="groq">Groq · requires zero-cost account confirmation</option></select><small>Manual selection never falls back.</small></label></div><label className="resume-consent"><input type="checkbox" checked={resumeConsent} onChange={(event) => setResumeConsent(event.target.checked)}/><span>Send only this selected completed project record and target role to the selected AI provider for this response. Provider data practices vary; Google free-tier content may be used to improve products.</span></label><button className="button button-quiet" disabled={busy || !resumeConsent || !selectedProjectId || role.trim().length < 2} onClick={() => void improveBullet()}>{busy ? 'Improving wording…' : 'Suggest a grounded bullet'} <ArrowRight size={15}/></button>{aiBullet && <article className="resume-ai-result"><p className="eyebrow">{aiBullet.provider} · {aiBullet.model} · source project {aiBullet.sourceProjectId}</p><p>{aiBullet.requires_more_detail ? aiBullet.reason : aiBullet.bullet}</p>{!aiBullet.requires_more_detail && <button className="small-link" onClick={useAiBullet}>I reviewed this wording; add it to my draft <ArrowRight size={14}/></button>}</article>}</section></>}
      {selected && <div className="resume-approval"><span>{selected.approved_at ? <ShieldCheck size={18}/> : null}{selected.approved_at ? 'Reviewed and approved' : 'Review required before export'}</span><label>Editable resume text<textarea rows={16} value={lines.length ? lines.join('\n') : selected.resume_content.lines.join('\n')} onChange={(event) => editSavedDraft(event.target.value)} aria-label="Edit saved resume text"/></label><button className="button button-quiet" disabled={busy} onClick={() => void saveSavedDraft()}>Save edits</button>{!selected.approved_at ? <label><input type="checkbox" checked={false} onChange={(event) => { if (event.target.checked) void approve() }}/> I reviewed this draft against the source records and approve it for export.</label> : <button className="button button-blue" onClick={exportPdf}><Download size={15}/> Download approved PDF</button>}</div>}
      {missing.length > 0 && <aside className="resume-gaps"><b>Information to complete</b><ul>{missing.map((item) => <li key={item}>{item}</li>)}</ul></aside>}
      <article className="resume-document" aria-label="Resume draft preview"><p className="eyebrow">{selected?.target_role ? `Targeted resume · ${selected.target_role}` : 'Current record preview'}</p>{previewLines.map((line, index) => line === '' ? <div className="resume-break" key={`line-${index}`}/> : /^[A-Z &]+$/.test(line) && line.length < 45 ? <h3 key={`line-${index}`}>{line}</h3> : <p key={`line-${index}`}>{line}</p>)}</article>
      {selected?.source_refs?.length ? <details className="resume-sources"><summary>Source ledger · {selected.source_refs.length} saved records</summary><ul>{selected.source_refs.map((source, index) => <li key={`${source.table}-${source.id}-${index}`}>{source.table} · {source.id}</li>)}</ul></details> : null}
    </>}{error && selected && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
  </section>
}
