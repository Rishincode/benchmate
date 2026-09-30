import { useState } from 'react'
import { fmtMin } from '../../lib/dates'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { DurationPicker } from './TaskEditor'

/**
 * Asked when a task is ticked off. The answer trains the "reality check"
 * multiplier that corrects future estimates.
 */
export function CompleteTask({ taskId, onClose }: { taskId: string; onClose: () => void }) {
  const task = useStore((s) => s.tasks.find((t) => t.id === taskId))
  const completeTask = useStore((s) => s.completeTask)
  const [actual, setActual] = useState(() =>
    task ? (task.trackedMin >= 10 ? task.trackedMin : task.estimateMin) : 60,
  )
  if (!task) return null

  const finish = (min?: number) => {
    completeTask(task.id, min)
    toast(`Done: ${task.title}`, { tone: 'good' })
    onClose()
  }

  const diff = actual - task.estimateMin
  const presets = [...new Set([task.estimateMin, task.trackedMin, Math.round(task.estimateMin * 1.5), task.estimateMin * 2])]
    .filter((m) => m >= 5)
    .sort((a, b) => a - b)

  return (
    <Modal
      open
      onClose={onClose}
      title="Nice. One honest question."
      subtitle={
        <>
          How long did <strong>{task.title}</strong> actually take?
        </>
      }
      footerSplit
      footer={
        <>
          <Button variant="ghost" onClick={() => finish()}>
            Skip
          </Button>
          <Button variant="primary" onClick={() => finish(actual)} disabled={actual <= 0}>
            Mark done
          </Button>
        </>
      }
    >
      <div className="stack">
        <div className="row" style={{ gap: 24, flexWrap: 'wrap' }}>
          <div>
            <div className="eyebrow">You guessed</div>
            <div className="mono" style={{ fontSize: 'var(--fs-lg)', fontWeight: 700 }}>
              {fmtMin(task.estimateMin)}
            </div>
          </div>
          {task.trackedMin > 0 && (
            <div>
              <div className="eyebrow">Timer logged</div>
              <div className="mono" style={{ fontSize: 'var(--fs-lg)', fontWeight: 700 }}>
                {fmtMin(task.trackedMin)}
              </div>
            </div>
          )}
        </div>
        <DurationPicker value={actual} onChange={setActual} presets={presets} />
        <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
          {Math.abs(diff) < 10
            ? 'Right on the money.'
            : diff > 0
              ? `That’s ${fmtMin(diff)} over. Totally normal — we’ll factor it into your next estimate.`
              : `${fmtMin(-diff)} faster than planned. We’ll remember that too.`}
        </p>
      </div>
    </Modal>
  )
}
