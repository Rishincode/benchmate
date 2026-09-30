import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parse,
  startOfWeek,
} from 'date-fns'
import type { DayKey } from './types'

export const DAY_MS = 86_400_000

export const toKey = (d: Date): DayKey => format(d, 'yyyy-MM-dd')

/** Parses a `yyyy-MM-dd` key as local midnight. */
export const fromKey = (key: DayKey): Date => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayKey = (): DayKey => toKey(new Date())

export const addDaysKey = (key: DayKey, n: number): DayKey => toKey(addDays(fromKey(key), n))

/** Whole calendar days from `a` to `b` (positive when b is later). */
export const daysBetween = (a: DayKey, b: DayKey): number =>
  differenceInCalendarDays(fromKey(b), fromKey(a))

/** ISO weekday, 1 = Monday … 7 = Sunday. */
export const isoWeekday = (d: Date): number => ((d.getDay() + 6) % 7) + 1

export const weekStartKey = (key: DayKey): DayKey =>
  toKey(startOfWeek(fromKey(key), { weekStartsOn: 1 }))

export const minutesOfDay = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + (m || 0)
}

export const isValidKey = (key: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(key) && isValid(parse(key, 'yyyy-MM-dd', new Date()))

export const WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const WEEKDAYS_LONG = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

/** "Today", "Tomorrow", "Yesterday", "Fri", or "Fri, 17 Oct". */
export function relativeDay(key: DayKey, today: DayKey = todayKey()): string {
  const diff = daysBetween(today, key)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  const d = fromKey(key)
  if (diff > 1 && diff < 7) return format(d, 'EEEE')
  return format(d, 'EEE, d MMM')
}

/** "in 3 days", "2 days ago", "today". */
export function dueIn(key: DayKey, today: DayKey = todayKey()): string {
  const diff = daysBetween(today, key)
  if (diff === 0) return 'today'
  if (diff === 1) return 'tomorrow'
  if (diff === -1) return 'yesterday'
  if (diff > 0) return `in ${diff} days`
  return `${-diff} days ago`
}

export const shortDate = (key: DayKey): string => format(fromKey(key), 'd MMM')
export const longDate = (key: DayKey): string => format(fromKey(key), 'EEE, d MMM yyyy')

/** Formats a minute count as "1h 35m", "45m", "2h". */
export function fmtMin(min: number): string {
  const m = Math.max(0, Math.round(min))
  const h = Math.floor(m / 60)
  const r = m % 60
  if (h === 0) return `${r}m`
  if (r === 0) return `${h}h`
  return `${h}h ${r}m`
}

/** Seconds → "MM:SS" (or "H:MM:SS" past an hour). */
export function fmtClock(totalSec: number): string {
  const s = Math.max(0, Math.ceil(totalSec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(r).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export function fmtTime12(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'pm' : 'am'
  const hh = h % 12 === 0 ? 12 : h % 12
  return m === 0 ? `${hh}${suffix}` : `${hh}:${String(m).padStart(2, '0')}${suffix}`
}

export function greeting(d: Date = new Date()): string {
  const h = d.getHours()
  if (h < 5) return 'Still up'
  if (h < 12) return 'Morning'
  if (h < 17) return 'Afternoon'
  if (h < 21) return 'Evening'
  return 'Late night'
}

/** Like relativeDay but for mid-sentence use: "due today", "due Friday", "due Wed, 14 Oct". */
export function relativeDayInline(key: DayKey, today: DayKey = todayKey()): string {
  const s = relativeDay(key, today)
  return ['Today', 'Tomorrow', 'Yesterday'].includes(s) ? s.toLowerCase() : s
}
