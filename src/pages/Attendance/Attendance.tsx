import clsx from 'clsx'
import { Books, CaretDown, Check, ClockCounterClockwise, Minus, Plus, X } from '@phosphor-icons/react'
import { format } from 'date-fns'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { Stamp } from '../../components/common/Stamp'
import { Empty } from '../../components/ui/Empty'
import { pctAfter, verdict, type AttendanceStats } from '../../lib/attendance'
import { fromKey, longDate, shortDate } from '../../lib/dates'
import type { Subject } from '../../lib/types'
import { useAttendance, useToday } from '../../store/hooks'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { usePageTitle } from '../../store/title'
import styles from './Attendance.module.css'

function SubjectCard({ subject, stats, threshold }: { subject: Subject; stats: AttendanceStats; threshold: number }) {
  const [skip, setSkip] = useState(1)
  const [showLog, setShowLog] = useState(false)
  const addManualMark = useStore((s) => s.addManualMark)
  const deleteMark = useStore((s) => s.deleteMark)
  const marks = useStore((s) => s.marks)
  const today = useToday()
  const endDate = useStore((s) => s.settings.semesterEnd)

  const after = pctAfter(stats.attended, stats.held, skip)
  const history = marks
    .filter((m) => m.subjectId === subject.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8)

  const pct = stats.pct ?? 0

  return (
    <article className={clsx('card', styles.card)} data-color={subject.color}>
      <div className={styles.band} />
      <header className={styles.head}>
        <div className={styles.name}>
          <span className="mono">{subject.code}</span>
          <strong>{subject.name}</strong>
        </div>
        <Stamp health={stats.health} className={styles.stamp} />
      </header>

      <div className={styles.numbers}>
        <span className={clsx('mono', styles.pct, stats.health === 'danger' && styles.pctBad)}>
          {stats.pct === null ? '—' : stats.pct.toFixed(1)}
          {stats.pct !== null && <small>%</small>}
        </span>
        <span className={clsx('mono', styles.count)}>
          {stats.attended}
          <span className="muted"> / {stats.held}</span>
        </span>
      </div>

      <div className={styles.meter}>
        <span className={styles.meterFill} style={{ width: `${Math.min(100, pct)}%` }} />
        <span className={styles.meterTick} style={{ left: `${threshold}%` }}>
          <span className="mono">{threshold}</span>
        </span>
      </div>

      <p className={styles.verdict}>{verdict(stats)}</p>

      <div className={styles.outlook}>
        <div>
          <span className="eyebrow">Left this sem</span>
          <strong className="mono">{stats.remaining}</strong>
        </div>
        <div>
          <span className="eyebrow">Best case</span>
          <strong className="mono">{stats.bestCase === null ? '—' : `${stats.bestCase.toFixed(1)}%`}</strong>
        </div>
        <div>
          <span className="eyebrow">Sem budget</span>
          <strong className={clsx('mono', stats.budget < 0 && styles.bad)}>{stats.budget < 0 ? 'None' : stats.budget}</strong>
        </div>
      </div>

      {stats.remaining > 0 && (
        <p className={styles.budgetLine}>
          {stats.budget < 0 ? (
            <>
              Even attending every remaining class, you’d finish at {stats.bestCase?.toFixed(1)}%. Talk to{' '}
              {subject.faculty ?? 'your faculty'} about condonation early.
            </>
          ) : stats.budget === 0 ? (
            <>You need every remaining class until {shortDate(endDate)} to finish at {threshold}%.</>
          ) : (
            <>
              Spread across the semester, you can miss <strong>{stats.budget}</strong> of the {stats.remaining} classes left and still
              finish at {threshold}%.
            </>
          )}
        </p>
      )}

      {stats.pct !== null && (
        <div className={styles.whatIf}>
          <span className={styles.whatIfLabel}>If I skip the next</span>
          <span className={styles.stepper}>
            <button type="button" aria-label="Fewer" onClick={() => setSkip((n) => Math.max(1, n - 1))}>
              <Minus size={12} />
            </button>
            <span className="mono">{skip}</span>
            <button type="button" aria-label="More" onClick={() => setSkip((n) => Math.min(30, n + 1))}>
              <Plus size={12} />
            </button>
          </span>
          <span className={clsx('mono', styles.whatIfResult, after !== null && after < threshold && styles.bad)}>
            → {after?.toFixed(1)}%
          </span>
        </div>
      )}

      <footer className={styles.foot}>
        <div className={styles.quick}>
          <button
            type="button"
            className={styles.quickBtn}
            onClick={() => {
              addManualMark(subject.id, today, 'present')
              toast(`${subject.code}: extra class marked as attended`)
            }}
          >
            <Check size={14} /> Attended
          </button>
          <button
            type="button"
            className={styles.quickBtn}
            onClick={() => {
              addManualMark(subject.id, today, 'absent')
              toast(`${subject.code}: marked as missed`)
            }}
          >
            <X size={14} /> Missed
          </button>
        </div>
        <button type="button" className={styles.logToggle} aria-expanded={showLog} onClick={() => setShowLog((v) => !v)}>
          <ClockCounterClockwise size={14} /> Log
          <CaretDown size={12} style={{ rotate: showLog ? '180deg' : '0deg', transition: 'rotate .2s' }} />
        </button>
      </footer>

      {showLog && (
        <ul className={styles.log}>
          {history.length === 0 && <li className={clsx('muted', styles.logNote)}>Nothing logged in the app yet.</li>}
          {history.map((m) => (
            <li key={m.id}>
              <span className={clsx(styles.logDot, styles[`log_${m.status}`])} />
              <span className="mono">{format(fromKey(m.date), 'EEE d MMM')}</span>
              <span className="muted">{m.status === 'present' ? 'Attended' : m.status === 'absent' ? 'Missed' : 'Cancelled'}</span>
              <button type="button" className="icon-btn icon-btn--sm" aria-label="Remove entry" onClick={() => deleteMark(m.id)}>
                <X size={12} />
              </button>
            </li>
          ))}
          {subject.baseHeld > 0 && (
            <li className={clsx('muted', styles.logNote)}>
              + {subject.baseAttended}/{subject.baseHeld} from before you started tracking ·{' '}
              <Link to={`/subjects/${subject.id}`} style={{ textDecoration: 'underline' }}>
                edit
              </Link>
            </li>
          )}
        </ul>
      )}
    </article>
  )
}

