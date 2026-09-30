import clsx from 'clsx'
import { format } from 'date-fns'
import { useState } from 'react'
import { addDaysKey, fmtMin, fromKey, weekStartKey } from '../../lib/dates'
import type { Task } from '../../lib/types'
import { usePlan, useSubjectMap } from '../../store/hooks'
import { useStore } from '../../store/store'
import styles from './Planner.module.css'

const DAYS = 42
const BAR_H = 112

/**
 * Six weeks of planned work, day by day. Each column is what the backwards
 * planner has put on that day, stacked by task and coloured by subject.
 */
export function CrunchRadar() {
  const { plan, weeks, today, capacity } = usePlan()
  const tasks = useStore((s) => s.tasks)
  const subjects = useSubjectMap()
  const [hover, setHover] = useState<number | null>(null)

  const byId = new Map(tasks.map((t) => [t.id, t]))
  const first = weekStartKey(today)
  const days = Array.from({ length: DAYS }, (_, i) => addDaysKey(first, i))
  const dueOn = new Map<string, Task[]>()
  for (const t of tasks) if (!t.done) dueOn.set(t.due, [...(dueOn.get(t.due) ?? []), t])

  const colorOf = (id: string) => {
    const t = byId.get(id)
    return (t?.subjectId && subjects.get(t.subjectId)?.color) || 'none'
  }

  const hoverDay = hover !== null ? days[hover] : null

  return (
    <div className={styles.radar}>
      <div className={styles.radarScroll}>
        <div className={styles.radarWeeks}>
          {weeks.map((w) => (
            <div key={w.start} className={clsx(styles.radarWeek, w.crunch && styles.radarWeekCrunch)}>
              <div className={styles.radarWeekHead}>
                <span className="mono">{format(fromKey(w.start), 'd MMM')}</span>
                {w.crunch && <span className={styles.crunchTag}>Crunch</span>}
              </div>
              <div className={styles.radarWeekLoad}>
                <span className="mono">{fmtMin(w.loadMin)}</span>
                <span className="muted"> / {fmtMin(w.capacityMin)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className={styles.radarDays} onMouseLeave={() => setHover(null)}>
          <div className={styles.capLine} style={{ bottom: BAR_H + 28 }} aria-hidden>
            <span className="mono">{fmtMin(capacity)}/day</span>
          </div>
          {days.map((d, i) => {
            const segs = plan.byDay[d] ?? []
            const load = plan.load[d] ?? 0
            const over = load > capacity
            const dues = dueOn.get(d) ?? []
            const past = d < today
            let acc = 0
            return (
              <button
                type="button"
                key={d}
                className={clsx(styles.day, past && styles.dayPast, d === today && styles.dayToday, hover === i && styles.dayHover)}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                aria-label={`${format(fromKey(d), 'EEEE d MMMM')}: ${fmtMin(load)} planned, ${dues.length} due`}
              >
                <span className={styles.dayBar} style={{ height: BAR_H }}>
                  {segs.map((s) => {
                    const h = Math.min(BAR_H - acc, (s.min / capacity) * BAR_H)
                    acc += h
                    return h > 0 ? (
                      <span key={s.id} className={styles.seg} data-color={colorOf(s.id)} style={{ height: h }} />
                    ) : null
                  })}
                  {over && <span className={styles.overflow} />}
                </span>
                <span className={styles.dueDots}>
                  {dues.slice(0, 3).map((t) => (
                    <span key={t.id} className={styles.dueDot} data-color={(t.subjectId && subjects.get(t.subjectId)?.color) || 'none'} />
                  ))}
                </span>
                <span className={clsx('mono', styles.dayNum)}>{d === today ? 'today' : format(fromKey(d), 'd')}</span>
              </button>
            )
          })}

          {hoverDay && (
            <div
              className={styles.tip}
              style={{ left: `${((hover as number) + 0.5) * (100 / DAYS)}%` }}
              data-edge={(hover as number) < 6 ? 'start' : (hover as number) > DAYS - 7 ? 'end' : undefined}
            >
              <div className={styles.tipHead}>
                <strong>{format(fromKey(hoverDay), 'EEE, d MMM')}</strong>
                <span className="mono">{fmtMin(plan.load[hoverDay] ?? 0)}</span>
              </div>
              {(plan.byDay[hoverDay] ?? []).map((s) => (
                <div key={s.id} className={styles.tipRow} data-color={colorOf(s.id)}>
                  <span className="swatch" />
                  <span className={styles.tipTitle}>{byId.get(s.id)?.title}</span>
                  <span className="mono">{fmtMin(s.min)}</span>
                </div>
              ))}
              {(dueOn.get(hoverDay) ?? []).length > 0 && (
                <div className={styles.tipDue}>
                  Due: {(dueOn.get(hoverDay) ?? []).map((t) => t.title).join(', ')}
                </div>
              )}
              {!(plan.byDay[hoverDay] ?? []).length && !(dueOn.get(hoverDay) ?? []).length && (
                <div className="muted">Nothing planned. Free day.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
