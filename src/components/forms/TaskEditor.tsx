import {
  BookOpenText,
  CalendarBlank,
  Cube,
  DotsThreeOutline,
  Exam,
  Flask,
  Lightbulb,
  NotePencil,
  Plus,
  Trash,
  type Icon,
} from '@phosphor-icons/react'
import { addDays } from 'date-fns'
import { useState, type FormEvent } from 'react'
import { ratioFor, realisticMinutes } from '../../lib/calibration'
import { addDaysKey, fmtMin, fromKey, isoWeekday, shortDate, toKey } from '../../lib/dates'
import { TASK_KIND_LABEL, TASK_KIND_PLURAL } from '../../lib/labels'
import { TASK_KINDS, type Task, type TaskKind } from '../../lib/types'
import { useCalibration, useSubjects, useToday } from '../../store/hooks'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { withUndo } from '../../store/undo'
import { SubjectPicker } from '../common/SubjectPicker'
import { Button } from '../ui/Button'
import { Field, Input, Textarea } from '../ui/Field'
import { Modal } from '../ui/Modal'

const ESTIMATES = [30, 60, 90, 120, 180, 300]

const KIND_ICON: Record<TaskKind, Icon> = {
  assignment: NotePencil,
  lab: Flask,
  project: Cube,
  exam: Exam,
  reading: BookOpenText,
  other: DotsThreeOutline,
}

/** Ready-made titles per kind; the numbered ones get "4" if you've done 3 already. */
const TITLES: Record<TaskKind, { text: string; numbered?: boolean }[]> = {
  assignment: [{ text: 'Assignment', numbered: true }, { text: 'Tutorial sheet', numbered: true }, { text: 'Problem set', numbered: true }],
  lab: [{ text: 'Lab record', numbered: true }, { text: 'Lab observation' }, { text: 'Viva prep' }],
  project: [{ text: 'Mini project' }, { text: 'Project report' }, { text: 'Presentation' }],
  exam: [{ text: 'Internal prep' }, { text: 'Unit test prep' }, { text: 'End-sem revision' }],
  reading: [{ text: 'Read chapter', numbered: true }, { text: 'Class notes' }, { text: 'Reference book' }],
  other: [{ text: 'Seminar' }, { text: 'Certificate course' }, { text: 'Club work' }],
}

export function DurationPicker({
  value,
  onChange,
  presets = ESTIMATES,
  id,
}: {
  value: number
  onChange: (min: number) => void
  presets?: number[]
  id?: string
}) {
  // The hour/minute boxes only appear when a preset isn't enough.
  const [custom, setCustom] = useState(!presets.includes(value))
  const h = Math.floor(value / 60)
  const m = value % 60
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="picks">
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            className="pick"
            aria-pressed={!custom && value === p}
            onClick={() => {
              setCustom(false)
              onChange(p)
            }}
          >
            {fmtMin(p)}
          </button>
        ))}
        <button type="button" className="pick" aria-pressed={custom} onClick={() => setCustom(true)}>
          Other
        </button>
      </div>
      {custom && (
        <div className="row" style={{ gap: 8 }}>
          <Input
            id={id}
            type="number"
            inputMode="numeric"
            min={0}
            max={99}
            mono
            aria-label="Hours"
            value={h}
            onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0) * 60 + m)}
            style={{ width: 76 }}
          />
          <span className="muted">h</span>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            max={59}
            step={5}
            mono
            aria-label="Minutes"
            value={m}
            onChange={(e) => onChange(h * 60 + Math.min(59, Math.max(0, Number(e.target.value) || 0)))}
            style={{ width: 76 }}
          />
          <span className="muted">m</span>
        </div>
      )}
    </div>
  )
}

function nextWeekday(from: string, wd: number) {
  const base = fromKey(from)
  let diff = (wd - isoWeekday(base) + 7) % 7
  if (diff === 0) diff = 7
  return toKey(addDays(base, diff))
}

