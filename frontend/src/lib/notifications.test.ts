import { describe, expect, it } from 'vitest'
import { collectEngineReminders } from './notifications'

const now = Date.parse('2026-11-30T12:00:00Z')

describe('collectEngineReminders', () => {
  it('includes only pending assessment, learning and project dates within the 30 day window', () => {
    const reminders = collectEngineReminders({
      assessments: [
        { id: 'a1', skill_code: 'python-fundamentals', due_at: '2026-12-02', completed_at: null },
        { id: 'a2', skill_code: 'sql-fundamentals', due_at: '2026-12-02', completed_at: '2026-11-29T00:00:00Z' },
      ],
      learning: [
        { id: 'l1', title: 'Practice SQL', due_at: '2026-11-29', status: 'in_progress' },
        { id: 'l2', title: 'Read docs', due_at: '2026-12-01', status: 'complete' },
      ],
      projects: [{ id: 'p1', title: 'Portfolio', status: 'in_progress', milestones: [
        { title: 'Publish a demo', complete: false, due_at: '2026-12-03' },
        { title: 'Old item', complete: false, due_at: '2026-10-20' },
        { title: 'Done item', complete: true, due_at: '2026-12-01' },
      ] }],
    }, now)

    expect(reminders.map((item) => item.kind)).toEqual(['learning', 'assessment', 'project'])
    expect(reminders.map((item) => item.href)).toEqual(['/roadmap', '/assessments', '/projects'])
  })

  it('returns no records when dates are missing or beyond the window', () => {
    expect(collectEngineReminders({
      assessments: [{ id: 'a', skill_code: 'python-fundamentals', due_at: '2027-02-01', completed_at: null }],
      learning: [{ id: 'l', title: 'Task', due_at: null, status: 'planned' }],
      projects: [{ id: 'p', title: 'Build', status: 'planned', milestones: [{ title: 'Ship', complete: false }] }],
    }, now)).toEqual([])
  })
})
