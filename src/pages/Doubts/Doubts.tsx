import clsx from 'clsx'
import { ArrowRight, ChatCircleText, CheckCircle, HourglassMedium, Plus, Printer, SealQuestion } from '@phosphor-icons/react'
import { format, formatDistanceToNowStrict } from 'date-fns'
import { useState } from 'react'
import { PageHeader } from '../../components/common/PageHeader'
import { SubjectTag } from '../../components/common/SubjectTag'
import { Button } from '../../components/ui/Button'
import { Empty } from '../../components/ui/Empty'
import { Modal } from '../../components/ui/Modal'
import { Segmented } from '../../components/ui/Segmented'
import { daysBetween, toKey } from '../../lib/dates'
import { DOUBT_STATUS_LABEL } from '../../lib/labels'
import type { Doubt, DoubtStatus } from '../../lib/types'
import { useSubjectMap, useToday } from '../../store/hooks'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { usePageTitle } from '../../store/title'
import { useUI } from '../../store/ui'
import styles from './Doubts.module.css'

const COLUMNS: { status: DoubtStatus; hint: string; icon: typeof SealQuestion }[] = [
  { status: 'open', hint: 'Not asked yet', icon: SealQuestion },
  { status: 'asked', hint: 'Waiting on an answer', icon: HourglassMedium },
  { status: 'cleared', hint: 'Sorted. Revision gold.', icon: CheckCircle },
]

const STALE_DAYS = 7

const daysOld = (d: Doubt, today: string) => daysBetween(toKey(new Date(d.createdAt)), today)

function DoubtCard({ doubt }: { doubt: Doubt }) {
  const subjects = useSubjectMap()
  const topic = useStore((s) => s.topics.find((t) => t.id === doubt.topicId))
  const updateDoubt = useStore((s) => s.updateDoubt)
  const editDoubt = useUI((s) => s.editDoubt)
  const today = useToday()
  const age = daysOld(doubt, today)
  const stale = doubt.status !== 'cleared' && age >= STALE_DAYS
  const subject = doubt.subjectId ? subjects.get(doubt.subjectId) : undefined

  return (
    <li className={clsx(styles.card, stale && styles.stale)} data-color={subject?.color ?? 'none'}>
      <button type="button" className={styles.cardMain} onClick={() => editDoubt(doubt)}>
        <span className={styles.q}>{doubt.question}</span>
        {doubt.status === 'cleared' && doubt.answer && <span className={clsx('hand', styles.answer)}>{doubt.answer}</span>}
      </button>
      <div className={styles.meta}>
        <SubjectTag subject={subject} />
        {topic && <span className={styles.topic}>{topic.name}</span>}
      </div>
      <div className={styles.foot}>
        <span className={clsx(styles.age, stale && styles.ageStale)}>
          {doubt.status === 'cleared' && doubt.clearedAt
            ? `cleared ${format(Date.parse(doubt.clearedAt), 'd MMM')}`
            : `${formatDistanceToNowStrict(Date.parse(doubt.createdAt))} old`}
          {doubt.askWho && doubt.status !== 'cleared' && <> · ask {doubt.askWho}</>}
        </span>
        {doubt.status === 'open' && (
          <button
            type="button"
            className={styles.move}
            onClick={() => {
              updateDoubt(doubt.id, { status: 'asked' })
              toast('Moved to “Asked”')
            }}
          >
            Asked <ArrowRight size={12} />
          </button>
        )}
        {doubt.status === 'asked' && (
          <button type="button" className={styles.move} onClick={() => editDoubt({ ...doubt, status: 'cleared' })}>
            Cleared <ArrowRight size={12} />
          </button>
        )}
      </div>
      {stale && <span className={styles.staleNote}>Been a week. Ask it tomorrow.</span>}
    </li>
  )
}

