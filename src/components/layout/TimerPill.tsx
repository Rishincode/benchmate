import clsx from 'clsx'
import { Coffee, Pause, Play } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import { fmtClock } from '../../lib/dates'
import { useSubjectMap, useTimerView } from '../../store/hooks'
import { useStore } from '../../store/store'
import styles from './TimerPill.module.css'

/** Compact live timer shown in the chrome while a session is on. */
export function TimerPill({ variant }: { variant: 'sidebar' | 'topbar' }) {
  const { timer, left } = useTimerView()
  const subjects = useSubjectMap()
  const pause = useStore((s) => s.pauseTimer)
  const resume = useStore((s) => s.resumeTimer)
  if (timer.phase === 'idle') return null

  const subject = timer.link.subjectId ? subjects.get(timer.link.subjectId) : undefined
  const isBreak = timer.phase === 'break'

  return (
    <div className={clsx(styles.pill, styles[variant], isBreak && styles.break)} data-color={subject?.color ?? 'none'}>
      <Link to="/focus" className={styles.main} aria-label="Open focus timer">
        <span className={clsx(styles.dot, timer.running && styles.live)} />
        <span className={clsx('mono', styles.time)}>{fmtClock(left)}</span>
        {variant === 'sidebar' && (
          <span className={styles.what}>{isBreak ? 'Break' : (subject?.code ?? 'Focus')}</span>
        )}
      </Link>
      {isBreak ? (
        <Coffee size={16} className={styles.icon} aria-hidden />
      ) : (
        <button
          type="button"
          className={styles.toggle}
          aria-label={timer.running ? 'Pause timer' : 'Resume timer'}
          onClick={() => (timer.running ? pause() : resume())}
        >
          {timer.running ? <Pause size={14} weight="fill" /> : <Play size={14} weight="fill" />}
        </button>
      )}
    </div>
  )
}
