import { Check } from '@phosphor-icons/react'
import { useMemo, useState, type FormEvent } from 'react'
import { SubjectPicker } from '../../components/common/SubjectPicker'
import { Button } from '../../components/ui/Button'
import { Field, Input, Textarea } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { findInCatalog } from '../../lib/catalog'
import { splitTopics } from '../../lib/topics'
import { useSubjects } from '../../store/hooks'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'

export function AddTopics({ subjectId, onClose }: { subjectId?: string; onClose: () => void }) {
  const subjects = useSubjects()
  const topics = useStore((s) => s.topics)
  const addTopics = useStore((s) => s.addTopics)
  const [sid, setSid] = useState(subjectId ?? subjects[0]?.id ?? '')
  const [unit, setUnit] = useState('')
  const [text, setText] = useState('')
  const [showPaste, setShowPaste] = useState(false)
  const [picked, setPicked] = useState<string[]>([])

  const subject = subjects.find((s) => s.id === sid)
  const existing = useMemo(() => new Set(topics.filter((t) => t.subjectId === sid).map((t) => t.name.toLowerCase())), [topics, sid])
  const units = useMemo(() => [...new Set(topics.filter((t) => t.subjectId === sid).map((t) => t.unit))], [topics, sid])
  // Standard topics for this subject that aren't on the map yet.
  const standard = useMemo(
    () => (subject ? (findInCatalog(subject.code, subject.name)?.topics ?? []).filter((t) => !existing.has(t.toLowerCase())) : []),
    [subject, existing],
  )
  const pickedHere = picked.filter((p) => standard.includes(p))
  const pasted = splitTopics(text)
  const names = [...new Set([...pickedHere, ...pasted])]
  const pasteOpen = showPaste || !standard.length

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!sid || !names.length) return
    const n = addTopics(sid, unit || (pickedHere.length && !pasted.length ? 'Core syllabus' : 'General'), names)
    toast(`${n} topic${n === 1 ? '' : 's'} added to the fade map`, { tone: 'good' })
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Add topics"
      subtitle={
        standard.length
          ? 'Tap the topics you’ve covered, or paste your own.'
          : 'Paste straight from your syllabus. One topic per line, or separate them with commas.'
      }
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="topics-form" disabled={!names.length || !sid}>
            Add {names.length || ''} topic{names.length === 1 ? '' : 's'}
          </Button>
        </>
      }
    >
      <form id="topics-form" className="stack" onSubmit={submit}>
        <div className="field">
          <span className="field__label">Subject</span>
          <SubjectPicker
            subjects={subjects}
            value={sid}
            onChange={(id) => {
              setSid(id)
              setPicked([])
              setUnit('')
            }}
          />
        </div>

        {standard.length > 0 && (
          <div className="field">
            <span className="field__label">
              <span>Standard topics</span>
              <button type="button" className="link-btn" onClick={() => setPicked(pickedHere.length === standard.length ? [] : standard)}>
                {pickedHere.length === standard.length ? 'Clear' : 'Select all'}
              </button>
            </span>
            <div className="picks">
              {standard.map((t) => {
                const on = pickedHere.includes(t)
                return (
                  <button
                    key={t}
                    type="button"
                    className="pick"
                    aria-pressed={on}
                    onClick={() => setPicked((xs) => (on ? xs.filter((x) => x !== t) : [...xs, t]))}
                  >
                    {on && <Check size={13} weight="bold" />}
                    {t}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {units.length > 0 && (
          <div className="field">
            <span className="field__label">
              <span>Put them under</span>
              <small>Optional</small>
            </span>
            <div className="picks">
              {units.map((u) => (
                <button key={u} type="button" className="qchip" aria-pressed={unit === u} onClick={() => setUnit(unit === u ? '' : u)}>
                  {u}
                </button>
              ))}
            </div>
          </div>
        )}

        {pasteOpen ? (
          <>
            {!units.length && (
              <Field label="Unit / chapter" aside="Optional">
                {(id) => <Input id={id} value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unit 3 · Transactions" />}
              </Field>
            )}
            <Field label="Your own topics" aside={pasted.length ? `${pasted.length} found` : undefined}>
              {(id) => (
                <Textarea
                  id={id}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={5}
                  placeholder={'Transactions & ACID\nConflict serializability\nTwo-phase locking'}
                />
              )}
            </Field>
          </>
        ) : (
          <button type="button" className="link-btn" style={{ justifySelf: 'start' }} onClick={() => setShowPaste(true)}>
            + Paste my own topics
          </button>
        )}
      </form>
    </Modal>
  )
}
