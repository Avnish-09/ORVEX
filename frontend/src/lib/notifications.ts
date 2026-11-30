export type EngineReminder = {
  id: string
  title: string
  due_at: string
  detail: string
  kind: 'assessment' | 'learning' | 'project'
  href: string
}

type AssessmentDeadline = { id: string; skill_code: string; due_at: string; completed_at: string | null }
type LearningDeadline = { id: string; title: string; due_at: string | null; status: string }
type ProjectDeadline = { id: string; title: string; status: string; milestones: { title: string; complete: boolean; due_at?: string | null }[] | null }

function dateValue(value: string): number {
  return Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value)
}

export function collectEngineReminders(
  input: { assessments: AssessmentDeadline[]; learning: LearningDeadline[]; projects: ProjectDeadline[] },
  now = Date.now(),
): EngineReminder[] {
  const from = now - 30 * 86400000
  const to = now + 30 * 86400000
  const dueSoon = (date: string | null | undefined) => {
    if (!date) return false
    const time = dateValue(date)
    return Number.isFinite(time) && time >= from && time <= to
  }
  const reminders: EngineReminder[] = []

  for (const item of input.assessments) {
    if (!item.completed_at && dueSoon(item.due_at)) reminders.push({
      id: `assessment-${item.id}`, title: `Assessment: ${item.skill_code.replaceAll('-', ' ')}`,
      due_at: item.due_at, detail: 'Your scheduled assessment target date.', kind: 'assessment', href: '/assessments',
    })
  }
  for (const item of input.learning) {
    if (item.status !== 'complete' && dueSoon(item.due_at)) reminders.push({
      id: `learning-${item.id}`, title: `Learning milestone: ${item.title}`,
      due_at: item.due_at!, detail: 'Your target date for this roadmap activity.', kind: 'learning', href: '/roadmap',
    })
  }
  for (const project of input.projects) {
    for (const [index, milestone] of (project.milestones ?? []).entries()) {
      if (!milestone.complete && dueSoon(milestone.due_at)) reminders.push({
        id: `project-${project.id}-${index}`, title: `Project milestone: ${project.title}`,
        due_at: milestone.due_at!, detail: milestone.title, kind: 'project', href: '/projects',
      })
    }
  }
  return reminders.sort((a, b) => dateValue(a.due_at) - dateValue(b.due_at))
}
