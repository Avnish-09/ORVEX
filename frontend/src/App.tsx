import { Component, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Bell, Bookmark, BriefcaseBusiness, Compass, FileText, GraduationCap, Mail, Menu, MessageCircle, Radar, Settings, Sparkles, Target, X } from 'lucide-react'
import { useEffect } from 'react'
import { supabase } from './lib/supabase'
import { getProbabilityState, parseProbabilityResponse, type ProbabilityState } from './lib/probability'
import CareerInsight from './features/intelligence/CareerInsight'
import Assessments from './features/intelligence/Assessments'
import Roadmap from './features/intelligence/Roadmap'
import Projects from './features/intelligence/Projects'
import Readiness from './features/intelligence/Readiness'
import ResumeBuilder from './features/intelligence/ResumeBuilder'
import Opportunities from './features/intelligence/Opportunities'
import CareerAssistant from './features/intelligence/CareerAssistant'
import Outreach from './features/intelligence/Outreach'
import Notifications from './features/intelligence/Notifications'
import TaxonomySelect, { type TaxonomyOption } from './components/TaxonomySelect'

class AppErrorBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error) { console.error('orvex_workspace_render_failed', error.name) }
  render() {
    if (this.state.failed) return <main className="workspace-fatal-error" role="alert"><p className="eyebrow">Workspace unavailable</p><h1>We could not open this view.</h1><p>Your saved records have not been changed. Refresh the page or return to the cockpit.</p><Link className="button button-blue" to="/workspace">Return to cockpit <ArrowRight size={15}/></Link></main>
    return this.props.children
  }
}

const navItems = [
  { label: 'Cockpit', to: '/workspace', icon: Compass }, { label: 'Discover', to: '/workspace/discover', icon: Radar },
  { label: 'Career insight', to: '/career-insight', icon: Sparkles },
  { label: 'Assessments', to: '/assessments', icon: Target },
  { label: 'Skills', to: '/skills', icon: Target }, { label: 'Roadmap', to: '/roadmap', icon: GraduationCap },
  { label: 'Projects', to: '/projects', icon: BriefcaseBusiness }, { label: 'Opportunities', to: '/opportunities', icon: Bookmark },
  { label: 'Applications', to: '/applications', icon: FileText }, { label: 'Outreach', to: '/outreach', icon: Mail },
  { label: 'Notifications', to: '/notifications', icon: Bell }, { label: 'Resume', to: '/resume', icon: FileText },
  { label: 'Progress', to: '/progress', icon: Target }, { label: 'Assistant', to: '/assistant', icon: MessageCircle },
]

function Brand() {
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)))
    return () => subscription.unsubscribe()
  }, [])
  return <Link className="brand" to={signedIn ? '/workspace' : '/'} aria-label={signedIn ? 'ORVEX cockpit' : 'ORVEX home'}><span className="brand-mark">O</span><span>ORVEX</span></Link>
}

function Marketing() {
  return <div className="marketing">
    <header className="site-header"><Brand /><nav aria-label="Main navigation"><a href="#method">How it works</a><a href="#engines">Intelligence</a><a href="#opportunities">Opportunities</a></nav><div className="site-actions"><Link className="text-link" to="/login">Sign in</Link><Link className="button button-blue" to="/signup">Build your direction <ArrowRight size={16}/></Link></div></header>
    <main id="top">
      <section className="hero section-wrap">
        <div className="hero-copy"><p className="eyebrow">Career intelligence for the next generation</p><h1>Your career.<br/><em>Your direction.</em></h1><p className="hero-sub">A clear path from what you know today to the work you want to do tomorrow.</p><div className="hero-actions"><Link to="/discover" className="button button-blue">Explore careers <ArrowRight size={17}/></Link><Link to="/signup" className="button button-quiet">Create your workspace</Link></div><p className="hero-note">Built for students and early-career talent in India.</p></div>
        <div className="hero-art" aria-label="Career trajectory illustration"><div className="art-caption">A direction, not a prediction</div><svg viewBox="0 0 560 440" role="img" aria-label="A branching career trajectory line"><path d="M74 350 C155 340 150 270 232 265 S300 170 365 180 S438 80 492 69" fill="none" stroke="#0F2557" strokeWidth="2"/><path d="M74 350 C155 340 150 270 232 265 S300 170 365 180 S438 80 492 69" fill="none" stroke="#C59B27" strokeWidth="8" strokeDasharray="1 38" strokeLinecap="round"/><circle cx="74" cy="350" r="7" fill="#0F2557"/><circle cx="232" cy="265" r="7" fill="#C59B27"/><circle cx="365" cy="180" r="7" fill="#0F2557"/><circle cx="492" cy="69" r="7" fill="#C59B27"/><text x="36" y="389">NOW</text><text x="436" y="42">NEXT</text></svg><div className="art-label label-one">Your evidence</div><div className="art-label label-two">Your next move</div><div className="art-index">IN / 01</div></div>
      </section>
      <section className="manifesto section-wrap" id="method"><div className="manifesto-title"><span className="rule-label">A better way to move forward</span><h2>Good careers are built<br/>with <em>evidence.</em></h2></div><p>ORVEX connects your skills, projects, learning and goals into one living view. It helps you choose what to do next—and shows why that step matters.</p><a href="#engines" className="under-link">See the intelligence behind it <ArrowDownRight size={16}/></a></section>
      <section className="engines section-wrap" id="engines"><div className="section-head"><div><p className="eyebrow">One connected picture</p><h2>Career intelligence,<br/><em>made practical.</em></h2></div><span className="section-aside">Seven engines. One personal direction.</span></div><div className="engine-list"><Engine index="01" title="Career Twin" desc="A living profile that distinguishes what you report, what assessments verify, and what your work proves."/><Engine index="02" title="Skill Intelligence" desc="Understand where your strengths are supported by evidence—and where focused practice can help."/><Engine index="03" title="Decision Duel" desc="Compare preparation strategies with transparent assumptions; outcome data appears only when supported."/><Engine index="04" title="Opportunity Intelligence" desc="Explore relevant roles and research paths with location, eligibility and source context."/><Engine index="05" title="Learning & projects" desc="Turn skill gaps into a learning path, then turn learning into visible work."/><Engine index="06" title="Application intelligence" desc="Keep applications, follow-ups and preparation in one understandable timeline."/><Engine index="07" title="Career copilot" desc="Ask focused questions grounded in your workspace—with your consent."/></div></section>
      <section className="opportunity-band section-wrap" id="opportunities"><div><p className="eyebrow">Explore before you commit</p><h2>See what could<br/><em>fit your direction.</em></h2><p>Browse career paths and opportunity types before creating an account. Listings appear only when a verified source is connected.</p><Link to="/discover" className="button button-light">Explore careers <ArrowRight size={16}/></Link></div><div className="band-note"><div className="note-line"><span>01</span><b>Career paths</b><span>Explore roles, not just titles</span></div><div className="note-line"><span>02</span><b>India first</b><span>INR, Indian education and locations</span></div><div className="note-line"><span>03</span><b>Globally ready</b><span>Country and currency configurable</span></div></div></section>
    </main><footer className="site-footer section-wrap"><Brand/><span>Your career. Your direction. Your future.</span><span>© ORVEX</span></footer>
  </div>
}

function Engine({ index, title, desc }: { index: string; title: string; desc: string }) { return <article className="engine-row"><span className="engine-index">{index}</span><h3>{title}</h3><p>{desc}</p><ArrowUpRight size={18}/></article> }

function Shell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open])
  return <div className="workspace"><aside id="workspace-navigation" aria-label="Career workspace navigation" className={`sidebar ${open ? 'sidebar-open' : ''}`}><div className="side-top"><Brand/><button className="icon-button mobile-only" onClick={() => setOpen(false)} aria-label="Close menu"><X size={19}/></button></div><p className="side-caption">CAREER WORKSPACE</p><nav aria-label="Career workspace">{navItems.map(({ label, to, icon: Icon }) => <NavLink onClick={() => setOpen(false)} key={to} to={to} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}><Icon size={17}/>{label}</NavLink>)}</nav><div className="side-bottom"><NavLink className="side-link" to="/settings"><Settings size={17}/>Settings</NavLink><div className="profile-mini"><span className="avatar">O</span><span><b>Student workspace</b><small>Career direction</small></span></div></div></aside><div className="workspace-main"><header className="workspace-header"><button className="icon-button mobile-only" aria-controls="workspace-navigation" aria-expanded={open} onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20}/></button><span>Career intelligence / <b>{title}</b></span><Link className="header-profile" to="/settings" aria-label="Open profile settings">O</Link></header><main className="workspace-content"><div className="page-title"><div><h1>{title}</h1><p>{subtitle}</p></div><span className="today">ORVEX · CAREER INTELLIGENCE</span></div>{children}</main></div>{open && <button className="scrim" onClick={() => setOpen(false)} aria-label="Close navigation"/>}</div>
}

type IndiaQualificationSource = {
  record_id: string
  title: string
  sector: string
  nsqf_level: string
  valid_through: string
  source_updated: string
  pathway_terms: string[]
  source_url: string
}

type CareerProfile = {
  label: string
  uri: string
  description: string | null
  source_url: string
  essential_skills: { uri: string; label: string; kind: string }[]
  optional_skills: { uri: string; label: string; kind: string }[]
  taxonomy_version: string
  india_qualification_sources: IndiaQualificationSource[]
  source?: string
  sector?: string
  family?: string
  skills_to_explore?: string[]
  education_routes?: string[]
  adjacent_directions?: string[]
  regulatory_note?: string | null
  data_basis?: string
  source_refs?: { id: string; title: string; publisher: string; url: string; supports: string }[]
  reviewed_at?: string
}

type WorkspaceSnapshot = {
  goal: string | null
  selfReported: number
  assessmentVerified: number
  evidenceBacked: number
  projects: number
  learning: number
  deadline: { title: string; closesAt: string } | null
  followUp: { title: string; dueAt: string } | null
  activity: { id: string; title: string; kind: string; createdAt: string }[]
  loading: boolean
  error: string
}

