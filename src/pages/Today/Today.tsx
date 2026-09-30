import clsx from 'clsx'
import { ArrowRight, Lightning, Play, Plus, Warning } from '@phosphor-icons/react'
import { format } from 'date-fns'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { SubjectTag } from '../../components/common/SubjectTag'
import { TaskRow } from '../../components/common/TaskRow'
import { Button } from '../../components/ui/Button'
import { Empty } from '../../components/ui/Empty'
import { addDaysKey, daysBetween, fmtClock, fmtMin, fromKey, greeting, isoWeekday, minutesOfDay, shortDate } from '../../lib/dates'
import { nextCrunch } from '../../lib/schedule'
import {
  needsStartToday,
  useNow,
  usePlan,
  useSubjectMap,
  useTaskViews,
  useTimerView,
  useToday,
} from '../../store/hooks'
import { useStore } from '../../store/store'
import { usePageTitle } from '../../store/title'
import { useUI } from '../../store/ui'
import { TodayClasses } from './TodayClasses'
import styles from './Today.module.css'

function CrunchBanner() {
  const { weeks, plan, open, today, capacity } = usePlan()
  const tasks = useTaskViews()
  const crunch = nextCrunch(weeks, today)

  if (plan.overflowMin > 0) {
    return (
      <div className={clsx(styles.banner, styles.bannerBad)} role="status">
        <Warning size={22} weight="fill" />
        <div>
          <strong>You’re {fmtMin(plan.overflowMin)} behind.</strong> At {fmtMin(capacity)} a day, some deadlines won’t fit
          any more. Either study a bit longer each day or push something back.
        </div>
        <Link to="/planner" className="btn btn--sm">
          Open planner
        </Link>
      </div>
    )
  }
  if (!crunch || crunch.inDays > 21) return null

  const end = addDaysKey(crunch.week.start, 6)
  const inWeek = open.filter((t) => t.due >= crunch.week.start && t.due <= end)
  const first = tasks.filter((t) => inWeek.some((x) => x.id === t.id)).sort((a, b) => a.startBy.localeCompare(b.startBy))[0]

  return (
    <div className={styles.banner} role="status">
      <Lightning size={22} weight="fill" />
      <div>
        <strong>
          Crunch week {crunch.inDays <= 0 ? 'now' : 'ahead'}: {shortDate(crunch.week.start)}–{shortDate(end)}.
        </strong>{' '}
        {crunch.week.deadlines} deadlines and {fmtMin(crunch.week.loadMin)} of work, which is {Math.round(crunch.week.utilization * 100)}% of your
        study time that week.
        {first && (
          <>
            {' '}
            Get <em>“{first.title}”</em> going by {daysBetween(today, first.startBy) <= 0 ? 'today' : shortDate(first.startBy)}.
          </>
        )}
      </div>
      <Link to="/planner" className="btn btn--sm">
        See radar
      </Link>
    </div>
  )
}

function FocusCard() {
  const { timer, left, progress } = useTimerView()
  const subjects = useStore((s) => s.subjects)
  const focusMin = useStore((s) => s.settings.focusMin)
  const startTimer = useStore((s) => s.startTimer)
  const subjectMap = useSubjectMap()
  const navigate = useNavigate()
  const [pick, setPick] = useState<string | undefined>(timer.link.subjectId)

  if (timer.phase !== 'idle') {
    const subject = timer.link.subjectId ? subjectMap.get(timer.link.subjectId) : undefined
    return (
      <Link to="/focus" className={clsx('card card--ink', styles.focusCard)}>
        <div className={styles.focusTop}>
          <span className={styles.focusEyebrow}>{timer.phase === 'break' ? 'On a break' : timer.running ? 'Focusing' : 'Paused'}</span>
          {subject && <SubjectTag subject={subject} />}
        </div>
        <div className={clsx('mono', styles.focusClock)}>{fmtClock(left)}</div>
        <div className={styles.focusTrack}>
          <span style={{ width: `${progress * 100}%` }} />
        </div>
        <span className={styles.focusLink}>
          Open timer <ArrowRight size={14} />
        </span>
      </Link>
    )
  }

  return (
    <div className={clsx('card card--ink', styles.focusCard)}>
      <div className={styles.focusTop}>
        <span className={styles.focusEyebrow}>Focus session</span>
        <span className="mono" style={{ opacity: 0.6, fontSize: 12 }}>
          {focusMin}:00
        </span>
      </div>
      <p className={styles.focusAsk}>What are you studying?</p>
      <div className={styles.focusSubjects}>
        {subjects.map((s) => (
          <button
            key={s.id}
            type="button"
            data-color={s.color}
            className={styles.focusChip}
            aria-pressed={pick === s.id}
            onClick={() => setPick(pick === s.id ? undefined : s.id)}
          >
            {s.code}
          </button>
        ))}
      </div>
      <Button
        variant="accent"
        block
        icon={<Play size={16} weight="fill" />}
        onClick={() => {
          startTimer({ subjectId: pick })
          navigate('/focus')
        }}
      >
        Start {focusMin} minutes
      </Button>
    </div>
  )
}

