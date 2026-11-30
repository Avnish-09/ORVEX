import { useEffect, useState } from 'react'
import { Bell, CalendarClock, CircleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { collectEngineReminders, type EngineReminder } from '../../lib/notifications'

type Notice = { id: string; title: string; detail: string; date: string; kind: 'follow-up' | 'deadline' | EngineReminder['kind']; href: string }

function displayDate(value: string) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T00:00:00') : new Date(value)
  return date.toLocaleDateString('en-IN', { dateStyle: 'medium' })
}

export default function Notifications() {
  const [items, setItems] = useState<Notice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) throw new Error('Notifications are unavailable because account storage is not configured.')
      const [applicationsResult, assessmentResult, learningResult, projectResult] = await Promise.all([
        supabase.from('orvex_applications').select('id,opportunity_id,status,next_follow_up_at').order('next_follow_up_at', { ascending: true, nullsFirst: false }).limit(100),
        supabase.from('orvex_assessment_deadlines').select('id,skill_code,due_at,completed_at').order('due_at').limit(100),
        supabase.from('orvex_roadmap_items').select('id,title,due_at,status').order('due_at').limit(100),
        supabase.from('orvex_projects').select('id,title,status,milestones').limit(100),
      ])
      if (applicationsResult.error) throw new Error('Application reminders could not be loaded.')
      if (assessmentResult.error || learningResult.error || projectResult.error) throw new Error('Assessment, learning or project reminders could not be loaded.')
      const applications = (applicationsResult.data ?? []).filter((row) => !['rejected', 'withdrawn'].includes(row.status))
      const opportunityIds = [...new Set(applications.map((row) => row.opportunity_id))]
      const opportunityResult = opportunityIds.length
        ? await supabase.from('orvex_opportunities').select('id,title,closes_at').in('id', opportunityIds)
        : { data: [], error: null }
      if (opportunityResult.error) throw new Error('Opportunity deadlines could not be loaded.')
      const opportunityMap = new Map((opportunityResult.data ?? []).map((item) => [item.id, item]))
      const notices: Notice[] = []
      const now = Date.now()
      const cutoff = now + 30 * 86400000
      for (const application of applications) {
        const opportunity = opportunityMap.get(application.opportunity_id)
        const followUp = application.next_follow_up_at ? Date.parse(application.next_follow_up_at) : NaN
        if (Number.isFinite(followUp) && followUp >= now - 30 * 86400000 && followUp <= cutoff) notices.push({
          id: 'follow-up-' + application.id, title: 'Follow up: ' + (opportunity?.title || 'saved opportunity'),
          detail: followUp < now ? 'The follow-up date has passed.' : 'A follow-up date is coming up.',
          date: application.next_follow_up_at!, kind: 'follow-up', href: '/applications',
        })
        const deadline = opportunity?.closes_at ? Date.parse(opportunity.closes_at) : NaN
        if (opportunity && Number.isFinite(deadline) && deadline >= now && deadline <= cutoff) notices.push({
          id: 'deadline-' + application.id, title: 'Opportunity deadline: ' + opportunity.title,
          detail: 'The source listing closes within the next 30 days.', date: opportunity.closes_at!, kind: 'deadline', href: '/opportunities',
        })
      }
      const engineNotices = collectEngineReminders({
        assessments: assessmentResult.data ?? [],
        learning: learningResult.data ?? [],
        projects: projectResult.data ?? [],
      }, now).map((notice) => ({ ...notice, date: notice.due_at }))
      notices.push(...engineNotices)
      const dateTime = (value: string) => Date.parse(value.length === 10 ? value + 'T00:00:00Z' : value)
      notices.sort((a, b) => dateTime(a.date) - dateTime(b.date))
      if (active) setItems(notices)
    }
    void load().catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Notifications could not be loaded.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return <section className="notifications-page"><header className="notifications-lead"><p className="eyebrow"><Bell size={14}/> Career workspace reminders</p><h2>Only dates from<br/><em>your saved records.</em></h2><p>Application and listing reminders use saved follow-up dates and source deadlines. Assessment, learning and project targets use dates you set yourself. ORVEX does not invent deadlines or send external notifications.</p></header>
    {loading ? <p className="records-state" aria-live="polite">Checking saved milestones and application dates…</p> : error ? <p className="records-state error" role="alert">{error}</p> : items.length ? <ol className="notification-list">{items.map((item) => <li key={item.id}><span className={'notification-icon ' + item.kind} aria-hidden="true">{item.kind === 'deadline' ? <CircleAlert size={17}/> : <CalendarClock size={17}/>}</span><div><p className="eyebrow">{item.kind === 'deadline' ? 'SOURCE DEADLINE' : item.kind === 'follow-up' ? 'YOUR FOLLOW-UP' : item.kind.toUpperCase() + ' TARGET'}</p><h3>{item.title}</h3><p>{item.detail}</p><time dateTime={item.date}>{displayDate(item.date)}</time></div><Link to={item.href} className="small-link">Open workflow</Link></li>)}</ol> : <div className="notification-empty"><b>No upcoming dates.</b><p>Set an assessment target date, learning activity date, project milestone date or application follow-up to see it here. Verified opportunity deadlines appear when the opportunity source provides them.</p><Link to="/assessments" className="small-link">Set a target date</Link></div>}
  </section>
}
