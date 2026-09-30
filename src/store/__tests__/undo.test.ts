import { beforeEach, describe, expect, it, vi } from 'vitest'

// Minimal browser globals for the store (Node has no localStorage/window).
vi.hoisted(() => {
  const mem = new Map<string, string>()
  const g = globalThis as Record<string, unknown>
  g.localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  }
  g.window = { setTimeout, clearTimeout, addEventListener: () => {} }
})
import { emptyData, useStore } from '../store'
import { useToasts } from '../toast'
import { withUndo } from '../undo'

const lastUndo = () => useToasts.getState().toasts.at(-1)?.action?.run

describe('withUndo', () => {
  beforeEach(() => {
    useStore.setState({ ...emptyData(), onboarded: true })
    useToasts.setState({ toasts: [] })
  })

  it('restores a deleted task without losing changes made afterwards', () => {
    const s = useStore.getState()
    const subject = s.addSubject({ name: 'Networks', code: 'CN', color: 'tomato', credits: 4, baseHeld: 0, baseAttended: 0, assessments: [], finalMax: 60 })
    const task = s.addTask({ title: 'Lab record', kind: 'lab', due: '2026-10-05', estimateMin: 60, subjectId: subject.id })

    withUndo('Task deleted', () => useStore.getState().deleteTask(task.id))
    expect(useStore.getState().tasks).toHaveLength(0)

    // Something else happens before the user hits Undo.
    useStore.getState().addManualMark(subject.id, '2026-09-30', 'present')
    const other = useStore.getState().addTask({ title: 'Read ch. 5', kind: 'reading', due: '2026-10-06', estimateMin: 30 })

    lastUndo()?.()
    const after = useStore.getState()
    expect(after.tasks.map((t) => t.id).sort()).toEqual([task.id, other.id].sort())
    expect(after.marks).toHaveLength(1)
  })

  it('reverts cascaded edits from deleting a subject', () => {
    const s = useStore.getState()
    const subject = s.addSubject({ name: 'Networks', code: 'CN', color: 'tomato', credits: 4, baseHeld: 0, baseAttended: 0, assessments: [], finalMax: 60 })
    s.addTask({ title: 'Lab record', kind: 'lab', due: '2026-10-05', estimateMin: 60, subjectId: subject.id })

    withUndo('Subject deleted', () => useStore.getState().deleteSubject(subject.id))
    expect(useStore.getState().tasks[0].subjectId).toBeUndefined()

    lastUndo()?.()
    expect(useStore.getState().subjects).toHaveLength(1)
    expect(useStore.getState().tasks[0].subjectId).toBe(subject.id)
  })
})
