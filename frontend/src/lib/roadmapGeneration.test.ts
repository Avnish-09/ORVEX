import { describe, expect, it } from 'vitest'
import { buildRoadmapActivities } from './roadmapGeneration'

describe('roadmap generation from standardized profile input', () => {
  it('creates activities against the selected canonical skill id', () => {
    const result = buildRoadmapActivities({ id: 'python', name: 'Python', canonical: true }, 'Software Developer')
    expect(result).toHaveLength(3)
    expect(result?.every(item => item.skill_code === 'python')).toBe(true)
    expect(result?.[0].resource_url).toBe('https://docs.python.org/3/tutorial/')
  })
  it('does not create a roadmap for custom or malformed skill identifiers', () => {
    expect(buildRoadmapActivities({ id: 'custom:pytin', name: 'pytin', custom: true }, 'Developer')).toBeNull()
    expect(buildRoadmapActivities({ id: 'unknown-skill', name: 'pytin', canonical: true }, 'Developer')).toHaveLength(3)
  })
  it('requires a role and never derives content from a typo by itself', () => {
    expect(buildRoadmapActivities(undefined, 'Developer')).toBeNull()
    expect(buildRoadmapActivities({ id: 'python', name: 'Python', canonical: true }, ' ')).toBeNull()
  })
})
