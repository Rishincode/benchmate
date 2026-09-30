import clsx from 'clsx'
import { ArrowCounterClockwise, CheckCircle, Info, ListChecks, Plus, Scales } from '@phosphor-icons/react'
import { format } from 'date-fns'
import { useMemo, useState } from 'react'
import { PageHeader } from '../../components/common/PageHeader'
import { SubjectTag } from '../../components/common/SubjectTag'
import { TaskRow } from '../../components/common/TaskRow'
import { Button } from '../../components/ui/Button'
import { Empty } from '../../components/ui/Empty'
import { Segmented } from '../../components/ui/Segmented'
import { describeBias, MIN_SAMPLES } from '../../lib/calibration'
import { fmtMin, relativeDayInline, shortDate } from '../../lib/dates'
import { TASK_KIND_LABEL } from '../../lib/labels'
import { TASK_KINDS } from '../../lib/types'
import { needsStartToday, useCalibration, usePlan, useSubjectMap, useTaskViews, useToday, type TaskView } from '../../store/hooks'
import { useStore } from '../../store/store'
import { usePageTitle } from '../../store/title'
import { useUI } from '../../store/ui'
import { CrunchRadar } from './CrunchRadar'
import styles from './Planner.module.css'

type View = 'next' | 'due' | 'done'

function Group({ title, hint, tasks, today }: { title: string; hint?: string; tasks: TaskView[]; today: string }) {
  const subjects = useSubjectMap()
  if (!tasks.length) return null
  return (
    <section className={styles.group}>
      <div className={styles.groupHead}>
        <h3>
          {title} <span className="count">{tasks.length}</span>
        </h3>
        {hint && <span className="muted">{hint}</span>}
      </div>
      <ul>
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} subject={t.subjectId ? subjects.get(t.subjectId) : undefined} today={today} />
        ))}
      </ul>
    </section>
  )
}

