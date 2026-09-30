import { DAY_MS, fromKey } from './dates'
import type { DayKey, RecallGrade, Topic } from './types'

/**
 * Memory model — a simplified Ebbinghaus forgetting curve.
 *
 *   R(t) = e^(−t / S)
 *
 * R is the chance you still remember the topic, t is days since your last
 * review and S is the topic's "stability" in days. Every review raises S, and
 * reviews done when the memory has faded more (lower R) raise it further —
 * the spacing effect.
 */

/** A topic is due for review once predicted recall drops below this. */
export const REVIEW_AT = 0.7
/** What we aim to walk into an exam with. */
export const EXAM_TARGET = 0.85

export const GRADE_LABELS: Record<RecallGrade, string> = {
  0: 'Blank',
  1: 'Fuzzy',
  2: 'Got it',
  3: 'Nailed it',
}

export const GRADE_HINTS: Record<RecallGrade, string> = {
  0: "Couldn't recall a thing",
  1: 'Remembered bits, with effort',
  2: 'Recalled it properly',
  3: 'Could teach it to someone',
}

export function retentionAt(topic: Pick<Topic, 'stability' | 'lastReviewed'>, at: number): number | null {
  if (!topic.lastReviewed) return null
  const t = Math.max(0, (at - Date.parse(topic.lastReviewed)) / DAY_MS)
  return Math.exp(-t / topic.stability)
}

export const retention = (topic: Pick<Topic, 'stability' | 'lastReviewed'>, now = Date.now()) =>
  retentionAt(topic, now)

export function nextStability(prevS: number, grade: RecallGrade, r: number | null): number {
  // First time the topic is studied.
  if (r === null) return [1, 2.5, 5, 8][grade]
  const lapse = 1 - r
  switch (grade) {
    case 0:
      return Math.max(0.8, prevS * 0.35)
    case 1:
      return Math.max(1, prevS * 1.2)
    case 2:
      return prevS * (1.8 + 1.2 * lapse) + 1
    case 3:
      return prevS * (2.6 + 1.5 * lapse) + 2
  }
}

/** Applies a review to a topic and returns the updated copy. */
export function applyReview(topic: Topic, grade: RecallGrade, now = Date.now()): Topic {
  const r = retentionAt(topic, now)
  const at = new Date(now).toISOString()
  return {
    ...topic,
    stability: round2(nextStability(topic.stability, grade, r)),
    lastReviewed: at,
    reviews: [...topic.reviews, { at, grade }],
  }
}

/** Days after the last review at which recall falls to `level`. */
export const daysUntil = (stability: number, level = REVIEW_AT) => stability * Math.log(1 / level)

export function dueAt(topic: Topic): number | null {
  if (!topic.lastReviewed) return null
  return Date.parse(topic.lastReviewed) + daysUntil(topic.stability) * DAY_MS
}

/** Predicted recall on the morning of `day`. */
export function forecastOn(topic: Topic, day: DayKey): number | null {
  const at = fromKey(day).getTime() + 9 * 3_600_000
  return retentionAt(topic, at)
}

export type RetentionBand = 'new' | 'fresh' | 'good' | 'fading' | 'faded'

export function band(r: number | null): RetentionBand {
  if (r === null) return 'new'
  if (r >= 0.85) return 'fresh'
  if (r >= REVIEW_AT) return 'good'
  if (r >= 0.4) return 'fading'
  return 'faded'
}

export const BAND_LABEL: Record<RetentionBand, string> = {
  new: 'Not studied',
  fresh: 'Fresh',
  good: 'Holding',
  fading: 'Fading',
  faded: 'Gone',
}

/**
 * Latest day you can review a topic and still walk into the exam at
 * `EXAM_TARGET`, assuming a "got it" review. Returns null if no exam date.
 */
export function reviewByForExam(topic: Topic, examDay: DayKey, now = Date.now()): number | null {
  const examAt = fromKey(examDay).getTime() + 9 * 3_600_000
  if (examAt <= now) return null
  const r = retentionAt(topic, now)
  const s = nextStability(topic.stability, 2, r)
  const gap = daysUntil(s, EXAM_TARGET) * DAY_MS
  return Math.max(now, examAt - gap)
}

/** Samples the curve for charting: points every `step` days between from and to. */
export function curve(topic: Topic, from: number, to: number, steps = 60) {
  const pts: { t: number; r: number | null }[] = []
  // Replay the review history so the chart shows the saw-tooth shape.
  const reviews = [...topic.reviews].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  const states: { at: number; s: number }[] = []
  let s = 1
  let last: string | null = null
  for (const rv of reviews) {
    const r = last ? Math.exp(-(Date.parse(rv.at) - Date.parse(last)) / DAY_MS / s) : null
    s = nextStability(s, rv.grade, r)
    last = rv.at
    states.push({ at: Date.parse(rv.at), s })
  }
  // If history was trimmed or imported, trust the stored state for the latest segment.
  if (states.length && topic.lastReviewed) {
    states[states.length - 1] = { at: Date.parse(topic.lastReviewed), s: topic.stability }
  }
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? from : from + ((to - from) * i) / steps
    let seg: { at: number; s: number } | undefined
    for (const st of states) if (st.at <= t) seg = st
    pts.push({ t, r: seg ? Math.exp(-(t - seg.at) / DAY_MS / seg.s) : null })
  }
  return pts
}

const round2 = (n: number) => Math.round(n * 100) / 100

/**
 * Order for "what to review next": topics that have only just slipped under
 * the line come first (cheap to rescue), then the ones that are long gone.
 */
export function bySlipping<T extends { r: number | null }>(topics: T[]): T[] {
  const fading = topics.filter((t) => t.r !== null && t.r < REVIEW_AT && t.r >= 0.4)
  const gone = topics.filter((t) => t.r !== null && t.r < 0.4)
  return [
    ...fading.sort((a, b) => (a.r as number) - (b.r as number)),
    ...gone.sort((a, b) => (b.r as number) - (a.r as number)),
  ]
}
