import clsx from 'clsx'
import { Books, CalendarBlank, Plus } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { Stamp } from '../../components/common/Stamp'
import { Button } from '../../components/ui/Button'
import { Empty } from '../../components/ui/Empty'
import { daysBetween } from '../../lib/dates'
import { useAttendance, useTaskViews, useToday, useTopicViews } from '../../store/hooks'
import { useStore } from '../../store/store'
import { usePageTitle } from '../../store/title'
import { SubjectEditor } from './SubjectEditor'
import styles from './Subjects.module.css'

export function Subjects() {
  usePageTitle('Subjects')
  const subjects = useStore((s) => s.subjects)
  const doubts = useStore((s) => s.doubts)
  const slots = useStore((s) => s.slots)
  const attendance = useAttendance()
  const topics = useTopicViews()
  const tasks = useTaskViews()
  const today = useToday()
  const [adding, setAdding] = useState(false)

  return (
    <div>
      <PageHeader
        eyebrow="Subjects"
        title="This semester’s lineup."
        lede="Everything else in Benchmate (classes, tasks, topics, doubts, marks) belongs to one of these."
        actions={
          <Button variant="primary" icon={<Plus size={17} />} onClick={() => setAdding(true)}>
            Add subject
          </Button>
        }
      />

      {!subjects.length ? (
        <Empty
          icon={<Books size={22} />}
          title="No subjects yet"
          action={
            <Button size="sm" variant="primary" onClick={() => setAdding(true)}>
              Add your first subject
            </Button>
          }
        >
          Start with the ones you have classes for this week.
        </Empty>
      ) : (
        <div className={styles.grid}>
          {subjects.map((s) => {
            const a = attendance.get(s.id)
            const mine = topics.filter((t) => t.subjectId === s.id)
            const studied = mine.filter((t) => t.r !== null)
            const recall = studied.length ? studied.reduce((n, t) => n + (t.r as number), 0) / studied.length : null
            const open = tasks.filter((t) => t.subjectId === s.id).length
            const q = doubts.filter((d) => d.subjectId === s.id && d.status !== 'cleared').length
            const perWeek = slots.filter((x) => x.subjectId === s.id).length
            const examIn = s.examDate && s.examDate >= today ? daysBetween(today, s.examDate) : null
            return (
              <Link key={s.id} to={`/subjects/${s.id}`} className={styles.card} data-color={s.color}>
                <div className={styles.top}>
                  <span className={clsx('mono', styles.code)}>{s.code}</span>
                  {a && a.health !== 'none' && <Stamp health={a.health} className={styles.stamp} />}
                </div>
                <div className={styles.body}>
                  <h2 className={styles.name}>{s.name}</h2>
                  <p className={styles.faculty}>
                    {s.faculty ?? 'No faculty added'} · {s.credits} cr · {perWeek}/wk
                  </p>
                  <dl className={styles.stats}>
                    <div>
                      <dt>Attendance</dt>
                      <dd className="mono">{a?.pct == null ? '—' : `${a.pct.toFixed(0)}%`}</dd>
                    </div>
                    <div>
                      <dt>Recall</dt>
                      <dd className="mono">{recall === null ? '—' : `${Math.round(recall * 100)}%`}</dd>
                    </div>
                    <div>
                      <dt>Tasks</dt>
                      <dd className="mono">{open}</dd>
                    </div>
                    <div>
                      <dt>Doubts</dt>
                      <dd className="mono">{q}</dd>
                    </div>
                  </dl>
                  {examIn !== null && (
                    <span className={styles.exam}>
                      <CalendarBlank size={13} /> Exam in {examIn} day{examIn === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
              </Link>
            )
          })}
          <button type="button" className={styles.add} onClick={() => setAdding(true)}>
            <Plus size={22} />
            Add subject
          </button>
        </div>
      )}
      {adding && <SubjectEditor onClose={() => setAdding(false)} />}
    </div>
  )
}
