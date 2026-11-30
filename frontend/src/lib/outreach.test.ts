import { describe, expect, it } from 'vitest'
import { buildOutreachDraft, gmailComposeUrl, isValidEmailAddress, safeHttpUrl } from './outreach'

describe('outreach draft safety', () => {
  it('grounds the draft in the source and leaves personal claims for the student', () => {
    const draft = buildOutreachDraft({
      title: 'Research Intern', organization: 'Example Institute', sourceName: 'Official listing',
      sourceUrl: 'https://example.org/jobs/123',
    })

    expect(draft.body).toContain('https://example.org/jobs/123')
    expect(draft.body).toContain('[Add one accurate sentence')
    expect(draft.body).toContain('[Your name]')
    expect(draft.body).not.toMatch(/@example\.com/i)
  })

  it('does not put unsafe source URLs into the message body', () => {
    const draft = buildOutreachDraft({ title: 'Intern', organization: null, sourceName: 'Source', sourceUrl: 'javascript:alert(1)' })
    expect(draft.body).not.toContain('javascript:')
  })

  it('accepts only valid user-provided email addresses and safe web links', () => {
    expect(isValidEmailAddress('student@example.org')).toBe(true)
    expect(isValidEmailAddress('hello@')).toBe(false)
    expect(safeHttpUrl('javascript:alert(1)')).toBe('')
    expect(safeHttpUrl('https://user:pass@example.org')).toBe('')
  })

  it('opens an unsent Gmail compose URL with encoded draft content', () => {
    const url = gmailComposeUrl('recruiter@example.org', 'Role enquiry', 'Please review before sending.')
    expect(url).toContain('mail.google.com/mail/')
    const query = new URL(url).searchParams
    expect(query.get('su')).toBe('Role enquiry')
    expect(query.get('body')).toBe('Please review before sending.')
    expect(query.get('to')).toBe('recruiter@example.org')
  })

  it('refuses to open Gmail with an invalid recipient', () => {
    expect(() => gmailComposeUrl('not-an-email', 'Role', 'Body')).toThrow('valid email address')
  })
})
