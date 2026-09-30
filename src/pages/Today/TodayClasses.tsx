import clsx from 'clsx'
import { Check, Prohibit, X } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import { Empty } from '../../components/ui/Empty'
import { pctAfter } from '../../lib/attendance'
import { fromKey, isoWeekday, minutesOfDay } from '../../lib/dates'
import { CLASS_KIND_LABEL } from '../../lib/labels'
import type { AttendanceStatus, DayKey } from '../../lib/types'
import { useAttendance, useNow, useSubjectMap } from '../../store/hooks'
import { useStore } from '../../store/store'
import styles from './Today.module.css'

const OPTIONS: { status: AttendanceStatus; label: string; icon: typeof Check }[] = [
  { status: 'present', label: 'Attended', icon: Check },
  { status: 'absent', label: 'Bunked', icon: X },
  { status: 'cancelled', label: 'Cancelled', icon: Prohibit },
]

/** Today's timetable with one-tap attendance and the cost of skipping each class. */
export function TodayClasses({ day }: { day: DayKey }) {
  const slots = useStore((s) => s.slots)
  const marks = useStore((s) => s.marks)
  const threshold = useStore((s) => s.settings.threshold)
  const holidays = useStore((s) => s.settings.holidays)
  const setMark = useStore((s) => s.setMark)
  const subjects = useSubjectMap()
  const attendance = useAttendance()
  const now = useNow(60_000)

  const weekday = isoWeekday(fromKey(day))
  const todays = slots
    .filter((s) => s.weekday === weekday && subjects.has(s.subjectId))
    .sort((a, b) => a.start.localeCompare(b.start))
  const nowMin = new Date(now).getHours() * 60 + new Date(now).getMinutes()
  const isHoliday = holidays.includes(day)

  if (!slots.length)
    return (
      <Empty
        icon={<Check size={22} />}
        title="No timetable yet"
        action={
          <Link to="/timetable" className="btn btn--sm">
            Add your classes
          </Link>
        }
      >
        Add your weekly classes once and Benchmate will track attendance from here.
      </Empty>
    )

  if (!todays.length || isHoliday)
    return (
      <Empty icon={<Check size={22} />} title={isHoliday ? 'Holiday today' : 'No classes today'}>
        {isHoliday ? 'Marked as a holiday in settings. Enjoy it.' : 'A free day. Good day to get ahead on the planner.'}
      </Empty>
    )

  return (
    <ol className={styles.classes}>
      {todays.map((slot) => {
        const subject = subjects.get(slot.subjectId)!
        const mark = marks.find((m) => m.slotId === slot.id && m.date === day)
        const stats = attendance.get(subject.id)
        const start = minutesOfDay(slot.start)
        const end = minutesOfDay(slot.end)
        const live = nowMin >= start && nowMin < end
        const past = nowMin >= end

        // What skipping this one would do (only meaningful if it isn't marked yet).
        let impact: { pct: number; below: boolean } | null = null
        // Only meaningful once there's some history — skipping your first class isn't "0%".
        if (stats && !mark && stats.held > 0) {
          const pct = pctAfter(stats.attended, stats.held, 1)
          if (pct !== null) impact = { pct, below: pct < threshold }
        }

        return (
          <li key={slot.id} className={clsx(styles.class, live && styles.classLive, mark && styles.classDone)} data-color={subject.color}>
            <div className={clsx('mono', styles.classTime)}>
              <span>{slot.start}</span>
              <span className="muted">{slot.end}</span>
            </div>
            <div className={styles.classBar} />
            <div className={styles.classBody}>
              <div className={styles.classTitle}>
                <strong>{subject.code}</strong>
                <span className={styles.className}>{subject.name}</span>
                {live && <span className="badge badge--marker">Now</span>}
              </div>
              <div className={styles.classMeta}>
                {slot.room && <span>{slot.room}</span>}
                <span>{CLASS_KIND_LABEL[slot.kind]}</span>
                {impact && (
                  <span className={clsx(styles.impact, impact.below && styles.impactBad)}>
                    Skipping → {impact.pct.toFixed(1)}%{impact.below ? ` · below ${threshold}%` : ''}
                  </span>
                )}
                {!mark && past && <span className={styles.nudge}>Mark it</span>}
              </div>
            </div>
            <div className={styles.markBtns} role="group" aria-label={`Attendance for ${subject.code} at ${slot.start}`}>
              {OPTIONS.map(({ status, label, icon: Icon }) => (
                <button
                  key={status}
                  type="button"
                  className={clsx(styles.markBtn, styles[`mark_${status}`])}
                  aria-pressed={mark?.status === status}
                  title={label}
                  aria-label={label}
                  onClick={() => setMark(subject.id, day, slot.id, mark?.status === status ? null : status)}
                >
                  <Icon size={16} weight="bold" />
                  <span className={styles.markLabel}>{label}</span>
                </button>
              ))}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
