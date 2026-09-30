import { addDaysKey, daysBetween, weekStartKey } from './dates'
import type { DayKey, ID } from './types'

/**
 * "Start-by" planning.
 *
 * Due dates lie — by the time something is due, it is too late to start it.
 * We pack every open task backwards from its deadline into the student's
 * daily study capacity (latest-deadline first). The first day a task lands on
 * is the last day you can start it and still finish without an all-nighter.
 */

export interface PlanInput {
  id: ID
  due: DayKey
  remainingMin: number
}

export interface PlanItem {
  id: ID
  startBy: DayKey
  /** Minutes placed on each day. */
  alloc: Record<DayKey, number>
  /** True when the start-by date has already passed. */
  late: boolean
  /** Minutes that could not fit anywhere between today and the deadline. */
  overflowMin: number
  overdue: boolean
}

export interface Plan {
  items: Record<ID, PlanItem>
  /** Planned minutes per day across all tasks. */
  load: Record<DayKey, number>
  /** Per-day breakdown by task, for stacked charts. */
  byDay: Record<DayKey, { id: ID; min: number }[]>
  overflowMin: number
}

export function planBackwards(tasks: PlanInput[], capacityMin: number, today: DayKey): Plan {
  const cap = new Map<DayKey, number>()
  const free = (d: DayKey) => cap.get(d) ?? capacityMin
  const items: Record<ID, PlanItem> = {}
  const load: Record<DayKey, number> = {}
  const byDay: Plan['byDay'] = {}
  let overflowTotal = 0

  const put = (d: DayKey, id: ID, min: number) => {
    load[d] = (load[d] ?? 0) + min
    ;(byDay[d] ??= []).push({ id, min })
  }

  // Overdue work claims today first (oldest first); everything else is packed
  // backwards from the latest deadline.
  const overdue = tasks.filter((t) => t.due < today).sort((a, b) => a.due.localeCompare(b.due))
  const upcoming = tasks
    .filter((t) => t.due >= today)
    .sort((a, b) => b.due.localeCompare(a.due) || b.remainingMin - a.remainingMin)
  const sorted = [...overdue, ...upcoming]

  for (const t of sorted) {
    const alloc: Record<DayKey, number> = {}
    if (t.due < today) {
      // Already past the deadline: everything left lands on today, and
      // whatever doesn't fit in today's time counts as being behind.
      let over = 0
      if (t.remainingMin > 0) {
        alloc[today] = t.remainingMin
        put(today, t.id, t.remainingMin)
        over = Math.max(0, t.remainingMin - free(today))
        cap.set(today, Math.max(0, free(today) - t.remainingMin))
        overflowTotal += over
      }
      items[t.id] = { id: t.id, startBy: t.due, alloc, late: true, overflowMin: over, overdue: true }
      continue
    }

    let left = t.remainingMin
    let startBy: DayKey = t.due
    for (let d = t.due; left > 0 && d >= today; d = addDaysKey(d, -1)) {
      const take = Math.min(left, free(d))
      if (take > 0) {
        alloc[d] = (alloc[d] ?? 0) + take
        put(d, t.id, take)
        cap.set(d, free(d) - take)
        left -= take
        startBy = d
      }
    }

    let late = false
    if (left > 0) {
      // Not enough room — you should have started already.
      late = true
      overflowTotal += left
      alloc[today] = (alloc[today] ?? 0) + left
      put(today, t.id, left)
      const daysShort = Math.ceil(left / Math.max(capacityMin, 1))
      startBy = addDaysKey(today, -daysShort)
    }
    items[t.id] = { id: t.id, startBy, alloc, late, overflowMin: left, overdue: false }
  }

  return { items, load, byDay, overflowMin: overflowTotal }
}

export interface RadarWeek {
  start: DayKey
  loadMin: number
  capacityMin: number
  utilization: number
  deadlines: number
  crunch: boolean
}

/** Groups the plan into weeks and flags the ones that will be tight. */
export function radarWeeks(
  plan: Plan,
  dues: DayKey[],
  capacityMin: number,
  today: DayKey,
  weeks = 6,
): RadarWeek[] {
  const first = weekStartKey(today)
  const out: RadarWeek[] = []
  for (let w = 0; w < weeks; w++) {
    const start = addDaysKey(first, w * 7)
    let loadMin = 0
    let days = 0
    for (let i = 0; i < 7; i++) {
      const d = addDaysKey(start, i)
      if (d < today) continue
      days += 1
      loadMin += plan.load[d] ?? 0
    }
    const end = addDaysKey(start, 6)
    const deadlines = dues.filter((d) => d >= start && d <= end && d >= today).length
    const capacity = days * capacityMin
    const utilization = capacity ? loadMin / capacity : 0
    out.push({
      start,
      loadMin,
      capacityMin: capacity,
      utilization,
      deadlines,
      crunch: utilization >= 0.8 || deadlines >= 4,
    })
  }
  return out
}

/** How far ahead the next crunch week is, if any. */
export function nextCrunch(weeks: RadarWeek[], today: DayKey) {
  const w = weeks.find((x) => x.crunch)
  if (!w) return null
  return { week: w, inDays: Math.max(0, daysBetween(today, w.start)) }
}
