import { useStore } from './store'
import { toast } from './toast'

type Snap = ReturnType<ReturnType<typeof useStore.getState>['snapshot']>
type Row = { id: string }

/**
 * Runs a destructive change and offers an "Undo" toast.
 *
 * Undo only reverts the records the change itself removed or modified, so
 * anything done in the seconds before pressing Undo (marking attendance, a
 * focus session finishing) is kept.
 */
export function withUndo(message: string, change: () => void) {
  const store = useStore.getState()
  const before = store.snapshot()
  change()
  const after = useStore.getState().snapshot()

  const undo = () => {
    const now = useStore.getState().snapshot()
    const patch: Partial<Snap> = {}
    for (const key of Object.keys(before) as (keyof Snap)[]) {
      const b = before[key] as Row[]
      const a = after[key] as Row[]
      if (a === b) continue
      const afterById = new Map(a.map((x) => [x.id, x]))
      let current = [...(now[key] as Row[])]
      for (const old of b) {
        const changed = afterById.get(old.id)
        if (changed === old) continue
        const i = current.findIndex((x) => x.id === old.id)
        if (!changed) {
          // Removed by the change → put it back.
          if (i === -1) current.push(old)
        } else if (i !== -1 && current[i] === changed) {
          // Modified by the change and untouched since → revert it.
          current[i] = old
        }
      }
      // Re-insert in the original order where possible.
      const order = new Map(b.map((x, idx) => [x.id, idx]))
      current = current.sort((x, y) => (order.get(x.id) ?? Infinity) - (order.get(y.id) ?? Infinity))
      ;(patch as Record<string, Row[]>)[key] = current
    }
    useStore.getState().restore({ ...now, ...patch })
  }

  toast(message, { action: { label: 'Undo', run: undo } })
}
