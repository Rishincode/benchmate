import clsx from 'clsx'
import { Books, Brain, CalendarBlank, Plus } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { SubjectTag } from '../../components/common/SubjectTag'
import { TopicTile as Tile } from '../../components/common/TopicTile'
import { Button } from '../../components/ui/Button'
import { Empty } from '../../components/ui/Empty'
import { daysBetween, shortDate } from '../../lib/dates'
import { BAND_LABEL, bySlipping, EXAM_TARGET, forecastOn, REVIEW_AT } from '../../lib/retention'
import type { Subject } from '../../lib/types'
import { useSubjectMap, useToday, useTopicViews, type TopicView } from '../../store/hooks'
import { useStore } from '../../store/store'
import { usePageTitle } from '../../store/title'
import { useUI } from '../../store/ui'
import { AddTopics } from './AddTopics'
import styles from './Memory.module.css'

function SubjectBlock({ subject, topics, today }: { subject: Subject; topics: TopicView[]; today: string }) {
  const units = [...new Set(topics.map((t) => t.unit))]
  const studied = topics.filter((t) => t.r !== null)
  const avg = studied.length ? studied.reduce((n, t) => n + (t.r as number), 0) / studied.length : null
  const exam = subject.examDate && subject.examDate >= today ? subject.examDate : null
  const [adding, setAdding] = useState(false)

  return (
    <section className={styles.subject} data-color={subject.color}>
      <header className={styles.subjectHead}>
        <div className={styles.subjectTitle}>
          <span className="swatch" style={{ width: 14, height: 14 }} />
          <h2>{subject.name}</h2>
          <span className="mono muted">{subject.code}</span>
        </div>
        <div className={styles.subjectMeta}>
          {avg !== null && (
            <span>
              avg recall <strong className="mono">{Math.round(avg * 100)}%</strong>
            </span>
          )}
          {exam && (
            <span className={styles.examChip}>
              <CalendarBlank size={13} /> exam in {daysBetween(today, exam)}d
            </span>
          )}
          <button type="button" className="icon-btn icon-btn--sm" aria-label={`Add topics to ${subject.code}`} onClick={() => setAdding(true)}>
            <Plus size={14} />
          </button>
        </div>
      </header>
      {units.map((u) => (
        <div key={u} className={styles.unit}>
          <div className={styles.unitName}>{u}</div>
          <div className={styles.tiles}>
            {topics
              .filter((t) => t.unit === u)
              .map((t) => (
                <Tile key={t.id} topic={t} />
              ))}
          </div>
        </div>
      ))}
      {adding && <AddTopics subjectId={subject.id} onClose={() => setAdding(false)} />}
    </section>
  )
}

