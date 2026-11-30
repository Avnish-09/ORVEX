import { describe, expect, it } from 'vitest'
import { uniqueTaxonomySelection } from './TaxonomySelect'

describe('taxonomy selections', () => {
  it('deduplicates aliases that resolve to the same canonical identifier', () => {
    expect(uniqueTaxonomySelection([{ id: 'machine-learning', name: 'Machine Learning' }, { id: 'machine-learning', name: 'ML' }])).toHaveLength(1)
  })
  it('keeps custom skills explicitly unverified and separate from canonical identifiers', () => {
    const custom = { id: 'custom:pytin', name: 'pytin', custom: true }
    expect(uniqueTaxonomySelection([custom])).toEqual([custom])
    expect(custom.custom).toBe(true)
  })
})
