import clsx from 'clsx'
import { ArrowLeft, ArrowRight, PencilSimple, Plus, SealQuestion } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Stamp } from '../../components/common/Stamp'
import { TaskRow } from '../../components/common/TaskRow'
import { TopicTile } from '../../components/common/TopicTile'
import { Button } from '../../components/ui/Button'
import { verdict } from '../../lib/attendance'
import { daysBetween, longDate, WEEKDAYS_SHORT } from '../../lib/dates'
import { gradeOutlook } from '../../lib/grades'
import { useAttendance, useToday, useTaskViews, useTopicViews } from '../../store/hooks'
import { useStore } from '../../store/store'
import { usePageTitle } from '../../store/title'
import { useUI } from '../../store/ui'
import { NotFound } from '../NotFound'
import { AddTopics } from '../Memory/AddTopics'
import { SubjectEditor } from './SubjectEditor'
import styles from './SubjectDetail.module.css'

export function SubjectDetail() {
  const { id } = useParams()
  const subject = useStore((s) => s.subjects.find((x) => x.id === id))
  const slots = useStore((s) => s.slots)
  const doubts = useStore((s) => s.doubts)
  const settings = useStore((s) => s.settings)
  const attendance = useAttendance()
  const tasks = useTaskViews()
  const topics = useTopicViews()
  const today = useToday()
  const { editTask, editDoubt } = useUI()
  const [editing, setEditing] = useState(false)
  const [addingTopics, setAddingTopics] = useState(false)
  usePageTitle(subject?.name ?? 'Subject')

  const outlook = useMemo(
    () => (subject ? gradeOutlook(subject, settings.gradeScale, settings.minFinalPct) : null),
    [subject, settings.gradeScale, settings.minFinalPct],
  )

  if (!subject || !outlook) return <NotFound />

  const a = attendance.get(subject.id)!
  const mine = topics.filter((t) => t.subjectId === subject.id)
  const units = [...new Set(mine.map((t) => t.unit))]
  const myTasks = tasks.filter((t) => t.subjectId === subject.id)
  const myDoubts = doubts.filter((d) => d.subjectId === subject.id && d.status !== 'cleared')
  const mySlots = slots.filter((s) => s.subjectId === subject.id).sort((x, y) => x.weekday - y.weekday || x.start.localeCompare(y.start))
  const examIn = subject.examDate && subject.examDate >= today ? daysBetween(today, subject.examDate) : null
  const next = outlook.rows.find((r) => r.state === 'possible')

  return (
    <div data-color={subject.color}>
      <Link to="/subjects" className={styles.back}>
        <ArrowLeft size={14} /> All subjects
      </Link>

      <header className={styles.hero}>
        <div className={styles.heroCode}>
          <span className="mono">{subject.code}</span>
        </div>
        <div className={styles.heroText}>
          <h1>{subject.name}</h1>
          <p>
            {subject.faculty ?? 'No faculty added'} · {subject.credits} credits
            {examIn !== null && (
              <>
                {' '}
                · <strong>exam in {examIn} days</strong> ({longDate(subject.examDate as string)})
              </>
            )}
          </p>
        </div>
        <div className={styles.heroActions}>
          <Button icon={<PencilSimple size={16} />} onClick={() => setEditing(true)}>
            Edit
          </Button>
          <Button variant="primary" icon={<Plus size={16} />} onClick={() => editTask(undefined, { subjectId: subject.id })}>
            Task
          </Button>
        </div>
      </header>

      <div className={styles.grid}>
        <section className="card">
          <div className="card__head">
            <h2 className="card__title">Attendance</h2>
            <Stamp health={a.health} />
          </div>
          <div className="card__body">
            <div className={styles.big}>
              <span className="mono">{a.pct === null ? '—' : `${a.pct.toFixed(1)}%`}</span>
              <span className="muted mono">
                {a.attended}/{a.held}
              </span>
            </div>
            <p className={styles.line}>{verdict(a)}</p>
            <p className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
              {a.remaining} classes left · semester budget {Math.max(0, a.budget)} bunks
            </p>
          </div>
          <div className="card__foot">
            <span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
              {mySlots.map((s) => `${WEEKDAYS_SHORT[s.weekday - 1]} ${s.start}`).join(' · ') || 'Not on your timetable'}
            </span>
            <Link to="/attendance" className={styles.link}>
              <ArrowRight size={14} />
            </Link>
          </div>
        </section>

        <section className="card">
          <div className="card__head">
            <h2 className="card__title">Marks</h2>
            <span className="mono muted" style={{ fontSize: 'var(--fs-xs)' }}>
              {outlook.secured}/{outlook.gradedMax} so far
            </span>
          </div>
          <div className="card__body">
            <div className={styles.big}>
              <span className={styles.grade}>{outlook.ceiling?.label ?? '—'}</span>
              <span className="muted">best grade still possible</span>
            </div>
            <p className={styles.line}>
              {next ? (
                <>
                  {next.band.label} needs <strong className="mono">{next.need}/{subject.finalMax}</strong> in the end-sem.
                </>
              ) : (
                'Enter your internal marks to see what you need.'
              )}
            </p>
          </div>
          <div className="card__foot">
            <span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
              {subject.assessments.filter((x) => x.scored === null).length} assessments pending
            </span>
            <Link to="/grades" className={styles.link}>
              <ArrowRight size={14} />
            </Link>
          </div>
        </section>

        <section className={clsx('card', styles.wide)}>
          <div className="card__head">
            <h2 className="card__title">
              Open tasks <span className="count">{myTasks.length}</span>
            </h2>
          </div>
          <div className="card__body">
            {myTasks.length ? (
              <ul>
                {myTasks.map((t) => (
                  <TaskRow key={t.id} task={t} subject={subject} today={today} />
                ))}
              </ul>
            ) : (
              <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
                Nothing open for {subject.code}.
              </p>
            )}
          </div>
        </section>

        <section className={clsx('card', styles.wide)}>
          <div className="card__head">
            <h2 className="card__title">
              Topics <span className="count">{mine.length}</span>
            </h2>
            <Button size="sm" icon={<Plus size={14} />} onClick={() => setAddingTopics(true)}>
              Add
            </Button>
          </div>
          <div className="card__body stack" style={{ gap: 14 }}>
            {units.length ? (
              units.map((u) => (
                <div key={u} className={styles.unit}>
                  <div className="eyebrow">{u}</div>
                  <div className={styles.tiles}>
                    {mine
                      .filter((t) => t.unit === u)
                      .map((t) => (
                        <TopicTile key={t.id} topic={t} />
                      ))}
                  </div>
                </div>
              ))
            ) : (
              <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
                Paste the syllabus for {subject.code} to start tracking what you remember.
              </p>
            )}
          </div>
        </section>

        <section className={clsx('card', styles.wide)}>
          <div className="card__head">
            <h2 className="card__title">
              Open doubts <span className="count">{myDoubts.length}</span>
            </h2>
            <Button size="sm" icon={<SealQuestion size={14} />} onClick={() => editDoubt(undefined, { subjectId: subject.id })}>
              Log doubt
            </Button>
          </div>
          <div className="card__body">
            {myDoubts.length ? (
              <ul className={styles.doubts}>
                {myDoubts.map((d) => (
                  <li key={d.id}>
                    <button type="button" onClick={() => editDoubt(d)}>
                      <span className={clsx('badge', d.status === 'asked' ? 'badge--warn' : 'badge--bad')}>{d.status}</span>
                      <span>{d.question}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
                No open doubts. Either you get it all, or you haven’t been writing them down.
              </p>
            )}
          </div>
        </section>
      </div>

      {editing && <SubjectEditor subject={subject} onClose={() => setEditing(false)} />}
      {addingTopics && <AddTopics subjectId={subject.id} onClose={() => setAddingTopics(false)} />}
    </div>
  )
}