function RevisionSheet({ onClose }: { onClose: () => void }) {
  const doubts = useStore((s) => s.doubts)
  const subjects = useStore((s) => s.subjects)
  const cleared = doubts.filter((d) => d.status === 'cleared')
  const groups = [...subjects.map((s) => ({ id: s.id, title: `${s.code} · ${s.name}` })), { id: undefined, title: 'General' }]
    .map((g) => ({ ...g, items: cleared.filter((d) => d.subjectId === g.id) }))
    .filter((g) => g.items.length)

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title="Revision sheet"
      subtitle="Every doubt you’ve cleared, with your own answers. Print it before exams."
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          <Button variant="primary" icon={<Printer size={16} />} onClick={() => window.print()} disabled={!groups.length}>
            Print
          </Button>
        </>
      }
    >
      <div className={clsx('print-area', styles.sheet)}>
        <h1 className={styles.sheetTitle}>Things I didn’t get, until I did.</h1>
        {!groups.length && <p className="muted">Clear a doubt (with an answer) and it’ll show up here.</p>}
        {groups.map((g) => (
          <section key={g.title} className={styles.sheetGroup}>
            <h2>{g.title}</h2>
            <ol>
              {g.items.map((d) => (
                <li key={d.id}>
                  <strong>{d.question}</strong>
                  <p>{d.answer || <em className="muted">No answer written down.</em>}</p>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </Modal>
  )
}

export function Doubts() {
  usePageTitle('Doubt log')
  const doubts = useStore((s) => s.doubts)
  const subjects = useStore((s) => s.subjects)
  const editDoubt = useUI((s) => s.editDoubt)
  const [filter, setFilter] = useState('all')
  const [tab, setTab] = useState<DoubtStatus>('open')
  const [sheet, setSheet] = useState(false)

  const shown = doubts.filter((d) => filter === 'all' || d.subjectId === filter)
  const today = useToday()
  const stale = doubts.filter((d) => d.status !== 'cleared' && daysOld(d, today) >= STALE_DAYS).length

  return (
    <div>
      <PageHeader
        eyebrow="Doubt log"
        title={
          <>
            Every <span className="mark">“wait, what?”</span> goes here.
          </>
        }
        lede="Write a doubt down the moment you have it. Once it’s cleared, your answer goes onto a revision sheet of exactly the stuff you found hard."
        actions={
          <>
            <Button icon={<Printer size={17} />} onClick={() => setSheet(true)}>
              Revision sheet
            </Button>
            <Button variant="primary" icon={<Plus size={17} />} onClick={() => editDoubt(undefined, filter !== 'all' ? { subjectId: filter } : undefined)}>
              Log doubt
            </Button>
          </>
        }
      />

      {!doubts.length ? (
        <Empty
          icon={<ChatCircleText size={22} />}
          title="No doubts logged"
          action={
            <Button size="sm" variant="primary" onClick={() => editDoubt()}>
              Log your first doubt
            </Button>
          }
        >
          Tip: press <span className="kbd">/</span> anywhere and type the doubt. It’s faster than opening this page.
        </Empty>
      ) : (
        <>
          <div className={styles.toolbar}>
            <div className="qchips">
              <button type="button" className="qchip" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
                All
              </button>
              {subjects.map((s) => (
                <button key={s.id} type="button" className="qchip" aria-pressed={filter === s.id} onClick={() => setFilter(s.id)}>
                  {s.code}
                </button>
              ))}
            </div>
            {stale > 0 && (
              <span className="badge badge--warn">
                {stale} doubt{stale > 1 ? 's' : ''} older than a week
              </span>
            )}
          </div>

          <div className={styles.tabs}>
            <Segmented<DoubtStatus>
              label="Status"
              block
              value={tab}
              onChange={setTab}
              options={COLUMNS.map((c) => ({
                value: c.status,
                label: DOUBT_STATUS_LABEL[c.status],
                count: shown.filter((d) => d.status === c.status).length,
              }))}
            />
          </div>

          <div className={styles.board}>
            {COLUMNS.map(({ status, hint, icon: Icon }) => {
              const items = shown
                .filter((d) => d.status === status)
                .sort((a, b) =>
                  status === 'cleared' ? (b.clearedAt ?? '').localeCompare(a.clearedAt ?? '') : a.createdAt.localeCompare(b.createdAt),
                )
              return (
                <section key={status} className={clsx(styles.lane, styles[`lane_${status}`], tab === status && styles.laneActive)}>
                  <header className={styles.laneHead}>
                    <Icon size={18} />
                    <h2>{DOUBT_STATUS_LABEL[status]}</h2>
                    <span className="count">{items.length}</span>
                    <span className={styles.laneHint}>{hint}</span>
                  </header>
                  <ul className={styles.cards}>
                    {items.map((d) => (
                      <DoubtCard key={d.id} doubt={d} />
                    ))}
                    {!items.length && <li className={styles.laneEmpty}>Nothing here.</li>}
                  </ul>
                </section>
              )
            })}
          </div>
        </>
      )}
      {sheet && <RevisionSheet onClose={() => setSheet(false)} />}
    </div>
  )
}
