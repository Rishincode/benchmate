import clsx from 'clsx'
import { Coffee, Pause, Play, Stop, Trash, X } from '@phosphor-icons/react'
import { format } from 'date-fns'
import { useEffect, useState, type FormEvent } from 'react'
import { PageHeader } from '../../components/common/PageHeader'
import { SharpestHours } from '../../components/common/SharpestHours'
import { SubjectPicker } from '../../components/common/SubjectPicker'
import { SubjectTag } from '../../components/common/SubjectTag'
import { Button } from '../../components/ui/Button'
import { fmtClock, fmtMin, toKey } from '../../lib/dates'
import { FOCUS_RATING_LABEL } from '../../lib/labels'
import { retention } from '../../lib/retention'
import { useSubjectMap, useTimerView, useToday } from '../../store/hooks'
import { useStore } from '../../store/store'
import { usePageTitle } from '../../store/title'
import { withUndo } from '../../store/undo'
import styles from './Focus.module.css'

const PRESETS = [
  { min: 25, label: 'Classic' },
  { min: 50, label: 'Deep' },
  { min: 90, label: 'Marathon' },
]

function Ruler({ minutes, elapsedSec, active }: { minutes: number; elapsedSec: number; active: boolean }) {
  const n = Math.max(1, Math.round(minutes))
  const done = elapsedSec / 60
  return (
    <div className={styles.ruler} aria-hidden>
      <div className={styles.ticks} style={{ gap: n > 60 ? 1 : n > 30 ? 2 : 4 }}>
        {Array.from({ length: n }, (_, i) => (
          <span
            key={i}
            className={clsx(
              styles.tick,
              i < Math.floor(done) && styles.tickDone,
              active && i === Math.floor(done) && styles.tickNow,
              (i + 1) % 5 === 0 && styles.tickFive,
            )}
          />
        ))}
      </div>
      <div className={clsx('mono', styles.rulerLabels)}>
        <span>0</span>
        <span>{Math.round(n / 2)}m</span>
        <span>{n}m</span>
      </div>
    </div>
  )
}

