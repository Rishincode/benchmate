import { Trash } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ColorPicker } from '../../components/common/ColorPicker'
import { Button } from '../../components/ui/Button'
import { Field, Input } from '../../components/ui/Field'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { allCatalogSubjects, findInCatalog, suggestSubjects, type BranchId } from '../../lib/catalog'
import { freeColor } from '../../lib/colors'
import { addDaysKey, todayKey } from '../../lib/dates'
import { uid } from '../../lib/id'
import type { Subject, SubjectColor } from '../../lib/types'
import { useSubjects } from '../../store/hooks'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { withUndo } from '../../store/undo'

/** − [n] + control so numbers can be tapped in rather than typed. */
function Stepper({ value, onChange, label, max }: { value: number; onChange: (n: number) => void; label: string; max?: number }) {
  const clamp = (n: number) => Math.max(0, max === undefined ? n : Math.min(max, n))
  return (
    <div className="row" style={{ gap: 6 }}>
      <Button size="sm" iconOnly aria-label={`${label}: minus one`} onClick={() => onChange(clamp(value - 1))}>
        −
      </Button>
      <Input
        mono
        inputMode="numeric"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value.replace(/\D/g, '')) || 0))}
        style={{ width: 64, height: 32, textAlign: 'center' }}
      />
      <Button size="sm" iconOnly aria-label={`${label}: plus one`} onClick={() => onChange(clamp(value + 1))}>
        +
      </Button>
      <Button size="sm" aria-label={`${label}: plus five`} onClick={() => onChange(clamp(value + 5))}>
        +5
      </Button>
    </div>
  )
}

