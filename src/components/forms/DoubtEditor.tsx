import { Trash } from '@phosphor-icons/react'
import { useMemo, useState, type FormEvent } from 'react'
import { DOUBT_STATUS_LABEL } from '../../lib/labels'
import type { Doubt, DoubtStatus } from '../../lib/types'
import { useSubjects } from '../../store/hooks'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { withUndo } from '../../store/undo'
import { Button } from '../ui/Button'
import { SubjectPicker } from '../common/SubjectPicker'
import { Field, Input, Textarea } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { Segmented } from '../ui/Segmented'

const STARTERS = ['Why does …', 'What’s the difference between …', 'How do I …', 'When do we use …', 'I don’t get …']
const STARTER_TEXT = STARTERS.map((s) => s.replace(' …', ''))

export function DoubtEditor({
  doubt,
  defaults,
  onClose,
}: {
  doubt?: Doubt
  defaults?: Partial<Doubt>
  onClose: () => void
}) {
  const subjects = useSubjects()
  const topics = useStore((s) => s.topics)
  const addDoubt = useStore((s) => s.addDoubt)
  const updateDoubt = useStore((s) => s.updateDoubt)
  const deleteDoubt = useStore((s) => s.deleteDoubt)

  const init = { ...defaults, ...doubt }
  const [question, setQuestion] = useState(init.question ?? '')
  const [subjectId, setSubjectId] = useState(init.subjectId ?? '')
  const [topicId, setTopicId] = useState(init.topicId ?? '')
  const [askWho, setAskWho] = useState(init.askWho ?? '')
  const [status, setStatus] = useState<DoubtStatus>(init.status ?? 'open')
  const [answer, setAnswer] = useState(init.answer ?? '')
  const [touched, setTouched] = useState(false)

  const subject = subjects.find((s) => s.id === subjectId)
  const subjectTopics = useMemo(() => topics.filter((t) => t.subjectId === subjectId), [topics, subjectId])
  const suggestions = [subject?.faculty, 'Classmate', 'Senior', 'Office hours'].filter(Boolean) as string[]
  const error = touched && !question.trim() ? 'Write the doubt down, even if it’s messy.' : null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!question.trim()) return
    const payload = {
      question: question.trim(),
      subjectId: subjectId || undefined,
      topicId: topicId || undefined,
      askWho: askWho.trim() || undefined,
      status,
      answer: answer.trim() || undefined,
    }
    if (doubt) {
      updateDoubt(doubt.id, payload)
      toast('Doubt updated')
    } else {
      addDoubt(payload)
      toast('Doubt logged. Future you says thanks.', { tone: 'good' })
    }
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      initialFocus="textarea"
      title={doubt ? 'Edit doubt' : 'Log a doubt'}
      subtitle={doubt ? undefined : 'Anything that made you go “wait, what?” in class.'}
      footerSplit={!!doubt}
      footer={
        <>
          {doubt && (
            <Button
              variant="ghost"
              icon={<Trash size={16} />}
              onClick={() => {
                onClose()
                withUndo('Doubt deleted', () => deleteDoubt(doubt.id))
              }}
            >
              Delete
            </Button>
          )}
          <div className="row" style={{ gap: 10 }}>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" type="submit" form="doubt-form">
              {doubt ? 'Save' : 'Log doubt'}
            </Button>
          </div>
        </>
      }
    >
      <form id="doubt-form" className="stack" onSubmit={submit} noValidate>
        {subjects.length > 0 && (
          <div className="field">
            <span className="field__label">Subject</span>
            <SubjectPicker
              subjects={subjects}
              value={subjectId}
              noneLabel="None"
              onChange={(id) => {
                setSubjectId(id)
                setTopicId('')
              }}
            />
          </div>
        )}
        {subjectTopics.length > 0 && (
          <div className="field">
            <span className="field__label">
              <span>Topic</span>
              <small>Optional</small>
            </span>
            <div className="picks" style={{ maxHeight: 132, overflowY: 'auto', padding: 2 }}>
              {subjectTopics.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="qchip"
                  aria-pressed={topicId === t.id}
                  onClick={() => {
                    const next = topicId === t.id ? '' : t.id
                    setTopicId(next)
                    // If the question is still just a starter, drop the topic name into it.
                    if (next && STARTER_TEXT.includes(question.trim())) setQuestion(`${question.trim()} ${t.name} `)
                  }}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <Field label="The doubt" error={error} aside="Tap a starter, then finish it">
          {(id) => (
            <div className="stack" style={{ gap: 8 }}>
              <div className="picks">
                {STARTERS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className="qchip"
                    onClick={() => {
                      const topicName = subjectTopics.find((t) => t.id === topicId)?.name
                      const base = st.replace(' …', '')
                      setQuestion(topicName ? `${base} ${topicName} ` : `${base} `)
                      window.setTimeout(() => {
                        const el = document.getElementById(id) as HTMLTextAreaElement | null
                        el?.focus()
                        el?.setSelectionRange(el.value.length, el.value.length)
                      }, 0)
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <Textarea
                id={id}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Why does… / What’s the difference between… / How do I…"
                rows={3}
                aria-invalid={!!error}
              />
            </div>
          )}
        </Field>
        <Field label="Who could clear it?" aside="Optional">
          {(id) => (
            <div className="stack" style={{ gap: 8 }}>
              <Input id={id} value={askWho} onChange={(e) => setAskWho(e.target.value)} placeholder="Faculty, a friend, a senior…" />
              <div className="qchips">
                {suggestions.map((s) => (
                  <button key={s} type="button" className="qchip" aria-pressed={askWho === s} onClick={() => setAskWho(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Field>
        <Field label="Status">
          {() => (
            <Segmented
              label="Status"
              block
              value={status}
              onChange={setStatus}
              options={(['open', 'asked', 'cleared'] as DoubtStatus[]).map((s) => ({
                value: s,
                label: DOUBT_STATUS_LABEL[s],
              }))}
            />
          )}
        </Field>
        {status === 'cleared' && (
          <Field label="The answer" hint="Write it in your own words — this becomes your revision sheet.">
            {(id) => (
              <Textarea id={id} value={answer} onChange={(e) => setAnswer(e.target.value)} rows={3} placeholder="So basically…" />
            )}
          </Field>
        )}
      </form>
    </Modal>
  )
}
