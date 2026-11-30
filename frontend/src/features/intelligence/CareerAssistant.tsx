import { useState } from 'react'
import { ArrowRight, Sparkles } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import TaxonomySelect, { type TaxonomyOption } from '../../components/TaxonomySelect'

const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
type Explanation = { relevance: string; existing_strengths: string[]; skill_gaps_to_explore: string[]; first_steps: string[]; caveats: string[]; context_used?: string[] }

export default function CareerAssistant() {
  const [role, setRole] = useState<TaxonomyOption[]>([])
  const [provider, setProvider] = useState<'auto' | 'gemini' | 'openrouter' | 'groq'>('auto')
  const [consent, setConsent] = useState(false)
  const [result, setResult] = useState<Explanation | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  async function ask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(''); setResult(null)
    try {
      const session = await supabase?.auth.getSession()
      if (!session?.data.session || session.error) throw new Error('Sign in again to continue.')
      const response = await fetch(`${apiUrl}/api/v1/ai/career-explanation`, {
        method: 'POST', headers: { Authorization: `Bearer ${session.data.session.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ consent_to_ai: true, target_role: role[0]?.id, provider }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.detail?.message || body.detail || 'Career guidance is temporarily unavailable.')
      setResult(body.explanation)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Career guidance could not be generated.') }
    finally { setLoading(false) }
  }
  return <section className="career-assistant"><header><p className="eyebrow"><Sparkles size={14}/> Career assistant · consent-gated AI</p><h2>Ask about a direction.<br/><em>Ground the answer in your record.</em></h2><p>With your consent, ORVEX sends the role and a bounded summary of your goals and interests, learning preferences and weekly availability, skill evidence, assessments, learning, projects, resume status and application stages. It does not send experience text, contact details, resume contents or retain a chat transcript.</p></header><form className="assistant-form" onSubmit={(event) => void ask(event)}><TaxonomySelect kind="target_role" label="Role or career direction" value={role} onChange={setRole} placeholder="Search ORVEX career roles" help="Role guidance is grounded in the India-first ORVEX catalog." max={1}/><label>AI provider<select value={provider} onChange={(event) => setProvider(event.target.value as typeof provider)}><option value="auto">Automatic · free eligible providers</option><option value="gemini">Gemini · selected only</option><option value="openrouter">OpenRouter · selected only</option><option value="groq">Groq · selected only, requires zero-cost account confirmation</option></select><small>A manual choice never falls back to another provider. Automatic routing uses configured models on the zero-cost allowlist.</small></label><label className="assistant-consent"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)}/> I agree to send this role and the bounded summaries described above to the selected AI provider for this response.</label><button className="button button-blue" disabled={loading || !consent || role.length === 0}>{loading ? 'Preparing guidance…' : 'Generate career guidance'} <ArrowRight size={15}/></button></form>{error && <p className="form-error" role="alert">{error}</p>}{result && <article className="assistant-result" aria-live="polite"><p className="eyebrow">Exploratory guidance · not a hiring prediction</p><h3>How this direction relates to your record</h3><p>{result.relevance}</p>{result.context_used?.length ? <p className="assistant-context-used"><b>Based on your saved records:</b> {result.context_used.join(", ")}</p> : <p className="assistant-context-used">No saved career records were available to ground this response.</p>}<div className="assistant-columns"><section><h4>Evidence already recorded</h4>{result.existing_strengths.length ? <ul>{result.existing_strengths.map((item) => <li key={item}>{item}</li>)}</ul> : <p>No specific strength was identified in the limited evidence provided.</p>}</section><section><h4>Gaps to explore</h4>{result.skill_gaps_to_explore.length ? <ul>{result.skill_gaps_to_explore.map((item) => <li key={item}>{item}</li>)}</ul> : <p>No gap was identified. Review source requirements before acting.</p>}</section></div><h4>Possible first steps</h4><ol>{result.first_steps.map((item) => <li key={item}>{item}</li>)}</ol>{result.caveats.length > 0 && <p className="assistant-caveat">{result.caveats.join(' ')}</p>}</article>}</section>
}
