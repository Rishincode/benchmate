import { addDays } from 'date-fns'
import { fromKey, isoWeekday, toKey } from './dates'
import type { AttendanceMark, ClassSlot, DayKey, Subject } from './types'

const EPS = 1e-9

export type AttendanceHealth = 'safe' | 'careful' | 'danger' | 'none'

export interface AttendanceStats {
  held: number
  attended: number
  /** 0–100, or null when no class has been held yet. */
  pct: number | null
  health: AttendanceHealth
  /** Classes you can miss in a row right now and still sit at/above the threshold. */
  canSkip: number
  /** Classes you must attend in a row to climb back to the threshold. */
  mustAttend: number
  /** Scheduled classes left until semester end (from the timetable). */
  remaining: number
  /** Final percentage if you attend every remaining class. */
  bestCase: number | null
  /** Bunks you can spread across the rest of the semester and still end at the threshold. */
  budget: number
}

export function tally(subject: Subject, marks: AttendanceMark[]) {
  let held = subject.baseHeld
  let attended = subject.baseAttended
  for (const m of marks) {
    if (m.subjectId !== subject.id || m.status === 'cancelled') continue
    held += 1
    if (m.status === 'present') attended += 1
  }
  return { held, attended }
}

/** `t` is the threshold as a fraction, e.g. 0.75 */
export function safeSkips(attended: number, held: number, t: number): number {
  if (held === 0) return 0
  if (attended / held < t - EPS) return 0
  return Math.max(0, Math.floor(attended / t - held + EPS))
}

export function classesToRecover(attended: number, held: number, t: number): number {
  if (held === 0 || attended / held >= t - EPS) return 0
  // At a 100% rule, one missed class can never be made up.
  if (t >= 1) return Number.POSITIVE_INFINITY
  return Math.ceil((t * held - attended) / (1 - t) - EPS)
}

export function semesterBudget(attended: number, held: number, remaining: number, t: number) {
  return Math.floor(attended + remaining - t * (held + remaining) + EPS)
}

export function pctAfter(attended: number, held: number, skip: number, attend = 0): number | null {
  const h = held + skip + attend
  if (h === 0) return null
  return ((attended + attend) / h) * 100
}

/**
 * Counts the timetable slots for a subject between `from` and `semesterEnd`
 * (inclusive), skipping holidays and any slot on `from` that is already marked.
 */
export function remainingClasses(
  subjectId: string,
  slots: ClassSlot[],
  marks: AttendanceMark[],
  from: DayKey,
  semesterEnd: DayKey,
  holidays: DayKey[] = [],
): number {
  const mine = slots.filter((s) => s.subjectId === subjectId)
  if (mine.length === 0) return 0
  const holidaySet = new Set(holidays)
  const markedToday = new Set(
    marks.filter((m) => m.subjectId === subjectId && m.date === from && m.slotId).map((m) => m.slotId),
  )
  const perWeekday = new Map<number, ClassSlot[]>()
  for (const s of mine) perWeekday.set(s.weekday, [...(perWeekday.get(s.weekday) ?? []), s])

  let count = 0
  const end = fromKey(semesterEnd)
  for (let d = fromKey(from); d <= end; d = addDays(d, 1)) {
    const key = toKey(d)
    if (holidaySet.has(key)) continue
    const todays = perWeekday.get(isoWeekday(d))
    if (!todays) continue
    for (const s of todays) {
      if (key === from && markedToday.has(s.id)) continue
      count += 1
    }
  }
  return count
}

export function attendanceStats(
  subject: Subject,
  marks: AttendanceMark[],
  slots: ClassSlot[],
  opts: { threshold: number; today: DayKey; semesterEnd: DayKey; holidays: DayKey[] },
): AttendanceStats {
  const t = opts.threshold / 100
  const { held, attended } = tally(subject, marks)
  const pct = held ? (attended / held) * 100 : null
  const remaining =
    opts.today <= opts.semesterEnd
      ? remainingClasses(subject.id, slots, marks, opts.today, opts.semesterEnd, opts.holidays)
      : 0
  const canSkip = safeSkips(attended, held, t)
  const mustAttend = classesToRecover(attended, held, t)
  const bestCase = held + remaining ? ((attended + remaining) / (held + remaining)) * 100 : null
  const budget = semesterBudget(attended, held, remaining, t)

  let health: AttendanceHealth = 'none'
  if (pct !== null) {
    if (pct < opts.threshold - EPS) health = 'danger'
    else if (canSkip <= 1) health = 'careful'
    else health = 'safe'
  }

  return { held, attended, pct, health, canSkip, mustAttend, remaining, bestCase, budget }
}

export function healthLabel(h: AttendanceHealth): string {
  switch (h) {
    case 'safe':
      return 'Safe'
    case 'careful':
      return 'Careful'
    case 'danger':
      return 'Danger'
    default:
      return 'No data'
  }
}

/** One-line human verdict for a subject. */
export function verdict(s: AttendanceStats): string {
  if (s.pct === null) return 'No classes logged yet.'
  if (s.health === 'danger') {
    if (!Number.isFinite(s.mustAttend)) return 'At a 100% rule, a missed class can’t be made up.'
    const n = s.mustAttend
    return `Attend the next ${n} ${n === 1 ? 'class' : 'classes'} straight to get back to safety.`
  }
  if (s.canSkip === 0) return 'Right on the line. Skipping the next class drops you below.'
  if (s.canSkip === 1) return 'You can miss one class. Just the one.'
  return `You can bunk ${s.canSkip} in a row and still be fine.`
}
