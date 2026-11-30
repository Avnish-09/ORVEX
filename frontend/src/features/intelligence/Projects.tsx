import { useEffect, useState } from 'react'
import { ArrowRight, BadgeCheck, CircleCheck, Plus } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import TaxonomySelect, { type TaxonomyOption } from '../../components/TaxonomySelect'

type Milestone = { title: string; complete: boolean; due_at?: string | null }
type Project = { id: string; title: string; summary: string | null; skills: string[]; status: string; milestones: Milestone[]; url: string | null; project_recommendation_id?: string | null }
type Skill = { skill_code: string; skill_taxonomy_id?: string | null; custom_unverified?: boolean; description: string | null; proficiency_level: number | null; evidence_type: string }
type ProjectRecommendation = { id: string; title: string; summary: string; target_role:string|null; category: 'build_now' | 'build_next' | 'future'; rank_score: number; required_skills: {id:string;name:string}[]; optional_skills:{id:string;name:string}[]; possessed_skills: {id:string;name:string;evidence_type:string}[]; missing_skills: {id:string;name:string;learning_status:string}[]; declared_unverified_skills: {id:string;name:string}[]; difficulty: number; estimated_hours:{minimum:number;maximum:number}; estimated_weeks:{minimum:number;maximum:number}; duration_assumptions:string; learning_progress:{available_weekly_hours:number}; deliverables:string[]; portfolio_evidence:string[]; competencies:string[]; career_relevance:string[]; learning_tasks:{phase:string;title:string;skill_id:string|null;description:string;resource_url:string|null;resource_source:string|null}[]; uncertainty:string[] }
type MentorResult = { implementation_outline:string[];scope_adjustments:string[];learning_tasks:string[];portfolio_checklist:string[];uncertainties:string[] }
const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [goal, setGoal] = useState('')
  const [selectedSkill, setSelectedSkill] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [showManual, setShowManual] = useState(false)
  const [projectSkills, setProjectSkills] = useState<TaxonomyOption[]>([])
  const [recommendations, setRecommendations] = useState<Record<string,ProjectRecommendation[]>>({build_now:[],build_next:[],future:[]})
  const [comparisonCatalog, setComparisonCatalog] = useState<ProjectRecommendation[]>([])
  const [unmatchedSkills, setUnmatchedSkills] = useState<string[]>([])
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [mentorConsent, setMentorConsent] = useState(false)
  const [mentorProvider, setMentorProvider] = useState('auto')
  const [mentorBusy, setMentorBusy] = useState(false)
  const [mentorTarget, setMentorTarget] = useState('')
  const [mentor, setMentor] = useState<MentorResult | null>(null)
  const [mentorUsage, setMentorUsage] = useState('')

  async function reload() {
    if (!supabase) throw new Error('Project storage is unavailable.')
    const [profile, skillRows, projectRows] = await Promise.all([
      supabase.from('orvex_profiles').select('career_goals').maybeSingle(),
      supabase.from('orvex_evidence').select('skill_code,skill_taxonomy_id,custom_unverified,description,proficiency_level,evidence_type').order('created_at', { ascending: false }).limit(100),
      supabase.from('orvex_projects').select('*').order('created_at', { ascending: false }).limit(100),
    ])
    if (profile.error || skillRows.error || projectRows.error) throw new Error('Projects and evidence could not be loaded.')
    const goals = Array.isArray(profile.data?.career_goals) ? profile.data.career_goals as {title?: string}[] : []
    setGoal(goals.find((entry) => entry.title)?.title || '')
    setSkills((skillRows.data ?? []) as Skill[])
    setProjects((projectRows.data ?? []) as Project[])
    const { data: session } = await supabase.auth.getSession()
    const token = session.session?.access_token
    if (!token) throw new Error('Sign in to get personalized project recommendations.')
    const response = await fetch(`${apiUrl}/api/v1/project-mentor/recommendations`, { headers: { Authorization: `Bearer ${token}` } })
    if (!response.ok) throw new Error('Personalized project recommendations could not be loaded. Check that the latest database migration is applied.')
    const result = await response.json()
    setRecommendations(result.recommendations ?? {build_now:[],build_next:[],future:[]})
    setComparisonCatalog(result.comparison_catalog ?? [])
    setUnmatchedSkills(result.unmatched_unverified_skills ?? [])
  }
  useEffect(() => { let active = true; void reload().catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Projects are unavailable.') }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [])

  async function recommendAndSave() {
    if (!supabase || !selectedSkill) return
    setBusy(true); setError(''); setMessage('')
    try {
      const skill = skills.find((item) => item.skill_code === selectedSkill)
      if (!skill) throw new Error('Select a skill saved in your evidence ledger.')
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) throw new Error('Sign in again to save a project.')
      const displaySkill = skill.description || skill.skill_code.replaceAll('-', ' ')
      const title = `${displaySkill} portfolio project${goal ? ` for ${goal}` : ''}`
      const milestones: Milestone[] = [
        { title: 'Write the problem and who it affects', complete: false },
        { title: `Build a small first version using ${displaySkill}`, complete: false },
        { title: 'Test it and record what changed', complete: false },
        { title: 'Publish a demonstration or repository link', complete: false },
      ]
      const summary = [
        `Problem: Identify a real, bounded problem related to ${displaySkill}${goal ? ` in the context of ${goal}` : ''}.`,
        `Learning outcomes: practice ${displaySkill}, explain your choices, test the result, and document limitations.`,
        `Required skill: ${displaySkill} (${skill.evidence_type.replaceAll('_', ' ')} record).`,
        `Difficulty: starter brief. Effort estimate: unavailable; ORVEX has no duration evidence for this project.`,
        'Technology: choose tools appropriate to the problem; no stack is prescribed.',
        'Deliverables: a working artifact, a short explanation, and a demonstration link if you choose to publish it.',
        'Portfolio value: creates inspectable work connected to a saved skill and direction; no hiring outcome is implied.',
        'Evidence: record the project link and mark the project demonstrated only when you are ready to show the work.',
      ].join('\n')
      const { error: insertError } = await supabase.from('orvex_projects').insert({ user_id: auth.user.id, title, summary, skills: [skill.description || skill.skill_code], skill_taxonomy_ids: skill.skill_taxonomy_id ? [skill.skill_taxonomy_id] : [], status: 'planned', milestones })
      if (insertError) throw new Error('The project brief could not be saved.')
      await reload(); setMessage('Project brief saved. It is planned until you start the work.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Project brief could not be created.') }
    finally { setBusy(false) }
  }

  async function saveRecommendation(rec: ProjectRecommendation) {
    if (!supabase) return
    setBusy(true); setError(''); setMessage('')
    try {
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) throw new Error('Sign in again to save this project.')
      const milestones: Milestone[] = rec.deliverables.map(title => ({title, complete:false}))
      const { data: project, error: insertError } = await supabase.from('orvex_projects').insert({
        user_id: auth.user.id, title:rec.title, summary:rec.summary,
        skills:rec.required_skills.map(item=>item.name), skill_taxonomy_ids:rec.required_skills.map(item=>item.id),
        status:'planned', milestones, project_recommendation_id:rec.id,
      }).select('id').single()
      if (insertError || !project) throw new Error('The recommended project could not be saved.')
      const { data: roadmap, error: roadmapError } = await supabase.from('orvex_roadmaps').insert({
        user_id:auth.user.id, target_role:rec.target_role || 'Undeclared career direction',
        available_weekly_hours:rec.learning_progress.available_weekly_hours, status:'active',
        learning_preferences:{project_recommendation_id:rec.id, project_id:project.id, generated_by:'deterministic_project_mentor'},
      }).select('id').single()
      if (roadmapError || !roadmap) throw new Error('Project saved, but the linked learning roadmap was not created. The recommendation is already in your portfolio; refresh before retrying.')
      const items = rec.learning_tasks.map((task,index)=>({
        user_id:auth.user.id, roadmap_id:roadmap.id, phase:task.phase.toLowerCase(), title:task.title,
        description:task.description, skill_code:task.skill_id, resource_url:task.resource_url,
        resource_source:task.resource_source, effort_minutes:null, prerequisites:[], sort_order:index+1,status:'planned',
      }))
      const { error:itemError } = await supabase.from('orvex_roadmap_items').insert(items)
      if (itemError) throw new Error('Project and roadmap were created, but roadmap tasks could not be saved. Open Learning Roadmap to repair the plan.')
      const { error: linkError } = await supabase.from('orvex_projects').update({project_roadmap_id:roadmap.id}).eq('id',project.id)
      if (linkError) throw new Error('Project and roadmap were saved, but their cross-link could not be recorded.')
      await reload(); setMessage('Project and adaptive learning roadmap saved. Complete and demonstrate the work to add verified evidence.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'The project plan could not be saved.') }
    finally { setBusy(false) }
  }

  async function generateMentor(rec: ProjectRecommendation) {
    if (!supabase || !mentorConsent) return
    setMentorBusy(true); setError(''); setMentor(null); setMentorTarget(rec.id)
    try {
      const { data: session } = await supabase.auth.getSession()
      const token = session.session?.access_token
      if (!token) throw new Error('Sign in again to request project guidance.')
      const response = await fetch(`${apiUrl}/api/v1/ai/project-mentor`, {method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({consent_to_ai:true,recommendation_id:rec.id,provider:mentorProvider})})
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail?.message || 'AI project guidance is temporarily unavailable.')
      setMentor(data.guidance); setMentorUsage(`${data.usage.provider} · ${data.usage.model}`)
    } catch(cause) {setError(cause instanceof Error ? cause.message : 'AI project guidance is unavailable.')}
    finally {setMentorBusy(false)}
  }

  async function addProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); setError(''); setMessage('')
    const form = event.currentTarget
    const values = new FormData(form)
    const title = String(values.get('title') || '').trim()
    const summary = String(values.get('summary') || '').trim()
    if (!projectSkills.length) { setError('Choose at least one skill shown in the project.'); setBusy(false); return }
    const skillsValue = projectSkills.map(skill => skill.name)
    const url = String(values.get('url') || '').trim()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) { setError('Sign in again to add a project.'); setBusy(false); return }
    const milestones: Milestone[] = [
      { title: 'Describe the problem and intended result', complete: false },
      { title: 'Build a working first version', complete: false },
      { title: 'Test, improve and record evidence', complete: false },
      { title: 'Publish or demonstrate the work', complete: false },
    ]
    const { error: insertError } = await supabase.from('orvex_projects').insert({ user_id: auth.user.id, title, summary: summary || null, skills: skillsValue, skill_taxonomy_ids: projectSkills.filter(skill => !skill.custom).map(skill => skill.id), url: url || null, status: 'planned', milestones })
    if (insertError) setError('Project record could not be saved.')
    else { form.reset(); setShowManual(false); await reload(); setMessage('Project saved as planned. It is not evidence-backed until you complete and demonstrate it.') }
    setBusy(false)
  }

  async function saveMilestones(project: Project, milestones: Milestone[]) {
    if (!supabase) return
    setBusy(true); setError('')
    const allDone = milestones.length > 0 && milestones.every((item) => item.complete)
    const status = allDone ? 'complete' : project.status === 'planned' ? 'in_progress' : project.status === 'complete' ? 'in_progress' : project.status
    const { error: updateError } = await supabase.from('orvex_projects').update({ milestones, status, updated_at: new Date().toISOString() }).eq('id', project.id)
    if (updateError) setError('Project progress could not be saved.')
    else await reload().catch(() => setError('Project was saved but could not refresh.'))
    setBusy(false)
  }

  async function demonstrate(project: Project) {
    if (!supabase || project.status !== 'complete') return
    setBusy(true); setError('')
    const { data, error: rpcError } = await supabase.rpc('demonstrate_orvex_project', { p_project_id: project.id })
    if (rpcError) setError('Project could not be linked as demonstrated evidence. Complete all milestones first.')
    else { setMessage(`${Number(data?.evidence_records_added ?? 0)} skill evidence record(s) linked to this project.`); await reload().catch(() => setError('Project was demonstrated but the view could not refresh.')) }
    setBusy(false)
  }

  return <section className="project-workspace">
    <div className="project-intro"><p className="eyebrow">Portfolio intelligence · evidence in motion</p><h2>Turn a skill into<br/><em>work someone can inspect.</em></h2><p>Project prompts use your saved career direction and skill records. Effort estimates and technology suggestions are left out until there is evidence to support them.</p></div>
    {loading ? <p className="records-state" aria-live="polite">Loading your portfolio…</p> : <>
      <section className="mentor-engine" aria-labelledby="mentor-heading">
        <div className="mentor-heading"><div><p className="eyebrow">Project mentor · career-aligned progression</p><h3 id="mentor-heading">What should you build now, next, and later?</h3><p>Recommendations use canonical profile data. Only assessment-verified or demonstrated-project skills count as possessed. Rankings are deterministic and do not predict hiring outcomes.</p></div><button className="small-link" onClick={() => {setLoading(true);setError('');void reload().catch(cause=>setError(cause instanceof Error?cause.message:'Recommendations are unavailable.')).finally(()=>setLoading(false))}}>Refresh recommendations <ArrowRight size={14}/></button></div>
        {unmatchedSkills.length>0&&<p className="mentor-unverified" role="note">Unverified skills kept for your reference: {unmatchedSkills.join(' · ')}. They are not treated as confirmed skills or used as project prerequisites.</p>}
        <div className="mentor-stages">
          {([['build_now','Build now','Fits verified skills and a bounded scope.'],['build_next','Build next','Manageable skill gaps are shown with learning steps.'],['future','Future projects','Longer-term projects with prerequisites to build first.']] as const).map(([key,title,description])=><section className={`mentor-stage mentor-stage-${key}`} key={key}><header><div><p className="eyebrow">{key==='build_now'?'01':key==='build_next'?'02':'03'} · PROJECT PATH</p><h4>{title}</h4></div><p>{description}</p></header>{(recommendations[key]??[]).length===0?<p className="mentor-empty">No recommendations in this stage from the current catalog and profile.</p>:(recommendations[key]??[]).map(rec=><article className="mentor-project" key={rec.id}>
            <div className="mentor-project-top"><div><span className="mentor-rank">{rec.category.replaceAll('_',' ')}</span><h5>{rec.title}</h5></div><label className="mentor-compare"><input type="checkbox" aria-label={`Compare ${rec.title}`} checked={compareIds.includes(rec.id)} disabled={!compareIds.includes(rec.id)&&compareIds.length>=3} onChange={e=>setCompareIds(current=>e.target.checked?[...current,rec.id]:current.filter(id=>id!==rec.id))}/>Compare</label></div>
            <p>{rec.summary}</p><p className="mentor-relevance">{rec.career_relevance.join(' ')}</p>
            <div className="mentor-facts"><span>Difficulty {rec.difficulty}/5</span><span>{rec.estimated_hours.minimum}–{rec.estimated_hours.maximum} focused hours</span><span>{rec.estimated_weeks.minimum}–{rec.estimated_weeks.maximum} weeks at your recorded pace</span></div><p className="mentor-assumption">{rec.duration_assumptions}</p>
            <div className="mentor-skill-columns"><div><b>Required</b><p>{rec.required_skills.length?rec.required_skills.map(item=>item.name).join(' · '):'No canonical prerequisite'}</p><small>Optional: {rec.optional_skills.map(item=>item.name).join(' · ')||'None'}</small></div><div><b>Verified and possessed</b><p>{rec.possessed_skills.length?rec.possessed_skills.map(item=>`${item.name} (${item.evidence_type.replaceAll('_',' ')})`).join(' · '):'None recorded for this project'}</p></div><div><b>To acquire</b>{rec.missing_skills.length?<ul>{rec.missing_skills.map(item=><li key={item.id}>{item.name} · {item.learning_status.replaceAll('_',' ')}</li>)}</ul>:<p>No required skill gap identified</p>}{rec.declared_unverified_skills.length>0&&<small>Self-reported only: {rec.declared_unverified_skills.map(item=>item.name).join(', ')}</small>}</div></div>
            <details className="mentor-details"><summary>Dependencies, learning path, deliverables and evidence</summary><div className="mentor-detail-grid"><div><b>Skill progression</b><ol>{rec.learning_tasks.map((task,index)=><li key={`${rec.id}-task-${index}`}><strong>{task.phase}: {task.title}</strong><p>{task.description}</p>{task.resource_url&&<a href={task.resource_url} target="_blank" rel="noreferrer">{task.resource_source} <ArrowRight size={12}/></a>}</li>)}</ol></div><div><b>Dependencies and competencies</b><p>{rec.required_skills.map(item=>`${item.name}${rec.missing_skills.some(gap=>gap.id===item.id)?' (gap)':' (available)'}`).join(' · ')||'No required skills declared'}</p><p>{rec.competencies.join(' · ')}</p><b>Deliverables</b><ul>{rec.deliverables.map(item=><li key={item}>{item}</li>)}</ul><b>Portfolio evidence</b><ul>{rec.portfolio_evidence.map(item=><li key={item}>{item}</li>)}</ul>{rec.uncertainty.map(item=><small className="mentor-uncertainty" key={item}>{item}</small>)}</div></div></details>
            <div className="mentor-actions"><button className="button button-blue" disabled={busy||projects.some(p=>p.project_recommendation_id===rec.id)} onClick={()=>void saveRecommendation(rec)}>{projects.some(p=>p.project_recommendation_id===rec.id)?'Already in portfolio':'Save project + learning roadmap'} <ArrowRight size={14}/></button><button className="small-link" disabled={!mentorConsent||mentorBusy} onClick={()=>void generateMentor(rec)}>{mentorBusy&&mentorTarget===rec.id?'Generating…':'Ask AI mentor'} <ArrowRight size={14}/></button></div>
            {mentorTarget===rec.id&&mentor&&<section className="mentor-guidance" aria-live="polite"><p className="eyebrow">Optional AI project guidance · {mentorUsage}</p><div><b>Implementation outline</b><ol>{mentor.implementation_outline.map((item,index)=><li key={index}>{item}</li>)}</ol></div>{mentor.learning_tasks.length>0&&<div><b>Learning tasks</b><ul>{mentor.learning_tasks.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}<div><b>Portfolio checklist</b><ul>{mentor.portfolio_checklist.map((item,index)=><li key={index}>{item}</li>)}</ul></div>{mentor.uncertainties.map((item,index)=><small key={index}>{item}</small>)}</section>}
          </article>)}</section>)}
        </div>
        <div className="mentor-consent"><label><input type="checkbox" checked={mentorConsent} onChange={event=>setMentorConsent(event.target.checked)}/> I consent to send the selected project brief and limited career context to my chosen AI provider for planning guidance.</label><label>Provider<select value={mentorProvider} onChange={event=>setMentorProvider(event.target.value)}><option value="auto">Automatic (approved free providers)</option><option value="gemini">Gemini</option><option value="groq">Groq</option><option value="openrouter">OpenRouter</option></select></label><small>AI guidance is optional, quota limited, and does not change skill verification or the deterministic ranking.</small></div>
        {compareIds.length>0&&<section className="mentor-comparison"><div className="block-heading"><div><p className="eyebrow">Side-by-side</p><h4>Project comparison</h4></div><button className="small-link" onClick={()=>setCompareIds([])}>Clear</button></div><div className="mentor-compare-table" role="table" aria-label="Selected project comparison"><div role="row"><b role="columnheader">Dimension</b>{comparisonCatalog.filter(rec=>compareIds.includes(rec.id)).map(rec=><b role="columnheader" key={rec.id}>{rec.title}</b>)}</div>{([['Career alignment',(r:ProjectRecommendation)=>r.career_relevance.join(' ')],['Skill development',(r:ProjectRecommendation)=>r.competencies.join(' · ')],['Difficulty',(r:ProjectRecommendation)=>`${r.difficulty}/5`],['Time',(r:ProjectRecommendation)=>`${r.estimated_hours.minimum}–${r.estimated_hours.maximum} hours`],['Prerequisite gaps',(r:ProjectRecommendation)=>r.missing_skills.map(item=>item.name).join(', ')||'None identified'],['Portfolio evidence',(r:ProjectRecommendation)=>r.portfolio_evidence.join(' · ')]] as const).map(([label,getValue])=><div role="row" key={label}><b role="rowheader">{label}</b>{comparisonCatalog.filter(rec=>compareIds.includes(rec.id)).map(rec=><span role="cell" key={rec.id}>{getValue(rec)}</span>)}</div>)}</div></section>}
      </section>
      {skills.length > 0 && <section className="project-recommendation"><div><p className="eyebrow">A grounded project brief</p><h3>{goal ? `For your direction: ${goal}` : 'Start with a skill you have recorded'}</h3><p>Choose one saved skill. ORVEX will frame a starter project around that saved evidence. Effort is not estimated without supporting data.</p>{selectedSkill && <ul className="project-brief-details"><li><b>Problem:</b> identify a bounded issue related to {skills.find((skill) => skill.skill_code === selectedSkill)?.description || selectedSkill}.</li><li><b>Practice:</b> build, test, explain and document a working artifact.</li><li><b>Deliverable:</b> project artifact and optional demonstration link.</li><li><b>Evidence:</b> linked only after you complete and explicitly demonstrate it.</li></ul>}</div><div className="project-recommend-controls"><label>Saved skill<select value={selectedSkill} onChange={(event) => setSelectedSkill(event.target.value)}><option value="">Choose a skill</option>{skills.map((skill, index) => <option key={`${skill.skill_code}-${index}`} value={skill.skill_code}>{skill.description || skill.skill_code.replaceAll('-', ' ')} · {skill.evidence_type.replaceAll('_', ' ')}</option>)}</select></label><button className="button button-blue" disabled={busy || !selectedSkill} onClick={() => void recommendAndSave()}><Plus size={15}/> Save project brief</button></div></section>}
      {skills.length > 0 && <section className="project-recommendation"><div><p className="eyebrow">A grounded project brief</p><h3>{goal ? `For your direction: ${goal}` : 'Start with a skill you have recorded'}</h3><p>Choose one saved skill. ORVEX will frame a starter project around that saved evidence. Effort is not estimated without supporting data.</p>{selectedSkill && <ul className="project-brief-details"><li><b>Problem:</b> identify a bounded issue related to {skills.find((skill) => skill.skill_code === selectedSkill)?.description || selectedSkill}.</li><li><b>Practice:</b> build, test, explain and document a working artifact.</li><li><b>Deliverable:</b> project artifact and optional demonstration link.</li><li><b>Evidence:</b> linked only after you complete and explicitly demonstrate it.</li></ul>}</div><div className="project-recommend-controls"><label>Saved skill<select value={selectedSkill} onChange={(event) => setSelectedSkill(event.target.value)}><option value="">Choose a skill</option>{skills.map((skill, index) => <option key={`${skill.skill_code}-${index}`} value={skill.skill_code}>{skill.description || skill.skill_code.replaceAll('-', ' ')} · {skill.evidence_type.replaceAll('_', ' ')}</option>)}</select></label><button className="button button-blue" disabled={busy || !selectedSkill} onClick={() => void recommendAndSave()}><Plus size={15}/> Save project brief</button></div></section>}
      <section className="project-list"><div className="block-heading"><div><p className="eyebrow">Your saved work</p><h3>Project portfolio</h3></div><button className="small-link" onClick={() => setShowManual((current) => !current)}><Plus size={14}/>{showManual ? 'Close form' : 'Add your own project'}</button><span>{projects.length} saved</span></div>{showManual && <form className="record-form manual-project-form" onSubmit={(event) => void addProject(event)}><label>Project title<input name="title" required maxLength={160}/></label><label>What did you build or contribute?<textarea name="summary" rows={3} maxLength={2000}/></label><TaxonomySelect kind="skill" label="Skills shown" value={projectSkills} onChange={setProjectSkills} allowCustom help="Custom labels are retained but do not become verified taxonomy skills."/><label>Link, if available<input name="url" type="url" placeholder="https://"/></label><button className="button button-blue" disabled={busy}>Save planned project <ArrowRight size={14}/></button></form>}{projects.length === 0 ? <div className="records-state"><b>No project records yet.</b><span>Save a skill-based brief above or add your own project when you have work to track.</span></div> : projects.map((project) => <article className="project-record" key={project.id}><header><div><p className="eyebrow">{project.status.replaceAll('_', ' ')} · {project.skills.join(' · ')}</p><h3>{project.title}</h3></div>{project.status === 'demonstrated' && <BadgeCheck size={20} aria-label="Demonstrated project"/>}</header><p>{project.summary}</p>{Array.isArray(project.milestones) && project.milestones.length > 0 && <div className="project-milestones">{project.milestones.map((milestone, index) => <div className="project-milestone-row" key={`${project.id}-${index}`}><label><input type="checkbox" checked={milestone.complete} disabled={busy || project.status === 'demonstrated'} onChange={() => void saveMilestones(project, project.milestones.map((item, itemIndex) => itemIndex === index ? { ...item, complete: !item.complete } : item))}/><span>{milestone.title}</span></label><label className="milestone-date-field">Target date<input aria-label={`Target date for ${milestone.title}`} type="date" min={new Date().toLocaleDateString('en-CA')} value={milestone.due_at || ''} disabled={busy || project.status === 'demonstrated' || milestone.complete} onChange={(event) => void saveMilestones(project, project.milestones.map((item, itemIndex) => itemIndex === index ? { ...item, due_at: event.target.value || null } : item))}/></label></div>)}</div>}{project.url && <a className="small-link" href={project.url} target="_blank" rel="noreferrer">Open project link <ArrowRight size={14}/></a>}<footer>{project.status === 'complete' ? <button className="small-link" disabled={busy} onClick={() => void demonstrate(project)}><CircleCheck size={15}/> Mark demonstrated and link evidence</button> : project.status === 'demonstrated' ? <span className="project-proof">Evidence linked from this demonstrated work.</span> : <span className="project-proof">Complete all milestones to demonstrate this work.</span>}</footer></article>)}</section>
    </>}{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
  </section>
}
