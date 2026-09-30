import clsx from 'clsx'
import { ArrowRight, Check, CloudFog, Lightning, SealQuestion, Smiley } from '@phosphor-icons/react'
import { addDaysKey, fmtMin, todayKey } from '../../lib/dates'
import { FOCUS_RATING_LABEL } from '../../lib/labels'
import type { FocusRating } from '../../lib/types'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import styles from './SessionRating.module.css'

const RATINGS: { value: FocusRating; icon: typeof CloudFog; hint: string }[] = [
  { value: 1, icon: CloudFog, hint: 'Kept drifting off' },
  { value: 2, icon: Smiley, hint: 'Got stuff done' },
  { value: 3, icon: Lightning, hint: 'Deep in it' },
]

/**
 * Shown after every focus session: rate it (feeds "sharpest hours") and sort
 * the thoughts you parked while working.
 */
export function SessionRating({ sessionId }: { sessionId: string }) {
  const session = useStore((s) => s.sessions.find((x) => x.id === sessionId))
  const subject = useStore((s) => s.subjects.find((x) => x.id === session?.subjectId))
  const parked = useStore((s) => s.parked)
  const rateSession = useStore((s) => s.rateSession)
  const dismiss = useStore((s) => s.dismissRating)
  const unpark = useStore((s) => s.unpark)
  const addTask = useStore((s) => s.addTask)
  const addDoubt = useStore((s) => s.addDoubt)

  if (!session) return null

  return (
    <Modal
      open
      onClose={dismiss}
      title={`${fmtMin(session.minutes)} logged${subject ? ` on ${subject.code}` : ''}.`}
      subtitle="Quick one: how was your focus? It helps us find your sharpest hours."
      footer={
        session.rating ? (
          <Button variant="primary" onClick={dismiss}>
            Done
          </Button>
        ) : (
          <Button variant="ghost" onClick={dismiss}>
            Skip for now
          </Button>
        )
      }
    >
      <div className="stack">
        <div className={styles.ratings}>
          {RATINGS.map(({ value, icon: Icon, hint }) => (
            <button
              key={value}
              type="button"
              className={clsx(styles.rating, styles[`r${value}`], session.rating === value && styles.picked)}
              onClick={() => {
                rateSession(session.id, value)
                if (!parked.length) {
                  toast('Saved. Enjoy the break.')
                  dismiss()
                }
              }}
            >
              <Icon size={26} weight="duotone" />
              <strong>{FOCUS_RATING_LABEL[value]}</strong>
              <span>{hint}</span>
            </button>
          ))}
        </div>

        {parked.length > 0 && (
          <div className={styles.parked}>
            <div className="eyebrow">Parked while you worked · {parked.length}</div>
            <ul className={styles.parkedList}>
              {parked.map((p) => (
                <li key={p.id} className={styles.parkedItem}>
                  <span className={clsx('hand', styles.parkedText)}>{p.text}</span>
                  <span className={styles.parkedActions}>
                    <button
                      type="button"
                      className="qchip"
                      onClick={() => {
                        // Parked thoughts are usually life admin, so they don't inherit the session's subject.
                        addTask({ title: p.text, kind: 'other', due: addDaysKey(todayKey(), 2), estimateMin: 30 })
                        unpark(p.id)
                        toast('Moved to your planner')
                      }}
                    >
                      <ArrowRight size={12} weight="bold" /> Task
                    </button>
                    <button
                      type="button"
                      className="qchip"
                      onClick={() => {
                        addDoubt({ question: p.text, subjectId: session.subjectId })
                        unpark(p.id)
                        toast('Added to your doubt log')
                      }}
                    >
                      <SealQuestion size={12} weight="bold" /> Doubt
                    </button>
                    <button type="button" className="qchip" aria-label="Dismiss" onClick={() => unpark(p.id)}>
                      <Check size={12} weight="bold" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  )
}