function useWorkspaceSnapshot(): WorkspaceSnapshot {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>({
    goal: null, selfReported: 0, assessmentVerified: 0, evidenceBacked: 0,
    projects: 0, learning: 0, deadline: null, followUp: null, activity: [], loading: true, error: '',
  })
  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) { setSnapshot((current) => ({ ...current, loading: false, error: 'Workspace data is unavailable.' })); return }
      try {
      const { data: auth, error: authError } = await supabase.auth.getUser()
      if (authError || !auth.user) { setSnapshot((current) => ({ ...current, loading: false, error: 'Sign in again to load your career evidence.' })); return }
      const owner = auth.user.id
      const [profileResult, selfResult, assessedResult, backedResult, projectCountResult, projectResult, learningCountResult, learningResult, roadmapCountResult, roadmapResult, applicationResult] = await Promise.all([
        supabase.from('orvex_profiles').select('career_goals').eq('user_id', owner).maybeSingle(),
        supabase.from('orvex_evidence').select('id', { count: 'exact', head: true }).eq('evidence_type', 'self_reported'),
        supabase.from('orvex_evidence').select('id', { count: 'exact', head: true }).eq('evidence_type', 'assessment_verified'),
        supabase.from('orvex_evidence').select('id', { count: 'exact', head: true }).eq('evidence_type', 'evidence_backed'),
        supabase.from('orvex_projects').select('id', { count: 'exact', head: true }),
        supabase.from('orvex_projects').select('id,title,created_at').order('created_at', { ascending: false }).limit(2),
        supabase.from('orvex_learning_items').select('id', { count: 'exact', head: true }),
        supabase.from('orvex_learning_items').select('id,title,created_at').order('created_at', { ascending: false }).limit(2),
        supabase.from('orvex_roadmap_items').select('id', { count: 'exact', head: true }),
        supabase.from('orvex_roadmap_items').select('id,title,created_at').order('created_at', { ascending: false }).limit(2),
        supabase.from('orvex_applications').select('id,status,next_follow_up_at,opportunity_id').order('next_follow_up_at', { ascending: true, nullsFirst: false }).limit(50),
      ])
      if (!active) return
      const opportunityIds = (applicationResult.data ?? []).filter((app) => ['saved','preparing','pending'].includes(app.status)).map((app) => app.opportunity_id)
      const opportunityResult = opportunityIds.length ? await supabase.from('orvex_opportunities').select('id,title,closes_at').in('id', opportunityIds) : { data: [], error: null }
      const failed = [profileResult, selfResult, assessedResult, backedResult, projectCountResult, projectResult, learningCountResult, learningResult, roadmapCountResult, roadmapResult, applicationResult, opportunityResult].some((result) => result.error)
      const rawGoals = profileResult.data?.career_goals
      const goalEntry = Array.isArray(rawGoals) ? rawGoals.find((item) => item && typeof item === 'object' && 'title' in item) as { title?: string } | undefined : undefined
      const activities = [
        ...(projectResult.data ?? []).map((row) => ({ id: row.id, title: row.title, kind: 'Project', createdAt: row.created_at })),
        ...(learningResult.data ?? []).map((row) => ({ id: row.id, title: row.title, kind: 'Learning', createdAt: row.created_at })),
        ...(roadmapResult.data ?? []).map((row) => ({ id: row.id, title: row.title, kind: 'Roadmap', createdAt: row.created_at })),
      ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 3)
      const opportunitiesById = new Map((opportunityResult.data ?? []).map((item) => [item.id, item]))
      const now = Date.now()
      const followUp = (applicationResult.data ?? []).filter((app) => app.next_follow_up_at && Date.parse(app.next_follow_up_at) <= now + 7 * 86400000).map((app) => ({ title: opportunitiesById.get(app.opportunity_id)?.title || 'Saved application', dueAt: app.next_follow_up_at! })).sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))[0] ?? null
      const deadline = (applicationResult.data ?? []).filter((app) => ['saved','preparing','pending'].includes(app.status)).map((app) => opportunitiesById.get(app.opportunity_id)).filter((item): item is {id: string; title: string; closes_at: string} => Boolean(item?.closes_at && Date.parse(item.closes_at) <= now + 7 * 86400000 && Date.parse(item.closes_at) >= now)).sort((a, b) => Date.parse(a.closes_at) - Date.parse(b.closes_at))[0]
      setSnapshot({
        goal: goalEntry?.title ?? null,
        selfReported: selfResult.count ?? 0,
        assessmentVerified: assessedResult.count ?? 0,
        evidenceBacked: backedResult.count ?? 0,
        projects: projectCountResult.count ?? 0,
        learning: (learningCountResult.count ?? 0) + (roadmapCountResult.count ?? 0),
        deadline: deadline ? { title: deadline.title, closesAt: deadline.closes_at } : null,
        followUp,
        activity: activities,
        loading: false,
        error: failed ? 'Some workspace records could not be loaded. Refresh to try again.' : '',
      })
      } catch {
        if (active) setSnapshot((current) => ({ ...current, loading: false, error: 'Workspace records could not be reached. Check your connection and refresh.' }))
      }
    }
    void load()
    return () => { active = false }
  }, [])
  return snapshot
}

function Cockpit() {
  const snapshot = useWorkspaceSnapshot()
  const evidenceTotal = snapshot.selfReported + snapshot.assessmentVerified + snapshot.evidenceBacked
  const next = snapshot.loading
    ? { title: 'Checking your saved direction.', detail: 'ORVEX is gathering your private career records.', path: '/workspace', action: 'Loading workspace' }
    : snapshot.error
      ? { title: 'Your career records are unavailable.', detail: 'Refresh the workspace after checking your connection.', path: '/workspace', action: 'Workspace unavailable' }
    : snapshot.followUp
      ? { title: `Follow up on ${snapshot.followUp.title}.`, detail: `A follow-up is due by ${new Date(snapshot.followUp.dueAt).toLocaleDateString('en-IN')}.`, path: '/applications', action: 'Review application' }
      : snapshot.deadline
        ? { title: `Review ${snapshot.deadline.title} before it closes.`, detail: `The source deadline is ${new Date(snapshot.deadline.closesAt).toLocaleDateString('en-IN')}.`, path: '/opportunities', action: 'Review opportunity' }
    : !snapshot.goal
    ? { title: 'Tell ORVEX what you are working toward.', detail: 'A short setup connects your interests, current skills and preferred location.', path: '/onboarding', action: 'Begin profile setup' }
    : evidenceTotal === 0
      ? { title: `Start building evidence for ${snapshot.goal}.`, detail: 'Add a skill you can describe, then connect an assessment or a piece of work when available.', path: '/skills', action: 'Add your first skill' }
      : snapshot.projects === 0
        ? { title: 'Connect one project to your direction.', detail: 'A real project makes it easier to show where a skill has been applied.', path: '/projects', action: 'Add a project' }
        : snapshot.learning === 0
          ? { title: 'Choose a learning step that supports your work.', detail: 'Connect a course or focused practice activity to the skills you want to develop.', path: '/roadmap', action: 'Plan a learning step' }
          : { title: 'Put your learning into another piece of work.', detail: 'A second project can help show how your skills are developing over time.', path: '/projects', action: 'Add another project' }
  return <Shell title="Cockpit" subtitle="A clearer view of what to do next.">
    <section className="trajectory">
      <div className="trajectory-main">
        <div className="trajectory-heading"><div><p className="eyebrow">Your career trajectory</p><h2>What should<br/><em>you do next?</em></h2></div><span className="twin-stamp"><Sparkles size={15}/> CAREER TWIN</span></div>
        <p className="trajectory-copy">{snapshot.loading ? 'Connecting your career evidence…' : snapshot.error ? snapshot.error : snapshot.goal ? `Your direction is ${snapshot.goal}. Your next step is based on the evidence and work you have saved.` : 'Your workspace is ready to become a grounded picture of your direction. Add a goal and evidence to get a personal next step.'}</p>
        <div className="trajectory-path"><div className={`path-point ${snapshot.goal ? 'complete' : 'current'}`}><i/><span><b>{snapshot.goal ? 'Direction recorded' : 'Start with your direction'}</b><small>{snapshot.loading ? 'Loading saved goal…' : snapshot.goal || 'Choose a role or field to explore'}</small></span></div><div className="path-rail"/><div className={`path-point ${evidenceTotal > 0 ? 'complete' : snapshot.goal ? 'current' : ''}`}><i/><span><b>{evidenceTotal > 0 ? 'Evidence added' : 'Map your evidence'}</b><small>{snapshot.loading || snapshot.error ? 'Evidence status unavailable' : evidenceTotal > 0 ? `${evidenceTotal} saved skill records` : 'Skills · assessments · achievements'}</small></span></div><div className="path-rail"/><div className={`path-point ${snapshot.projects > 0 || snapshot.learning > 0 ? 'complete' : ''}`}><i/><span><b>{snapshot.projects > 0 || snapshot.learning > 0 ? 'Work is in motion' : 'Choose a next action'}</b><small>{snapshot.loading || snapshot.error ? 'Project and learning activity unavailable' : `${snapshot.projects} projects · ${snapshot.learning} learning steps`}</small></span></div></div>
        <Link className="button button-blue" to={next.path}>{next.action} <ArrowRight size={16}/></Link>
      </div>
      <aside className="next-action"><p className="eyebrow">Next best action</p><span className="action-number">01</span><h3>{next.title}</h3><p>{next.detail}</p><Link to={next.path} className="action-link">{next.action} <ArrowRight size={16}/></Link><div className="action-foot"><span>{snapshot.goal ? 'Based on your saved records' : 'Profile not set yet'}</span><span>No offer prediction</span></div></aside>
    </section>
    <div className="cockpit-lower"><section className="ledger"><div className="block-heading"><div><p className="eyebrow">Career Twin</p><h2>Evidence ledger</h2></div><Link to="/skills" className="small-link">Review evidence <ArrowRight size={14}/></Link></div><p className="block-intro">Skills become more useful when their source is clear.</p><div className="evidence-row"><span className="evidence-mark self">S</span><span><b>Self-reported</b><small>Added by you; awaiting verification</small></span><span className="evidence-count">{snapshot.loading || snapshot.error ? '—' : snapshot.selfReported}</span></div><div className="evidence-row"><span className="evidence-mark assessment">A</span><span><b>Assessment-verified</b><small>Supported by a completed assessment</small></span><span className="evidence-count">{snapshot.loading || snapshot.error ? '—' : snapshot.assessmentVerified}</span></div><div className="evidence-row"><span className="evidence-mark backed">E</span><span><b>Evidence-backed</b><small>Linked to a project or achievement</small></span><span className="evidence-count">{snapshot.loading || snapshot.error ? '—' : snapshot.evidenceBacked}</span></div></section><section className="activity"><div className="block-heading"><div><p className="eyebrow">Your workspace</p><h2>Recent activity</h2></div><span className="live-mark">PRIVATE</span></div>{snapshot.loading ? <p className="records-state" aria-live="polite">Loading your recent work…</p> : snapshot.error ? <p className="records-state error" role="alert">{snapshot.error}</p> : snapshot.activity.length ? snapshot.activity.map((item) => <div className="activity-item" key={`${item.kind}-${item.id}`}><span className="activity-kind">{item.kind}</span><b>{item.title}</b></div>) : <div className="empty-activity"><div className="empty-symbol"><ArrowDownRight size={20}/></div><div><b>Your story starts here.</b><p>Projects and learning steps you save will appear in this timeline.</p></div></div>}</section></div>
    <section className="probability-preview"><div><p className="eyebrow">Decision Duel · Preparation scenarios</p><h2>Chance of having an offer<br/><em>(by week)</em></h2><p>Offer probability is distinct from interview or assessment outcomes. Estimates require validated data or sourced assumptions.</p></div><ProbabilityChart/><Link to="/decision-duel" className="small-link">Open Decision Duel <ArrowRight size={14}/></Link></section>
  </Shell>
}

