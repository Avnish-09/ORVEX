import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, MapPin, Wifi } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { safeHttpUrl } from '../../lib/outreach'

type Opportunity = { id: string; title: string; organization: string | null; description: string | null; opportunity_type: string; country_code: string | null; currency_code: string | null; location: Record<string, unknown>; remote_accessible_countries: string[]; eligibility: Record<string, unknown>; required_skill_codes: string[]; compensation: Record<string, unknown> | null; source_name: string; source_url: string; verified_at: string; closes_at: string | null }
type Profile = { country_code: string; education_level: string | null; academic_year: string | null; location: Record<string, string> }
type Evidence = { skill_code: string; skill_taxonomy_id?: string | null; custom_unverified?: boolean; evidence_type: string }

const officialOpportunitySources = [
  { name: 'National Career Service', detail: 'Government and private jobs, internships and job fairs', href: 'https://ncs.gov.in/job-listing' },
  { name: 'AICTE National Internship Portal', detail: 'Internships from government bodies, institutions and employers', href: 'https://internship.aicte-india.org/' },
  { name: 'MoSPI Internship Portal', detail: 'Internships in official statistics and public data', href: 'https://internship.mospi.gov.in/' },
]

function listValue(value: unknown): string[] { return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [] }
function locationName(location: Record<string, unknown>): string { return [location.city, location.state, location.region, location.country].filter((item): item is string => typeof item === 'string').join(', ') }

