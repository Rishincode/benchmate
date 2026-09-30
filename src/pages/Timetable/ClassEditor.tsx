import { Trash } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { SubjectPicker } from '../../components/common/SubjectPicker'
import { Input } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { Segmented } from '../../components/ui/Segmented'
import { fmtMin, fmtTime12, minutesOfDay, WEEKDAYS_SHORT } from '../../lib/dates'
import { CLASS_KIND_LABEL } from '../../lib/labels'
import type { ClassKind, ClassSlot } from '../../lib/types'
import { useSubjects } from '../../store/hooks'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { withUndo } from '../../store/undo'

const START_TIMES = ['08:00', '09:00', '09:30', '10:00', '11:00', '11:10', '12:00', '12:10', '13:30', '14:00', '15:00', '16:00']
const LENGTHS = [50, 60, 90, 120, 150, 180]

const addMinutes = (hhmm: string, min: number) => {
  const t = Math.min(23 * 60 + 59, minutesOfDay(hhmm) + min)
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

export function ClassEditor({
  slot,
  defaults,
  onClose,
}: {
  slot?: ClassSlot
  defaults?: Partial<ClassSlot>
  onClose: () => void
}) {
  const subjects = useSubjects()
  const addSlot = useStore((s) => s.addSlot)
  const updateSlot = useStore((s) => s.updateSlot)
  const deleteSlot = useStore((s) => s.deleteSlot)

  const init = { ...defaults, ...slot }
  const [subjectId, setSubjectId] = useState(init.subjectId ?? subjects[0]?.id ?? '')
  const [days, setDays] = useState<number[]>(init.weekday ? [init.weekday] : [1])
  const [start, setStart] = useState(init.start ?? '09:00')
  const [end, setEnd] = useState(init.end ?? '09:50')
  const [room, setRoom] = useState(init.room ?? '')
  const [kind, setKind] = useState<ClassKind>(init.kind ?? 'lecture')
  const [error, setError] = useState<string | null>(null)
  const [exactTime, setExactTime] = useState(() => !!slot && !START_TIMES.includes(init.start ?? ''))
  const allSlots = useStore((s) => s.slots)
  const rooms = [...new Set(allSlots.map((x) => x.room).filter((r): r is string => !!r))].slice(0, 8)
  const duration = minutesOfDay(end) - minutesOfDay(start)
  const setStartKeepLength = (t: string) => {
    setStart(t)
    setEnd(addMinutes(t, duration > 0 ? duration : 50))
    setError(null)
  }

  const toggleDay = (d: number) => {
    if (slot) return setDays([d])
    setDays((xs) => (xs.includes(d) ? (xs.length > 1 ? xs.filter((x) => x !== d) : xs) : [...xs, d].sort()))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!subjectId) return setError('Pick a subject first.')
    if (minutesOfDay(end) <= minutesOfDay(start)) return setError('The class has to end after it starts.')
    const base = { subjectId, start, end, room: room.trim() || undefined, kind }
    if (slot) {
      updateSlot(slot.id, { ...base, weekday: days[0] })
      toast('Class updated')
    } else {
      days.forEach((weekday) => addSlot({ ...base, weekday }))
      toast(days.length > 1 ? `Added on ${days.length} days` : 'Class added', { tone: 'good' })
    }
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={slot ? 'Edit class' : 'Add a class'}
      subtitle={slot ? undefined : 'Pick several days if it repeats through the week.'}
      footerSplit={!!slot}
      footer={
        <>
          {slot && (
            <Button
              variant="ghost"
              icon={<Trash size={16} />}
              onClick={() => {
                onClose()
                withUndo('Class removed', () => deleteSlot(slot.id))
              }}
            >
              Remove
            </Button>
          )}
          <div className="row" style={{ gap: 10 }}>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" type="submit" form="class-form">
              {slot ? 'Save' : 'Add class'}
            </Button>
          </div>
        </>
      }
    >
      <form id="class-form" className="stack" onSubmit={submit} noValidate>
        <div className="field">
          <span className="field__label">Subject</span>
          <SubjectPicker subjects={subjects} value={subjectId} onChange={setSubjectId} />
        </div>
        <div className="field">
          <span className="field__label">{slot ? 'Day' : 'Days'}</span>
          <div className="picks">
            {WEEKDAYS_SHORT.map((d, i) => (
              <button key={d} type="button" className="pick" aria-pressed={days.includes(i + 1)} onClick={() => toggleDay(i + 1)}>
                {d}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="field__label">Type</span>
          <Segmented<ClassKind>
            label="Type"
            block
            value={kind}
            onChange={(k) => {
              setKind(k)
              if (k === 'lab' && minutesOfDay(end) - minutesOfDay(start) < 100) setEnd(addMinutes(start, 150))
              if (k !== 'lab' && minutesOfDay(end) - minutesOfDay(start) >= 100) setEnd(addMinutes(start, 50))
            }}
            options={(['lecture', 'lab', 'tutorial'] as ClassKind[]).map((k) => ({ value: k, label: CLASS_KIND_LABEL[k] }))}
          />
        </div>
        <div className="field">
          <span className="field__label">
            <span>Starts at</span>
            <button type="button" className="link-btn" onClick={() => setExactTime((v) => !v)}>
              {exactTime ? 'use quick picks' : 'exact time'}
            </button>
          </span>
          {exactTime ? (
            <div className="grid-2">
              <Input type="time" aria-label="Starts" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} />
              <Input type="time" aria-label="Ends" value={end} onChange={(e) => e.target.value && setEnd(e.target.value)} />
            </div>
          ) : (
            <div className="picks">
              {START_TIMES.map((t) => (
                <button key={t} type="button" className="pick" aria-pressed={start === t} onClick={() => setStartKeepLength(t)}>
                  {fmtTime12(t)}
                </button>
              ))}
            </div>
          )}
        </div>
        {!exactTime && (
          <div className="field">
            <span className="field__label">
              <span>Length</span>
              <small className="mono">
                {start}–{end}
              </small>
            </span>
            <div className="picks">
              {LENGTHS.map((l) => (
                <button key={l} type="button" className="pick" aria-pressed={duration === l} onClick={() => setEnd(addMinutes(start, l))}>
                  {fmtMin(l)}
                </button>
              ))}
            </div>
          </div>
        )}
        {error && <span className="field__error">{error}</span>}
        <div className="field">
          <span className="field__label">
            <span>Room</span>
            <small>Optional</small>
          </span>
          {rooms.length > 0 && (
            <div className="picks">
              {rooms.map((r) => (
                <button key={r} type="button" className="qchip" aria-pressed={room === r} onClick={() => setRoom(room === r ? '' : r)}>
                  {r}
                </button>
              ))}
            </div>
          )}
          <Input value={room} onChange={(e) => setRoom(e.target.value)} placeholder={rooms.length ? 'Or type a new one' : 'LH-204'} aria-label="Room" />
        </div>
      </form>
    </Modal>
  )
}
