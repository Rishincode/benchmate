import { addDays, isValid } from 'date-fns'
import { fromKey, isoWeekday, toKey } from './dates'
import type { DayKey, Subject, TaskKind } from './types'

/**
 * Tiny natural-language parser for the quick-add bar.
 *   "DBMS assignment 3 fri 2h"  → title, subject DBMS, due Friday, 2 hours
 *   "#cn lab record by 14 oct 90m"
 */

export interface ParsedTask {
  title: string
  subjectId?: string
  due: DayKey
  dueExplicit: boolean
  estimateMin: number
  estimateExplicit: boolean
  kind: TaskKind
}

const WEEKDAYS: Record<string, number> = {
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, weds: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
  sun: 7, sunday: 7,
}

const MONTHS: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
  may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7,
  sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10,
  dec: 11, december: 11,
}

const KIND_WORDS: [RegExp, TaskKind][] = [
  [/\b(lab|record|practical|observation)\b/i, 'lab'],
  [/\b(project|mini[- ]?project|prototype)\b/i, 'project'],
  [/\b(exam|test|quiz|internal|mid[- ]?sem|revise|revision|prep)\b/i, 'exam'],
  [/\b(read|reading|chapter|notes)\b/i, 'reading'],
  [/\b(assignment|homework|hw|worksheet|problem set)\b/i, 'assignment'],
]

/** Guesses the kind of work from words in a title ("lab record" → lab). */
export function guessKind(title: string): TaskKind | null {
  return KIND_WORDS.find(([re]) => re.test(title))?.[1] ?? null
}

export const DEFAULT_ESTIMATE = 60
export const DEFAULT_DUE_DAYS = 7

export function parseQuickAdd(input: string, subjects: Subject[], today: DayKey): ParsedTask {
  let text = ` ${input.trim()} `
  const base = fromKey(today)
  let due = null as DayKey | null
  let estimate = 0
  let subjectId = undefined as string | undefined

  /** Finds the first match `fn` accepts and removes it from the text. */
  const cut = (re: RegExp, fn: (m: RegExpMatchArray) => boolean | void) => {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`)
    for (const m of text.matchAll(g)) {
      if (fn(m) === false) continue
      const at = m.index ?? 0
      text = `${text.slice(0, at)} ${text.slice(at + m[0].length)}`
      return
    }
  }

  // Durations: 1h30m, 1.5h, 2 hrs, 45m, 45 min
  cut(/\s(\d+)\s*h(?:rs?|ours?)?\s*(\d+)\s*m(?:ins?|inutes?)?(?=\s)/i, (m) => {
    estimate = Number(m[1]) * 60 + Number(m[2])
  })
  if (!estimate)
    cut(/\s(\d+(?:\.\d+)?)\s*h(?:rs?|ours?)?(?=\s)/i, (m) => {
      estimate = Math.round(Number(m[1]) * 60)
    })
  if (!estimate)
    cut(/\s(\d+)\s*m(?:ins?|inutes?)?(?=\s)/i, (m) => {
      estimate = Number(m[1])
    })

  // Relative days
  cut(/\s(?:by\s+|due\s+|on\s+)?(today|tonight)(?=\s)/i, () => {
    due = today
  })
  if (!due)
    cut(/\s(?:by\s+|due\s+)?(tomorrow|tmrw|tmr)(?=\s)/i, () => {
      due = toKey(addDays(base, 1))
    })
  if (!due)
    cut(/\s(?:by\s+|due\s+)?in\s+(\d{1,3})\s+days?(?=\s)/i, (m) => {
      due = toKey(addDays(base, Number(m[1])))
    })
  if (!due)
    cut(/\s(?:by\s+|due\s+)?next\s+week(?=\s)/i, () => {
      due = toKey(addDays(base, 7))
    })

  // Explicit dates: "14 oct", "oct 14", "14/10" (day first)
  if (!due)
    cut(/\s(?:by\s+|due\s+|on\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})(?=\s)/i, (m) => {
      const mon = MONTHS[m[2].toLowerCase()]
      if (mon === undefined) return false
      due = resolveDate(base, mon, Number(m[1]))
      return due !== null
    })
  if (!due)
    cut(/\s(?:by\s+|due\s+|on\s+)?([a-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?(?=\s)/i, (m) => {
      const mon = MONTHS[m[1].toLowerCase()]
      if (mon === undefined) return false
      due = resolveDate(base, mon, Number(m[2]))
      return due !== null
    })
  if (!due)
    cut(/\s(?:by\s+|due\s+|on\s+)?(\d{1,2})[/-](\d{1,2})(?=\s)/i, (m) => {
      due = resolveDate(base, Number(m[2]) - 1, Number(m[1]))
      return due !== null
    })

  // Weekdays: "fri", "next friday"
  if (!due)
    cut(/\s(?:by\s+|due\s+|on\s+)?(next\s+)?([a-z]{3,9})(?=\s)/i, (m) => {
      const wd = WEEKDAYS[m[2].toLowerCase()]
      if (!wd) return false
      let diff = (wd - isoWeekday(base) + 7) % 7
      if (diff === 0) diff = 7
      if (m[1]) diff += diff < 7 ? 7 : 0
      due = toKey(addDays(base, diff))
    })

  // Subject: "#code" is explicit and removed; plain words are matched but kept.
  cut(/\s#([\w-]+)(?=\s)/, (m) => {
    const tag = m[1].toLowerCase()
    const s = subjects.find(
      (x) => x.code.toLowerCase() === tag || x.name.toLowerCase().startsWith(tag),
    )
    if (!s) return false
    subjectId = s.id
  })
  if (!subjectId) {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean)
    const hit = subjects.find((s) => {
      const code = s.code.toLowerCase()
      const short = acronym(s.name)
      return words.some((w) => w === code || (short.length >= 2 && w === short))
    })
    subjectId = hit?.id
  }

  const title = text.replace(/\s+/g, ' ').trim()
  const kind = guessKind(title) ?? 'other'

  return {
    title: title ? title[0].toUpperCase() + title.slice(1) : '',
    subjectId,
    due: due ?? toKey(addDays(base, DEFAULT_DUE_DAYS)),
    dueExplicit: due !== null,
    estimateMin: estimate || DEFAULT_ESTIMATE,
    estimateExplicit: estimate > 0,
    kind,
  }
}

function resolveDate(base: Date, month: number, day: number): DayKey | null {
  if (month < 0 || month > 11 || day < 1 || day > 31) return null
  let d = new Date(base.getFullYear(), month, day)
  if (!isValid(d) || d.getMonth() !== month) return null
  // A date that's already gone this year most likely means next year.
  if (d < base && base.getTime() - d.getTime() > 30 * 86_400_000) {
    d = new Date(base.getFullYear() + 1, month, day)
  }
  return toKey(d)
}

/** "Database Management Systems" → "dbms" */
export function acronym(name: string): string {
  return name
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^[A-Z]/.test(w))
    .filter((w) => !/^(and|of|the|for|to|in)$/i.test(w))
    .map((w) => w[0])
    .join('')
    .toLowerCase()
}
