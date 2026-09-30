import { create } from 'zustand'
import type { Doubt, ID, Task } from '../lib/types'

/** Global, non-persisted UI state: which app-wide dialogs are open. */
interface UIStore {
  palette: boolean
  taskEditor: { task?: Task; defaults?: Partial<Task> } | null
  doubtEditor: { doubt?: Doubt; defaults?: Partial<Doubt> } | null
  reviewTopicId: ID | null
  completeTaskId: ID | null
  moreOpen: boolean

  openPalette: (open?: boolean) => void
  editTask: (task?: Task, defaults?: Partial<Task>) => void
  closeTask: () => void
  editDoubt: (doubt?: Doubt, defaults?: Partial<Doubt>) => void
  closeDoubt: () => void
  reviewTopic: (id: ID | null) => void
  askCompletion: (id: ID | null) => void
  setMore: (open: boolean) => void
}

export const useUI = create<UIStore>((set) => ({
  palette: false,
  taskEditor: null,
  doubtEditor: null,
  reviewTopicId: null,
  completeTaskId: null,
  moreOpen: false,

  openPalette: (open = true) => set({ palette: open }),
  editTask: (task, defaults) => set({ taskEditor: { task, defaults } }),
  closeTask: () => set({ taskEditor: null }),
  editDoubt: (doubt, defaults) => set({ doubtEditor: { doubt, defaults } }),
  closeDoubt: () => set({ doubtEditor: null }),
  reviewTopic: (id) => set({ reviewTopicId: id }),
  askCompletion: (id) => set({ completeTaskId: id }),
  setMore: (open) => set({ moreOpen: open }),
}))
