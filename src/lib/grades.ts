import type { GradeBand, Subject } from './types'

export const DEFAULT_SCALE: GradeBand[] = [
  { label: 'O', min: 90, points: 10 },
  { label: 'A+', min: 80, points: 9 },
  { label: 'A', min: 70, points: 8 },
  { label: 'B+', min: 60, points: 7 },
  { label: 'B', min: 50, points: 6 },
  { label: 'C', min: 45, points: 5 },
  { label: 'P', min: 40, points: 4 },
]

export type BandState = 'secured' | 'possible' | 'out'

export interface BandOutlook {
  band: GradeBand
  state: BandState
  /** Marks needed in the final exam (only when `possible`). */
  need: number
}

export interface GradeOutlook {
  totalMax: number
  secured: number
  gradedMax: number
  pendingMax: number
  /** Your hit-rate so far on graded work, 0–1. */
  rate: number
  /** What we assume you'll score on assessments not graded yet. */
  expectedPending: number
  /** Marks you need in the final just to pass it on its own. */
  finalFloor: number
  rows: BandOutlook[]
  /** Best grade you can still reach with a perfect final. */
  ceiling: GradeBand | null
}

export function gradeOutlook(subject: Subject, scale: GradeBand[], minFinalPct: number): GradeOutlook {
  const graded = subject.assessments.filter((a) => a.scored !== null)
  const pending = subject.assessments.filter((a) => a.scored === null)
  const gradedMax = sum(graded.map((a) => a.max))
  const pendingMax = sum(pending.map((a) => a.max))
  const secured = sum(graded.map((a) => a.scored as number))
  const totalMax = gradedMax + pendingMax + subject.finalMax
  const rate = gradedMax > 0 ? secured / gradedMax : 0.7
  const expectedPending = rate * pendingMax
  const finalFloor = Math.ceil((minFinalPct / 100) * subject.finalMax)

  const sortedScale = [...scale].sort((a, b) => b.min - a.min)
  const rows: BandOutlook[] = sortedScale.map((band) => {
    const target = (band.min / 100) * totalMax
    const raw = Math.ceil(target - secured - expectedPending - 1e-9)
    const need = Math.max(raw, finalFloor, 0)
    if (need > subject.finalMax) return { band, state: 'out', need }
    // Only the final's own pass mark stands between you and this grade.
    if (raw <= finalFloor) return { band, state: 'secured', need: finalFloor }
    return { band, state: 'possible', need }
  })

  const ceiling = rows.find((r) => r.state !== 'out')?.band ?? null
  return { totalMax, secured, gradedMax, pendingMax, rate, expectedPending, finalFloor, rows, ceiling }
}

export function sgpa(entries: { credits: number; points: number }[]): number | null {
  const credits = sum(entries.map((e) => e.credits))
  if (!credits) return null
  return sum(entries.map((e) => e.credits * e.points)) / credits
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
