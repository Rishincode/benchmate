import clsx from 'clsx'
import {
  ArrowElbowDownLeft,
  Brain,
  CalendarBlank,
  Clock,
  ListChecks,
  MagnifyingGlass,
  NotePencil,
  Plus,
  SealQuestion,
} from '@phosphor-icons/react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { fmtMin, relativeDay, relativeDayInline } from '../../lib/dates'
import { TASK_KIND_LABEL } from '../../lib/labels'
import { parseQuickAdd } from '../../lib/quickadd'
import { useSubjectMap, useSubjects, useToday } from '../../store/hooks'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { useUI } from '../../store/ui'
import { SubjectTag } from '../common/SubjectTag'
import { ALL_NAV } from '../layout/nav'
import styles from './CommandPalette.module.css'

interface Item {
  id: string
  group: string
  icon: ReactNode
  label: ReactNode
  meta?: ReactNode
  run: () => void
}

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

export function CommandPalette() {
  const open = useUI((s) => s.palette)
  const setOpen = useUI((s) => s.openPalette)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(!useUI.getState().palette)
      } else if (e.key === '/' && !isTyping(e.target) && !document.querySelector('[role=dialog]')) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setOpen])

  if (!open) return null
  return createPortal(<Palette onClose={() => setOpen(false)} />, document.body)
}

