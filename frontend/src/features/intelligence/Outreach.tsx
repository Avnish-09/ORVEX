import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Copy, Mail, Save } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { buildOutreachDraft, gmailComposeUrl, isValidEmailAddress, safeHttpUrl } from '../../lib/outreach'

type Opportunity = { id: string; title: string; organization: string | null; source_name: string; source_url: string; verified_at: string | null }
type Draft = { id: string; opportunity_id: string; recipient_name: string | null; recipient_email: string | null; subject: string; body: string; status: string; updated_at: string }

export default function Outreach() {
  const [params] = useSearchParams()
  const requestedOpportunity = params.get('opportunity') || ''
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [selected, setSelected] = useState('')
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [recipientName, setRecipientName] = useState('')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [editing, setEditing] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) throw new Error('Outreach storage is unavailable.')
      const [roles, savedDrafts] = await Promise.all([
        supabase.from('orvex_opportunities').select('id,title,organization,source_name,source_url,verified_at').not('verified_at', 'is', null).order('verified_at', { ascending: false }).limit(100),
        supabase.from('orvex_outreach_drafts').select('id,opportunity_id,recipient_name,recipient_email,subject,body,status,updated_at').order('updated_at', { ascending: false }).limit(100),
      ])
      if (roles.error || savedDrafts.error) throw new Error('Verified opportunities or saved drafts could not be loaded.')
      if (!active) return
      const list = (roles.data ?? []) as Opportunity[]
      setOpportunities(list)
      setDrafts((savedDrafts.data ?? []) as Draft[])
      const initial = list.some((item) => item.id === requestedOpportunity) ? requestedOpportunity : list[0]?.id || ''
      setSelected(initial)
      const initialOpportunity = list.find((item) => item.id === initial)
      if (initialOpportunity) {
        const generated = buildOutreachDraft({ title: initialOpportunity.title, organization: initialOpportunity.organization, sourceName: initialOpportunity.source_name, sourceUrl: initialOpportunity.source_url })
        setSubject(generated.subject); setBody(generated.body)
      }
    }
    void load().catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Outreach records could not be loaded.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [requestedOpportunity])

  const source = useMemo(() => opportunities.find((item) => item.id === selected) || null, [opportunities, selected])
  const selectedDraft = drafts.find((item) => item.id === editing) || null
  const savedContentMatches = Boolean(selectedDraft && selectedDraft.subject === subject && selectedDraft.body === body && selectedDraft.recipient_email === (recipientEmail.trim() || null) && selectedDraft.recipient_name === (recipientName.trim() || null))

  function chooseOpportunity(id: string) {
    setSelected(id); setEditing(''); setError(''); setMessage('')
    const item = opportunities.find((entry) => entry.id === id)
    if (!item) { setSubject(''); setBody(''); return }
    const generated = buildOutreachDraft({ title: item.title, organization: item.organization, sourceName: item.source_name, sourceUrl: item.source_url })
    setRecipientEmail(''); setRecipientName(''); setSubject(generated.subject); setBody(generated.body)
  }

  async function saveDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !source) return
    setBusy(true); setError(''); setMessage('')
    const { data: auth, error: authError } = await supabase.auth.getUser()
    if (authError || !auth.user) { setError('Sign in again to save this draft.'); setBusy(false); return }
    const payload = { user_id: auth.user.id, opportunity_id: source.id, recipient_name: recipientName.trim() || null, recipient_email: recipientEmail.trim() || null, subject: subject.trim(), body: body.trim(), status: 'draft' }
    const result = editing
      ? await supabase.from('orvex_outreach_drafts').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editing).select('id,opportunity_id,recipient_name,recipient_email,subject,body,status,updated_at').single()
      : await supabase.from('orvex_outreach_drafts').insert(payload).select('id,opportunity_id,recipient_name,recipient_email,subject,body,status,updated_at').single()
    if (result.error || !result.data) setError('The draft was not saved. Check the recipient address and try again.')
    else { const saved = result.data as Draft; setDrafts((current) => [saved, ...current.filter((item) => item.id !== saved.id)]); setEditing(saved.id); setMessage('Draft saved privately. Nothing has been sent.') }
    setBusy(false)
  }

  function openGmail() {
    if (!isValidEmailAddress(recipientEmail)) { setError('Add a valid recipient address that you know. ORVEX does not invent or verify contacts.'); return }
    if (!savedContentMatches) { setError('Save this version of the draft before opening Gmail.'); return }
    try { window.open(gmailComposeUrl(recipientEmail, subject, body), '_blank', 'noopener,noreferrer') }
    catch { setError('Gmail could not open this draft. Check the recipient address and try again.') }
  }

  async function copyDraft() {
    try { await navigator.clipboard.writeText(`${subject}\n\n${body}`); setMessage('Draft copied. It has not been sent.') }
    catch { setError('Clipboard access was unavailable. Select and copy the draft text manually.') }
  }

  function loadDraft(draft: Draft) {
    const sourceItem = opportunities.find((item) => item.id === draft.opportunity_id)
    if (!sourceItem) { setError('The verified source listing is no longer available.'); return }
    setEditing(draft.id); setSelected(draft.opportunity_id); setRecipientName(draft.recipient_name || '')
    setRecipientEmail(draft.recipient_email || ''); setSubject(draft.subject); setBody(draft.body); setError(''); setMessage('')
  }

  return <section className="outreach-page">
    <header className="outreach-lead"><p className="eyebrow"><Mail size={14}/> Outreach · source-linked drafts</p><h2>Start with a real listing.<br/><em>Write in your own voice.</em></h2><p>ORVEX can prepare an editable draft from a verified opportunity. You provide the recipient and personal details. The app does not send email or invent contacts.</p></header>
    {loading ? <p className="records-state" aria-live="polite">Loading verified listings and drafts…</p> : error && !opportunities.length ? <p className="records-state error" role="alert">{error}</p> : <div className="outreach-layout">
      <div className="outreach-editor"><form className="record-form" onSubmit={(event) => void saveDraft(event)}>
        <label>Verified opportunity<select value={selected} onChange={(event) => chooseOpportunity(event.target.value)} required><option value="">Choose a source listing</option>{opportunities.map((item) => <option value={item.id} key={item.id}>{item.title}{item.organization ? ` · ${item.organization}` : ''}</option>)}</select></label>
        {!opportunities.length && <p className="records-state">No verified opportunity source is connected yet. A real listing is required before ORVEX can create an outreach draft.</p>}
        <label>Recipient name, if known<input value={recipientName} onChange={(event) => setRecipientName(event.target.value)} maxLength={160} placeholder="Leave blank if not provided by your source"/></label>
        <label>Recipient email<input type="email" value={recipientEmail} onChange={(event) => setRecipientEmail(event.target.value)} maxLength={254} placeholder="Enter an address you know"/></label>
        <label>Subject<input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={180} required/></label>
        <label>Email draft<textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={6000} rows={12} required/></label>
        {source && <small className="outreach-source">Listing source: {safeHttpUrl(source.source_url) ? <a href={safeHttpUrl(source.source_url)} target="_blank" rel="noreferrer">{source.source_name} <ArrowUpRight size={12}/></a> : <span>URL unavailable</span>}</small>}
        <div className="outreach-actions"><button className="button button-blue" disabled={busy || !source}><Save size={15}/>{busy ? 'Saving…' : editing ? 'Save changes' : 'Save draft'}</button><button className="button button-quiet" type="button" onClick={() => void copyDraft()}><Copy size={15}/>Copy</button><button className="button button-quiet" type="button" onClick={openGmail}><Mail size={15}/>Open Gmail compose</button></div>
        <p className="outreach-consent">Opening Gmail creates a compose window after you save and enter a valid address you know. Review the recipient and full message there; ORVEX never sends it.</p>
        {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
      </form></div>
      <aside className="outreach-saved"><p className="eyebrow">Private drafts</p><h3>Saved outreach</h3>{drafts.length ? drafts.map((draft) => <button className={`outreach-draft ${draft.id === editing ? 'active' : ''}`} key={draft.id} onClick={() => loadDraft(draft)}><span>{draft.status.toUpperCase()} · {new Date(draft.updated_at).toLocaleDateString()}</span><b>{draft.subject}</b><small>{draft.recipient_email || 'Recipient not added'}</small></button>) : <p className="records-state">No outreach draft saved yet.</p>}{selectedDraft && <small>Draft state: {selectedDraft.status}. Gmail connection/API sending is not configured.</small>}</aside>
    </div>}
  </section>
}
