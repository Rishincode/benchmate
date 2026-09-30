import clsx from 'clsx'
import { Books, CalendarDots, Plus } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { Button } from '../../components/ui/Button'
import { Empty } from '../../components/ui/Empty'
import { fmtTime12, fromKey, isoWeekday, minutesOfDay, WEEKDAYS_LONG, WEEKDAYS_SHORT } from '../../lib/dates'
import { CLASS_KIND_LABEL } from '../../lib/labels'
import type { ClassSlot } from '../../lib/types'
import { useNow, useSubjectMap, useToday } from '../../store/hooks'
import { useStore } from '../../store/store'
import { usePageTitle } from '../../store/title'
import { ClassEditor } from './ClassEditor'
import styles from './Timetable.module.css'

const HOUR_PX = 64

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export function Timetable() {
  usePageTitle('Timetable')
  const slots = useStore((s) => s.slots)
  const subjectsList = useStore((s) => s.subjects)
  const subjects = useSubjectMap()
  const today = useToday()
  const now = useNow(60_000)
  const todayWd = isoWeekday(fromKey(today))
  const [editing, setEditing] = useState<{ slot?: ClassSlot; defaults?: Partial<ClassSlot> } | null>(null)
  const [mobileDay, setMobileDay] = useState(Math.min(todayWd, 6))

  const valid = slots.filter((s) => subjects.has(s.subjectId))
  const days = valid.some((s) => s.weekday === 7) ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6]
  const minH = Math.min(9, ...valid.map((s) => Math.floor(minutesOfDay(s.start) / 60)))
  const maxH = Math.max(17, ...valid.map((s) => Math.ceil(minutesOfDay(s.end) / 60)))
  const hours = Array.from({ length: maxH - minH }, (_, i) => minH + i)
  const nowD = new Date(now)
  const nowMin = nowD.getHours() * 60 + nowD.getMinutes()
  const weeklyCount = (id: string) => valid.filter((s) => s.subjectId === id).length

  if (!subjectsList.length)
    return (
      <div>
        <PageHeader eyebrow="Timetable" title="Your week, once." />
        <Empty
          icon={<Books size={22} />}
          title="Add your subjects first"
          action={
            <Link to="/subjects" className="btn btn--primary btn--sm">
              Go to subjects
            </Link>
          }
        >
          The timetable is built from your subjects.
        </Empty>
      </div>
    )

  const block = (s: ClassSlot, positioned: boolean) => {
    const subject = subjects.get(s.subjectId)!
    const top = ((minutesOfDay(s.start) - minH * 60) / 60) * HOUR_PX
    const height = ((minutesOfDay(s.end) - minutesOfDay(s.start)) / 60) * HOUR_PX
    const live = s.weekday === todayWd && nowMin >= minutesOfDay(s.start) && nowMin < minutesOfDay(s.end)
    return (
      <button
        key={s.id}
        type="button"
        data-color={subject.color}
        className={clsx(styles.block, s.kind === 'lab' && styles.blockLab, live && styles.blockLive, !positioned && styles.blockList)}
        style={positioned ? { top: top + 1, height: height - 3 } : undefined}
        onClick={() => setEditing({ slot: s })}
        aria-label={`${subject.name}, ${WEEKDAYS_LONG[s.weekday - 1]} ${s.start} to ${s.end}${s.room ? `, ${s.room}` : ''}`}
      >
        <span className={styles.blockCode}>
          {subject.code}
          {s.kind !== 'lecture' && <span className={styles.blockKind}>{CLASS_KIND_LABEL[s.kind]}</span>}
        </span>
        <span className={clsx('mono', styles.blockTime)}>
          {s.start}–{s.end}
        </span>
        {s.room && <span className={styles.blockRoom}>{s.room}</span>}
        {!positioned && <span className={styles.blockName}>{subject.name}</span>}
      </button>
    )
  }

  return (
    <div>
      <PageHeader
        eyebrow="Timetable"
        title="Your week, once."
        lede="Enter your timetable here once. Attendance, the bunk budget and today’s class list all work from it."
        actions={
          <Button variant="primary" icon={<Plus size={17} />} onClick={() => setEditing({})}>
            Add class
          </Button>
        }
      />

      {!valid.length ? (
        <Empty
          icon={<CalendarDots size={22} />}
          title="No classes yet"
          action={
            <Button size="sm" variant="primary" onClick={() => setEditing({})}>
              Add your first class
            </Button>
          }
        >
          Tip: when adding a class, tap several days at once if it repeats.
        </Empty>
      ) : (
        <>
          {/* Desktop / tablet grid */}
          <div className={clsx('card', styles.gridCard)}>
            <div className={styles.grid} style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}>
              <div className={styles.corner} />
              {days.map((d) => (
                <div key={d} className={clsx(styles.dayHead, d === todayWd && styles.dayHeadToday)}>
                  {WEEKDAYS_SHORT[d - 1]}
                  <span className="mono muted">{valid.filter((s) => s.weekday === d).length}</span>
                </div>
              ))}

              <div className={styles.hoursCol} style={{ height: hours.length * HOUR_PX }}>
                {hours.map((h) => (
                  <span key={h} className="mono" style={{ top: (h - minH) * HOUR_PX }}>
                    {fmtTime12(`${h}:00`)}
                  </span>
                ))}
              </div>
              {days.map((d) => (
                <div
                  key={d}
                  className={clsx(styles.dayCol, d === todayWd && styles.dayColToday)}
                  style={{ height: hours.length * HOUR_PX }}
                  onDoubleClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect()
                    const min = minH * 60 + Math.floor(((e.clientY - rect.top) / HOUR_PX) * 2) * 30
                    setEditing({ defaults: { weekday: d, start: hhmm(min), end: hhmm(Math.min(min + 50, 23 * 60 + 59)) } })
                  }}
                >
                  {hours.map((h) => (
                    <span key={h} className={styles.hourLine} style={{ top: (h - minH) * HOUR_PX }} />
                  ))}
                  {valid.filter((s) => s.weekday === d).map((s) => block(s, true))}
                  {d === todayWd && nowMin >= minH * 60 && nowMin <= maxH * 60 && (
                    <span className={styles.nowLine} style={{ top: ((nowMin - minH * 60) / 60) * HOUR_PX }} />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Phone: one day at a time */}
          <div className={styles.mobile}>
            <div className={styles.dayTabs} role="tablist">
              {days.map((d) => (
                <button
                  key={d}
                  type="button"
                  role="tab"
                  aria-selected={mobileDay === d}
                  className={clsx(styles.dayTab, d === todayWd && styles.dayTabToday)}
                  onClick={() => setMobileDay(d)}
                >
                  {WEEKDAYS_SHORT[d - 1]}
                </button>
              ))}
            </div>
            <div className={styles.dayList}>
              {valid
                .filter((s) => s.weekday === mobileDay)
                .sort((a, b) => a.start.localeCompare(b.start))
                .map((s) => block(s, false))}
              {!valid.some((s) => s.weekday === mobileDay) && (
                <p className="muted" style={{ padding: 20, textAlign: 'center' }}>
                  No classes on {WEEKDAYS_LONG[mobileDay - 1]}.
                </p>
              )}
            </div>
          </div>

          <div className={styles.summary}>
            {subjectsList.map((s) => (
              <div key={s.id} className={styles.summaryItem} data-color={s.color}>
                <span className="swatch" />
                <span className="mono">{s.code}</span>
                <span className="muted">{weeklyCount(s.id)}/week</span>
              </div>
            ))}
            <span className={clsx('muted', styles.summaryHint)}>Double-click an empty spot to add a class there.</span>
          </div>
        </>
      )}

      {editing && <ClassEditor slot={editing.slot} defaults={editing.defaults} onClose={() => setEditing(null)} />}
    </div>
  )
}
