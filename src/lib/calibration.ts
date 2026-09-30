import type { Task, TaskKind } from './types'

/**
 * "Reality check" — students (like everyone) are bad at estimating how long
 * work takes. Every time a task is finished we ask how long it really took,
 * and learn a personal multiplier per kind of task.
 */

export const MIN_SAMPLES = 3
const WINDOW = 12

export interface Bias {
  ratio: number
  samples: number
  /** True when this came from the overall bias because the kind had too little data. */
  fallback?: boolean
}

export interface Calibration {
  overall: Bias
  byKind: Partial<Record<TaskKind, Bias>>
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

function bias(tasks: Task[]): Bias {
  const recent = tasks
    .slice()
    .sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''))
    .slice(0, WINDOW)
  if (recent.length === 0) return { ratio: 1, samples: 0 }
  const ratios = recent.map((t) => (t.actualMin as number) / t.estimateMin)
  return { ratio: clamp(median(ratios), 0.4, 3.5), samples: recent.length }
}

export function calibrate(tasks: Task[]): Calibration {
  const done = tasks.filter((t) => t.done && t.actualMin && t.actualMin > 0 && t.estimateMin > 0)
  const byKind: Calibration['byKind'] = {}
  const kinds = new Set(done.map((t) => t.kind))
  for (const k of kinds) byKind[k] = bias(done.filter((t) => t.kind === k))
  return { overall: bias(done), byKind }
}

/** The multiplier to apply for a kind, falling back to the overall one. */
export function ratioFor(cal: Calibration, kind: TaskKind): Bias | null {
  const k = cal.byKind[kind]
  if (k && k.samples >= MIN_SAMPLES) return k
  if (cal.overall.samples >= MIN_SAMPLES) return { ...cal.overall, fallback: true }
  return null
}

export function realisticMinutes(estimateMin: number, kind: TaskKind, cal: Calibration): number {
  const b = ratioFor(cal, kind)
  if (!b) return estimateMin
  return Math.max(5, Math.round((estimateMin * b.ratio) / 5) * 5)
}

/** Minutes of work still left on a task, using the calibrated estimate. */
export function remainingMinutes(task: Task, cal: Calibration): number {
  return Math.max(0, realisticMinutes(task.estimateMin, task.kind, cal) - task.trackedMin)
}

export function describeBias(ratio: number): string {
  const pct = Math.round(Math.abs(ratio - 1) * 100)
  if (pct < 10) return 'Pretty accurate'
  return ratio > 1 ? `Takes ${pct}% longer than you think` : `Done ${pct}% faster than you think`
}