function Palette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const subjects = useSubjects()
  const subjectMap = useSubjectMap()
  const today = useToday()
  const tasks = useStore((s) => s.tasks)
  const topics = useStore((s) => s.topics)
  const addTask = useStore((s) => s.addTask)
  const addDoubt = useStore((s) => s.addDoubt)
  const park = useStore((s) => s.park)
  const timerPhase = useStore((s) => s.timer.phase)
  const { editTask, reviewTopic } = useUI()

  useEffect(() => {
    input.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const text = q.trim()
  const parsed = useMemo(() => (text ? parseQuickAdd(text, subjects, today) : null), [text, subjects, today])

  const items = useMemo<Item[]>(() => {
    const out: Item[] = []
    const needle = text.toLowerCase()

    if (parsed && parsed.title) {
      const subject = parsed.subjectId ? subjectMap.get(parsed.subjectId) : undefined
      out.push({
        id: 'add-task',
        group: 'Create',
        icon: <Plus size={18} weight="bold" />,
        label: (
          <>
            Add task <strong>“{parsed.title}”</strong>
          </>
        ),
        meta: (
          <span className={styles.parsed}>
            {subject && <SubjectTag subject={subject} />}
            <span className={clsx(styles.pchip, parsed.dueExplicit && styles.pchipOn)}>
              <CalendarBlank size={12} weight="bold" /> {relativeDay(parsed.due, today)}
            </span>
            <span className={clsx(styles.pchip, parsed.estimateExplicit && styles.pchipOn)}>
              <Clock size={12} weight="bold" /> {fmtMin(parsed.estimateMin)}
            </span>
            {parsed.kind !== 'other' && <span className={styles.pchip}>{TASK_KIND_LABEL[parsed.kind]}</span>}
          </span>
        ),
        run: () => {
          addTask({
            title: parsed.title,
            subjectId: parsed.subjectId,
            kind: parsed.kind,
            due: parsed.due,
            estimateMin: parsed.estimateMin,
          })
          toast(`Added “${parsed.title}” — due ${relativeDayInline(parsed.due, today)}`, { tone: 'good' })
        },
      })
      out.push({
        id: 'add-doubt',
        group: 'Create',
        icon: <SealQuestion size={18} />,
        label: (
          <>
            Log doubt <strong>“{text}”</strong>
          </>
        ),
        run: () => {
          const q = text.replace(/(^|\s)#[\w-]+/g, ' ').replace(/\s+/g, ' ').trim() || text
          addDoubt({ question: q[0].toUpperCase() + q.slice(1), subjectId: parsed.subjectId })
          toast('Doubt logged', { tone: 'good' })
        },
      })
      if (timerPhase === 'focus') {
        out.push({
          id: 'park',
          group: 'Create',
          icon: <NotePencil size={18} />,
          label: (
            <>
              Park thought <strong>“{text}”</strong>
            </>
          ),
          meta: <span className="muted">deal with it after this session</span>,
          run: () => {
            park(text)
            toast('Parked. Back to work.')
          },
        })
      }
    }

    for (const n of ALL_NAV) {
      const hay = `${n.label} ${n.keywords ?? ''}`.toLowerCase()
      if (needle && !needle.split(/\s+/).every((w) => hay.includes(w))) continue
      const Icon = n.icon
      out.push({
        id: `nav-${n.to}`,
        group: 'Go to',
        icon: <Icon size={18} />,
        label: n.label,
        run: () => navigate(n.to),
      })
    }

    if (needle.length >= 2) {
      tasks
        .filter((t) => !t.done && t.title.toLowerCase().includes(needle))
        .slice(0, 5)
        .forEach((t) =>
          out.push({
            id: `task-${t.id}`,
            group: 'Tasks',
            icon: <ListChecks size={18} />,
            label: t.title,
            meta: <SubjectTag subject={t.subjectId ? subjectMap.get(t.subjectId) : undefined} />,
            run: () => editTask(t),
          }),
        )
      topics
        .filter((t) => t.name.toLowerCase().includes(needle))
        .slice(0, 5)
        .forEach((t) =>
          out.push({
            id: `topic-${t.id}`,
            group: 'Topics',
            icon: <Brain size={18} />,
            label: t.name,
            meta: <SubjectTag subject={subjectMap.get(t.subjectId)} />,
            run: () => reviewTopic(t.id),
          }),
        )
    }
    return out
  }, [parsed, text, subjectMap, today, timerPhase, tasks, topics, addTask, addDoubt, park, navigate, editTask, reviewTopic])

  // Reset the highlight when the result list changes.
  const [lastQ, setLastQ] = useState(q)
  if (lastQ !== q) {
    setLastQ(q)
    setActive(0)
  }

  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const run = (item: Item | undefined) => {
    if (!item) return
    onClose()
    item.run()
  }

  let lastGroup = ''

  return (
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className={styles.panel} role="dialog" aria-modal="true" aria-label="Command palette">
        <div className={styles.inputRow}>
          <MagnifyingGlass size={20} className="muted" />
          <input
            ref={input}
            className={styles.input}
            value={q}
            placeholder="Type a task — “DBMS assignment fri 2h” — or search"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((a) => Math.min(items.length - 1, a + 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(0, a - 1))
              } else if (e.key === 'Enter') {
                e.preventDefault()
                run(items[active])
              } else if (e.key === 'Escape') {
                e.preventDefault()
                onClose()
              }
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={items[active] ? `pal-${items[active].id}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <span className="kbd">esc</span>
        </div>

        <div ref={list} id="palette-list" role="listbox" className={styles.list}>
          {items.map((item, i) => {
            const header = item.group !== lastGroup ? item.group : null
            lastGroup = item.group
            return (
              <div key={item.id}>
                {header && <div className={styles.group}>{header}</div>}
                <div
                  id={`pal-${item.id}`}
                  role="option"
                  aria-selected={i === active}
                  data-index={i}
                  className={clsx(styles.item, i === active && styles.itemActive)}
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(item)}
                >
                  <span className={styles.itemIcon}>{item.icon}</span>
                  <span className={styles.itemBody}>
                    <span className={styles.itemLabel}>{item.label}</span>
                    {item.meta && <span className={styles.itemMeta}>{item.meta}</span>}
                  </span>
                  {i === active && <ArrowElbowDownLeft size={16} className="muted" />}
                </div>
              </div>
            )
          })}
          {items.length === 0 && <div className={styles.none}>Nothing matches. Keep typing to add it as a task.</div>}
        </div>

        <div className={styles.foot}>
          <span>
            Try <code>#cn lab record by 14 oct 90m</code>
          </span>
          <span className={styles.keys}>
            <span className="kbd">↑</span>
            <span className="kbd">↓</span> move <span className="kbd">↵</span> select
          </span>
        </div>
      </div>
    </div>
  )
}