export function TaskEditor({
  task,
  defaults,
  onClose,
}: {
  task?: Task
  defaults?: Partial<Task>
  onClose: () => void
}) {
  const subjects = useSubjects()
  const tasks = useStore((s) => s.tasks)
  const today = useToday()
  const cal = useCalibration()
  const addTask = useStore((s) => s.addTask)
  const updateTask = useStore((s) => s.updateTask)
  const deleteTask = useStore((s) => s.deleteTask)

  const init = { ...defaults, ...task }
  const [subjectId, setSubjectId] = useState(init.subjectId ?? '')
  const [kind, setKind] = useState<TaskKind>(init.kind ?? 'assignment')

  /** e.g. "DBMS Assignment 4" — numbered after the ones you already have. */
  const makeTitle = (sid: string, text: string, numbered?: boolean) => {
    const code = subjects.find((s) => s.id === sid)?.code
    let n = ''
    if (numbered) {
      const count = tasks.filter((t) => t.id !== task?.id && (t.subjectId ?? '') === sid && t.title.toLowerCase().includes(text.toLowerCase())).length
      n = ` ${count + 1}`
    }
    return `${code ? `${code} ` : ''}${text}${n}`
  }

  const [title, setTitle] = useState(init.title ?? makeTitle(subjectId, TITLES[kind][0].text, TITLES[kind][0].numbered))
  // Once you type your own title we stop rewriting it.
  const [titleTouched, setTitleTouched] = useState(!!init.title)
  const [due, setDue] = useState(init.due ?? addDaysKey(today, 7))
  const [estimate, setEstimate] = useState(init.estimateMin ?? 60)
  const [notes, setNotes] = useState(init.notes ?? '')
  const [showNotes, setShowNotes] = useState(!!init.notes)
  const [showDate, setShowDate] = useState(false)
  const [touched, setTouched] = useState(false)

  const bias = ratioFor(cal, kind)
  const realistic = realisticMinutes(estimate, kind, cal)
  const titleError = touched && !title.trim() ? 'Give it a name you’ll recognise.' : null

  const retitle = (k: TaskKind, sid: string) => {
    if (!titleTouched) setTitle(makeTitle(sid, TITLES[k][0].text, TITLES[k][0].numbered))
  }

  const dueChips = [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDaysKey(today, 1) },
    { label: 'Friday', value: nextWeekday(today, 5) },
    { label: 'Monday', value: nextWeekday(today, 1) },
    { label: '1 week', value: addDaysKey(today, 7) },
    { label: '2 weeks', value: addDaysKey(today, 14) },
  ]
  const dueIsChip = dueChips.some((c) => c.value === due)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!title.trim() || !due || estimate <= 0) return
    const payload = {
      title: title.trim(),
      subjectId: subjectId || undefined,
      kind,
      due,
      estimateMin: estimate,
      notes: notes.trim() || undefined,
    }
    if (task) {
      updateTask(task.id, payload)
      toast('Task updated')
    } else {
      addTask(payload)
      toast('Added to your planner', { tone: 'good' })
    }
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={task ? 'Edit task' : 'New task'}
      subtitle={task ? undefined : 'Tap your way through. We’ll work out when you need to start.'}
      footerSplit={!!task}
      initialFocus="[data-autofocus]"
      footer={
        <>
          {task && (
            <Button
              variant="ghost"
              icon={<Trash size={16} />}
              onClick={() => {
                onClose()
                withUndo('Task deleted', () => deleteTask(task.id))
              }}
            >
              Delete
            </Button>
          )}
          <div className="row" style={{ gap: 10 }}>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" type="submit" form="task-form">
              {task ? 'Save' : 'Add task'}
            </Button>
          </div>
        </>
      }
    >
      <form id="task-form" className="stack" onSubmit={submit} noValidate>
        <div className="field">
          <span className="field__label">What kind of work?</span>
          <div className="pick-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(74px, 1fr))' }} role="radiogroup" aria-label="Kind of work">
            {TASK_KINDS.map((k, i) => {
              const KindIcon = KIND_ICON[k]
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={kind === k}
                  className="pick pick--icon"
                  data-autofocus={i === 0 ? '' : undefined}
                  onClick={() => {
                    setKind(k)
                    retitle(k, subjectId)
                  }}
                >
                  <KindIcon size={22} />
                  {TASK_KIND_LABEL[k]}
                </button>
              )
            })}
          </div>
        </div>

        {subjects.length > 0 && (
          <div className="field">
            <span className="field__label">Subject</span>
            <SubjectPicker
              subjects={subjects}
              value={subjectId}
              noneLabel="None"
              onChange={(id) => {
                setSubjectId(id)
                retitle(kind, id)
              }}
            />
          </div>
        )}

        <Field label="Title" error={titleError} aside="Tap one or type your own">
          {(id) => (
            <div className="stack" style={{ gap: 8 }}>
              <div className="picks">
                {TITLES[kind].map((t) => {
                  const value = makeTitle(subjectId, t.text, t.numbered)
                  return (
                    <button
                      key={t.text}
                      type="button"
                      className="qchip"
                      aria-pressed={title === value}
                      onClick={() => {
                        setTitle(value)
                        setTitleTouched(false)
                      }}
                    >
                      {t.text}
                    </button>
                  )
                })}
              </div>
              <Input
                id={id}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  setTitleTouched(true)
                }}
                aria-invalid={!!titleError}
                autoComplete="off"
              />
            </div>
          )}
        </Field>

        <div className="field">
          <span className="field__label">
            <span>Due</span>
            {due < today && <small>That’s in the past</small>}
          </span>
          <div className="picks">
            {dueChips.map((c) => (
              <button key={c.label} type="button" className="pick" aria-pressed={due === c.value} onClick={() => setDue(c.value)}>
                {c.label}
              </button>
            ))}
            <button type="button" className="pick" aria-pressed={!dueIsChip} onClick={() => setShowDate((v) => !v)}>
              <CalendarBlank size={16} /> {dueIsChip ? 'Pick date' : shortDate(due)}
            </button>
          </div>
          {(showDate || !dueIsChip) && (
            <Input type="date" value={due} onChange={(e) => e.target.value && setDue(e.target.value)} aria-label="Due date" style={{ maxWidth: 220 }} />
          )}
        </div>

        <div className="field">
          <span className="field__label">
            <span>How long will it take?</span>
            <small>Guess — we’ll correct it</small>
          </span>
          <DurationPicker value={estimate} onChange={setEstimate} />
        </div>

        {bias && Math.abs(bias.ratio - 1) >= 0.1 && (
          <div className="note">
            <Lightbulb size={18} weight="fill" />
            <span>
              <strong>Reality check:</strong> your last {bias.samples} {bias.fallback ? 'tasks' : TASK_KIND_PLURAL[kind]} took{' '}
              {bias.ratio > 1 ? `${Math.round((bias.ratio - 1) * 100)}% longer` : `${Math.round((1 - bias.ratio) * 100)}% less`}{' '}
              than you guessed. We’ll plan for <strong className="mono">{fmtMin(realistic)}</strong>.
            </span>
          </div>
        )}

        {showNotes ? (
          <Field label="Notes" aside="Optional">
            {(id) => (
              <Textarea
                id={id}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Page numbers, group members, what the faculty actually said…"
                rows={3}
              />
            )}
          </Field>
        ) : (
          <button type="button" className="link-btn" style={{ justifySelf: 'start', display: 'inline-flex', alignItems: 'center', gap: 4 }} onClick={() => setShowNotes(true)}>
            <Plus size={12} /> Add a note
          </button>
        )}
      </form>
    </Modal>
  )
}