function ProbabilityChart({ data = null, maxWeeks = 12 }: { data?: ProbabilityState | null; maxWeeks?: number }) {
  const state = getProbabilityState(data)
  const hasCurves = state.kind !== 'insufficient'
  const ticks = [0, Math.round(maxWeeks / 4), Math.round(maxWeeks / 2), Math.round(maxWeeks * 3 / 4), maxWeeks]
  const x = (week: number) => 45 + (week / maxWeeks) * 655
  const y = (probability: number) => 15 + (1 - probability) * 165
  const pathFor = (points: { week: number; probability: number }[]) => points.filter((point) => point.week <= maxWeeks).map((point, index) => `${index ? 'L' : 'M'} ${x(point.week)} ${y(point.probability)}`).join(' ')
  const accessibleText = hasCurves ? `Chance of having an offer by week, from zero to ${maxWeeks}. ${state.kind === 'calibrated' ? `Calibrated prediction, model ${state.modelVersion}, validated ${state.validatedAt}, confidence ${state.confidence}.` : 'Scenario estimate based on sourced assumptions.'}` : `Chance of having an offer by week, from zero to ${maxWeeks}. Prediction unavailable. ${state.missing.join(' ')}`
  return <div className="probability-chart"><div className="chart-legend"><span><i className="legend-a"/>Strategy A</span><span><i className="legend-b"/>Strategy B</span><span className="chart-tag">CUMULATIVE OFFER PROBABILITY</span></div><div className="chart-svg-wrap"><svg viewBox="0 0 720 220" role="img" aria-label={accessibleText}><title>Chance of having an offer (by week)</title><text x="3" y="20" className="axis-title">100%</text><text x="12" y="102" className="axis-title">50%</text><text x="26" y="184" className="axis-title">0%</text>{[15,97.5,180].map((top)=><line key={top} x1="45" y1={top} x2="700" y2={top} className="chart-rule"/>)}{hasCurves && state.curves.slice(0, 2).map((curve, index)=><g key={curve.strategy}><path d={pathFor(curve.points)} className={index === 0 ? 'curve-a' : 'curve-b'}/>{curve.points.filter((point)=>point.week<=maxWeeks).map((point)=><circle key={`${curve.strategy}-${point.week}`} cx={x(point.week)} cy={y(point.probability)} r="4" className={index === 0 ? 'point-a' : 'point-b'} tabIndex={0}><title>{`${curve.strategy}: week ${point.week}, ${(point.probability * 100).toLocaleString(undefined, { maximumFractionDigits: 1 })}% cumulative offer probability`}</title></circle>)}</g>)}{ticks.map((tick,index)=><g key={`${tick}-${index}`}><line x1={x(tick)} y1="180" x2={x(tick)} y2="184" className="chart-tick"/><text x={x(tick)} y="202" textAnchor={index===0?'start':index===ticks.length-1?'end':'middle'} className="axis-tick">{tick}{index===ticks.length-1?' weeks':''}</text></g>)}</svg>{!hasCurves && <div className="empty-chart-state"><b>Prediction unavailable</b><span>{state.kind === 'insufficient' ? state.missing.join(' ') : ''}</span><span>No probability curves are displayed until data is sufficient.</span></div>}</div><div className="chart-foot"><span>{state.kind === 'calibrated' ? `Model ${state.modelVersion} · validated ${state.validatedAt}` : state.kind === 'scenario' ? 'Scenario estimate · sourced assumptions' : 'Model status · not calibrated'}</span><span>{state.kind === 'calibrated' ? `Prediction confidence · ${state.confidence}` : 'Prediction confidence · unavailable'}</span><span>Interview and assessment probabilities are separate outcomes.</span></div>{state.kind === 'scenario' && <div className="assumption-list">Assumptions: {state.assumptions.map((item)=>`${item.source} · ${item.capturedAt}`).join(' · ')}</div>}</div>
}

type OpportunityRecord = { id: string; title: string; organization: string | null; opportunity_type: string; country_code: string | null; currency_code: string | null; location: Record<string, string | boolean>; remote_accessible_countries: string[]; source_name: string; source_url: string; closes_at: string | null }
export function OpportunityWorkspace() {
  const [rows, setRows] = useState<OpportunityRecord[]>([])
  const [country, setCountry] = useState('IN')
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) { setError('Opportunity data is unavailable.'); setLoading(false); return }
      try {
        const [{ data, error: queryError }, { data: profile }] = await Promise.all([
          supabase.from('orvex_opportunities').select('id,title,organization,opportunity_type,country_code,currency_code,location,remote_accessible_countries,source_name,source_url,closes_at').not('verified_at', 'is', null).order('closes_at', { ascending: true, nullsFirst: false }).limit(100),
          supabase.from('orvex_profiles').select('country_code').maybeSingle(),
        ])
        if (!active) return
        if (queryError) setError('Verified opportunities could not be loaded. Try again later.')
        else {
          const normalized = (data ?? []) as OpportunityRecord[]
          setRows(normalized)
          if (profile?.country_code) setCountry(profile.country_code)
        }
      } catch { if (active) setError('Opportunity data could not be reached. Check your connection and refresh.') }
      finally { if (active) setLoading(false) }
    }
    void load()
    return () => { active = false }
  }, [])
  async function saveOpportunity(id: string) {
    if (!supabase) return
    setMessage('')
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser()
      if (authError || !auth.user) throw new Error('Sign in again before saving an opportunity.')
      const { error: insertError } = await supabase.from('orvex_applications').insert({ user_id: auth.user.id, opportunity_id: id, status: 'saved' })
      if (insertError?.code === '23505') setMessage('This opportunity is already in your application list.')
      else if (insertError) throw new Error('This opportunity could not be saved. Please try again.')
      else setMessage('Saved to your applications.')
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Unable to save this opportunity.') }
  }
  const visibleRows = rows.filter((row) => row.country_code === country || row.location?.country_code === country || row.location?.remote === true || row.remote_accessible_countries?.includes(country)).filter((row) => !remoteOnly || row.location?.remote === true || row.remote_accessible_countries?.includes(country))
  return <Shell title="Opportunities" subtitle="Verified internships, entry-level roles and research paths."><div className="records-layout"><section className="records-list"><div className="block-heading"><div><p className="eyebrow">Opportunity intelligence</p><h2>Open directions</h2></div><label>Country<input aria-label="Filter by country code" maxLength={2} value={country} onChange={(event) => setCountry(event.target.value.toUpperCase())}/></label></div><label className="inline-check"><input type="checkbox" checked={remoteOnly} onChange={(event) => setRemoteOnly(event.target.checked)}/> Remote accessible in this country</label>{loading ? <p className="records-state" aria-live="polite">Checking verified sources…</p> : error ? <p className="records-state error" role="alert">{error}</p> : visibleRows.length === 0 ? <div className="records-state"><b>No verified opportunities are available for {country} yet.</b><span>ORVEX only displays listings with a verified source. Check back as feeds are connected.</span></div> : visibleRows.map((row) => <article className="record-row" key={row.id}><div><b>{row.title}</b><small>{[row.organization, row.opportunity_type.replaceAll('_', ' '), row.location?.city, row.location?.state, row.country_code, row.source_name].filter(Boolean).join(' · ')}</small>{row.closes_at && <small>Closes {new Date(row.closes_at).toLocaleDateString()}</small>}<small className="opportunity-source-link"><a href={row.source_url} target="_blank" rel="noreferrer">View source listing</a><Link to={`/outreach?opportunity=${encodeURIComponent(row.id)}`}>Draft an enquiry</Link></small></div><button className="small-link" onClick={() => void saveOpportunity(row.id)}>Save opportunity <ArrowRight size={14}/></button></article>)}{message && <p role="status" className="form-success">{message}</p>}</section></div></Shell>
}

