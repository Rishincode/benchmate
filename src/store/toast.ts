import { create } from 'zustand'
import { uid } from '../lib/id'

export interface Toast {
  id: string
  message: string
  tone: 'default' | 'good' | 'bad'
  action?: { label: string; run: () => void }
}

interface ToastStore {
  toasts: Toast[]
  push: (t: Omit<Toast, 'id' | 'tone'> & { tone?: Toast['tone'] }, ms?: number) => void
  dismiss: (id: string) => void
}

export const useToasts = create<ToastStore>((set, get) => ({
  toasts: [],
  push: (t, ms = 4200) => {
    const id = uid()
    set({ toasts: [...get().toasts.slice(-2), { tone: 'default', ...t, id }] })
    window.setTimeout(() => get().dismiss(id), t.action ? ms + 1800 : ms)
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((x) => x.id !== id) }),
}))

export const toast = (message: string, extra: Partial<Omit<Toast, 'id' | 'message'>> = {}) =>
  useToasts.getState().push({ message, ...extra })
