import { describe, expect, it } from 'vitest'
import { getProbabilityState, parseProbabilityResponse } from './probability'

describe('offer probability integrity', () => {
  it('keeps the chart unavailable when no data is available', () => {
    expect(getProbabilityState(null)).toMatchObject({ kind: 'insufficient' })
  })

  it('rejects calibrated curves without validation metadata', () => {
    const result = getProbabilityState({ kind: 'calibrated', modelVersion: '', validatedAt: '', confidence: '', curves: [] })
    expect(result.kind).toBe('insufficient')
  })

  it('rejects scenario curves without dated sources', () => {
    const result = getProbabilityState({ kind: 'scenario', assumptions: [{ source: '', capturedAt: '' }], curves: [] })
    expect(result.kind).toBe('insufficient')
  })

  it('parses a sourced scenario payload without inventing values', () => {
    const result = parseProbabilityResponse({
      kind: 'scenario', assumptions: [{ source: 'Verified study', captured_at: '2026-11-01' }],
      curves: [
        { strategy: 'A', points: [{ week: 0, probability: 0.02 }, { week: 6, probability: 0.12 }] },
        { strategy: 'B', points: [{ week: 0, probability: 0.03 }, { week: 6, probability: 0.16 }] },
      ],
    })
    expect(result).toMatchObject({ kind: 'scenario', assumptions: [{ source: 'Verified study', capturedAt: '2026-11-01' }] })
  })

  it('rejects out-of-range response probabilities', () => {
    expect(parseProbabilityResponse({
      kind: 'scenario', assumptions: [{ source: 'Study', captured_at: '2026-11-01' }],
      curves: [
        { strategy: 'A', points: [{ week: 0, probability: -0.2 }, { week: 6, probability: 0.12 }] },
        { strategy: 'B', points: [{ week: 0, probability: 0.03 }, { week: 6, probability: 0.16 }] },
      ],
    })).toBeNull()
  })
})