export function SubjectEditor({ subject, onClose }: { subject?: Subject; onClose: () => void }) {
  const subjects = useSubjects()
  const addSubject = useStore((s) => s.addSubject)
  const updateSubject = useStore((s) => s.updateSubject)
  const deleteSubject = useStore((s) => s.deleteSubject)
  const navigate = useNavigate()
  const taken = subjects.filter((s) => s.id !== subject?.id).map((s) => s.color)

  const [name, setName] = useState(subject?.name ?? '')
  const [code, setCode] = useState(subject?.code ?? '')
  const [color, setColor] = useState<SubjectColor>(subject?.color ?? freeColor(taken))
  const [credits, setCredits] = useState(String(subject?.credits ?? 3))
  const [faculty, setFaculty] = useState(subject?.faculty ?? '')
  const [examDate, setExamDate] = useState(subject?.examDate ?? '')
  const [baseHeld, setBaseHeld] = useState(String(subject?.baseHeld ?? 0))
  const [baseAttended, setBaseAttended] = useState(String(subject?.baseAttended ?? 0))
  const [touched, setTouched] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [withTopics, setWithTopics] = useState(true)
  const settings = useStore((s) => s.settings)
  const addTopics = useStore((s) => s.addTopics)
  const today = todayKey()

  const have = new Set(subjects.map((x) => x.name.toLowerCase()))
  const typed = name.trim().toLowerCase()
  const quick = (
    typed.length >= 2
      ? allCatalogSubjects().filter((c) => c.name.toLowerCase().includes(typed) || c.code.toLowerCase().startsWith(typed))
      : suggestSubjects(settings.branch as BranchId | '', settings.year || 3)
  )
    .filter((c) => !have.has(c.name.toLowerCase()))
    .slice(0, 10)
  const catalogMatch = findInCatalog(code, name)
  const examChips = [
    { label: 'In 1 week', value: addDaysKey(today, 7) },
    { label: '2 weeks', value: addDaysKey(today, 14) },
    { label: '1 month', value: addDaysKey(today, 30) },
  ]

  const held = Math.max(0, Number(baseHeld) || 0)
  const attended = Math.max(0, Number(baseAttended) || 0)
  const nameError = touched && !name.trim() ? 'Needs a name.' : null
  const attError = attended > held ? 'Can’t attend more classes than were held.' : null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!name.trim() || attError) return
    const payload = {
      name: name.trim(),
      code: (code.trim() || name.trim().split(/\s+/).map((w) => w[0]).join('')).toUpperCase().slice(0, 8),
      color,
      credits: Math.max(0, Number(credits) || 0),
      faculty: faculty.trim() || undefined,
      examDate: examDate || undefined,
      baseHeld: held,
      baseAttended: attended,
    }
    if (subject) {
      updateSubject(subject.id, payload)
      toast('Subject saved')
    } else {
      const created = addSubject({
        ...payload,
        finalMax: 60,
        assessments: [
          { id: uid(), name: 'Internal test 1', max: 15, scored: null },
          { id: uid(), name: 'Internal test 2', max: 15, scored: null },
          { id: uid(), name: 'Assignments', max: 10, scored: null },
        ],
      })
      if (withTopics && catalogMatch?.topics.length) addTopics(created.id, 'Core syllabus', catalogMatch.topics)
      toast(`${payload.code} added`, { tone: 'good' })
    }
    onClose()
  }

  return (
    <>
      <Modal
        open={!confirm}
        onClose={onClose}
        title={subject ? `Edit ${subject.code}` : 'Add a subject'}
        footerSplit={!!subject}
        footer={
          <>
            {subject && (
              <Button variant="ghost" icon={<Trash size={16} />} onClick={() => setConfirm(true)}>
                Delete
              </Button>
            )}
            <div className="row" style={{ gap: 10 }}>
              <Button onClick={onClose}>Cancel</Button>
              <Button variant="primary" type="submit" form="subject-form">
                {subject ? 'Save' : 'Add subject'}
              </Button>
            </div>
          </>
        }
      >
        <form id="subject-form" className="stack" onSubmit={submit} noValidate>
          {!subject && quick.length > 0 && (
            <div className="field">
              <span className="field__label">
                <span>Quick pick</span>
                <small>{name.trim() ? 'Matches' : 'Common for your year'}</small>
              </span>
              <div className="picks">
                {quick.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    className="pick"
                    aria-pressed={name === c.name}
                    onClick={() => {
                      setName(c.name)
                      setCode(c.code)
                      setCredits(String(c.credits))
                    }}
                  >
                    <span className="mono">{c.code}</span>
                    <span style={{ fontWeight: 500 }}>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="grid-2" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' }}>
            <Field label="Subject name" error={nameError}>
              {(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Tap above or type" aria-invalid={!!nameError} />}
            </Field>
            <Field label="Short name">
              {(id) => <Input id={id} mono value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Auto" maxLength={8} />}
            </Field>
          </div>
          {!subject && catalogMatch && catalogMatch.topics.length > 0 && (
            <label className="row" style={{ gap: 10, fontSize: 'var(--fs-sm)', cursor: 'pointer' }}>
              <input type="checkbox" checked={withTopics} onChange={(e) => setWithTopics(e.target.checked)} style={{ width: 18, height: 18, accentColor: 'var(--ink)' }} />
              Also add its {catalogMatch.topics.length} standard topics to the Fade Map
            </label>
          )}
          <Field label="Colour">{() => <ColorPicker value={color} onChange={setColor} taken={taken} />}</Field>
          <div className="field">
            <span className="field__label">Credits</span>
            <div className="picks">
              {[1, 2, 3, 4, 5].map((c) => (
                <button key={c} type="button" className="pick" aria-pressed={Number(credits) === c} onClick={() => setCredits(String(c))} style={{ minWidth: 48, justifyContent: 'center' }}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span className="field__label">
              <span>Next exam</span>
              <small>Optional — powers the exam-day forecast</small>
            </span>
            <div className="picks">
              {examChips.map((c) => (
                <button key={c.label} type="button" className="pick" aria-pressed={examDate === c.value} onClick={() => setExamDate(examDate === c.value ? '' : c.value)}>
                  {c.label}
                </button>
              ))}
              <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} aria-label="Exam date" style={{ width: 170, height: 40 }} />
            </div>
          </div>
          <Field label="Faculty" aside="Optional">
            {(id) => <Input id={id} value={faculty} onChange={(e) => setFaculty(e.target.value)} placeholder="Prof. Menon" />}
          </Field>
          <div className="note note--info" style={{ display: 'grid', gap: 12 }}>
            <span>
              <strong>Starting mid-semester?</strong> Tap in your attendance so far and we’ll build on it.
            </span>
            <div className="grid-2">
              <div className="field">
                <span className="field__label">Classes held so far</span>
                <Stepper value={held} onChange={(n) => setBaseHeld(String(n))} label="Classes held" />
              </div>
              <div className="field">
                <span className="field__label">You attended</span>
                <Stepper value={attended} onChange={(n) => setBaseAttended(String(n))} label="Classes attended" max={held} />
                {attError && <span className="field__error">{attError}</span>}
              </div>
            </div>
          </div>
        </form>
      </Modal>
      {subject && (
        <ConfirmDialog
          open={confirm}
          onClose={() => setConfirm(false)}
          title={`Delete ${subject.code}?`}
          body="Its classes, attendance and topics go with it. Tasks and doubts stay, just without a subject. You can undo straight after."
          onConfirm={() => {
            onClose()
            navigate('/subjects')
            withUndo(`${subject.code} deleted`, () => deleteSubject(subject.id))
          }}
        />
      )}
    </>
  )
}