function DoneList() {
  const tasks = useStore((s) => s.tasks)
  const reopen = useStore((s) => s.reopenTask)
  const subjects = useSubjectMap()
  const done = useMemo(
    () => tasks.filter((t) => t.done).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')),
    [tasks],
  )
  if (!done.length)
    return (
      <Empty icon={<CheckCircle size={22} />} title="Nothing finished yet">
        Ticked-off tasks land here, with how long they really took.
      </Empty>
    )
  return (
    <ul className={styles.doneList}>
      {done.map((t) => {
        const diff = t.actualMin ? t.actualMin / t.estimateMin - 1 : null
        return (
          <li key={t.id} className={styles.doneRow}>
            <CheckCircle size={20} weight="fill" className={styles.doneIcon} />
            <div className={styles.doneBody}>
              <span className={styles.doneTitle}>{t.title}</span>
              <span className={styles.doneMeta}>
                <SubjectTag subject={t.subjectId ? subjects.get(t.subjectId) : undefined} />
                <span>{t.doneAt ? format(Date.parse(t.doneAt), 'd MMM') : ''}</span>
                <span className="mono">
                  guessed {fmtMin(t.estimateMin)}
                  {t.actualMin ? ` → took ${fmtMin(t.actualMin)}` : ''}
                </span>
                {diff !== null && Math.abs(diff) >= 0.1 && (
                  <span className={clsx('badge', diff > 0 ? 'badge--warn' : 'badge--good')}>
                    {diff > 0 ? '+' : ''}
                    {Math.round(diff * 100)}%
                  </span>
                )}
              </span>
            </div>
            <button type="button" className="icon-btn" aria-label="Mark as not done" title="Reopen" onClick={() => reopen(t.id)}>
              <ArrowCounterClockwise size={16} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function RealityCheck() {
  const cal = useCalibration()
  const kinds = TASK_KINDS.filter((k) => cal.byKind[k] && (cal.byKind[k]?.samples ?? 0) > 0)
  const max = Math.max(2, ...kinds.map((k) => cal.byKind[k]!.ratio))

  return (
    <section className="card">
      <div className="card__head">
        <h2 className="card__title">
          <Scales size={18} /> Reality check
        </h2>
      </div>
      <div className="card__body stack" style={{ gap: 14 }}>
        {cal.overall.samples < MIN_SAMPLES ? (
          <p className="soft" style={{ fontSize: 'var(--fs-sm)' }}>
            Each time you finish a task we ask how long it really took. After {MIN_SAMPLES} answers we start correcting your
            estimates. {cal.overall.samples ? `${MIN_SAMPLES - cal.overall.samples} to go.` : ''}
          </p>
        ) : (
          <>
            <p className={styles.bigBias}>
              <span className="mono">{cal.overall.ratio.toFixed(1)}×</span>
              <span>{describeBias(cal.overall.ratio)}, across your last {cal.overall.samples} tasks.</span>
            </p>
            <ul className={styles.biasList}>
              {kinds.map((k) => {
                const b = cal.byKind[k]!
                const used = b.samples >= MIN_SAMPLES
                return (
                  <li key={k} className={clsx(!used && styles.biasWeak)}>
                    <span className={styles.biasKind}>{TASK_KIND_LABEL[k]}</span>
                    <span className={styles.biasTrack}>
                      <span className={styles.biasOne} style={{ left: `${(1 / max) * 100}%` }} />
                      <span
                        className={clsx(styles.biasFill, b.ratio > 1.1 && styles.biasOver, b.ratio < 0.9 && styles.biasUnder)}
                        style={{ width: `${(b.ratio / max) * 100}%` }}
                      />
                    </span>
                    <span className="mono">{b.ratio.toFixed(1)}×</span>
                  </li>
                )
              })}
            </ul>
            <p className="muted" style={{ fontSize: 'var(--fs-xs)', display: 'flex', gap: 6 }}>
              <Info size={14} style={{ flexShrink: 0, marginTop: 2 }} />
              Time left on each task (marked *) already includes this correction. Faded rows don’t have enough data yet.
            </p>
          </>
        )}
      </div>
    </section>
  )
}

function Capacity() {
  const capacity = useStore((s) => s.settings.dailyCapacityMin)
  const update = useStore((s) => s.updateSettings)
  const { plan } = usePlan()
  return (
    <section className="card">
      <div className="card__head">
        <h2 className="card__title">Study time per day</h2>
        <span className="mono" style={{ fontWeight: 700 }}>
          {fmtMin(capacity)}
        </span>
      </div>
      <div className="card__body stack" style={{ gap: 10 }}>
        <input
          type="range"
          min={30}
          max={480}
          step={15}
          value={capacity}
          onChange={(e) => update({ dailyCapacityMin: Number(e.target.value) })}
          className={styles.range}
          aria-label="Study time per day"
        />
        <p className="soft" style={{ fontSize: 'var(--fs-sm)' }}>
          Outside class hours. Drag it and watch the radar and start-by dates move.
          {plan.overflowMin > 0 && (
            <strong style={{ color: 'var(--bad)' }}> You need about {fmtMin(plan.overflowMin)} more than this allows.</strong>
          )}
        </p>
      </div>
    </section>
  )
}

export function Planner() {
  usePageTitle('Planner')
  const [view, setView] = useState<View>('next')
  const tasks = useTaskViews()
  const today = useToday()
  const doneCount = useStore((s) => s.tasks.filter((t) => t.done).length)
  const editTask = useUI((s) => s.editTask)
  const { weeks } = usePlan()
  const crunchCount = weeks.filter((w) => w.crunch).length

  const now = tasks.filter((t) => needsStartToday(t, today))
  const week = tasks.filter((t) => !now.includes(t) && t.daysToStart <= 7)
  const later = tasks.filter((t) => !now.includes(t) && !week.includes(t))
  const byDue = [...tasks].sort((a, b) => a.due.localeCompare(b.due))

  return (
    <div>
      <PageHeader
        eyebrow="Planner"
        title={
          <>
            Due dates lie. <span className="mark">Start‑by</span> dates don’t.
          </>
        }
        lede="Every task is worked back from its deadline into the time you actually have each day, so you can see when to start, not just when it’s due."
        actions={
          <Button variant="primary" icon={<Plus size={17} />} onClick={() => editTask()}>
            New task
          </Button>
        }
      />

      <section className={clsx('card', styles.radarCard)}>
        <div className="card__head">
          <h2 className="card__title">Crunch radar</h2>
          <span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
            Next 6 weeks · {crunchCount ? `${crunchCount} crunch week${crunchCount > 1 ? 's' : ''}` : 'no crunch weeks'}
          </span>
        </div>
        <div className="card__body">
          <CrunchRadar />
        </div>
      </section>

      <div className={styles.layout}>
        <div className="card">
          <div className={clsx('card__head', styles.listHead)}>
            <Segmented<View>
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: 'next', label: 'Up next', count: tasks.length },
                { value: 'due', label: 'By deadline' },
                { value: 'done', label: 'Done', count: doneCount },
              ]}
            />
          </div>
          <div className="card__body">
            {view === 'done' ? (
              <DoneList />
            ) : tasks.length === 0 ? (
              <Empty
                icon={<ListChecks size={22} />}
                title="All clear"
                action={
                  <Button size="sm" variant="primary" onClick={() => editTask()}>
                    Add a task
                  </Button>
                }
              >
                No open tasks. Press <span className="kbd">/</span> anywhere to add one quickly.
              </Empty>
            ) : view === 'next' ? (
              <div className="stack" style={{ gap: 22 }}>
                <Group title="Start now" hint="start-by date has arrived" tasks={now} today={today} />
                <Group title="Start this week" tasks={week} today={today} />
                <Group title="Later" tasks={later} today={today} />
              </div>
            ) : (
              <div className="stack" style={{ gap: 22 }}>
                {[...new Set(byDue.map((t) => t.due))].map((due) => (
                  <Group
                    key={due}
                    title={`Due ${relativeDayInline(due, today)}`}
                    hint={shortDate(due)}
                    tasks={byDue.filter((t) => t.due === due)}
                    today={today}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className={styles.aside}>
          <Capacity />
          <RealityCheck />
        </aside>
      </div>
    </div>
  )
}
