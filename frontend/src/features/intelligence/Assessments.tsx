import { useEffect, useState } from 'react'
import { ArrowRight, BadgeCheck, RotateCcw } from 'lucide-react'
import { supabase } from '../../lib/supabase'

type CatalogItem = { skill_code: string; title: string; question_count: number; version: string }
type Assessment = { skill_code: string; title: string; version: string; verification_policy: string; questions: { id: string; prompt: string; choices: { value: string; label: string }[] }[] }
type HistoryRecord = { id: string; skill_code: string; score_percent: number; correct_answers: number; passed: boolean; created_at: string }
type AssessmentDeadline = { id: string; skill_code: string; due_at: string; completed_at: string | null }
const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')

export default function Assessments() {
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [history, setHistory] = useState<HistoryRecord[]>([])
  const [deadlines, setDeadlines] = useState<AssessmentDeadline[]>([])
  const [deadlineInputs, setDeadlineInputs] = useState<Record<string, string>>({})
  const [skill, setSkill] = useState('')
  const [assessment, setAssessment] = useState<Assessment | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [result, setResult] = useState<{ score_percent: number; correct_answers: number; question_count: number; passed: boolean; verification_policy: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function getToken() {
    const session = await supabase?.auth.getSession()
    if (!session?.data.session || session.error) throw new Error('Sign in again to continue.')
    return session.data.session.access_token
  }
  async function loadHistory(token: string) {
    const response = await fetch(`${apiUrl}/api/v1/assessments/history`, { headers: { Authorization: `Bearer ${token}` } })
    if (!response.ok) throw new Error('Assessment history could not be loaded.')
    const data = await response.json()
    setHistory(Array.isArray(data.items) ? data.items : [])
  }
  async function loadDeadlines() {
    if (!supabase) throw new Error('Assessment deadline storage is unavailable.')
    const { data, error: deadlineError } = await supabase.from('orvex_assessment_deadlines').select('id,skill_code,due_at,completed_at').order('due_at')
    if (deadlineError) throw new Error('Assessment target dates could not be loaded.')
    const rows = (data ?? []) as AssessmentDeadline[]
    setDeadlines(rows)
    setDeadlineInputs(Object.fromEntries(rows.map((item) => [item.skill_code, item.due_at])))
  }
  useEffect(() => {
    let active = true
    async function load() {
      try {
        const response = await fetch(`${apiUrl}/api/v1/assessments/catalog`)
        if (!response.ok) throw new Error('Assessment catalog is unavailable.')
        const data = await response.json()
        if (!active) return
        setCatalog(Array.isArray(data.items) ? data.items : [])
        const token = await getToken()
        await Promise.all([loadHistory(token), loadDeadlines()])
      } catch (cause) { if (active) setError(cause instanceof Error ? cause.message : 'Assessments are unavailable.') }
      finally { if (active) setLoading(false) }
    }
    void load()
    return () => { active = false }
  }, [])

  async function saveDeadline(skillCode: string) {
    if (!supabase) return
    setBusy(true); setError('')
    try {
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) throw new Error('Sign in again to update assessment dates.')
      const dueAt = deadlineInputs[skillCode]
      const result = dueAt
        ? await supabase.from('orvex_assessment_deadlines').upsert({ user_id: auth.user.id, skill_code: skillCode, due_at: dueAt, completed_at: null, updated_at: new Date().toISOString() }, { onConflict: 'user_id,skill_code' })
        : await supabase.from('orvex_assessment_deadlines').delete().eq('skill_code', skillCode)
      if (result.error) throw new Error('Assessment target date could not be saved.')
      await loadDeadlines()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Assessment target date could not be saved.') }
    finally { setBusy(false) }
  }

  async function begin(nextSkill: string) {
    setBusy(true); setError(''); setResult(null); setAnswers({}); setAssessment(null)
    try {
      const token = await getToken()
      const response = await fetch(`${apiUrl}/api/v1/assessments/${encodeURIComponent(nextSkill)}/questions`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Assessment could not be started.')
      setSkill(nextSkill); setAssessment(data)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Assessment could not be started.') }
    finally { setBusy(false) }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!assessment || Object.keys(answers).length !== assessment.questions.length) return
    setBusy(true); setError('')
    try {
      const token = await getToken()
      const response = await fetch(`${apiUrl}/api/v1/assessments/${encodeURIComponent(skill)}/submit`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Submission could not be saved.')
      setResult(data.result)
      setAssessment(null)
      if (supabase) await supabase.from('orvex_assessment_deadlines').update({ completed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('skill_code', skill).is('completed_at', null)
      await Promise.all([loadHistory(token), loadDeadlines()])
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Assessment submission failed.') }
    finally { setBusy(false) }
  }

  return <section className="assessment-center">
    <div className="assessment-intro"><p className="eyebrow">Skill intelligence · assessment lab</p><h2>Show what you know.<br/><em>Keep the evidence clear.</em></h2><p>These short checks grade deterministically. A pass records foundational assessment evidence; it does not claim advanced mastery.</p></div>
    {loading ? <p className="records-state" aria-live="polite">Loading available assessments…</p> : error && !assessment && !result ? <p className="records-state error" role="alert">{error}</p> : null}
    {!loading && !assessment && !result && <div className="assessment-catalog"><p className="eyebrow">Choose a check</p>{catalog.length ? catalog.map((item) => <div className="assessment-option-wrap" key={item.skill_code}><button className="assessment-option" disabled={busy} onClick={() => void begin(item.skill_code)}><span><b>{item.title}</b><small>{item.question_count} questions · {item.version}</small></span><ArrowRight size={17}/></button><div className="assessment-target-date"><label>My target date<input type="date" min={new Date().toLocaleDateString('en-CA')} value={deadlineInputs[item.skill_code] || ''} onChange={(event) => setDeadlineInputs((current) => ({ ...current, [item.skill_code]: event.target.value }))}/></label><button className="small-link" disabled={busy} onClick={() => void saveDeadline(item.skill_code)}>{deadlines.some((deadline) => deadline.skill_code === item.skill_code && !deadline.completed_at) ? 'Update reminder' : 'Save reminder'}</button></div></div>) : <p className="records-state">No assessment is available yet.</p>}</div>}
    {assessment && <form className="assessment-form" onSubmit={(event) => void submit(event)}><div className="block-heading"><div><p className="eyebrow">Foundational check</p><h3>{assessment.title}</h3></div><span>{assessment.questions.length} items</span></div>{assessment.questions.map((question, index) => <fieldset className="assessment-question" key={question.id}><legend><span>{String(index + 1).padStart(2, '0')}</span>{question.prompt}</legend>{question.choices.map((choice) => <label key={choice.value}><input type="radio" name={question.id} value={choice.value} checked={answers[question.id] === choice.value} onChange={() => setAnswers((current) => ({ ...current, [question.id]: choice.value }))}/>{choice.label}</label>)}</fieldset>)}<p className="assessment-policy">{assessment.verification_policy}</p>{error && <p className="form-error" role="alert">{error}</p>}<div className="assessment-actions"><button type="button" className="button button-quiet" onClick={() => setAssessment(null)}>Cancel</button><button className="button button-blue" disabled={busy || Object.keys(answers).length !== assessment.questions.length}>{busy ? 'Saving result…' : 'Submit assessment'} <ArrowRight size={15}/></button></div></form>}
    {result && <article className="assessment-result" role="status"><span className="assessment-result-mark">{result.passed ? <BadgeCheck/> : <RotateCcw/>}</span><div><p className="eyebrow">Assessment recorded · {result.correct_answers}/{result.question_count} correct</p><h3>{result.passed ? 'Foundational evidence added.' : 'Keep practicing, then try again.'}</h3><p>{result.passed ? result.verification_policy : 'This result is saved in your history; it did not award assessment-verified evidence.'}</p><button className="small-link" onClick={() => setResult(null)}>Choose another assessment <ArrowRight size={14}/></button></div></article>}
    {history.length > 0 && <section className="assessment-history"><div className="block-heading"><div><p className="eyebrow">Your record</p><h3>Assessment history</h3></div></div>{history.map((record) => <div className="assessment-history-row" key={record.id}><b>{record.skill_code.replaceAll('-', ' ')}</b><span>{record.correct_answers}/3 · {record.score_percent}%</span><small>{record.passed ? 'Passed · foundational evidence' : 'Practice again'}</small><time dateTime={record.created_at}>{new Date(record.created_at).toLocaleDateString('en-IN')}</time></div>)}</section>}
  </section>
}
