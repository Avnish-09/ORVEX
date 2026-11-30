import { useEffect, useState } from 'react'
import { ArrowRight, Check, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

type Snapshot = { goal: string | null; education: boolean; skills: {self: number; assessed: number; evidence: number}; projects: {planned: number; active: number; complete: number; demonstrated: number}; learning: {planned: number; active: number; complete: number}; resume: { versions: number; approved: number; sourced: number }; applications: number }
type RoleSkill = { uri: string; label: string; kind: string }

export default function Readiness() {
  const [data, setData] = useState<Snapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [roleSkills, setRoleSkills] = useState<RoleSkill[] | null>(null)
  const [roleSource, setRoleSource] = useState('')
  const [roleStatus, setRoleStatus] = useState('')
  const [evidenceRecords, setEvidenceRecords] = useState<{skill_code:string;skill_taxonomy_id?:string|null;custom_unverified?:boolean;description:string|null;evidence_type:string}[]>([])
  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) throw new Error('Your career records are unavailable.')
      const [profile, evidence, projects, learning, roadmapItems, applications, resumes] = await Promise.all([
        supabase.from('orvex_profiles').select('career_goals,degree_program,institution,academic_year').maybeSingle(),
        supabase.from('orvex_evidence').select('evidence_type,skill_code,skill_taxonomy_id,custom_unverified,description'),
        supabase.from('orvex_projects').select('status'),
        supabase.from('orvex_learning_items').select('status'),
        supabase.from('orvex_roadmap_items').select('status'),
        supabase.from('orvex_applications').select('id'),
        supabase.from('orvex_resume_versions').select('approved_at,source_refs,resume_content').order('updated_at', { ascending: false }).limit(20),
      ])
      if ([profile, evidence, projects, learning, roadmapItems, applications, resumes].some((result) => result.error)) throw new Error('Some saved records could not be loaded. Refresh to try again.')
      const goals = Array.isArray(profile.data?.career_goals) ? profile.data.career_goals as {title?: string}[] : []
      const goal = goals.find((item) => item.title)?.title ?? null
      if (active) setEvidenceRecords((evidence.data ?? []) as {skill_code:string;skill_taxonomy_id?:string|null;custom_unverified?:boolean;description:string|null;evidence_type:string}[])
      if (goal) {
        try {
          const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
          const search = await fetch(`${apiUrl}/api/v1/careers?query=${encodeURIComponent(goal)}`)
          const searchData = search.ok ? await search.json() : null
          const occupation = Array.isArray(searchData?.items) ? searchData.items[0] : null
          if (occupation?.uri) {
            const detail = await fetch(`${apiUrl}/api/v1/careers/profile?uri=${encodeURIComponent(occupation.uri)}`)
            const detailData = detail.ok ? await detail.json() : null
            if (detailData) { if (active) { setRoleSkills(detailData.essential_skills ?? []); setRoleSource(detailData.source_url); setRoleStatus('ESCO taxonomy links loaded; these are not local hiring requirements.') } }
            else if (active) setRoleStatus('A source-linked role profile could not be loaded.')
          } else if (active) setRoleStatus('No matching public occupation record was found for this direction.')
        } catch { if (active) setRoleStatus('Role requirements are unavailable while the occupation source is offline.') }
      } else if (active) setRoleStatus('Set a career direction to compare source-linked requirements.')
      const evidenceCount = (kind: string) => (evidence.data ?? []).filter((item) => item.evidence_type === kind).length
      const stateCount = (rows: {status: string}[] | null, state: string) => (rows ?? []).filter((item) => item.status === state).length
      if (active) setData({
        goal,
        education: Boolean(profile.data?.degree_program || profile.data?.institution || profile.data?.academic_year),
        skills: { self: evidenceCount('self_reported'), assessed: evidenceCount('assessment_verified'), evidence: evidenceCount('evidence_backed') },
        projects: { planned: stateCount(projects.data, 'planned'), active: stateCount(projects.data, 'in_progress'), complete: stateCount(projects.data, 'complete'), demonstrated: stateCount(projects.data, 'demonstrated') },
        learning: { planned: stateCount(learning.data, 'planned') + stateCount(roadmapItems.data, 'planned'), active: stateCount(learning.data, 'in_progress') + stateCount(roadmapItems.data, 'in_progress'), complete: stateCount(learning.data, 'complete') + stateCount(roadmapItems.data, 'complete') },
        resume: { versions: resumes.data?.length ?? 0, approved: (resumes.data ?? []).filter((item) => Boolean(item.approved_at)).length, sourced: (resumes.data ?? []).filter((item) => Array.isArray(item.source_refs) && item.source_refs.length > 0).length },
        applications: applications.data?.length ?? 0,
      })
    }
    void load().catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Career records are unavailable.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  if (loading) return <section className="readiness-page"><p className="records-state" aria-live="polite">Reading your saved career evidence…</p></section>
  if (error || !data) return <section className="readiness-page"><p className="records-state error" role="alert">{error || 'Career records are unavailable.'}</p></section>

  const exactRoleMatch = (skill: RoleSkill) => evidenceRecords.some((record) => !record.custom_unverified && (record.description || record.skill_taxonomy_id || record.skill_code || '').trim().toLowerCase() === skill.label.trim().toLowerCase())
  const milestones = [
    { label: 'Career direction recorded', done: Boolean(data.goal), detail: data.goal || 'Set a target role to make comparisons specific.', to: '/onboarding' },
    { label: 'Evidence beyond self-report', done: data.skills.assessed + data.skills.evidence > 0, detail: `${data.skills.self} self-reported · ${data.skills.assessed} assessment-verified · ${data.skills.evidence} evidence-backed`, to: '/assessments' },
    { label: 'Project demonstrated', done: data.projects.demonstrated > 0, detail: `${data.projects.planned} planned · ${data.projects.active} in progress · ${data.projects.complete} complete · ${data.projects.demonstrated} demonstrated`, to: '/projects' },
    { label: 'Learning activity completed', done: data.learning.complete > 0, detail: `${data.learning.planned} planned · ${data.learning.active} in progress · ${data.learning.complete} complete`, to: '/roadmap' },
    { label: 'Education details recorded', done: data.education, detail: data.education ? 'Education details are saved in your profile.' : 'Degree, institution or academic year is not recorded.', to: '/settings' },
    { label: 'Targeted resume reviewed', done: data.resume.approved > 0 && data.resume.sourced > 0, detail: data.resume.versions ? `${data.resume.versions} saved version${data.resume.versions === 1 ? '' : 's'} · ${data.resume.approved} approved · ${data.resume.sourced} with source references` : 'No targeted resume version is saved yet.', to: '/resume' },
  ]
  const next = milestones.find((item) => !item.done) ?? { label: 'Keep the record current', detail: 'Your saved records cover the milestones currently tracked.', to: '/workspace' }
  const strengths = [
    data.skills.assessed ? `${data.skills.assessed} assessment-verified skill record${data.skills.assessed === 1 ? '' : 's'}` : null,
    data.skills.evidence ? `${data.skills.evidence} skill record${data.skills.evidence === 1 ? '' : 's'} linked to evidence` : null,
    data.projects.demonstrated ? `${data.projects.demonstrated} project${data.projects.demonstrated === 1 ? '' : 's'} marked demonstrated` : null,
    data.learning.complete ? `${data.learning.complete} completed learning record${data.learning.complete === 1 ? '' : 's'}` : null,
  ].filter((item): item is string => Boolean(item))

  return <section className="readiness-page"><div className="readiness-lead"><p className="eyebrow">Career readiness · evidence review</p><h2>Preparedness is a set<br/><em>of visible milestones.</em></h2><p>ORVEX does not create a universal readiness percentage. This view shows the records currently present and what is still missing for a fuller review.</p></div><div className="readiness-layout"><section className="readiness-milestones"><header className="block-heading"><div><p className="eyebrow">Your direction</p><h3>{data.goal || 'No career direction recorded'}</h3></div></header>{milestones.map((item) => <article className="readiness-milestone" key={item.label}><span>{item.done ? <Check size={15}/> : <Circle size={15}/>}</span><div><b>{item.label}</b><p>{item.detail}</p></div><Link className="small-link" to={item.to}>Review <ArrowRight size={13}/></Link></article>)}</section><aside className="readiness-aside"><p className="eyebrow">What your records support</p><h3>Current strengths</h3>{strengths.length ? <ul>{strengths.map((item) => <li key={item}>{item}</li>)}</ul> : <p>No independently assessed or demonstrated evidence is recorded yet. Self-reported skills remain visible separately.</p>}<div className="next-action"><p className="eyebrow">Next best action</p><b>{next.label}</b><p>{next.detail}</p><Link to={next.to} className="small-link">Continue <ArrowRight size={14}/></Link></div><small>{data.applications} saved or tracked application record{data.applications === 1 ? '' : 's'}. Application outcomes are historical records, not predictions.</small></aside></div><section className="readiness-role"><header><p className="eyebrow">Source-linked role review</p><h3>Skills associated with {data.goal || 'your direction'}</h3><p>{roleStatus}</p></header>{roleSkills && roleSkills.length > 0 ? <><ul>{roleSkills.map((skill) => <li key={skill.uri}><span>{skill.label}</span><small>{exactRoleMatch(skill) ? 'Exact saved label match — provenance remains in Evidence Ledger' : 'No exact saved evidence label match'}</small></li>)}</ul><small><a href={roleSource} target="_blank" rel="noreferrer">Inspect ESCO source</a> · taxonomy associations do not guarantee local hiring requirements.</small></> : <p>Role requirements remain unavailable until a source record provides linked skills.</p>}</section></section>
}
