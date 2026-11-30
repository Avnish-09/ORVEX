import { useState } from 'react'
import { ArrowRight, Sparkles } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import TaxonomySelect, { type TaxonomyOption } from '../../components/TaxonomySelect'

type Explanation = {
  relevance: string
  existing_strengths: string[]
  skill_gaps_to_explore: string[]
  first_steps: string[]
  caveats: string[]
}

type ExplanationResponse = {
  explanation: Explanation
  usage: { provider: string; model: string; latency_ms: number; cached: boolean }
  disclaimer: string
}

export default function CareerInsight() {
  const [role, setRole] = useState<TaxonomyOption[]>([])
  const [consented, setConsented] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<ExplanationResponse | null>(null)

  async function explain(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !consented) return
    setBusy(true); setError(''); setResult(null)
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
      if (sessionError || !sessionData.session) throw new Error('Your session expired. Sign in again to continue.')
      const targetRole = role[0]?.id
      if (!targetRole) throw new Error('Choose a career from the ORVEX catalog first.')
      const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
      const response = await fetch(`${apiUrl}/api/v1/ai/career-explanation`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionData.session.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ consent_to_ai: true, target_role: targetRole }),
        signal: AbortSignal.timeout(25000),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body?.detail?.message || 'Career guidance is temporarily unavailable.')
      setResult(body as ExplanationResponse)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Career guidance could not be generated.')
    } finally { setBusy(false) }
  }

  return <section className="career-insight">
    <div className="career-insight-intro"><p className="eyebrow"><Sparkles size={14}/> Career discovery intelligence</p><h2>Why this direction?<br/><em>What should you build next?</em></h2><p>ORVEX will compare a role you choose against your saved career goal and the three evidence classes in your private Career Twin. A self-reported skill stays labelled as self-reported.</p></div>
    <form className="career-insight-form" onSubmit={explain}>
      <TaxonomySelect kind="target_role" label="Career you want to explore" value={role} onChange={setRole} placeholder="Search ORVEX's India-first role catalog" help="Guidance uses ORVEX's curated role summary and exploration topics; these are not hiring requirements." max={1}/>
      <label className="ai-consent"><input type="checkbox" checked={consented} onChange={(event) => { setConsented(event.target.checked); if (!event.target.checked) setResult(null) }} required/><span>I agree to send my saved career goal and skill labels to the configured free AI provider for this explanation. Provider data practices vary; Google AI Studio free-tier content may be used to improve Google products. Do not include sensitive details in skill names.</span></label>
      <button className="button button-blue" disabled={busy || !consented || role.length === 0}>{busy ? 'Considering your direction…' : 'Explain this career path'} <ArrowRight size={16}/></button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
    {busy && <div className="career-insight-result" aria-live="polite"><p className="eyebrow">Using your saved Career Twin</p><p>Looking at your saved direction and evidence categories…</p></div>}
    {result && <article className="career-insight-result" aria-live="polite"><div className="insight-result-head"><p className="eyebrow">A considered direction · {result.usage.provider} · {result.usage.model}</p><span>{result.usage.cached ? 'From your private recent result' : `${result.usage.latency_ms} ms`}</span></div><h3>Why it may fit</h3><p>{result.explanation.relevance}</p><div className="insight-columns"><section><h4>Evidence to build on</h4>{result.explanation.existing_strengths.length ? <ul>{result.explanation.existing_strengths.map((item) => <li key={item}>{item}</li>)}</ul> : <p>Not enough saved evidence to identify strengths.</p>}</section><section><h4>Questions to explore</h4>{result.explanation.skill_gaps_to_explore.length ? <ul>{result.explanation.skill_gaps_to_explore.map((item) => <li key={item}>{item}</li>)}</ul> : <p>No specific gap is supported by the available records.</p>}</section></div><section><h4>Possible first steps</h4><ol>{result.explanation.first_steps.map((item) => <li key={item}>{item}</li>)}</ol></section>{result.explanation.caveats.length > 0 && <p className="insight-caveat">Limits: {result.explanation.caveats.join(' ')}</p>}<small>{result.disclaimer}</small></article>}
  </section>
}