function ExamForecast({ subjects, topics, today }: { subjects: Subject[]; topics: TopicView[]; today: string }) {
  const rows = subjects
    .filter((s) => s.examDate && s.examDate >= today)
    .sort((a, b) => (a.examDate as string).localeCompare(b.examDate as string))
    .map((s) => {
      const mine = topics.filter((t) => t.subjectId === s.id)
      // Topics never studied count as zero: you won't know them on the day either.
      const recalls = mine.map((t) => forecastOn(t, s.examDate as string) ?? 0)
      const avg = recalls.length ? recalls.reduce((a, b) => a + b, 0) / recalls.length : 0
      const behind = recalls.filter((r) => r < EXAM_TARGET).length
      return { s, total: mine.length, avg, behind }
    })
    .filter((r) => r.total > 0)

  if (!rows.length) return null
  return (
    <section className="card">
      <div className="card__head">
        <h2 className="card__title">Exam-day forecast</h2>
      </div>
      <div className="card__body">
        <p className="soft" style={{ fontSize: 'var(--fs-xs)', marginBottom: 12 }}>
          Average recall on exam morning if you stopped revising today.
        </p>
        <ul className={styles.forecast}>
          {rows.map(({ s, avg, behind }) => (
            <li key={s.id} data-color={s.color}>
              <div className={styles.forecastTop}>
                <SubjectTag subject={s} />
                <span className="muted">{shortDate(s.examDate as string)}</span>
                <span className="mono">{Math.round(avg * 100)}%</span>
              </div>
              <div className={styles.forecastBar}>
                <span style={{ width: `${avg * 100}%` }} />
                <i style={{ left: `${EXAM_TARGET * 100}%` }} />
              </div>
              <div className={styles.forecastNote}>
                {behind ? `${behind} topic${behind === 1 ? '' : 's'} to revise before then` : 'Ready. Just keep it warm.'}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function Memory() {
  usePageTitle('Fade map')
  const subjects = useStore((s) => s.subjects)
  const topics = useTopicViews()
  const subjectMap = useSubjectMap()
  const today = useToday()
  const reviewTopic = useUI((s) => s.reviewTopic)
  const [filter, setFilter] = useState<string>('all')
  const [adding, setAdding] = useState(false)

  const queue = useMemo(() => bySlipping(topics), [topics])
  const studied = topics.filter((t) => t.r !== null)
  const avg = studied.length ? studied.reduce((n, t) => n + (t.r as number), 0) / studied.length : null
  const fresh = topics.filter((t) => t.r !== null && t.r >= REVIEW_AT).length
  const shown = subjects.filter((s) => (filter === 'all' || s.id === filter) && topics.some((t) => t.subjectId === s.id))

  return (
    <div>
      <PageHeader
        eyebrow="Fade map"
        title={
          <>
            What’s <span className="mark">leaking</span> out of your head.
          </>
        }
        lede="Each tile is a topic from your syllabus, and it empties as you forget it. Review a topic just as it starts to fade and it lasts longer every time."
        actions={
          subjects.length > 0 && (
            <Button variant="primary" icon={<Plus size={17} />} onClick={() => setAdding(true)}>
              Add topics
            </Button>
          )
        }
      />

      {!subjects.length ? (
        <Empty
          icon={<Books size={22} />}
          title="Add a subject first"
          action={
            <Link to="/subjects" className="btn btn--primary btn--sm">
              Go to subjects
            </Link>
          }
        >
          Topics live inside subjects.
        </Empty>
      ) : !topics.length ? (
        <Empty
          icon={<Brain size={22} />}
          title="Your fade map is empty"
          action={
            <Button size="sm" variant="primary" onClick={() => setAdding(true)}>
              Paste your syllabus
            </Button>
          }
        >
          Copy a unit’s topic list from your syllabus PDF and paste it in. Takes ten seconds.
        </Empty>
      ) : (
        <>
          <div className={styles.stats}>
            <div>
              <span className="mono">{topics.length}</span> topics
            </div>
            <div>
              <span className="mono">{avg === null ? '—' : `${Math.round(avg * 100)}%`}</span> avg recall
            </div>
            <div>
              <span className="mono">{fresh}</span> holding
            </div>
            <div className={styles.statWarn}>
              <span className="mono">{queue.length}</span> need review
            </div>
            <div className={styles.statMuted}>
              <span className="mono">{topics.length - studied.length}</span> not started
            </div>
          </div>

          <div className={styles.layout}>
            <div className={styles.main}>
              <div className={styles.filters}>
                <button type="button" className="qchip" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
                  All subjects
                </button>
                {subjects
                  .filter((s) => topics.some((t) => t.subjectId === s.id))
                  .map((s) => (
                    <button key={s.id} type="button" className="qchip" aria-pressed={filter === s.id} onClick={() => setFilter(s.id)}>
                      {s.code}
                    </button>
                  ))}
              </div>

              <div className={styles.legend}>
                {(['fresh', 'good', 'fading', 'faded', 'new'] as const).map((b) => (
                  <span key={b}>
                    <span className={clsx(styles.legendSwatch, styles[`legend_${b}`])} />
                    {BAND_LABEL[b]}
                  </span>
                ))}
              </div>

              {shown.map((s) => (
                <SubjectBlock key={s.id} subject={s} topics={topics.filter((t) => t.subjectId === s.id)} today={today} />
              ))}
            </div>

            <aside className={styles.aside}>
              <section className={clsx('card card--raised', styles.queueCard)}>
                <div className="card__head">
                  <h2 className="card__title">Review queue</h2>
                  <span className="count">{queue.length}</span>
                </div>
                <div className="card__body">
                  {queue.length ? (
                    <ol className={styles.queue}>
                      {queue.slice(0, 8).map((t, i) => {
                        const s = subjectMap.get(t.subjectId)
                        return (
                          <li key={t.id} data-color={s?.color ?? 'none'}>
                            <button type="button" className={styles.queueRow} onClick={() => reviewTopic(t.id)}>
                              <span className={clsx('mono', styles.queueN)}>{String(i + 1).padStart(2, '0')}</span>
                              <span className={styles.queueName}>
                                <strong>{t.name}</strong>
                                <span className="mono muted">{s?.code}</span>
                              </span>
                              <span className={clsx('mono', styles.queuePct)}>{Math.round((t.r ?? 0) * 100)}%</span>
                            </button>
                          </li>
                        )
                      })}
                    </ol>
                  ) : (
                    <p className="soft" style={{ fontSize: 'var(--fs-sm)' }}>
                      Nothing below {Math.round(REVIEW_AT * 100)}%. Come back tomorrow.
                    </p>
                  )}
                  {queue.length > 8 && <p className="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 10 }}>+{queue.length - 8} more on the map</p>}
                </div>
              </section>
              <ExamForecast subjects={subjects} topics={topics} today={today} />
              <section className={clsx('card card--flat', styles.how)}>
                <div className="card__body">
                  <div className="eyebrow">How it works</div>
                  <p>
                    Recall fades like <span className="mono">e^(−t/S)</span>. Every honest review raises <em>S</em>, your
                    memory’s staying power, and it rises most when you review just as a topic starts to slip. That’s why
                    the queue puts nearly-faded topics first.
                  </p>
                </div>
              </section>
            </aside>
          </div>
        </>
      )}
      {adding && <AddTopics subjectId={filter !== 'all' ? filter : undefined} onClose={() => setAdding(false)} />}
    </div>
  )
}