export function Today() {
  const name = useStore((s) => s.settings.name)
  const settings = useStore((s) => s.settings)
  const slots = useStore((s) => s.slots)
  const today = useToday()
  const now = useNow(60_000)
  const subjects = useSubjectMap()
  const tasks = useTaskViews()
  const editTask = useUI((s) => s.editTask)
  usePageTitle('Today')

  const startNow = tasks.filter((t) => needsStartToday(t, today))

  const nowMin = new Date(now).getHours() * 60 + new Date(now).getMinutes()
  const classesLeft = slots.filter(
    (s) => s.weekday === isoWeekday(fromKey(today)) && minutesOfDay(s.end) > nowMin && !settings.holidays.includes(today),
  ).length

  const phrases: string[] = []
  if (classesLeft) phrases.push(`${classesLeft} ${classesLeft === 1 ? 'class' : 'classes'} left today`)
  if (startNow.length) phrases.push(`${startNow.length} ${startNow.length === 1 ? 'thing' : 'things'} to start`)
  const lede = phrases.length ? `${phrases.join(' and ')}.` : 'Nothing urgent right now. Good time to get ahead.'

  const semWeek = Math.max(1, Math.floor(daysBetween(settings.semesterStart, today) / 7) + 1)

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow={
          <>
            {format(fromKey(today), 'EEEE · d MMMM')} <span aria-hidden>·</span> Week {semWeek}
          </>
        }
        title={
          <>
            {greeting(new Date(now))}
            {name ? `, ${name}` : ''}.
          </>
        }
        lede={lede[0].toUpperCase() + lede.slice(1)}
        actions={
          <Button variant="primary" icon={<Plus size={17} />} onClick={() => editTask()}>
            New task
          </Button>
        }
      />

      <CrunchBanner />

      <div className={styles.grid}>
        <div className={styles.main}>
          <section className="card">
            <div className="card__head">
              <h2 className="card__title">Classes today</h2>
              <Link to="/attendance" className={styles.headLink}>
                Bunk budget <ArrowRight size={14} />
              </Link>
            </div>
            <div className="card__body">
              <TodayClasses day={today} />
            </div>
          </section>

          <section className="card">
            <div className="card__head">
              <h2 className="card__title">
                Start these now <span className="count">{startNow.length}</span>
              </h2>
              <Link to="/planner" className={styles.headLink}>
                Planner <ArrowRight size={14} />
              </Link>
            </div>
            <div className="card__body">
              {startNow.length ? (
                <ul>
                  {startNow.slice(0, 6).map((t) => (
                    <TaskRow key={t.id} task={t} subject={t.subjectId ? subjects.get(t.subjectId) : undefined} today={today} />
                  ))}
                </ul>
              ) : tasks.length ? (
                <Empty icon={<Lightning size={22} />} title="Nothing needs starting today">
                  Every task has room before its start-by date.
                </Empty>
              ) : (
                <Empty
                  icon={<Lightning size={22} />}
                  title="No tasks yet"
                  action={
                    <Button size="sm" variant="primary" onClick={() => editTask()}>
                      Add a task
                    </Button>
                  }
                >
                  Add an assignment or lab record and we’ll tell you when to start it.
                </Empty>
              )}
            </div>
          </section>
        </div>

        <aside className={styles.side}>
          <FocusCard />
        </aside>
      </div>
    </div>
  )
}
