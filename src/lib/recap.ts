import type { AppData } from './types'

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
