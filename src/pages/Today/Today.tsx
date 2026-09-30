import clsx from 'clsx'
import { ArrowRight, Brain, Lightning, Play, Plus, SealQuestion, Warning } from '@phosphor-icons/react'
import { format, formatDistanceToNowStrict } from 'date-fns'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { SubjectTag } from '../../components/common/SubjectTag'
import { TaskRow } from '../../components/common/TaskRow'
import { Button } from '../../components/ui/Button'
import { Empty } from '../../components/ui/Empty'
import { addDaysKey, daysBetween, fmtClock, fmtMin, fromKey, greeting, isoWeekday, minutesOfDay, shortDate } from '../../lib/dates'
import { bySlipping } from '../../lib/retention'
import { nextCrunch } from '../../lib/schedule'
import {
  needsStartToday,
  useAttendance,
  useNow,
  usePlan,
  useSubjectMap,
  useTaskViews,
  useTimerView,
  useToday,
  useTopicViews,
} from '../../store/hooks'
import { useStore } from '../../store/store'
import { usePageTitle } from '../../store/title'
import { useUI } from '../../store/ui'
import { TodayClasses } from './TodayClasses'
import styles from './Today.module.css'

function joinPhrases(parts: string[]) {
  if (parts.length <= 1) return parts[0] ?? ''
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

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
  const doubts = useStore((s) => s.doubts)
  const today = useToday()
  const now = useNow(60_000)
  const subjects = useSubjectMap()
  const tasks = useTaskViews()
  const topics = useTopicViews()
  const attendance = useAttendance()
  const editTask = useUI((s) => s.editTask)
  const editDoubt = useUI((s) => s.editDoubt)
  const reviewTopic = useUI((s) => s.reviewTopic)
  usePageTitle('Today')

  const startNow = tasks.filter((t) => needsStartToday(t, today))
  const upNext = tasks.filter((t) => !startNow.includes(t)).slice(0, 3)
  const fading = useMemo(() => bySlipping(topics).slice(0, 4), [topics])
  const openDoubts = doubts.filter((d) => d.status !== 'cleared').sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  const stats = [...attendance.entries()].filter(([, a]) => a.pct !== null)
  const totalHeld = stats.reduce((n, [, a]) => n + a.held, 0)
  const totalAttended = stats.reduce((n, [, a]) => n + a.attended, 0)
  const overall = totalHeld ? (totalAttended / totalHeld) * 100 : null
  const risky = stats.filter(([, a]) => a.health !== 'safe').sort((a, b) => (a[1].pct ?? 0) - (b[1].pct ?? 0))

  const nowMin = new Date(now).getHours() * 60 + new Date(now).getMinutes()
  const classesLeft = slots.filter(
    (s) => s.weekday === isoWeekday(fromKey(today)) && minutesOfDay(s.end) > nowMin && !settings.holidays.includes(today),
  ).length

  const phrases: string[] = []
  if (classesLeft) phrases.push(`${classesLeft} ${classesLeft === 1 ? 'class' : 'classes'} left today`)
  const toStart = tasks.filter((t) => t.daysToStart <= 0).length
  if (toStart) phrases.push(`${toStart} ${toStart === 1 ? 'thing' : 'things'} to start`)
  if (fading[0]) phrases.push(`${fading[0].name} is slipping`)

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
        lede={phrases.length ? `${joinPhrases(phrases)[0].toUpperCase()}${joinPhrases(phrases).slice(1)}.` : 'Nothing urgent right now. Good time to get ahead.'}
        actions={
          <>
            <Button icon={<SealQuestion size={17} />} onClick={() => editDoubt()}>
              Log doubt
            </Button>
            <Button variant="primary" icon={<Plus size={17} />} onClick={() => editTask()}>
              New task
            </Button>
          </>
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
                  Add an assignment or lab record and we’ll tell you when to start it. Tip: press <span className="kbd">/</span> anywhere.
                </Empty>
              )}
              {upNext.length > 0 && (
                <div className={styles.upNext}>
                  <div className="eyebrow">Coming up</div>
                  <ul>
                    {upNext.map((t) => (
                      <li key={t.id} className={styles.upNextRow}>
                        <SubjectTag subject={t.subjectId ? subjects.get(t.subjectId) : undefined} />
                        <button type="button" className={styles.upNextTitle} onClick={() => editTask(t)}>
                          {t.title}
                        </button>
                        <span className="mono muted">start {shortDate(t.startBy)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className={styles.side}>
          <FocusCard />

          <section className="card">
            <div className="card__head">
              <h2 className="card__title">Slipping away</h2>
              <Link to="/memory" className={styles.headLink}>
                Fade map <ArrowRight size={14} />
              </Link>
            </div>
            <div className="card__body">
              {fading.length ? (
                <ul className={styles.fadeList}>
                  {fading.map((t) => {
                    const subject = subjects.get(t.subjectId)
                    return (
                      <li key={t.id} data-color={subject?.color ?? 'none'}>
                        <button type="button" className={styles.fadeRow} onClick={() => reviewTopic(t.id)}>
                          <span className={styles.fadeName}>
                            <strong>{t.name}</strong>
                            <span className="mono muted">{subject?.code}</span>
                          </span>
                          <span className={styles.fadeBar}>
                            <span style={{ width: `${(t.r ?? 0) * 100}%` }} />
                          </span>
                          <span className={clsx('mono', styles.fadePct)}>{Math.round((t.r ?? 0) * 100)}%</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : topics.length ? (
                <Empty icon={<Brain size={22} />} title="Nothing fading">
                  Everything you’ve studied is still above the review line.
                </Empty>
              ) : (
                <Empty
                  icon={<Brain size={22} />}
                  title="No topics yet"
                  action={
                    <Link to="/memory" className="btn btn--sm">
                      Paste your syllabus
                    </Link>
                  }
                >
                  Add your syllabus topics and we’ll show you what you’re forgetting.
                </Empty>
              )}
            </div>
          </section>

          <section className="card">
            <div className="card__head">
              <h2 className="card__title">Attendance</h2>
              <Link to="/attendance" className={styles.headLink}>
                Details <ArrowRight size={14} />
              </Link>
            </div>
            <div className="card__body">
              {overall === null ? (
                <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
                  Mark a few classes and your numbers show up here.
                </p>
              ) : (
                <>
                  <div className={styles.attTop}>
                    <span className={clsx('mono', styles.attBig, overall < settings.threshold && styles.attBad)}>
                      {overall.toFixed(1)}
                      <small>%</small>
                    </span>
                    <span className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
                      overall · need {settings.threshold}%
                    </span>
                  </div>
                  {risky.length > 0 ? (
                    <ul className={styles.attList}>
                      {risky.slice(0, 3).map(([id, a]) => (
                        <li key={id}>
                          <SubjectTag subject={subjects.get(id)} />
                          <span className={clsx('mono', a.health === 'danger' ? styles.attBad : styles.attWarn)}>{a.pct?.toFixed(1)}%</span>
                          <span className="muted">
                            {a.health === 'danger' ? (Number.isFinite(a.mustAttend) ? `attend next ${a.mustAttend}` : 'below the line') : `${a.canSkip} bunk${a.canSkip === 1 ? '' : 's'} left`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="soft" style={{ fontSize: 'var(--fs-sm)' }}>
                      Every subject is comfortably safe.
                    </p>
                  )}
                </>
              )}
            </div>
          </section>

          <section className="card">
            <div className="card__head">
              <h2 className="card__title">
                Open doubts <span className="count">{openDoubts.length}</span>
              </h2>
              <Link to="/doubts" className={styles.headLink}>
                Doubt log <ArrowRight size={14} />
              </Link>
            </div>
            <div className="card__body">
              {openDoubts.length ? (
                <ul className={styles.doubtList}>
                  {openDoubts.slice(0, 3).map((d) => (
                    <li key={d.id}>
                      <button type="button" className={styles.doubt} onClick={() => editDoubt(d)}>
                        <span className={styles.doubtQ}>{d.question}</span>
                        <span className={styles.doubtMeta}>
                          <SubjectTag subject={d.subjectId ? subjects.get(d.subjectId) : undefined} />
                          <span className="muted">{formatDistanceToNowStrict(Date.parse(d.createdAt))} old</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty icon={<SealQuestion size={22} />} title="No open doubts">
                  Log one the moment something doesn’t make sense.
                </Empty>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