type ApplicationEvent = { id: string; status: string; occurred_at: string }
type ApplicationRecord = { id: string; opportunity_id: string; status: string; updated_at: string; notes: string | null; next_follow_up_at: string | null; history?: ApplicationEvent[] }
function localDateTimeValue(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
function ApplicationWorkspace() {
  const [rows, setRows] = useState<(ApplicationRecord & { opportunity?: OpportunityRecord })[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  async function load() {
    if (!supabase) { setError('Application storage is unavailable.'); setLoading(false); return }
    setLoading(true); setError('')
    try {
      const { data: apps, error: appError } = await supabase.from('orvex_applications').select('id,opportunity_id,status,updated_at,notes,next_follow_up_at').order('updated_at', { ascending: false }).limit(100)
      if (appError) throw appError
      const ids = (apps ?? []).map((app) => app.opportunity_id)
      const { data: opportunities, error: oppError } = ids.length ? await supabase.from('orvex_opportunities').select('id,title,organization,opportunity_type,country_code,currency_code,location,remote_accessible_countries,source_name,source_url,closes_at').in('id', ids) : { data: [], error: null }
      if (oppError) throw oppError
      const appIds = (apps ?? []).map((app) => app.id)
      const { data: events, error: eventError } = appIds.length ? await supabase.from('orvex_application_events').select('id,application_id,status,occurred_at').in('application_id', appIds).order('occurred_at', { ascending: false }).limit(500) : { data: [], error: null }
      if (eventError) throw eventError
      const byId = new Map(((opportunities ?? []) as OpportunityRecord[]).map((opportunity) => [opportunity.id, opportunity]))
      const eventsByApp = new Map<string, ApplicationEvent[]>()
      for (const event of events ?? []) eventsByApp.set(event.application_id, [...(eventsByApp.get(event.application_id) ?? []), event])
      setRows((apps ?? []).map((app) => ({ ...app, opportunity: byId.get(app.opportunity_id), history: eventsByApp.get(app.id) ?? [] })))
    } catch { setError('Applications could not be loaded. Refresh to try again.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])
  async function changeStatus(id: string, status: string) {
    if (!supabase) return
    const appliedAt = status === 'applied' ? new Date().toISOString() : undefined
    const { error: updateError } = await supabase.from('orvex_applications').update({ status, ...(appliedAt ? { applied_at: appliedAt } : {}) }).eq('id', id)
    if (updateError) setError('Application status could not be updated.')
    else await load()
  }
  async function changeFollowUp(id: string, value: string) {
    if (!supabase) return
    const { error: updateError } = await supabase.from('orvex_applications').update({ next_follow_up_at: value ? new Date(value).toISOString() : null }).eq('id', id)
    if (updateError) setError('Your follow-up date could not be saved.')
    else await load()
  }
  return <Shell title="Applications" subtitle="Keep your saved opportunities and next steps together."><section className="records-list"><div className="block-heading"><div><p className="eyebrow">Application activity</p><h2>Your list</h2></div><Link to="/opportunities" className="small-link">Find opportunities <ArrowRight size={14}/></Link></div>{loading ? <p className="records-state" aria-live="polite">Loading your application records…</p> : error ? <p className="records-state error" role="alert">{error}</p> : rows.length ? rows.map((row) => <article className="record-row application-record" key={row.id}><div><b>{row.opportunity?.title ?? 'Verified opportunity'}</b><small>{row.opportunity?.organization ?? 'Source listing'} · updated {new Date(row.updated_at).toLocaleDateString()}</small><ol className="application-history">{(row.history ?? []).map((event) => <li key={event.id}><b>{event.status.replaceAll('_', ' ')}</b><time dateTime={event.occurred_at}>{new Date(event.occurred_at).toLocaleDateString('en-IN')}</time></li>)}</ol><label className="follow-up-field">Your follow-up date<input type="datetime-local" defaultValue={localDateTimeValue(row.next_follow_up_at)} onBlur={(event) => { if (event.currentTarget.value !== localDateTimeValue(row.next_follow_up_at)) void changeFollowUp(row.id, event.currentTarget.value) }} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }} aria-label={`Follow-up date for ${row.opportunity?.title ?? 'application'}`}/></label></div><label>Status<select value={row.status} onChange={(event) => void changeStatus(row.id, event.target.value)}>{['saved','preparing','assessment','applied','interviewing','offered','rejected','withdrawn','pending'].map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label></article>) : <div className="records-state"><b>Your application list is clear.</b><span>Save a verified opportunity to begin tracking its progress.</span><Link to="/opportunities" className="small-link">Explore opportunities <ArrowRight size={14}/></Link></div>}</section></Shell>
}

function SettingsWorkspace() {
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [profile, setProfile] = useState<Record<string, unknown>>({ country_code: 'IN', currency_code: 'INR', education_system: 'IN', education_level: 'undergraduate', location: {} })
  const [settingsInterests, setSettingsInterests] = useState<TaxonomyOption[]>([])
  const [settingsInterestsLoaded, setSettingsInterestsLoaded] = useState(false)
  const [settingsDegree, setSettingsDegree] = useState<TaxonomyOption[]>([])
  const [settingsBranch, setSettingsBranch] = useState<TaxonomyOption[]>([])
  const [settingsStudyYear, setSettingsStudyYear] = useState<TaxonomyOption[]>([])
  const [settingsExperience, setSettingsExperience] = useState<TaxonomyOption[]>([])
  const [settingsIndustries, setSettingsIndustries] = useState<TaxonomyOption[]>([])
  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) { setError('Profile storage is unavailable.'); setLoading(false); return }
      try {
        const { data, error: queryError } = await supabase.from('orvex_profiles').select('*').maybeSingle()
        if (queryError) throw queryError
        if (active && data) {
          setProfile(data as Record<string, unknown>)
          const endpoint = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
          const loadOption = async (kind: string, id: unknown, label: unknown): Promise<TaxonomyOption[]> => {
            if (!id && !label) return []
            const response = await fetch(`${endpoint}/api/v1/taxonomy/${kind}`)
            const catalog = response.ok ? await response.json() : { items: [] }
            const known = (catalog.items || []).find((item: TaxonomyOption) => item.id === id || item.name.toLowerCase() === String(label || '').toLowerCase() || item.aliases?.some(alias => alias.toLowerCase() === String(label || '').toLowerCase()))
            return [known || { id: String(id || `custom:${String(label).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`), name: String(label || id), custom: !id }]
          }
          const [degree, branch, studyYear, experience, industries] = await Promise.all([
            loadOption('degree', data.degree_id, data.degree_program), loadOption('branch', data.branch_id, data.branch_other),
            loadOption('study_year', data.study_year_id, data.study_year_id), loadOption('experience_level', data.experience_level, data.experience_level),
            Promise.all((Array.isArray(data.preferred_industries) ? data.preferred_industries : []).map((name: string, index: number) => loadOption('industry', (data.preferred_industry_ids || [])[index], name))).then(rows => rows.flat()),
          ])
          setSettingsDegree(degree); setSettingsBranch(branch); setSettingsStudyYear(studyYear); setSettingsExperience(experience); setSettingsIndustries(industries)
          const raw = Array.isArray(data.career_interests) ? data.career_interests as string[] : []
          if (raw.length) {
            const response = await fetch(`${endpoint}/api/v1/taxonomy/career_interest`)
            const catalog = response.ok ? await response.json() : { items: [] }
            setSettingsInterests(raw.map(name => {
              const match = (catalog.items || []).find((item: TaxonomyOption) => item.name.toLowerCase() === name.toLowerCase() || item.aliases?.some(alias => alias.toLowerCase() === name.toLowerCase()))
              return match || { id: `custom:${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, name, custom: true }
            }))
          }
          setSettingsInterestsLoaded(true)
        }
      } catch { if (active) setError('Your profile settings could not be loaded.') }
      finally { if (active) setLoading(false) }
    }
    void load()
    return () => { active = false }
  }, [])
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); setError(''); setMessage('')
    const values = new FormData(event.currentTarget)
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser()
      if (authError || !auth.user) throw new Error('Your session expired. Sign in again to update these settings.')
      const { error: updateError } = await supabase.from('orvex_profiles').upsert({
        ...profile,
        user_id: auth.user.id,
        country_code: String(values.get('country') || 'IN').trim().toUpperCase(),
        currency_code: String(values.get('currency') || 'INR').trim().toUpperCase(),
        education_system: String(values.get('education_system') || 'IN').trim(),
        education_level: String(values.get('education_level') || 'undergraduate'),
        degree_program: settingsDegree[0]?.name || String(values.get('degree_program') || '').trim() || null,
        degree_id: settingsDegree[0]?.custom ? null : settingsDegree[0]?.id || profile.degree_id || null,
        branch_id: settingsBranch[0]?.custom ? null : settingsBranch[0]?.id || profile.branch_id || null,
        branch_other: settingsBranch[0]?.custom ? settingsBranch[0].name : profile.branch_other || null,
        study_year_id: settingsStudyYear[0]?.id || profile.study_year_id || null,
        experience_level: settingsExperience[0]?.id || profile.experience_level || null,
        preferred_industries: settingsIndustries.length ? settingsIndustries.map(item => item.name) : profile.preferred_industries || [],
        preferred_industry_ids: settingsIndustries.filter(item => !item.custom).map(item => item.id),
        institution: String(values.get('institution') || '').trim() || null,
        academic_year: String(values.get('academic_year') || '').trim() || null,
        career_interests: settingsInterestsLoaded ? settingsInterests.map(item => item.name) : profile.career_interests || [],
        career_interest_ids: settingsInterestsLoaded ? settingsInterests.filter(item => !item.custom).map(item => item.id) : profile.career_interest_ids || [],
        learning_preferences: { notes: String(values.get('learning_preferences') || '').trim().slice(0, 500) },
        weekly_study_hours: Math.min(80, Math.max(1, Number(values.get('weekly_study_hours') || 5))),
        experience_summary: String(values.get('experience_summary') || '').trim().slice(0, 2000) || null,
        location: {
          city: String(values.get('city') || '').trim(),
          state: String(values.get('state') || '').trim(),
          country_code: String(values.get('country') || 'IN').trim().toUpperCase(),
        },
      })
      if (updateError) throw new Error('Settings could not be saved. Check the country and currency codes.')
      const { data: saved } = await supabase.from('orvex_profiles').select('*').maybeSingle()
      if (saved) setProfile(saved as Record<string, unknown>)
      setMessage('Your profile and regional settings are saved.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Settings could not be saved.') }
    finally { setBusy(false) }
  }
  const location = (profile.location && typeof profile.location === 'object' ? profile.location : {}) as Record<string, string>
  const learningPreferences = (profile.learning_preferences && typeof profile.learning_preferences === 'object' ? profile.learning_preferences : {}) as Record<string, unknown>
  return <Shell title="Settings" subtitle="Manage your profile context and regional preferences."><div className="records-layout"><section className="records-list"><div className="block-heading"><div><p className="eyebrow">Your context</p><h2>Profile and locale</h2></div><span className="live-mark">PRIVATE</span></div>{loading ? <p className="records-state" aria-live="polite">Loading your saved settings…</p> : error && !profile.user_id ? <p className="records-state error" role="alert">{error}</p> : <form className="record-form settings-form" onSubmit={save}><label>Country code<input name="country" defaultValue={String(profile.country_code ?? 'IN')} maxLength={2} pattern="[A-Za-z]{2}" required/></label><label>Currency code<input name="currency" defaultValue={String(profile.currency_code ?? 'INR')} maxLength={3} pattern="[A-Za-z]{3}" required/></label><label>Education system<input name="education_system" defaultValue={String(profile.education_system ?? 'IN')} required/></label><label>Education level<input name="education_level" defaultValue={String(profile.education_level ?? 'undergraduate')} required/></label><label>Degree or program<input name="degree_program" defaultValue={String(profile.degree_program ?? '')}/></label><TaxonomySelect kind="degree" label="Standard degree" value={settingsDegree} onChange={value => setSettingsDegree(value.slice(-1))} allowCustom max={1}/><TaxonomySelect kind="branch" label="Branch / field" value={settingsBranch} onChange={value => setSettingsBranch(value.slice(-1))} allowCustom max={1}/><label>University or institution<input name="institution" defaultValue={String(profile.institution ?? '')}/></label><label>Academic year<input name="academic_year" defaultValue={String(profile.academic_year ?? '')}/></label><TaxonomySelect kind="study_year" label="Study year" value={settingsStudyYear} onChange={value => setSettingsStudyYear(value.slice(-1))} max={1}/><TaxonomySelect kind="experience_level" label="Experience level" value={settingsExperience} onChange={value => setSettingsExperience(value.slice(-1))} max={1}/><TaxonomySelect kind="industry" label="Preferred industries" value={settingsIndustries} onChange={setSettingsIndustries} allowCustom/><label>City<input name="city" defaultValue={location.city ?? ''}/></label><label>State or region<input name="state" defaultValue={location.state ?? ''}/></label><TaxonomySelect kind="career_interest" label="Career interests" value={settingsInterests} onChange={setSettingsInterests} allowCustom help="Saved entries that do not match the current taxonomy are retained as custom."/><label>Learning preferences<input name="learning_preferences" defaultValue={String(learningPreferences.notes ?? '')} maxLength={500}/></label><label>Weekly study hours<input name="weekly_study_hours" type="number" min={1} max={80} defaultValue={Number(profile.weekly_study_hours ?? 5)}/></label><label>Experience summary<textarea name="experience_summary" defaultValue={String(profile.experience_summary ?? '')} maxLength={2000} rows={4}/></label><button className="button button-blue" disabled={busy}>{busy ? 'Saving…' : 'Save settings'} <ArrowRight size={15}/></button>{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}</form>}</section></div></Shell>
}

export function ProgressWorkspace() {
  const snapshot = useWorkspaceSnapshot()
  const evidence = snapshot.selfReported + snapshot.assessmentVerified + snapshot.evidenceBacked
  return <Shell title="Career progress" subtitle="A record of the work and evidence you have actually saved."><section className="progress-page"><div className="progress-intro"><p className="eyebrow">Career Twin · evidence record</p><h2>Progress is made<br/><em>visible, not guessed.</em></h2><p>Counts below come from your private workspace. No readiness score or completion percentage is inferred.</p></div>{snapshot.loading ? <p className="records-state" aria-live="polite">Loading saved progress…</p> : snapshot.error ? <p className="records-state error" role="alert">{snapshot.error}</p> : <><div className="progress-ledger"><div><span>Career direction</span><b>{snapshot.goal ?? 'Not recorded'}</b><Link to="/onboarding" className="small-link">Update direction <ArrowRight size={14}/></Link></div><div><span>Skill evidence</span><b>{evidence}</b><small>{snapshot.selfReported} self-reported · {snapshot.assessmentVerified} assessment-verified · {snapshot.evidenceBacked} evidence-backed</small><Link to="/skills" className="small-link">Review evidence <ArrowRight size={14}/></Link></div><div><span>Project portfolio</span><b>{snapshot.projects}</b><Link to="/projects" className="small-link">Review projects <ArrowRight size={14}/></Link></div><div><span>Learning record</span><b>{snapshot.learning}</b><Link to="/roadmap" className="small-link">Review learning <ArrowRight size={14}/></Link></div></div><div className="progress-next"><p className="eyebrow">A grounded next step</p><h3>{evidence === 0 ? 'Add a skill you can describe.' : snapshot.projects === 0 ? 'Connect a project to your direction.' : 'Continue building evidence.'}</h3><Link to={evidence === 0 ? '/skills' : '/projects'} className="small-link">Open workspace <ArrowRight size={14}/></Link></div></>}</section></Shell>
}

export function ResumeWorkspace() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null)
  const [skills, setSkills] = useState<Record<string, unknown>[]>([])
  const [projects, setProjects] = useState<Record<string, unknown>[]>([])
  const [learning, setLearning] = useState<Record<string, unknown>[]>([])
  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) { setError('Resume records are unavailable.'); setLoading(false); return }
      try {
        const [profileResult, skillsResult, projectsResult, learningResult] = await Promise.all([
          supabase.from('orvex_profiles').select('career_goals,institution,degree_program,academic_year,location').maybeSingle(),
          supabase.from('orvex_evidence').select('skill_code,evidence_type,description').order('created_at', { ascending: false }).limit(200),
          supabase.from('orvex_projects').select('title,summary,skills,url').order('created_at', { ascending: false }).limit(200),
          supabase.from('orvex_learning_items').select('title,provider,skill_codes,status').order('created_at', { ascending: false }).limit(200),
        ])
        const failed = [profileResult.error, skillsResult.error, projectsResult.error, learningResult.error].some(Boolean)
        if (failed) throw new Error('Some saved resume records could not be loaded.')
        if (active) {
          setProfile(profileResult.data as Record<string, unknown> | null)
          setSkills((skillsResult.data ?? []) as Record<string, unknown>[])
          setProjects((projectsResult.data ?? []) as Record<string, unknown>[])
          setLearning((learningResult.data ?? []) as Record<string, unknown>[])
        }
      } catch (cause) { if (active) setError(cause instanceof Error ? cause.message : 'Resume records could not be reached.') }
      finally { if (active) setLoading(false) }
    }
    void load()
    return () => { active = false }
  }, [])
  const goals = Array.isArray(profile?.career_goals) ? profile.career_goals as { title?: string }[] : []
  const activeGoal = goals.find((goal) => goal.title)?.title
  const location = profile?.location && typeof profile.location === 'object' ? profile.location as Record<string, string> : {}
  const resumeText = [
    'ORVEX · CAREER PROFILE',
    '',
    activeGoal ? `CAREER DIRECTION\n${activeGoal}` : 'CAREER DIRECTION\nNot provided',
    '',
    'EDUCATION',
    [profile?.degree_program, profile?.institution, profile?.academic_year, location.city, location.state].filter(Boolean).join(' · ') || 'No education details saved',
    '',
    'SKILLS & EVIDENCE',
    ...skills.map((item) => `• ${String(item.description || item.skill_code)} — ${String(item.evidence_type).replaceAll('_', ' ')}`),
    ...(skills.length ? [] : ['No skill records saved']),
    '',
    'PROJECTS',
    ...projects.map((item) => `• ${String(item.title)}${item.summary ? `\n  ${String(item.summary)}` : ''}${Array.isArray(item.skills) && item.skills.length ? `\n  Skills: ${(item.skills as string[]).join(', ')}` : ''}`),
    ...(projects.length ? [] : ['No projects saved']),
    '',
    'LEARNING',
    ...learning.map((item) => `• ${String(item.title)}${item.provider ? ` — ${String(item.provider)}` : ''} (${String(item.status).replaceAll('_', ' ')})`),
    ...(learning.length ? [] : ['No learning records saved']),
    '',
    'Draft assembled from records saved in ORVEX. Review and edit before sharing.',
  ].join('\n')
  function download() {
    const blob = new Blob([resumeText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'orvex-career-profile.txt'; anchor.click(); URL.revokeObjectURL(url)
  }
  return <Shell title="Resume builder" subtitle="A draft assembled from your saved education and evidence."><section className="resume-workspace"><div className="resume-tools"><div><p className="eyebrow">Evidence-grounded draft</p><h2>Nothing is added<br/><em>without your record.</em></h2><p>Review this draft before sharing. ORVEX does not infer achievements or fill gaps with generated claims.</p></div><button className="button button-blue" disabled={loading || Boolean(error)} onClick={download}><FileText size={15}/> Download text draft</button></div>{loading ? <p className="records-state" aria-live="polite">Gathering your saved profile…</p> : error ? <p className="records-state error" role="alert">{error}</p> : <article className="resume-preview"><p className="eyebrow">ORVEX · CAREER PROFILE</p><h3>{activeGoal ?? 'Career direction not provided'}</h3><p className="resume-meta">{[profile?.degree_program, profile?.institution, profile?.academic_year, location.city, location.state].filter(Boolean).join(' · ') || 'Add education details in Settings.'}</p><section><h4>Skills & evidence</h4>{skills.length ? skills.map((item, i) => <p key={`${item.skill_code}-${i}`}><b>{String(item.description || item.skill_code)}</b><span>{String(item.evidence_type).replaceAll('_', ' ')}</span></p>) : <p className="resume-empty">No skill records saved.</p>}</section><section><h4>Projects</h4>{projects.length ? projects.map((item, i) => <p key={`${item.title}-${i}`}><b>{String(item.title)}</b>{item.summary ? <span>{String(item.summary)}</span> : null}</p>) : <p className="resume-empty">No projects saved.</p>}</section><section><h4>Learning</h4>{learning.length ? learning.map((item, i) => <p key={`${item.title}-${i}`}><b>{String(item.title)}</b><span>{[item.provider, String(item.status).replaceAll('_', ' ')].filter(Boolean).join(' · ')}</span></p>) : <p className="resume-empty">No learning records saved.</p>}</section><small>Draft assembled from records saved in ORVEX. Review and edit before sharing.</small></article>}</section></Shell>
}

type RecordKind = 'skills' | 'projects' | 'learning'
function RecordWorkspace({ kind }: { kind: RecordKind }) {
  const config = {
    skills: { table: 'orvex_evidence', title: 'Add a skill you can describe', field: 'skill_code', placeholder: 'For example, python-programming', action: 'Add self-reported skill' },
    projects: { table: 'orvex_projects', title: 'Start a project record', field: 'title', placeholder: 'Project title', action: 'Save project' },
    learning: { table: 'orvex_learning_items', title: 'Add a learning step', field: 'title', placeholder: 'Course, practice or learning activity', action: 'Save learning step' },
  }[kind]
  const [records, setRecords] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [skillSelection, setSkillSelection] = useState<TaxonomyOption[]>([])
  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) { setError('Supabase is not configured.'); setLoading(false); return }
      const { data, error: queryError } = await supabase.from(config.table).select('*').order('created_at', { ascending: false })
      if (!active) return
      if (queryError) setError(queryError.message)
      else setRecords((data ?? []) as Record<string, unknown>[])
      setLoading(false)
    }
    void load()
    return () => { active = false }
  }, [config.table])
  async function createRecord(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); setError(''); setMessage('')
    const form = event.currentTarget
    const values = new FormData(form)
    const { data: auth, error: authError } = await supabase.auth.getUser()
    if (authError || !auth.user) { setError('Your session expired. Sign in again to continue.'); setBusy(false); return }
    const title = kind === 'skills' ? skillSelection[0]?.name || '' : String(values.get('title') || '').trim()
    if (kind === 'skills' && !skillSelection.length) { setError('Choose a catalog skill or add a custom unverified skill.'); setBusy(false); return }
    const payload: Record<string, unknown> = kind === 'skills'
      ? { user_id: auth.user.id, skill_code: skillSelection[0].id, skill_taxonomy_id: skillSelection[0].custom ? null : skillSelection[0].id, custom_unverified: Boolean(skillSelection[0].custom), evidence_type: 'self_reported', description: title, proficiency_level: Number(values.get('proficiency_level')) }
      : kind === 'projects'
        ? { user_id: auth.user.id, title, summary: String(values.get('summary') || '').trim(), url: String(values.get('url') || '').trim() || null, skills: String(values.get('skills') || '').split(',').map((v) => v.trim()).filter(Boolean), status: 'in_progress' }
        : { user_id: auth.user.id, title, provider: String(values.get('provider') || '').trim() || null, url: String(values.get('url') || '').trim() || null, skill_codes: String(values.get('skills') || '').split(',').map((v) => v.trim()).filter(Boolean), status: 'planned' }
    const { error: insertError } = await supabase.from(config.table).insert(payload)
    if (insertError) setError(insertError.message)
    else {
      const { data } = await supabase.from(config.table).select('*').order('created_at', { ascending: false })
      setRecords((data ?? []) as Record<string, unknown>[]); setMessage(kind === 'skills' ? 'Self-reported skill added. It remains unverified until supported by assessment or work.' : 'Saved to your private workspace.'); form.reset()
    }
    setBusy(false)
  }
  const heading = kind === 'skills' ? 'Skills & assessments' : kind === 'projects' ? 'Projects' : 'Learning roadmap'
  const description = kind === 'skills' ? 'Keep the source of every skill clear.' : kind === 'projects' ? 'Connect work to the skills and achievements it demonstrates.' : 'Build a practical sequence toward your career direction.'
  return <Shell title={heading} subtitle={description}><section className="records-layout"><div className="records-list"><div className="block-heading"><div><p className="eyebrow">Your records</p><h2>{kind === 'skills' ? 'Evidence ledger' : kind === 'projects' ? 'Project portfolio' : 'Learning plan'}</h2></div></div>{kind === 'skills' && <div className="evidence-legend"><span><i className="self-dot"/>Self-reported</span><span><i className="assessment-dot"/>Assessment-verified</span><span><i className="backed-dot"/>Evidence-backed</span></div>}{loading ? <p className="records-state" aria-live="polite">Loading your records…</p> : error ? <p className="records-state error" role="alert">{error}</p> : records.length === 0 ? <div className="records-state"><b>No saved {kind === 'skills' ? 'skills' : kind === 'projects' ? 'projects' : 'learning steps'} yet.</b><span>Only records you add will appear here.</span></div> : records.map((record) => <article className="record-row" key={String(record.id)}><div><b>{String(record.title ?? record.description ?? record.skill_code)}</b><small>{kind === 'skills' ? `${String(record.evidence_type).replaceAll('_', ' ')} · ${record.custom_unverified ? 'custom · unverified' : 'taxonomy matched'} · declared level ${record.proficiency_level ?? 'not set'}` : String(record.status).replaceAll('_', ' ')}</small></div><span>{record.created_at ? new Date(String(record.created_at)).toLocaleDateString('en-IN') : ''}</span></article>)}</div><form className="record-form" onSubmit={createRecord}><p className="eyebrow">Add to your workspace</p><h2>{config.title}</h2>{kind === 'skills' ? <TaxonomySelect kind="skill" label="Skill" value={skillSelection} onChange={value => setSkillSelection(value.slice(-1))} allowCustom help="Custom skills remain unverified." max={1}/> : <label>{kind === 'projects' ? 'Project title' : 'Learning step'}<input name="title" placeholder={config.placeholder} required/></label>}{kind === 'skills' && <label>Your self-assessed level<select name="proficiency_level" defaultValue="0"><option value="0">Exploring</option><option value="1">Foundational</option><option value="2">Developing</option><option value="3">Proficient</option><option value="4">Advanced</option></select><small>This is your own estimate; the skill remains self-reported.</small></label>}{kind === 'projects' && <label>Short description<textarea name="summary" rows={3} placeholder="What did you make or contribute?"/></label>}{kind !== 'skills' && <><label>Skills to connect<input name="skills" placeholder="Separate skills with commas"/></label><label>Link, if available<input name="url" type="url" placeholder="https://"/></label></>}{kind === 'learning' && <label>Provider, if available<input name="provider" placeholder="Course or institution"/></label>}<button className="button button-blue" disabled={busy}>{busy ? 'Saving…' : config.action} <ArrowRight size={15}/></button>{error && !loading && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}</form></section></Shell>
}

function Auth({ mode }: { mode: 'signup' | 'login' }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const data = new FormData(e.currentTarget); const email = String(data.get('email') || ''); const password = String(data.get('password') || '')
    if (!supabase) { setMessage('Account service is not configured yet. Add the Supabase URL and publishable key to the local environment.'); return }
    setBusy(true); setMessage('')
    try {
      const result = mode === 'signup' ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password })
      setMessage(result.error?.message ?? (mode === 'signup' ? 'Check your email to confirm your account.' : 'Signed in. Your workspace is ready.'))
      if (result.data.session) navigate(mode === 'signup' ? '/onboarding' : '/workspace')
    } catch {
      setMessage('The account service could not be reached. Check your connection and try again.')
    } finally { setBusy(false) }
  }
  return <div className="auth-page"><header className="site-header"><Brand/><Link className="text-link" to="/discover">Explore careers</Link></header><main className="auth-layout"><div><p className="eyebrow">Your direction starts with you</p><h1>{mode === 'signup' ? 'Make space for your next move.' : 'Welcome back to your direction.'}</h1><p>Build a career workspace around your goals, skills and evidence.</p></div><form className="auth-form" onSubmit={submit}><h2>{mode === 'signup' ? 'Create your workspace' : 'Sign in'}</h2><label>Email address<input name="email" type="email" autoComplete="email" required/></label><label>Password<input name="password" type="password" minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required/></label><button className="button button-blue" disabled={busy}>{busy ? 'Working…' : mode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={16}/></button>{message && <p className="form-message" role="status">{message}</p>}<p>{mode === 'signup' ? 'Already have an account?' : 'New to ORVEX?'} <Link to={mode === 'signup' ? '/login' : '/signup'}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</Link></p></form></main></div>
}

function Onboarding() {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [skills, setSkills] = useState<TaxonomyOption[]>([])
  const [interests, setInterests] = useState<TaxonomyOption[]>([])
  const [roles, setRoles] = useState<TaxonomyOption[]>([])
  const [degree, setDegree] = useState<TaxonomyOption[]>([])
  const [branch, setBranch] = useState<TaxonomyOption[]>([])
  const [studyYear, setStudyYear] = useState<TaxonomyOption[]>([])
  const [experience, setExperience] = useState<TaxonomyOption[]>([])
  const [industries, setIndustries] = useState<TaxonomyOption[]>([])
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!supabase) { setMessage('Account storage is unavailable. Check your Supabase configuration.'); return }
    setBusy(true); setMessage('')
    const data = new FormData(e.currentTarget)
    const { data: auth, error: authError } = await supabase.auth.getUser()
    if (authError || !auth.user) { setBusy(false); setMessage('Your session expired. Sign in again to save your profile.'); return }
    const { data: existingProfile, error: profileReadError } = await supabase.from('orvex_profiles').select('*').maybeSingle()
    if (profileReadError) { setBusy(false); setMessage('Your existing profile could not be checked, so no profile data was changed. Try again.'); return }
    const priorGoals = Array.isArray(existingProfile?.career_goals) ? existingProfile.career_goals as {title?: string}[] : []
    const career = roles[0]?.name || priorGoals.find(item => item.title)?.title || ''
    if (!career) { setBusy(false); setMessage('Choose a target role from the suggestions, or add a custom role to continue.'); return }
    const country = String(data.get('country') || 'IN').trim().toUpperCase()
    const currency = String(data.get('currency') || 'INR').trim().toUpperCase()
    const city = String(data.get('city') || '').trim()
    const state = String(data.get('state') || '').trim()
    const { error } = await supabase.from('orvex_profiles').upsert({
      user_id: auth.user.id, country_code: country === 'IN' && existingProfile?.country_code && existingProfile.country_code !== 'IN' ? existingProfile.country_code : country,
      currency_code: currency === 'INR' && existingProfile?.currency_code && existingProfile.currency_code !== 'INR' ? existingProfile.currency_code : currency,
      education_system: String(data.get('education_system') || '') === 'IN' && existingProfile?.education_system && existingProfile.education_system !== 'IN' ? existingProfile.education_system : String(data.get('education_system') || existingProfile?.education_system || 'IN'),
      education_level: String(data.get('education_level') || '') === 'undergraduate' && existingProfile?.education_level && existingProfile.education_level !== 'undergraduate' ? existingProfile.education_level : String(data.get('education_level') || existingProfile?.education_level || 'undergraduate'),
      institution: String(data.get('institution') || '').trim() || existingProfile?.institution || null,
      degree_program: degree[0]?.name || existingProfile?.degree_program || null,
      degree_id: degree[0]?.custom ? null : degree[0]?.id || existingProfile?.degree_id || null,
      branch_id: branch[0]?.custom ? null : branch[0]?.id || existingProfile?.branch_id || null,
      branch_other: branch[0]?.custom ? branch[0].name : existingProfile?.branch_other || null,
      study_year_id: studyYear[0]?.id || existingProfile?.study_year_id || null,
      experience_level: experience[0]?.id || existingProfile?.experience_level || null,
      preferred_industries: industries.length ? industries.map(item => item.name) : existingProfile?.preferred_industries || [],
      preferred_industry_ids: industries.length ? industries.filter(item => !item.custom).map(item => item.id) : existingProfile?.preferred_industry_ids || [],
      academic_year: String(data.get('academic_year') || '').trim() || existingProfile?.academic_year || null,
      career_interests: interests.length ? interests.map(item => item.name) : existingProfile?.career_interests || [],
      career_interest_ids: interests.length ? interests.filter(item => !item.custom).map(item => item.id) : existingProfile?.career_interest_ids || [],
      target_role_id: roles.length ? roles[0]?.custom ? null : roles[0]?.id : existingProfile?.target_role_id || null,
      learning_preferences: { notes: String(data.get('learning_preferences') || '').trim().slice(0, 500) || ((existingProfile?.learning_preferences as {notes?:string}|null)?.notes || '') },
      weekly_study_hours: Number(data.get('weekly_study_hours') || 5) === 5 && existingProfile?.weekly_study_hours && Number(existingProfile.weekly_study_hours) !== 5
        ? existingProfile.weekly_study_hours
        : Math.min(80, Math.max(1, Number(data.get('weekly_study_hours') || existingProfile?.weekly_study_hours || 5))),
      experience_summary: String(data.get('experience_summary') || '').trim().slice(0, 2000) || existingProfile?.experience_summary || null,
      location: { ...(city || (existingProfile?.location as Record<string, string>|null)?.city ? { city: city || (existingProfile?.location as Record<string, string>).city } : {}), ...(state || (existingProfile?.location as Record<string, string>|null)?.state ? { state: state || (existingProfile?.location as Record<string, string>).state } : {}), country_code: country },
      career_goals: roles.length ? [{ id: roles[0]?.custom ? null : roles[0]?.id, title: career, custom: Boolean(roles[0]?.custom), status: 'active' }] : priorGoals,
    })
    if (!error) {
      for (const skill of skills) {
        const skillCode = skill.id
        if (!skillCode) continue
        const { data: existing, error: lookupError } = await supabase.from('orvex_evidence').select('id').eq('skill_code', skillCode).limit(1)
        if (lookupError) { setBusy(false); setMessage('Your direction was saved, but some skills could not be checked for duplicates. Add them from Skills when ready.'); return }
        if (!existing?.length) {
          const { error: skillError } = await supabase.from('orvex_evidence').insert({ user_id: auth.user.id, skill_code: skillCode, skill_taxonomy_id: skill.custom ? null : skill.id, custom_unverified: Boolean(skill.custom), evidence_type: 'self_reported', description: skill.name, proficiency_level: 1 })
          if (skillError) { setBusy(false); setMessage('Your direction was saved, but a skill could not be added. You can add it later from Skills.'); return }
        }
      }
      const projectTitle = String(data.get('project_title') || '').trim()
      if (projectTitle) {
        const { data: existingProject, error: projectLookupError } = await supabase.from('orvex_projects').select('id').ilike('title', projectTitle).limit(1)
        if (projectLookupError) { setBusy(false); setMessage('Your direction was saved, but the project could not be checked for duplicates. Add it later from Projects.'); return }
        if (!existingProject?.length) {
          const { error: projectError } = await supabase.from('orvex_projects').insert({ user_id: auth.user.id, title: projectTitle, summary: String(data.get('project_summary') || '').trim().slice(0, 2000) || null, status: 'in_progress' })
          if (projectError) { setBusy(false); setMessage('Your direction was saved, but the project could not be added. You can add it later from Projects.'); return }
        }
      }
    }
    setBusy(false)
    setMessage(error ? `Your direction could not be saved: ${error.message}` : 'Your career profile is saved. Skills are marked self-reported; projects remain your own descriptions.')
  }
  return <Shell title="Your direction" subtitle="Start with what matters to you. You can change this at any time."><form className="onboarding" onSubmit={save}><fieldset><legend>Career direction</legend><TaxonomySelect kind="target_role" label="Target role" value={roles} onChange={value => setRoles(value.slice(-1))} placeholder="Search roles or add custom title" allowCustom max={1}/><TaxonomySelect kind="career_interest" label="Career interests" value={interests} onChange={setInterests} allowCustom help="Choose areas that interest you."/></fieldset><fieldset><legend>Education and location</legend><label>Country code <small>Two-letter ISO code</small><input name="country" defaultValue="IN" maxLength={2} pattern="[A-Za-z]{2}" autoCapitalize="characters" required/></label><label>Currency code <small>Three-letter ISO 4217 code</small><input name="currency" defaultValue="INR" maxLength={3} pattern="[A-Za-z]{3}" autoCapitalize="characters" required/></label><label>Education system<input name="education_system" defaultValue="IN" placeholder="For example, IN · UGC/AICTE" required/></label><label>Education level<select name="education_level" defaultValue="undergraduate"><option value="undergraduate">Undergraduate</option><option value="postgraduate">Postgraduate</option><option value="recent_graduate">Recent graduate</option><option value="doctoral">Doctoral</option><option value="other">Other</option></select></label><TaxonomySelect kind="degree" label="Degree or program" value={degree} onChange={value => setDegree(value.slice(-1))} allowCustom max={1}/><TaxonomySelect kind="branch" label="Branch / field of study" value={branch} onChange={value => setBranch(value.slice(-1))} allowCustom max={1}/><TaxonomySelect kind="study_year" label="Study year" value={studyYear} onChange={value => setStudyYear(value.slice(-1))} max={1}/><TaxonomySelect kind="experience_level" label="Experience level" value={experience} onChange={value => setExperience(value.slice(-1))} max={1}/><TaxonomySelect kind="industry" label="Preferred industries" value={industries} onChange={setIndustries} allowCustom/><label>University or institution<input name="institution" placeholder="University or college name"/></label><label>Academic year<input name="academic_year" placeholder="For example, 2026–27 or final year"/></label><label>City<input name="city" placeholder="Ranchi"/></label><label>State or region<input name="state" placeholder="Jharkhand"/></label></fieldset><fieldset><legend>Starting point</legend><TaxonomySelect kind="skill" label="Skills to record" value={skills} onChange={setSkills} allowCustom help="Choose a catalog match or add a custom skill. Custom entries remain unverified." max={30}/><label>Project you are working on, if any<input name="project_title" maxLength={180} placeholder="A real project you have started"/></label><label>Project summary<textarea name="project_summary" maxLength={2000} rows={3}/></label><label>Experience summary <small>Optional; describe your own experience</small><textarea name="experience_summary" maxLength={2000} rows={3}/></label><label>How you prefer to learn<input name="learning_preferences" maxLength={500} placeholder="Practice projects, reading, study groups…"/></label><label>Available study hours each week<input name="weekly_study_hours" type="number" min={1} max={80} defaultValue={5}/></label></fieldset><button className="button button-blue" disabled={busy}>{busy ? 'Saving…' : 'Save my direction'} <ArrowRight size={16}/></button>{message && <p role="status">{message}</p>}</form></Shell>
}

function Protected({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<boolean | null>(supabase ? null : false)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(Boolean(data.session)))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => setSession(Boolean(next)))
    return () => subscription.unsubscribe()
  }, [])
  if (session === null) return <main className="auth-gate" aria-live="polite"><span className="loading-dot"/>Loading your workspace…</main>
  if (!session) return <Navigate to="/login" replace />
  return children
}

function DecisionDuel() {
  const [strategyA, setStrategyA] = useState('Build one portfolio project')
  const [strategyB, setStrategyB] = useState('Complete a structured course')
  const [careerA, setCareerA] = useState('Software developer')
  const [careerB, setCareerB] = useState('Data analyst')
  const [careerOptions, setCareerOptions] = useState<{label: string; uri: string; description: string | null; source_url: string}[] | null>(null)
  const [careerBusy, setCareerBusy] = useState(false)
  const [careerError, setCareerError] = useState('')
  const [careerProfiles, setCareerProfiles] = useState<CareerProfile[] | null>(null)
  const [careerProfileStatus, setCareerProfileStatus] = useState('')
  const [studentEvidence, setStudentEvidence] = useState<{skill_code:string;description:string|null;evidence_type:string}[]>([])
  const [scenarioSkill, setScenarioSkill] = useState('')
  const [scenarioHours, setScenarioHours] = useState(5)
  const [scenarioProject, setScenarioProject] = useState(false)
  const [probability, setProbability] = useState<ProbabilityState | null>(null)
  const [horizon, setHorizon] = useState(12)
  const [apiStatus, setApiStatus] = useState('Checking validated offer data…')
  useEffect(() => {
    let active = true
    async function loadEvidence() {
      if (!supabase) return
      const { data, error } = await supabase.from('orvex_evidence').select('skill_code,description,evidence_type').limit(100)
      if (!error && active) setStudentEvidence(data ?? [])
    }
    void loadEvidence()
    return () => { active = false }
  }, [])
  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) { setApiStatus('Account service is unavailable; the chart remains in its safe empty state.'); return }
      const { data } = await supabase.auth.getSession()
      const token = data.session?.access_token
      if (!token) { setApiStatus('Sign in to check your personalized offer timeline.'); return }
      try {
        const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
        const response = await fetch(`${apiUrl}/api/v1/decision-duel/offer-timeline`, { headers: { Authorization: `Bearer ${token}` } })
        if (!response.ok) throw new Error('Offer data is temporarily unavailable.')
        const parsed = parseProbabilityResponse(await response.json())
        if (!parsed) throw new Error('The offer-data response did not meet its provenance requirements.')
        if (active) { setProbability(parsed); setApiStatus('Offer data checked against the current model status.') }
      } catch (error) {
        if (active) setApiStatus(error instanceof Error ? error.message : 'Offer data is temporarily unavailable.')
      }
    }
    void load()
    return () => { active = false }
  }, [])
  const state = getProbabilityState(probability)
  async function compareCareers(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setCareerBusy(true); setCareerError(''); setCareerOptions(null); setCareerProfiles(null); setCareerProfileStatus('')
    try {
      const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
      const [a, b] = await Promise.all([careerA, careerB].map(async (role) => {
        const response = await fetch(`${apiUrl}/api/v1/careers?query=${encodeURIComponent(role)}`)
        if (!response.ok) throw new Error('Career classification could not be reached.')
        const body = await response.json()
        return Array.isArray(body.items) ? body.items[0] : null
      }))
      if (!a || !b) {
        const missing = [!a ? careerA.trim() : '', !b ? careerB.trim() : ''].filter(Boolean).join(' and ')
        throw new Error(`ORVEX has no matching Indian career record for ${missing}. Try a broader role title or browse careers first.`)
      }
      setCareerOptions([a, b])
      const profiles = await Promise.all([a, b].map(async (role) => {
        const response = await fetch(`${apiUrl}/api/v1/careers/profile?uri=${encodeURIComponent(role.uri)}`)
        return response.ok ? await response.json() : null
      }))
      if (profiles.every(Boolean)) setCareerProfiles(profiles as NonNullable<typeof careerProfiles>)
      else setCareerProfileStatus('Role descriptions loaded, but source-linked skill records are unavailable for one or both roles.')
    } catch (cause) { setCareerError(cause instanceof Error ? cause.message : 'Career comparison is unavailable.') }
    finally { setCareerBusy(false) }
  }
  const nextScenario = scenarioSkill.trim()
    ? { text: `Plan a focused ${scenarioSkill.trim()} learning step within ${scenarioHours} hours per week.`, to: '/roadmap' }
    : scenarioProject ? { text: 'Choose a saved skill and create a project brief to make the scenario tangible.', to: '/projects' }
      : { text: 'Add a skill focus or project to compare a concrete preparation scenario.', to: '/skills' }
  return <Shell title="Decision Duel" subtitle="Compare career directions and preparation scenarios with transparent assumptions."><div className="duel-top"><div><p className="eyebrow">Career discovery · decision intelligence</p><h2>Two ways forward.<br/><em>Your evidence decides.</em></h2><p>Compare two roles from ORVEX’s India-first career catalog and compare preparation strategies. The API has no calibrated outcomes, so scenarios change your next action, never offer odds.</p></div><div className="scenario-controls"><label>Strategy A<input list="scenario-strategy-options" value={strategyA} onChange={(e)=>setStrategyA(e.target.value)} maxLength={100}/></label><label>Strategy B<input list="scenario-strategy-options" value={strategyB} onChange={(e)=>setStrategyB(e.target.value)} maxLength={100}/></label><datalist id="scenario-strategy-options"><option>Build one portfolio project</option><option>Complete a structured course</option><option>Practice role-specific assessments</option><option>Apply while continuing to learn</option></datalist></div></div><form className="career-duel" onSubmit={(event)=>void compareCareers(event)}><p className="eyebrow">Compare career vs career · ORVEX India career records</p><div><label>Career A<input value={careerA} onChange={(event)=>setCareerA(event.target.value)} required minLength={2}/></label><span>VS</span><label>Career B<input value={careerB} onChange={(event)=>setCareerB(event.target.value)} required minLength={2}/></label><button className="button button-blue" disabled={careerBusy}>{careerBusy ? 'Looking up roles…' : 'Compare source records'} <ArrowRight size={15}/></button></div>{careerError && <p className="form-error" role="alert">{careerError}</p>}{careerOptions && <div className="career-duel-results">{careerOptions.map((option, index) => <article key={option.uri}><p className="eyebrow">ORVEX · INDIA CAREER CATALOG</p><h3>{option.label}</h3><p>{option.description || 'The taxonomy record has no summary description.'}</p><a className="small-link" href={option.source_url} target="_blank" rel="noreferrer">Inspect source <ArrowRight size={13}/></a><small>Role-level responsibilities, entry expectations and local salary are not asserted by this comparison.</small>{careerProfiles?.[index] && <section className="india-qualification-references" aria-label={`${option.label} Indian qualification references`}><p className="eyebrow">INDIA · NCVET / NQR</p><p>Official qualification records and their listed pathways are references, not guaranteed hiring requirements or a universal career ladder.</p>{careerProfiles[index].india_qualification_sources.length ? <ul>{careerProfiles[index].india_qualification_sources.map((reference) => <li key={reference.record_id}><a href={reference.source_url} target="_blank" rel="noreferrer">{reference.title} · NSQF {reference.nsqf_level}</a><small>Pathway terms listed in this record: {reference.pathway_terms.join(' · ')}. Valid through {reference.valid_through}.</small></li>)}</ul> : <p>No matching NQR qualification is mapped in ORVEX yet. <a href="https://www.nqr.gov.in/qualifications-search" target="_blank" rel="noreferrer">Search the National Qualifications Register</a>.</p>}</section>}</article>)}</div>}</form>{careerProfileStatus && <p className="records-state" role="status">{careerProfileStatus}</p>}{careerProfiles && <section className="duel-skill-match"><header><p className="eyebrow">Career skill exploration · ORVEX {careerProfiles[0].taxonomy_version}</p><h2>Where your evidence meets each direction</h2><p>These are ORVEX-curated exploration topics, not verified entry requirements.</p></header><div className="duel-skill-columns">{careerProfiles.map((profile) => <article key={profile.uri}><h3>{profile.label}</h3>{profile.essential_skills.length ? <ul>{profile.essential_skills.map((skill) => { const matches = studentEvidence.filter((item) => (item.description || item.skill_code).trim().toLowerCase() === skill.label.trim().toLowerCase()); return <li key={skill.uri}><span>{skill.label}</span><small>{matches.length ? matches.map((item) => item.evidence_type.replaceAll('_', ' ')).join(' · ') : 'No exact saved skill label match'}</small></li> })}</ul> : <p>No skill exploration topics are mapped in this catalog record.</p>}<small><a href={profile.source_url} target="_blank" rel="noreferrer">Source record</a> · Evidence reads are private to your account.</small></article>)}</div></section>}<section className="duel-chart"><div className="duel-chart-head"><div><p className="eyebrow">Preparation scenarios · offer timeline</p><h2>Chance of having an offer <em>(by week)</em></h2></div><div className="chart-options"><label>Weeks<select aria-label="Offer probability timeline horizon" value={horizon} onChange={(e)=>setHorizon(Number(e.target.value))}><option value={6}>0–6</option><option value={12}>0–12</option><option value={18}>0–18</option></select></label><span className="status-chip">{state.kind === 'insufficient' ? 'INSUFFICIENT DATA' : state.kind === 'scenario' ? 'SCENARIO ESTIMATE' : 'CALIBRATED PREDICTION'}</span></div></div><ProbabilityChart data={probability} maxWeeks={horizon}/><p className="api-status" role="status">{apiStatus}</p><div className="duel-bottom"><div><b>Qualitative milestones</b><p>Profile → preparation evidence → applications → interview outcomes</p></div><div><b>What is missing</b><p>{state.kind === 'insufficient' ? state.missing.join(' ') : 'No missing validation requirements.'}</p></div><div><b>Prediction confidence</b><p>{state.kind === 'calibrated' ? state.confidence : 'Unavailable. Interview and assessment probabilities are separate measures and are not inferred from offer likelihood.'}</p></div></div></section><section className="skill-scenarios"><div><p className="eyebrow">Skill scenario exploration</p><h2>What changes if you prepare differently?</h2></div><div className="scenario-inputs"><label>Skill to focus on<input value={scenarioSkill} onChange={(event)=>setScenarioSkill(event.target.value)} placeholder="e.g. SQL"/></label><label>Study hours each week<input type="number" min={1} max={80} value={scenarioHours} onChange={(event)=>setScenarioHours(Number(event.target.value))}/></label><label><input type="checkbox" checked={scenarioProject} onChange={(event)=>setScenarioProject(event.target.checked)}/> Include a portfolio project</label></div><div className="scenario-next"><p className="eyebrow">Updated next action · no outcome multiplier</p><p>{nextScenario.text}</p><Link to={nextScenario.to} className="small-link">Open this workflow <ArrowRight size={14}/></Link></div><div className="scenario-pair"><article><span>STRATEGY A</span><h3>{strategyA}</h3><p>Current scenario: {scenarioSkill || 'no skill specified'} · {scenarioHours} hours/week · {scenarioProject ? 'project included' : 'no project added'}. This is a planning comparison only.</p><Link to="/projects" className="small-link">Add project evidence <ArrowRight size={14}/></Link></article><article><span>STRATEGY B</span><h3>{strategyB}</h3><p>Current scenario: {scenarioSkill || 'no skill specified'} · {scenarioHours} hours/week · {scenarioProject ? 'project included' : 'no project added'}. This is a planning comparison only.</p><Link to="/roadmap" className="small-link">Plan learning <ArrowRight size={14}/></Link></article></div></section></Shell>
}

function CareerDiscovery({ workspace = false }: { workspace?: boolean }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<{label: string; uri: string; description: string | null; source: string; source_url: string}[]>([])
  const [careerProfile, setCareerProfile] = useState<{label: string; uri: string; description: string | null; source_url: string; essential_skills: {uri:string;label:string;kind:string}[]; optional_skills: {uri:string;label:string;kind:string}[]; taxonomy_version:string; india_qualification_sources?:IndiaQualificationSource[]; education_routes?:string[]; adjacent_directions?:string[]; regulatory_note?:string|null; data_basis?:string; source_refs?:{id:string;title:string;publisher:string;url:string;supports:string}[]; reviewed_at?:string} | null>(null)
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState('')
  async function searchCareers(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (query.trim().length < 2) return
    setLoading(true); setSearched(true); setError('')
    try {
      const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
      const response = await fetch(`${apiUrl}/api/v1/careers?query=${encodeURIComponent(query.trim())}`)
      if (!response.ok) throw new Error('Career classification is unavailable right now.')
      const data = await response.json()
      setResults(Array.isArray(data.items) ? data.items : [])
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Career search could not be reached.') }
    finally { setLoading(false) }
  }
  async function openCareerProfile(uri: string) {
    setProfileBusy(true); setProfileError(''); setCareerProfile(null)
    try {
      const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
      const response = await fetch(`${apiUrl}/api/v1/careers/profile?uri=${encodeURIComponent(uri)}`)
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Occupation profile is unavailable.')
      setCareerProfile(data)
    } catch (cause) { setProfileError(cause instanceof Error ? cause.message : 'Occupation profile could not be reached.') }
    finally { setProfileBusy(false) }
  }
  return <div className="discovery-page">{!workspace && <header className="site-header"><Brand/><nav aria-label="Main navigation"><a href="#paths">Career paths</a><a href="#decision">Decision Duel</a></nav><div className="site-actions"><Link className="text-link" to="/login">Sign in</Link><Link className="button button-blue" to="/signup">Create your workspace <ArrowRight size={15}/></Link></div></header>}<main className="section-wrap"><section className="discover-intro"><p className="eyebrow">Career discovery · public exploration</p><h1>Explore directions<br/><em>before you choose.</em></h1><p>Search ORVEX’s India-first career catalog for role summaries, skill topics, example education routes and source links. ORVEX planning guidance stays distinct from official eligibility rules.</p></section><section id="paths" className="path-explorer"><div className="path-explorer-head"><h2>Search career paths</h2><span>ORVEX catalog · India first</span></div><form className="career-search" onSubmit={(event) => void searchCareers(event)}><label htmlFor="career-query">Role or occupation</label><div><input id="career-query" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. software developer" minLength={2} maxLength={100}/><button className="button button-blue" disabled={loading || query.trim().length < 2}>{loading ? 'Searching…' : 'Explore'} <ArrowRight size={15}/></button></div></form>{loading && <p className="records-state" aria-live="polite">Searching the ORVEX career catalog…</p>}{error && <p className="records-state error" role="alert">{error}</p>}{!loading && !error && searched && results.length === 0 && <p className="records-state">No ORVEX career records matched that search. Try a broader title or sector.</p>}{!loading && results.map((item, index) => <article className="explore-path" key={item.uri}><span>{String(index + 1).padStart(2, '0')}</span><div><h3>{item.label}</h3><p>{item.description || 'This catalog entry has no summary yet.'}</p><small>Source: {item.source} · <a href={item.source_url} target="_blank" rel="noreferrer">Open source record</a></small><button className="small-link" onClick={() => void openCareerProfile(item.uri)}>{profileBusy ? 'Opening profile…' : 'View career profile'} <ArrowRight size={13}/></button></div><Link to={workspace ? "/career-insight" : "/signup"} aria-label={`${workspace ? 'Compare' : 'Personalize'} ${item.label}`}><ArrowUpRight size={18}/></Link></article>)}{profileError && <p className="records-state error" role="alert">{profileError}</p>}{careerProfile && <article className="esco-profile"><div><p className="eyebrow">Career profile · ORVEX {careerProfile.taxonomy_version}</p><h3>{careerProfile.label}</h3><p>{careerProfile.description || 'The source does not provide a description in this response.'}</p><a href={careerProfile.source_url} target="_blank" rel="noreferrer">Open canonical occupation record</a></div><div className="esco-skills"><section><h4>Skills to explore · not requirements</h4>{careerProfile.essential_skills.length ? careerProfile.essential_skills.map((skill) => <span key={skill.uri}>{skill.label}</span>) : <p>No skill exploration topics are mapped in this catalog record.</p>}</section><section><h4>Indian qualification references</h4>{careerProfile.india_qualification_sources?.length ? <ul>{careerProfile.india_qualification_sources.map((item) => <li key={item.record_id}><a href={item.source_url} target="_blank" rel="noreferrer">{item.title} · NSQF {item.nsqf_level}</a><small>Recorded progression terms: {item.pathway_terms.join(" · ")}. Verify current validity with the source.</small></li>)}</ul> : <p>No role-matched NQR qualification links are mapped yet.</p>}</section></div>{careerProfile.education_routes?.length ? <section><h4>Example study routes · check current eligibility</h4><ul>{careerProfile.education_routes.map((route) => <li key={route}>{route}</li>)}</ul></section> : null}{careerProfile.adjacent_directions?.length ? <section><h4>Possible adjacent directions · exploratory</h4><ul>{careerProfile.adjacent_directions.map((role) => <li key={role}>{role.replaceAll('-', ' ')}</li>)}</ul></section> : null}{careerProfile.regulatory_note && <p role="note">{careerProfile.regulatory_note}</p>}{careerProfile.source_refs?.length ? <section><h4>Source trail · {careerProfile.reviewed_at || 'review date unavailable'}</h4><ul>{careerProfile.source_refs.map((source) => <li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a><small>{source.publisher} · {source.supports}</small></li>)}</ul><small>{careerProfile.data_basis}</small></section> : null}<small>Skill topics are ORVEX-curated starting points, not mandatory qualifications or guaranteed hiring requirements.</small></article>}<p className="career-personalize-note">A saved profile can compare these ORVEX-curated exploration topics with your self-reported, assessed and evidence-backed records.</p></section><section id="decision" className="public-decision"><div><p className="eyebrow">For your workspace</p><h2>Compare preparation<br/><em>with your own evidence.</em></h2><p>Decision Duel compares role taxonomies and skill-building scenarios. Offer probabilities appear only when validated data supports them.</p><Link to={workspace ? "/career-insight" : "/signup"} className="button button-blue">{workspace ? 'Open career insight' : 'Build your career twin'} <ArrowRight size={15}/></Link></div><div className="decision-note"><span>INDIA FIRST · GLOBALLY EXTENSIBLE</span><p>Explore careers before signup. Keep your personal workspace private to you.</p></div></section></main></div>
}

export default function App() {
  const privatePage = (page: React.ReactNode) => <Protected>{page}</Protected>
  return <AppErrorBoundary><Routes>
    <Route path="/" element={<Marketing/>}/>
    <Route path="/login" element={<Auth mode="login"/>}/>
    <Route path="/signup" element={<Auth mode="signup"/>}/>
    <Route path="/onboarding" element={<Protected><Onboarding/></Protected>}/>
    <Route path="/workspace" element={privatePage(<Cockpit/>)}/>
    <Route path="/discover" element={<CareerDiscovery/>}/>
    <Route path="/workspace/discover" element={privatePage(<Shell title="Career discovery" subtitle="Explore source-linked roles without leaving your workspace."><CareerDiscovery workspace/></Shell>)}/>
    <Route path="/career-insight" element={privatePage(<Shell title="Career insight" subtitle="Explore a role through your saved direction and evidence."><CareerInsight/></Shell>)}/>
    <Route path="/assessments" element={privatePage(<Shell title="Assessments" subtitle="Turn skill checks into transparent, persisted evidence."><Assessments/></Shell>)}/>
    <Route path="/decision-duel" element={privatePage(<DecisionDuel/>)}/>
    <Route path="/skills" element={privatePage(<RecordWorkspace kind="skills"/>)}/>
    <Route path="/roadmap" element={privatePage(<Shell title="Learning roadmap" subtitle="A saved sequence built around the direction and skill you choose."><Roadmap/></Shell>)}/>
    <Route path="/projects" element={privatePage(<Shell title="Projects" subtitle="Build work, record milestones and link demonstrated skills."><Projects/></Shell>)}/>
    <Route path="/opportunities" element={privatePage(<Shell title="Opportunities" subtitle="Verified roles, eligibility context and saved-skill overlap."><Opportunities/></Shell>)}/>
    <Route path="/outreach" element={privatePage(<Shell title="Outreach" subtitle="Prepare a source-linked email draft. Review it yourself before sending from Gmail."><Outreach/></Shell>)}/>
    <Route path="/notifications" element={privatePage(<Shell title="Notifications" subtitle="Dates drawn from your saved applications and source listings."><Notifications/></Shell>)}/>
    <Route path="/applications" element={privatePage(<ApplicationWorkspace/>)}/>
    <Route path="/resume" element={privatePage(<Shell title="Resume builder" subtitle="Create, review and approve source-linked role versions before export."><ResumeBuilder/></Shell>)}/>
    <Route path="/progress" element={privatePage(<Shell title="Career readiness" subtitle="See what your saved evidence supports—and what to build next."><Readiness/></Shell>)}/>
    <Route path="/assistant" element={privatePage(<Shell title="Career assistant" subtitle="A focused question, grounded in your saved evidence."><CareerAssistant/></Shell>)}/>
    <Route path="/settings" element={privatePage(<SettingsWorkspace/>)}/>
    <Route path="*" element={<Marketing/>}/>
  </Routes></AppErrorBoundary>
}
