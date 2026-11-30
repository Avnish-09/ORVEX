export type OutreachSource = {
  title: string
  organization: string | null
  sourceName: string
  sourceUrl: string
}

export function isValidEmailAddress(value: string): boolean {
  return /^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(value.trim()) && value.length <= 254
}

export function safeHttpUrl(value: string): string {
  try {
    const parsed = new URL(value)
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && !parsed.username && !parsed.password
      ? parsed.toString()
      : ''
  } catch { return '' }
}

export function buildOutreachDraft(source: OutreachSource) {
  const title = source.title.trim().slice(0, 150)
  const organization = source.organization?.trim().slice(0, 150) || 'the organization listed in the source'
  const sourceUrl = safeHttpUrl(source.sourceUrl)
  const sourceLine = sourceUrl ? `I found the listing through ${source.sourceName}: ${sourceUrl}` : `I found the listing through ${source.sourceName}.`
  return {
    subject: `Enquiry about ${title}`.slice(0, 180),
    body: [
      'Hello,',
      '',
      `I’m writing about the ${title} opportunity at ${organization}.`,
      sourceLine,
      '',
      '[Add one accurate sentence about a relevant project, skill, or area of interest.]',
      '',
      'Could you share the current application process and any eligibility details I should review?',
      '',
      'Thank you,',
      '[Your name]',
    ].join('\n'),
  }
}

export function gmailComposeUrl(recipient: string, subject: string, body: string): string {
  if (!isValidEmailAddress(recipient)) throw new Error('Enter a valid email address you know before opening Gmail.')
  const params = new URLSearchParams({ view: 'cm', fs: '1', to: recipient.trim(), su: subject, body })
  return `https://mail.google.com/mail/?${params.toString()}`
}
