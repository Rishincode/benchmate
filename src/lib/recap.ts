import { addDaysKey, toKey } from './dates'
import type { AppData, DayKey, ID } from './types'

export interface WeekRecap {
  start: DayKey
  end: DayKey
  focusMin: number
  sessions: number
  bySubject: { subjectId: ID | null; min: number }[]
  tasksDone: number
  classesAttended: number
  classesMissed: number
  reviews: number
  doubtsCleared: number
  doubtsLogged: number
  /** Distinct days with at least one focus session. */
  activeDays: number
  bestDay: { day: DayKey; min: number } | null
}

const dayOf = (iso: string) => toKey(new Date(iso))

export function weekRecap(data: AppData, start: DayKey): WeekRecap {
  const end = addDaysKey(start, 6)
  const within = (d: DayKey) => d >= start && d <= end

  const sessions = data.sessions.filter((s) => within(dayOf(s.startedAt)))
  const perSubject = new Map<ID | null, number>()
  const perDay = new Map<DayKey, number>()
  for (const s of sessions) {
    const k = s.subjectId ?? null
    perSubject.set(k, (perSubject.get(k) ?? 0) + s.minutes)
    const d = dayOf(s.startedAt)
    perDay.set(d, (perDay.get(d) ?? 0) + s.minutes)
  }
  let bestDay: WeekRecap['bestDay'] = null
  for (const [day, min] of perDay) if (!bestDay || min > bestDay.min) bestDay = { day, min }

  const marks = data.marks.filter((m) => within(m.date))
  const reviews = data.topics.reduce(
    (n, t) => n + t.reviews.filter((r) => within(dayOf(r.at))).length,
    0,
  )

  return {
    start,
    end,
    focusMin: sessions.reduce((n, s) => n + s.minutes, 0),
    sessions: sessions.length,
    bySubject: [...perSubject.entries()]
      .map(([subjectId, min]) => ({ subjectId, min }))
      .sort((a, b) => b.min - a.min),
    tasksDone: data.tasks.filter((t) => t.done && t.doneAt && within(dayOf(t.doneAt))).length,
    classesAttended: marks.filter((m) => m.status === 'present').length,
    classesMissed: marks.filter((m) => m.status === 'absent').length,
    reviews,
    doubtsCleared: data.doubts.filter((d) => d.clearedAt && within(dayOf(d.clearedAt))).length,
    doubtsLogged: data.doubts.filter((d) => within(dayOf(d.createdAt))).length,
    activeDays: perDay.size,
    bestDay,
  }
}

export interface HourStat {
  hour: number
  minutes: number
  /** Average focus rating 1–3 weighted by minutes, null if unrated. */
  quality: number | null
  /** minutes × quality — what we rank "sharpest hours" by. */
  score: number
}

/** When in the day does this student actually focus well? */
export function focusByHour(sessions: AppData['sessions']): HourStat[] {
  const acc = Array.from({ length: 24 }, (_, hour) => ({ hour, minutes: 0, rated: 0, weighted: 0 }))
  for (const s of sessions) {
    const h = new Date(s.startedAt).getHours()
    acc[h].minutes += s.minutes
    if (s.rating) {
      acc[h].rated += s.minutes
      acc[h].weighted += s.minutes * s.rating
    }
  }
  return acc.map((a) => {
    const quality = a.rated ? a.weighted / a.rated : null
    return { hour: a.hour, minutes: a.minutes, quality, score: a.minutes * (quality ?? 2) }
  })
}

/** The best contiguous 2-hour window, e.g. { from: 21, to: 23 }. */
export function sharpestWindow(stats: HourStat[]): { from: number; to: number; quality: number | null } | null {
  let best = -1
  let at = -1
  for (let h = 0; h < 24; h++) {
    const s = stats[h].score + stats[(h + 1) % 24].score
    if (s > best) {
      best = s
      at = h
    }
  }
  if (best <= 0) return null
  const a = stats[at]
  const b = stats[(at + 1) % 24]
  const rated = [a.quality, b.quality].filter((q): q is number => q !== null)
  return {
    from: at,
    to: (at + 2) % 24,
    quality: rated.length ? rated.reduce((x, y) => x + y, 0) / rated.length : null,
  }
}

export const hourLabel = (h: number) => {
  const hh = h % 12 === 0 ? 12 : h % 12
  return `${hh}${h < 12 ? 'am' : 'pm'}`
}

/** Consecutive days (ending today or yesterday) with at least one focus session. */
export function focusStreak(sessions: AppData['sessions'], today: DayKey): number {
  const days = new Set(sessions.map((s) => dayOf(s.startedAt)))
  let d = days.has(today) ? today : addDaysKey(today, -1)
  let n = 0
  while (days.has(d)) {
    n += 1
    d = addDaysKey(d, -1)
  }
  return n
}