function TimerCard() {
  const { timer, left, elapsed } = useTimerView()
  const subjects = useStore((s) => s.subjects)
  const tasks = useStore((s) => s.tasks)
  const topics = useStore((s) => s.topics)
  const focusMin = useStore((s) => s.settings.focusMin)
  const { setTimerDuration, setTimerLink, startTimer, pauseTimer, resumeTimer, stopTimer, skipBreak } = useStore()
  const subjectMap = useSubjectMap()
  const [custom, setCustom] = useState('')

  const idle = timer.phase === 'idle'
  const isBreak = timer.phase === 'break'
  const durationMin = timer.durationSec / 60
  const link = timer.link
  const subject = link.subjectId ? subjectMap.get(link.subjectId) : undefined
  // Soonest deadlines first; only a handful so it stays tappable.
  const taskChoices = tasks
    .filter((t) => !t.done && (!link.subjectId || t.subjectId === link.subjectId))
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 6)
  // Topics that are slipping come first — the best use of a revision session.
  const topicChoices = link.subjectId
    ? [...topics.filter((t) => t.subjectId === link.subjectId)]
        .sort((a, b) => (retention(a) ?? 2) - (retention(b) ?? 2))
        .slice(0, 8)
    : []
  const task = tasks.find((t) => t.id === link.taskId)
  const topic = topics.find((t) => t.id === link.topicId)

  const start = () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {})
    }
    startTimer()
  }

  // Space bar toggles the timer when you're not typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      const el = e.target as HTMLElement
      if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName) || document.querySelector('[role=dialog]')) return
      e.preventDefault()
      const t = useStore.getState().timer
      if (t.phase === 'idle') start()
      else if (t.phase === 'focus') (t.running ? pauseTimer : resumeTimer)()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <section className={clsx('card card--raised', styles.timer, isBreak && styles.timerBreak)} data-color={subject?.color ?? 'none'}>
      <div className={styles.timerTop}>
        <span className={styles.phase}>
          <span className={clsx(styles.phaseDot, timer.running && styles.phaseLive)} />
          {idle ? 'Ready' : isBreak ? 'Break' : timer.running ? 'Focusing' : 'Paused'}
        </span>
        {idle ? (
          <div className="qchips">
            {PRESETS.map((p) => (
              <button
                key={p.min}
                type="button"
                className="qchip"
                aria-pressed={durationMin === p.min}
                onClick={() => setTimerDuration(p.min)}
                title={p.label}
              >
                {p.min}m
              </button>
            ))}
            <form
              className={styles.customForm}
              onSubmit={(e: FormEvent) => {
                e.preventDefault()
                const m = Number(custom)
                if (m >= 1 && m <= 240) setTimerDuration(m)
                setCustom('')
              }}
            >
              <input
                className={clsx('mono', styles.customInput)}
                inputMode="numeric"
                placeholder="custom"
                aria-label="Custom minutes"
                value={custom}
                onChange={(e) => setCustom(e.target.value.replace(/\D/g, '').slice(0, 3))}
              />
            </form>
          </div>
        ) : (
          subject && <SubjectTag subject={subject} full />
        )}
      </div>

      <div className={clsx('mono', styles.clock)} aria-live="off" role="timer">
        {fmtClock(idle ? timer.durationSec : left)}
      </div>

      {!isBreak && <Ruler minutes={durationMin} elapsedSec={idle ? 0 : elapsed} active={!idle} />}

      {isBreak ? (
        <p className={styles.breakText}>
          <Coffee size={20} /> Stand up. Water. Look at something far away. Your phone doesn’t count.
        </p>
      ) : idle ? (
        <div className={styles.linkRow}>
          <div className={styles.linkGroup}>
            <span className="eyebrow">Studying</span>
            <SubjectPicker
              subjects={subjects}
              value={link.subjectId ?? ''}
              noneLabel="Anything"
              onChange={(id) => setTimerLink({ subjectId: id || undefined })}
            />
          </div>
          {taskChoices.length > 0 && (
            <div className={styles.linkGroup}>
              <span className="eyebrow">Working on a task? · time counts towards it</span>
              <div className="picks">
                {taskChoices.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="qchip"
                    aria-pressed={link.taskId === t.id}
                    onClick={() =>
                      setTimerLink(
                        link.taskId === t.id ? { ...link, taskId: undefined } : { ...link, taskId: t.id, subjectId: t.subjectId ?? link.subjectId },
                      )
                    }
                  >
                    {t.title}
                  </button>
                ))}
              </div>
            </div>
          )}
          {topicChoices.length > 0 && (
            <div className={styles.linkGroup}>
              <span className="eyebrow">Revising a topic?</span>
              <div className="picks">
                {topicChoices.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="qchip"
                    aria-pressed={link.topicId === t.id}
                    onClick={() => setTimerLink({ ...link, topicId: link.topicId === t.id ? undefined : t.id })}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className={styles.onWhat}>
          {task ? task.title : topic ? topic.name : subject ? `General ${subject.code} study` : 'Open focus session'}
          {task && topic ? ` · ${topic.name}` : ''}
        </p>
      )}

      <div className={styles.controls}>
        {idle && (
          <Button variant="accent" size="lg" icon={<Play size={18} weight="fill" />} onClick={start}>
            Start {fmtMin(durationMin)}
          </Button>
        )}
        {timer.phase === 'focus' && (
          <>
            {timer.running ? (
              <Button variant="primary" size="lg" icon={<Pause size={18} weight="fill" />} onClick={pauseTimer}>
                Pause
              </Button>
            ) : (
              <Button variant="accent" size="lg" icon={<Play size={18} weight="fill" />} onClick={resumeTimer}>
                Resume
              </Button>
            )}
            <Button size="lg" icon={<Stop size={18} weight="fill" />} onClick={() => stopTimer(true)} disabled={elapsed < 60}>
              Finish early
            </Button>
            <Button variant="ghost" size="lg" onClick={() => stopTimer(false)}>
              Discard
            </Button>
          </>
        )}
        {isBreak && (
          <Button size="lg" onClick={skipBreak}>
            Skip break
          </Button>
        )}
      </div>
      {idle && (
        <p className={styles.hint}>
          <span className="kbd">space</span> to start or pause · default is {focusMin}m (change in settings)
        </p>
      )}
    </section>
  )
}