export default function Opportunities() {
  const [items, setItems] = useState<Opportunity[]>([])
  const [profile, setProfile] = useState<Profile>({ country_code: 'IN', education_level: null, academic_year: null, location: {} })
  const [evidence, setEvidence] = useState<Evidence[]>([])
  const [country, setCountry] = useState('IN')
  const [type, setType] = useState('all')
  const [query, setQuery] = useState('')
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) throw new Error('Opportunity service is unavailable.')
      const [opportunities, student, skills] = await Promise.all([
        supabase.from('orvex_opportunities').select('*').not('verified_at', 'is', null).order('closes_at', { ascending: true, nullsFirst: false }).limit(100),
        supabase.from('orvex_profiles').select('country_code,education_level,academic_year,location').maybeSingle(),
        supabase.from('orvex_evidence').select('skill_code,skill_taxonomy_id,custom_unverified,evidence_type').limit(300),
      ])
      if ([opportunities, student, skills].some((result) => result.error)) throw new Error('Verified opportunities or profile evidence could not be loaded.')
      if (!active) return
      const savedProfile = student.data
      if (savedProfile) {
        const normalized = { country_code: savedProfile.country_code || 'IN', education_level: savedProfile.education_level, academic_year: savedProfile.academic_year, location: (savedProfile.location || {}) as Record<string, string> }
        setProfile(normalized); setCountry(normalized.country_code)
      }
      setEvidence((skills.data ?? []) as Evidence[])
      setItems((opportunities.data ?? []) as Opportunity[])
    }
    void load().catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Opportunity records are unavailable.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    const profileCountry = country.trim().toUpperCase()
    return items.map((item) => {
      const remoteCountries = item.remote_accessible_countries || []
      const remote = item.location?.remote === true || item.location?.work_mode === 'remote'
      const remoteAccessible = remote || remoteCountries.includes(profileCountry)
      const requiredCountries = listValue(item.eligibility?.country_codes)
      const requiredEducation = listValue(item.eligibility?.education_levels)
      const countryEligible = !requiredCountries.length || requiredCountries.includes(profileCountry)
      const educationKnown = Boolean(profile.education_level)
      const educationEligible = !requiredEducation.length || !educationKnown || requiredEducation.includes(profile.education_level || '')
      const required = item.required_skill_codes || []
      const owned = new Set(evidence.filter(entry => !entry.custom_unverified).map((entry) => (entry.skill_taxonomy_id || entry.skill_code).toLowerCase()))
      const related = required.filter((skill) => owned.has(skill.toLowerCase()))
      const locationMatches = item.country_code === profileCountry || remoteCountries.includes(profileCountry)
      const fitsSearch = !needle || `${item.title} ${item.organization || ''} ${item.description || ''} ${locationName(item.location)}`.toLocaleLowerCase().includes(needle)
      const fitsType = type === 'all' || item.opportunity_type === type
      const fitsRemote = !remoteOnly || remoteAccessible
      return { item, remote: remoteAccessible, related, required, countryEligible, educationKnown, educationEligible, eligible: countryEligible && educationEligible, locationMatches, fitsSearch, fitsType, fitsRemote }
    }).filter((row) => row.locationMatches && row.eligible && row.fitsSearch && row.fitsType && row.fitsRemote)
      .sort((a, b) => b.related.length - a.related.length)
  }, [items, profile.education_level, country, evidence, query, remoteOnly, type])

  async function save(opportunity: Opportunity) {
    if (!supabase) return
    setMessage(''); setError('')
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) { setError('Sign in again to save this opportunity.'); return }
    const { error: insertError } = await supabase.from('orvex_applications').insert({ user_id: auth.user.id, opportunity_id: opportunity.id, status: 'saved' })
    if (insertError?.code === '23505') setMessage('This opportunity is already in your application list.')
    else if (insertError) setError('Opportunity could not be saved. Try again.')
    else setMessage('Saved to your applications.')
  }

  const types = [...new Set(items.map((item) => item.opportunity_type))]
  return <section className="opportunity-intelligence"><div className="opportunity-lead"><p className="eyebrow">Opportunity intelligence · verified source records</p><h2>Find work that<br/><em>fits your direction.</em></h2><p>ORVEX filters by location and eligibility, then shows which saved skill records overlap. It does not infer a match percentage.</p></div>
    <div className="opportunity-filters"><label>Country code<input aria-label="Country code" maxLength={2} value={country} onChange={(event) => setCountry(event.target.value.toUpperCase())}/></label><label>Opportunity type<select value={type} onChange={(event) => setType(event.target.value)}><option value="all">All types</option>{types.map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}</select></label><label className="opportunity-search">Search<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Role, organization or place"/></label><label className="inline-check"><input type="checkbox" checked={remoteOnly} onChange={(event) => setRemoteOnly(event.target.checked)}/> Remote</label></div>
    {loading ? <p className="records-state" aria-live="polite">Checking verified opportunity sources…</p> : error ? <p className="records-state error" role="alert">{error}</p> : visible.length === 0 ? <div className="opportunity-empty"><b>{items.length ? 'No verified roles meet these filters.' : `No verified opportunities are available for ${country} yet.`}</b><p>{items.length ? 'Adjust the location, work mode or role filters. ORVEX does not broaden eligibility without source evidence.' : 'Listings appear only after a source and reuse terms are verified. Until then, explore the original portals directly.'}</p>{!items.length && country.trim().toUpperCase() === 'IN' && <nav className="opportunity-source-directory" aria-label="Official opportunity portals">{officialOpportunitySources.map((source) => <a key={source.name} href={source.href} target="_blank" rel="noreferrer"><span><b>{source.name}</b><small>{source.detail}</small></span><ArrowUpRight size={15}/></a>)}</nav>}{!items.length && country.trim().toUpperCase() !== 'IN' && <p>Country-specific official source links are not configured yet.</p>}<Link to="/applications" className="small-link">Review applications <ArrowRight size={14}/></Link></div> : <div className="opportunity-results">{visible.map(({ item, remote, related, required }) => { const sourceUrl = safeHttpUrl(item.source_url); return <article className="opportunity-row" key={item.id}><div className="opportunity-main"><div className="opportunity-meta"><span>{item.opportunity_type.replaceAll('_', ' ')}</span><span>{item.country_code || country}</span>{remote && <span><Wifi size={12}/> Remote accessible</span>}</div><h3>{item.title}</h3><b>{item.organization || 'Organization not provided'}</b><p>{item.description || 'This source has not provided a description.'}</p><div className="opportunity-location"><MapPin size={13}/>{locationName(item.location) || 'Location not specified'}{item.closes_at && <span>· Deadline {new Date(item.closes_at).toLocaleDateString('en-IN')}</span>}</div><div className="opportunity-match">{required.length ? <span>{related.length} of {required.length} required skills overlap your saved records: {related.length ? related.join(', ') : 'none recorded'}</span> : <span>Required skills not provided by source; skill fit is unknown.</span>}{!profile.education_level && listValue(item.eligibility?.education_levels).length > 0 && <span>Education eligibility not assessed because your education level is not recorded.</span>}</div><small className="opportunity-source">Verified {new Date(item.verified_at).toLocaleDateString('en-IN')} · {sourceUrl ? <a href={sourceUrl} target="_blank" rel="noreferrer">Source: {item.source_name} <ArrowUpRight size={12}/></a> : `Source: ${item.source_name} (link unavailable)`} · <Link to={`/outreach?opportunity=${encodeURIComponent(item.id)}`}>Draft an enquiry</Link></small></div><button className="small-link opportunity-save" onClick={() => void save(item)}><Bookmark size={14}/> Save</button></article>})}</div>}
    {error && visible.length > 0 && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
  </section>
}
