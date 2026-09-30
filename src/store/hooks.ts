import { useEffect, useMemo, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { attendanceStats, type AttendanceStats } from '../lib/attendance'
import { calibrate, realisticMinutes, remainingMinutes } from '../lib/calibration'
import { daysBetween, todayKey } from '../lib/dates'
import { retention } from '../lib/retention'
import { planBackwards, radarWeeks } from '../lib/schedule'
import type { ID, Subject, Task, Topic } from '../lib/types'
import { timerElapsed, useStore } from './store'

/** Re-renders on an interval; handy for clocks and "today" rolling over at midnight. */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}

export function useToday(): string {
  // The tick makes sure "today" rolls over at midnight; the key itself is cheap to compute.
  useNow(60_000)
  return todayKey()
}

export function useSubjects(): Subject[] {
  return useStore((s) => s.subjects)
}

export function useSubjectMap(): Map<ID, Subject> {
  const subjects = useSubjects()
  return useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects])
}

export function useCalibration() {
  const tasks = useStore((s) => s.tasks)
  return useMemo(() => calibrate(tasks), [tasks])
}

/** Open tasks + the backwards plan that gives each one a start-by date. */
export function usePlan() {
  const tasks = useStore((s) => s.tasks)
  const capacity = useStore((s) => s.settings.dailyCapacityMin)
  const cal = useCalibration()
  const today = useToday()

  return useMemo(() => {
    const open = tasks.filter((t) => !t.done)
    const plan = planBackwards(
      open.map((t) => ({ id: t.id, due: t.due, remainingMin: remainingMinutes(t, cal) })),
      capacity,
      today,
    )
    const weeks = radarWeeks(
      plan,
      open.map((t) => t.due),
      capacity,
      today,
      6,
    )
    return { open, plan, weeks, cal, today, capacity }
  }, [tasks, capacity, cal, today])
}

export type TaskView = Task & {
  startBy: string
  late: boolean
  overdue: boolean
  realistic: number
  remaining: number
  daysToStart: number
}

export function useTaskViews(): TaskView[] {
  const { open, plan, cal, today } = usePlan()
  return useMemo(
    () =>
      open
        .map((t) => {
          const item = plan.items[t.id]
          const startBy = item?.startBy ?? t.due
          return {
            ...t,
            startBy,
            late: item?.late ?? false,
            overdue: item?.overdue ?? false,
            realistic: realisticMinutes(t.estimateMin, t.kind, cal),
            remaining: remainingMinutes(t, cal),
            daysToStart: daysBetween(today, startBy),
          }
        })
        .sort((a, b) => a.startBy.localeCompare(b.startBy) || a.due.localeCompare(b.due)),
    [open, plan, cal, today],
  )
}

export function useAttendance(): Map<ID, AttendanceStats> {
  const { subjects, marks, slots, settings } = useStore(
    useShallow((s) => ({ subjects: s.subjects, marks: s.marks, slots: s.slots, settings: s.settings })),
  )
  const today = useToday()
  return useMemo(
    () =>
      new Map(
        subjects.map((s) => [
          s.id,
          attendanceStats(s, marks, slots, {
            threshold: settings.threshold,
            today,
            semesterEnd: settings.semesterEnd,
            holidays: settings.holidays,
          }),
        ]),
      ),
    [subjects, marks, slots, settings.threshold, settings.semesterEnd, settings.holidays, today],
  )
}

export type TopicView = Topic & { r: number | null }

export function useTopicViews(): TopicView[] {
  const topics = useStore((s) => s.topics)
  const now = useNow(5 * 60_000)
  return useMemo(() => topics.map((t) => ({ ...t, r: retention(t, now) })), [topics, now])
}

/** Live seconds left in the current timer phase (re-renders every second while running). */
export function useTimerView() {
  const timer = useStore((s) => s.timer)
  const [, tick] = useState(0)
  useEffect(() => {
    if (!timer.running) return
    const id = window.setInterval(() => tick((n) => n + 1), 250)
    return () => window.clearInterval(id)
  }, [timer.running])
  const elapsed = timerElapsed(timer)
  return {
    timer,
    elapsed,
    left: Math.max(0, timer.durationSec - elapsed),
    progress: timer.durationSec ? Math.min(1, elapsed / timer.durationSec) : 0,
  }
}

/** A task belongs on today's list if its start-by date has come, or it's due within a day. */
export const needsStartToday = (t: TaskView, today: string) => t.daysToStart <= 0 || daysBetween(today, t.due) <= 1
