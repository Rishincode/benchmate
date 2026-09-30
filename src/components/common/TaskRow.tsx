import clsx from 'clsx'
import { NotePencil } from '@phosphor-icons/react'
import { daysBetween, fmtMin, relativeDay, relativeDayInline, shortDate } from '../../lib/dates'
import type { Subject } from '../../lib/types'
import type { TaskView } from '../../store/hooks'
import { useUI } from '../../store/ui'
import { Check } from '../ui/Check'
import { SubjectTag } from './SubjectTag'
import styles from './TaskRow.module.css'

export function StartByPill({ task, today }: { task: TaskView; today: string }) {
  if (task.overdue) {
    const d = daysBetween(task.due, today)
    return <span className="badge badge--bad">Overdue{d > 0 ? ` · ${d}d` : ''}</span>
  }
  if (task.late) return <span className="badge badge--bad">Should’ve started</span>
  if (task.daysToStart <= 0) return <span className="badge badge--marker">Start today</span>
  if (task.daysToStart === 1) return <span className="badge badge--warn">Start tomorrow</span>
  return <span className="badge">Start by {task.daysToStart < 7 ? relativeDay(task.startBy, today) : shortDate(task.startBy)}</span>
}

export function TaskRow({ task, subject, today }: { task: TaskView; subject?: Subject; today: string }) {
  const editTask = useUI((s) => s.editTask)
  const askCompletion = useUI((s) => s.askCompletion)
  const progress = task.realistic ? Math.min(1, task.trackedMin / task.realistic) : 0

  return (
    <li className={styles.row} data-color={subject?.color ?? 'none'}>
      <Check checked={false} onChange={() => askCompletion(task.id)} label={`Mark “${task.title}” done`} />
      <button type="button" className={styles.body} onClick={() => editTask(task)}>
        <span className={styles.top}>
          <span className={styles.title}>{task.title}</span>
          <StartByPill task={task} today={today} />
        </span>
        <span className={styles.meta}>
          <SubjectTag subject={subject} />
          <span className={clsx(task.due <= today && styles.urgent)}>Due {relativeDayInline(task.due, today)}</span>
          <span className={styles.sep} />
          <span className="mono" title={task.realistic !== task.estimateMin ? `You guessed ${fmtMin(task.estimateMin)}` : undefined}>
            {task.remaining > 0 ? `${fmtMin(task.remaining)} left` : 'Time’s logged'}
            {task.realistic !== task.estimateMin && <span className={styles.adjusted}>*</span>}
          </span>
          {task.notes && <NotePencil size={14} className="muted" aria-label="Has notes" />}
        </span>
        {task.trackedMin > 0 && (
          <span className={styles.progress} aria-hidden>
            <span style={{ width: `${progress * 100}%` }} />
          </span>
        )}
      </button>
    </li>
  )
}
