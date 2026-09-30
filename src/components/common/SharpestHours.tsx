import clsx from 'clsx'
import { useMemo } from 'react'
import { fmtMin } from '../../lib/dates'
import { focusByHour, hourLabel, sharpestWindow } from '../../lib/recap'
import { useNow } from '../../store/hooks'
import { useStore } from '../../store/store'
import styles from './SharpestHours.module.css'

/** 24 bars: minutes studied per hour of day, shaded by how focused those sessions felt. */
export function SharpestHours({ days = 30 }: { days?: number }) {
  const sessions = useStore((s) => s.sessions)
  const now = useNow(60 * 60_000)
  const stats = useMemo(() => {
    const cutoff = now - days * 86_400_000
    return focusByHour(sessions.filter((s) => Date.parse(s.startedAt) >= cutoff))
  }, [sessions, days, now])
  const best = sharpestWindow(stats)
  const max = Math.max(1, ...stats.map((s) => s.minutes))

  return (
    <section className="card">
      <div className="card__head">
        <h2 className="card__title">Your sharpest hours</h2>
        <span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
          last {days} days
        </span>
      </div>
      <div className="card__body stack" style={{ gap: 12 }}>
        {best ? (
          <p style={{ fontSize: 'var(--fs-sm)' }}>
            You do your best work between{' '}
            <strong className="mark">
              {hourLabel(best.from)}–{hourLabel(best.to)}
            </strong>
            . Save your hardest subject for then.
          </p>
        ) : (
          <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
            Rate a few sessions and we’ll find when your brain actually works.
          </p>
        )}
        <div className={styles.hours} role="img" aria-label="Focus minutes by hour of day">
          {stats.map((s) => {
            const inBest = best && (s.hour === best.from || s.hour === (best.from + 1) % 24)
            return (
              <span key={s.hour} className={styles.hourCol} title={`${hourLabel(s.hour)}: ${fmtMin(s.minutes)}${s.quality ? ` · avg ${s.quality.toFixed(1)}/3` : ''}`}>
                <span
                  className={clsx(styles.hourBar, inBest && styles.hourBest)}
                  style={{ height: `${Math.max(s.minutes ? 6 : 2, (s.minutes / max) * 100)}%`, opacity: s.quality ? 0.35 + (s.quality / 3) * 0.65 : 0.35 }}
                />
              </span>
            )
          })}
        </div>
        <div className={clsx('mono', styles.hourAxis)}>
          <span>12am</span>
          <span>6am</span>
          <span>12pm</span>
          <span>6pm</span>
          <span>12am</span>
        </div>
        <p className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
          Taller = more minutes. Darker = you rated those sessions as more focused.
        </p>
      </div>
    </section>
  )
}