function ParkingLot() {
  const parked = useStore((s) => s.parked)
  const park = useStore((s) => s.park)
  const unpark = useStore((s) => s.unpark)
  const [text, setText] = useState('')

  return (
    <section className={clsx('card', styles.lot)}>
      <div className="card__head">
        <h2 className="card__title">Parking lot</h2>
        <span className="count">{parked.length}</span>
      </div>
      <div className="card__body stack" style={{ gap: 14 }}>
        <p className="soft" style={{ fontSize: 'var(--fs-sm)' }}>
          Remembered something mid-session? “Reply to Aditi”, “check the fest date”… Park it here instead of picking up your
          phone. You’ll sort them after.
        </p>
        <form
          className={styles.parkForm}
          onSubmit={(e) => {
            e.preventDefault()
            if (!text.trim()) return
            park(text)
            setText('')
          }}
        >
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Park a thought…" aria-label="Park a thought" />
          <Button type="submit" variant="primary" disabled={!text.trim()}>
            Park
          </Button>
        </form>
        {parked.length ? (
          <ul className={styles.notes}>
            {parked.map((p, i) => (
              <li key={p.id} className={styles.note} style={{ rotate: `${[-1.6, 1.2, -0.6, 1.8][i % 4]}deg` }}>
                <span className={clsx('hand', styles.noteText)}>{p.text}</span>
                <span className={styles.noteTime}>{format(Date.parse(p.createdAt), 'h:mm a')}</span>
                <button type="button" className={styles.noteX} aria-label="Remove" onClick={() => unpark(p.id)}>
                  <X size={12} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.emptyLot}>
            <span className="hand">Nothing parked. Mind’s clear.</span>
          </div>
        )}
      </div>
    </section>
  )
}

function TodaySessions() {
  const sessions = useStore((s) => s.sessions)
  const deleteSession = useStore((s) => s.deleteSession)
  const subjects = useSubjectMap()
  const today = useToday()
  const list = sessions.filter((s) => toKey(new Date(s.startedAt)) === today).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  const total = list.reduce((n, s) => n + s.minutes, 0)

  return (
    <section className="card">
      <div className="card__head">
        <h2 className="card__title">Today’s sessions</h2>
        <span className="mono" style={{ fontWeight: 700 }}>
          {fmtMin(total)}
        </span>
      </div>
      <div className="card__body">
        {list.length ? (
          <ul className={styles.sessions}>
            {list.map((s) => (
              <li key={s.id}>
                <span className="mono muted">{format(Date.parse(s.startedAt), 'h:mm a')}</span>
                <SubjectTag subject={s.subjectId ? subjects.get(s.subjectId) : undefined} />
                <span className="mono">{fmtMin(s.minutes)}</span>
                <span className={clsx(styles.rating, s.rating && styles[`rating${s.rating}`])}>
                  {s.rating ? FOCUS_RATING_LABEL[s.rating] : 'Unrated'}
                </span>
                <button
                  type="button"
                  className="icon-btn icon-btn--sm"
                  aria-label="Delete session"
                  onClick={() => withUndo('Session deleted', () => deleteSession(s.id))}
                >
                  <Trash size={14} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
            No sessions yet today. The first one is always the hardest.
          </p>
        )}
      </div>
    </section>
  )
}

export function Focus() {
  usePageTitle('Focus')
  return (
    <div>
      <PageHeader
        eyebrow="Focus"
        title="One thing. Then a break."
        lede="Link a session to a task and the time counts towards it automatically. Park stray thoughts on the right instead of reaching for your phone."
      />
      <div className={styles.layout}>
        <div className={styles.left}>
          <TimerCard />
          <div className={styles.below}>
            <TodaySessions />
            <SharpestHours />
          </div>
        </div>
        <ParkingLot />
      </div>
    </div>
  )
}
