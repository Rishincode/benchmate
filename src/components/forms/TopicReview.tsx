import clsx from 'clsx'
import { CalendarCheck, SealQuestion, Trash } from '@phosphor-icons/react'
import { format, formatDistanceToNowStrict } from 'date-fns'
import { daysBetween, fromKey, shortDate, todayKey } from '../../lib/dates'
import {
  BAND_LABEL,
  band,
  daysUntil,
  EXAM_TARGET,
  forecastOn,
  GRADE_HINTS,
  GRADE_LABELS,
  nextStability,
  retention,
  reviewByForExam,
} from '../../lib/retention'
import type { RecallGrade } from '../../lib/types'
import { useNow } from '../../store/hooks'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { useUI } from '../../store/ui'
import { withUndo } from '../../store/undo'
import { RetentionCurve } from '../common/RetentionCurve'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import styles from './TopicReview.module.css'

const fmtDays = (d: number) => {
  if (d < 1) return `${Math.max(1, Math.round(d * 24))}h`
  if (d < 14) return `${Math.round(d)}d`
  if (d < 60) return `${Math.round(d / 7)}w`
  return `${Math.round(d / 30)}mo`
}

export function TopicReview({ topicId, onClose }: { topicId: string; onClose: () => void }) {
  const topic = useStore((s) => s.topics.find((t) => t.id === topicId))
  const subject = useStore((s) => s.subjects.find((x) => x.id === topic?.subjectId))
  const reviewTopic = useStore((s) => s.reviewTopic)
  const deleteTopic = useStore((s) => s.deleteTopic)
  const editDoubt = useUI((s) => s.editDoubt)
  const now = useNow(60_000)
  if (!topic) return null

  const r = retention(topic, now)
  const b = band(r)
  const exam = subject?.examDate && subject.examDate >= todayKey() ? subject.examDate : undefined
  const examR = exam ? forecastOn(topic, exam) : null
  const reviewBy = exam ? reviewByForExam(topic, exam, now) : null

  const grade = (g: RecallGrade) => {
    reviewTopic(topic.id, g)
    const s = nextStability(topic.stability, g, r)
    toast(`${topic.name}: next review in ${fmtDays(daysUntil(s))}`, { tone: g >= 2 ? 'good' : 'default' })
    onClose()
  }

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={topic.name}
      subtitle={
        <>
          {subject ? `${subject.code} · ` : ''}
          {topic.unit}
        </>
      }
      footerSplit
      footer={
        <>
          <Button
            variant="ghost"
            icon={<Trash size={16} />}
            onClick={() => {
              onClose()
              withUndo('Topic removed', () => deleteTopic(topic.id))
            }}
          >
            Remove topic
          </Button>
          <Button
            icon={<SealQuestion size={16} />}
            onClick={() => {
              onClose()
              editDoubt(undefined, { subjectId: topic.subjectId, topicId: topic.id })
            }}
          >
            Log a doubt
          </Button>
        </>
      }
    >
      <div className={styles.wrap} data-color={subject?.color ?? 'none'}>
        <div className={styles.stats}>
          <div>
            <div className="eyebrow">In your head right now</div>
            <div className={styles.big}>
              <span className="mono">{r === null ? '—' : `${Math.round(r * 100)}%`}</span>
              <span className={clsx('badge', b === 'fading' && 'badge--warn', b === 'faded' && 'badge--bad', (b === 'fresh' || b === 'good') && 'badge--good')}>
                {BAND_LABEL[b]}
              </span>
            </div>
          </div>
          <div className={styles.meta}>
            <div>
              <span className="muted">Last studied</span>
              <strong>{topic.lastReviewed ? formatDistanceToNowStrict(Date.parse(topic.lastReviewed), { addSuffix: true }) : 'Never'}</strong>
            </div>
            <div>
              <span className="muted">Reviews</span>
              <strong className="mono">{topic.reviews.length}</strong>
            </div>
            <div>
              <span className="muted">Half-life</span>
              <strong className="mono">{topic.lastReviewed ? fmtDays(daysUntil(topic.stability, 0.5)) : '—'}</strong>
            </div>
          </div>
        </div>

        <div className={styles.chart}>
          <RetentionCurve topic={topic} examDay={exam} now={now} />
        </div>

        {exam && (
          <div className={clsx('note', examR !== null && examR >= EXAM_TARGET ? 'note--good' : examR === null ? 'note--info' : '')}>
            <CalendarCheck size={18} weight="fill" />
            <span>
              {examR === null ? (
                <>
                  Exam on <strong>{shortDate(exam)}</strong> ({daysBetween(todayKey(), exam)} days). Start this topic soon so there’s
                  time for two or three reviews.
                </>
              ) : examR >= EXAM_TARGET ? (
                <>
                  On exam day ({shortDate(exam)}) you’d still recall about <strong>{Math.round(examR * 100)}%</strong>. You’re set.
                </>
              ) : (
                <>
                  Left alone, you’d walk into the {shortDate(exam)} exam remembering only{' '}
                  <strong>{Math.round(examR * 100)}%</strong>.
                  {reviewBy && (
                    <>
                      {' '}
                      Review it by <strong>{format(reviewBy, 'EEE d MMM')}</strong> to go in at {Math.round(EXAM_TARGET * 100)}%+.
                    </>
                  )}
                </>
              )}
            </span>
          </div>
        )}

        <div>
          <div className={styles.askTitle}>
            {topic.lastReviewed ? 'Close your notes. Try to explain it. How did it go?' : 'How well do you know it right now?'}
          </div>
          <div className={styles.grades}>
            {([0, 1, 2, 3] as RecallGrade[]).map((g) => {
              const s = nextStability(topic.stability, g, r)
              return (
                <button key={g} type="button" className={clsx(styles.grade, styles[`g${g}`])} onClick={() => grade(g)}>
                  <span className={styles.gradeLabel}>{GRADE_LABELS[g]}</span>
                  <span className={styles.gradeHint}>{GRADE_HINTS[g]}</span>
                  <span className={clsx('mono', styles.gradeNext)}>next in {fmtDays(daysUntil(s))}</span>
                </button>
              )
            })}
          </div>
        </div>
        {exam && examR !== null && (
          <p className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
            Exam date comes from {subject?.code}’s settings · {format(fromKey(exam), 'EEEE, d MMMM')}
          </p>
        )}
      </div>
    </Modal>
  )
}