export function Attendance() {
  usePageTitle('Bunk budget')
  const subjects = useStore((s) => s.subjects)
  const settings = useStore((s) => s.settings)
  const slots = useStore((s) => s.slots)
  const attendance = useAttendance()

  const all = subjects.map((s) => ({ subject: s, stats: attendance.get(s.id)! }))
  const held = all.reduce((n, x) => n + x.stats.held, 0)
  const attended = all.reduce((n, x) => n + x.stats.attended, 0)
  const overall = held ? (attended / held) * 100 : null
  const budget = all.reduce((n, x) => n + Math.max(0, x.stats.budget), 0)
  const atRisk = all.filter((x) => x.stats.health === 'danger').length
  const remaining = all.reduce((n, x) => n + x.stats.remaining, 0)
  const order = { danger: 0, careful: 1, safe: 2, none: 3 }
  const sorted = [...all].sort((a, b) => order[a.stats.health] - order[b.stats.health] || (a.stats.pct ?? 0) - (b.stats.pct ?? 0))

  return (
    <div>
      <PageHeader
        eyebrow="Bunk budget"
        title={
          <>
            Skip smart, <span className="mark">not blind</span>.
          </>
        }
        lede={`Based on what you’ve attended so far and every class left on your timetable until ${longDate(settings.semesterEnd)}. The line is ${settings.threshold}%.`}
      />

      {!subjects.length ? (
        <Empty
          icon={<Books size={22} />}
          title="No subjects yet"
          action={
            <Link to="/subjects" className="btn btn--primary btn--sm">
              Add subjects
            </Link>
          }
        >
          Add your subjects and timetable, then mark classes from the Today page.
        </Empty>
      ) : (
        <>
          <div className={styles.summary}>
            <div className={styles.stat}>
              <span className="eyebrow">Overall</span>
              <span className={clsx('mono', styles.statBig, overall !== null && overall < settings.threshold && styles.bad)}>
                {overall === null ? '—' : overall.toFixed(1)}
                <small>%</small>
              </span>
              <span className="muted">
                {attended} of {held} classes
              </span>
            </div>
            <div className={clsx(styles.stat, styles.statMarker)}>
              <span className="eyebrow">Bunks in the bank</span>
              <span className={clsx('mono', styles.statBig)}>{budget}</span>
              <span>across the rest of the semester</span>
            </div>
            <div className={styles.stat}>
              <span className="eyebrow">At risk</span>
              <span className={clsx('mono', styles.statBig, atRisk > 0 && styles.bad)}>{atRisk}</span>
              <span className="muted">{atRisk === 1 ? 'subject below the line' : 'subjects below the line'}</span>
            </div>
            <div className={styles.stat}>
              <span className="eyebrow">Classes left</span>
              <span className={clsx('mono', styles.statBig)}>{remaining}</span>
              <span className="muted">until {shortDate(settings.semesterEnd)}</span>
            </div>
          </div>

          {!slots.length && (
            <div className="note note--info" style={{ marginBottom: 20 }}>
              <ClockCounterClockwise size={18} />
              <span>
                Add your <Link to="/timetable" style={{ textDecoration: 'underline' }}>timetable</Link> to see semester-end
                projections and budgets.
              </span>
            </div>
          )}

          <div className={styles.grid}>
            {sorted.map(({ subject, stats }) => (
              <SubjectCard key={subject.id} subject={subject} stats={stats} threshold={settings.threshold} />
            ))}
          </div>
          <p className="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 18 }}>
            Holidays you add in Settings are left out of “classes left”. Cancelled classes don’t count either way.
          </p>
        </>
      )}
    </div>
  )
}
