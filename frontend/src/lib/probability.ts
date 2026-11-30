export type ProbabilityState =
  | { kind: 'calibrated'; modelVersion: string; validatedAt: string; confidence: string; curves: { strategy: string; points: { week: number; probability: number }[] }[] }
  | { kind: 'scenario'; assumptions: { source: string; capturedAt: string }[]; curves: { strategy: string; points: { week: number; probability: number }[] }[] }
  | { kind: 'insufficient'; missing: string[] }

/** Only render numeric probability when provenance and curve data are present. */
export function getProbabilityState(input: ProbabilityState | null): ProbabilityState {
  if (!input) return { kind: 'insufficient', missing: ['A verified profile, application history, and validated outcome data.'] }
  if (input.kind === 'calibrated' && (!input.modelVersion || !input.validatedAt || !input.confidence || !validCurves(input.curves))) {
    return { kind: 'insufficient', missing: ['Model validation metadata and both strategy curves.'] }
  }
  if (input.kind === 'scenario' && (!input.assumptions.length || input.assumptions.some((a) => !a.source || !a.capturedAt) || !validCurves(input.curves))) {
    return { kind: 'insufficient', missing: ['Sourced, dated assumptions and both strategy estimates.'] }
  }
  return input
}

function validCurves(curves: { strategy: string; points: { week: number; probability: number }[] }[]): boolean {
  if (curves.length !== 2) return false
  return new Set(curves.map((curve) => curve.strategy)).size === 2 && curves.every((curve) =>
    curve.points.length >= 2 && curve.points.every((point) => Number.isInteger(point.week) && point.week >= 0 && point.week <= 52 && Number.isFinite(point.probability) && point.probability >= 0 && point.probability <= 1) &&
    curve.points.every((point, index) => index === 0 || (point.week > curve.points[index - 1].week && point.probability >= curve.points[index - 1].probability)),
  )
}

/** Adapt a validated FastAPI payload without manufacturing missing curves. */
export function parseProbabilityResponse(value: unknown): ProbabilityState | null {
  if (!value || typeof value !== 'object') return null
  const result = value as Record<string, unknown>
  if (result.kind === 'insufficient' && Array.isArray(result.missing) && result.missing.every((item) => typeof item === 'string')) {
    return { kind: 'insufficient', missing: result.missing as string[] }
  }
  if (!Array.isArray(result.curves)) return null
  const curves = result.curves.map((item) => {
    if (!item || typeof item !== 'object') return null
    const curve = item as Record<string, unknown>
    if (typeof curve.strategy !== 'string' || !Array.isArray(curve.points)) return null
    const points = curve.points.map((point) => {
      if (!point || typeof point !== 'object') return null
      const value = point as Record<string, unknown>
      return Number.isInteger(value.week) && typeof value.probability === 'number' && value.probability >= 0 && value.probability <= 1
        ? { week: value.week as number, probability: value.probability }
        : null
    })
    return points.some((point) => point === null) ? null : { strategy: curve.strategy, points: points as { week: number; probability: number }[] }
  })
  if (curves.some((curve) => curve === null)) return null
  const safeCurves = curves as NonNullable<(typeof curves)[number]>[]
  if (result.kind === 'calibrated' && typeof result.model_version === 'string' && typeof result.validated_at === 'string' && typeof result.confidence === 'string') {
    return { kind: 'calibrated', modelVersion: result.model_version, validatedAt: result.validated_at, confidence: result.confidence, curves: safeCurves }
  }
  if (result.kind === 'scenario' && Array.isArray(result.assumptions)) {
    const assumptions = result.assumptions.map((item) => {
      if (!item || typeof item !== 'object') return null
      const assumption = item as Record<string, unknown>
      return typeof assumption.source === 'string' && typeof assumption.captured_at === 'string'
        ? { source: assumption.source, capturedAt: assumption.captured_at }
        : null
    })
    if (assumptions.some((item) => item === null)) return null
    return { kind: 'scenario', assumptions: assumptions as { source: string; capturedAt: string }[], curves: safeCurves }
  }
  return null
}
