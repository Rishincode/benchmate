import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { addDaysKey, todayKey } from '../lib/dates'
import { DEFAULT_SCALE } from '../lib/grades'
import { nowISO, uid } from '../lib/id'
import { applyReview } from '../lib/retention'
import type {
  AppData,
  AttendanceStatus,
  ClassSlot,
  DayKey,
  Doubt,
  FocusRating,
  FocusSession,
  ID,
  RecallGrade,
  Settings,
  Subject,
  Task,
  TimerLink,
  TimerState,
  Topic,
} from '../lib/types'

export function defaultSettings(): Settings {
  const today = todayKey()
  return {
    name: '',
    college: '',
    branch: '',
    year: 0,
    semesterStart: today,
    semesterEnd: addDaysKey(today, 120),
    holidays: [],
    threshold: 75,
    dailyCapacityMin: 180,
    minFinalPct: 35,
    gradeScale: DEFAULT_SCALE,
    theme: 'system',
    focusMin: 25,
    breakMin: 5,
    sound: true,
  }
}

export const idleTimer = (focusMin = 25): TimerState => ({
  phase: 'idle',
  running: false,
  durationSec: focusMin * 60,
  segmentStart: null,
  elapsedBefore: 0,
  sessionStart: null,
  link: {},
})

export function emptyData(): AppData {
  return {
    subjects: [],
    slots: [],
    marks: [],
    tasks: [],
    topics: [],
    doubts: [],
    sessions: [],
    parked: [],
    settings: defaultSettings(),
    onboarded: false,
  }
}

/** Seconds elapsed in the current timer phase. */
export function timerElapsed(t: TimerState, now = Date.now()): number {
  return t.elapsedBefore + (t.running && t.segmentStart ? (now - t.segmentStart) / 1000 : 0)
}

type NewSubject = Omit<Subject, 'id' | 'createdAt'>
type NewTask = Omit<Task, 'id' | 'createdAt' | 'trackedMin' | 'done'> & Partial<Pick<Task, 'trackedMin'>>
type NewDoubt = Omit<Doubt, 'id' | 'createdAt' | 'status'> & Partial<Pick<Doubt, 'status'>>
type Snapshot = Omit<AppData, 'settings' | 'onboarded'>

export interface Store extends AppData {
  timer: TimerState
  /** Focus session waiting for a "how did it go?" rating. */
  pendingRating: ID | null

  // Data lifecycle
  finishOnboarding: (patch: Partial<Settings>, subjects: NewSubject[]) => void
  replaceData: (data: AppData) => void
  resetAll: () => void
  snapshot: () => Snapshot
  restore: (snap: Snapshot) => void
  updateSettings: (patch: Partial<Settings>) => void

  // Subjects & timetable
  addSubject: (s: NewSubject) => Subject
  updateSubject: (id: ID, patch: Partial<Subject>) => void
  deleteSubject: (id: ID) => void
  addSlot: (s: Omit<ClassSlot, 'id'>) => void
  updateSlot: (id: ID, patch: Partial<ClassSlot>) => void
  deleteSlot: (id: ID) => void

  // Attendance
  setMark: (subjectId: ID, date: DayKey, slotId: ID | undefined, status: AttendanceStatus | null) => void
  addManualMark: (subjectId: ID, date: DayKey, status: AttendanceStatus) => void
  deleteMark: (id: ID) => void

  // Tasks
  addTask: (t: NewTask) => Task
  updateTask: (id: ID, patch: Partial<Task>) => void
  completeTask: (id: ID, actualMin?: number) => void
  reopenTask: (id: ID) => void
  deleteTask: (id: ID) => void

  // Topics
  addTopics: (subjectId: ID, unit: string, names: string[]) => number
  updateTopic: (id: ID, patch: Partial<Topic>) => void
  reviewTopic: (id: ID, grade: RecallGrade) => void
  deleteTopic: (id: ID) => void

  // Doubts
  addDoubt: (d: NewDoubt) => Doubt
  updateDoubt: (id: ID, patch: Partial<Doubt>) => void
  deleteDoubt: (id: ID) => void

  // Focus
  addSession: (s: Omit<FocusSession, 'id'>) => FocusSession
  rateSession: (id: ID, rating: FocusRating) => void
  deleteSession: (id: ID) => void
  dismissRating: () => void
  park: (text: string) => void
  unpark: (id: ID) => void

  // Timer
  setTimerDuration: (min: number) => void
  setTimerLink: (link: TimerLink) => void
  startTimer: (link?: TimerLink) => void
  pauseTimer: () => void
  resumeTimer: () => void
  /** Stops the timer; logs the focus so far when `log` and at least a minute passed. */
  stopTimer: (log: boolean) => void
  /** Called by the watcher when the phase runs out. */
  completePhase: () => 'focus' | 'break' | null
  skipBreak: () => void
}

const DATA_KEYS: (keyof Snapshot)[] = [
  'subjects',
  'slots',
  'marks',
  'tasks',
  'topics',
  'doubts',
  'sessions',
  'parked',
]

export const useStore = create<Store>()(
  persist(
    (set, get) => {
      /** Logs a focus session and credits the linked task. */
      const logFocus = (minutes: number, startedAt: string, link: TimerLink): FocusSession => {
        const session: FocusSession = {
          id: uid(),
          startedAt,
          endedAt: nowISO(),
          minutes,
          ...link,
        }
        set((s) => ({
          sessions: [...s.sessions, session],
          tasks: link.taskId
            ? s.tasks.map((t) => (t.id === link.taskId ? { ...t, trackedMin: t.trackedMin + minutes } : t))
            : s.tasks,
        }))
        return session
      }

      return {
        ...emptyData(),
        timer: idleTimer(),
        pendingRating: null,

        finishOnboarding: (patch, subjects) =>
          set((s) => {
            const settings = { ...s.settings, ...patch }
            return {
              settings,
              onboarded: true,
              subjects: [
                ...s.subjects,
                ...subjects.map((x) => ({ ...x, id: uid(), createdAt: nowISO() })),
              ],
              timer: idleTimer(settings.focusMin),
            }
          }),

        replaceData: (data) =>
          set({ ...data, timer: idleTimer(data.settings.focusMin), pendingRating: null }),

        resetAll: () => set({ ...emptyData(), timer: idleTimer(), pendingRating: null }),

        snapshot: () => {
          const s = get()
          return Object.fromEntries(DATA_KEYS.map((k) => [k, s[k]])) as unknown as Snapshot
        },
        restore: (snap) => set({ ...snap }),

        updateSettings: (patch) =>
          set((s) => {
            const settings = { ...s.settings, ...patch }
            const timer =
              s.timer.phase === 'idle' && patch.focusMin ? idleTimer(settings.focusMin) : s.timer
            return { settings, timer }
          }),

        addSubject: (input) => {
          const subject: Subject = { ...input, id: uid(), createdAt: nowISO() }
          set((s) => ({ subjects: [...s.subjects, subject] }))
          return subject
        },
        updateSubject: (id, patch) =>
          set((s) => ({ subjects: s.subjects.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
        deleteSubject: (id) =>
          set((s) => ({
            subjects: s.subjects.filter((x) => x.id !== id),
            slots: s.slots.filter((x) => x.subjectId !== id),
            marks: s.marks.filter((x) => x.subjectId !== id),
            topics: s.topics.filter((x) => x.subjectId !== id),
            tasks: s.tasks.map((t) => (t.subjectId === id ? { ...t, subjectId: undefined } : t)),
            doubts: s.doubts.map((d) =>
              d.subjectId === id ? { ...d, subjectId: undefined, topicId: undefined } : d,
            ),
            sessions: s.sessions.map((x) =>
              x.subjectId === id ? { ...x, subjectId: undefined, topicId: undefined } : x,
            ),
            timer:
              s.timer.link.subjectId === id
                ? { ...s.timer, link: { ...s.timer.link, subjectId: undefined, topicId: undefined } }
                : s.timer,
          })),

        addSlot: (input) => set((s) => ({ slots: [...s.slots, { ...input, id: uid() }] })),
        updateSlot: (id, patch) =>
          set((s) => ({ slots: s.slots.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
        deleteSlot: (id) =>
          set((s) => ({
            slots: s.slots.filter((x) => x.id !== id),
            // Keep history but detach it from the slot.
            marks: s.marks.map((m) => (m.slotId === id ? { ...m, slotId: undefined } : m)),
          })),

        setMark: (subjectId, date, slotId, status) =>
          set((s) => {
            const rest = s.marks.filter(
              (m) => !(m.subjectId === subjectId && m.date === date && (m.slotId ?? null) === (slotId ?? null)),
            )
            if (!status) return { marks: rest }
            return {
              marks: [
                ...rest,
                { id: uid(), subjectId, date, slotId, status, createdAt: nowISO() },
              ],
            }
          }),
        addManualMark: (subjectId, date, status) =>
          set((s) => ({
            marks: [...s.marks, { id: uid(), subjectId, date, status, createdAt: nowISO() }],
          })),
        deleteMark: (id) => set((s) => ({ marks: s.marks.filter((m) => m.id !== id) })),

        addTask: (input) => {
          const task: Task = {
            trackedMin: 0,
            ...input,
            id: uid(),
            done: false,
            createdAt: nowISO(),
          }
          set((s) => ({ tasks: [...s.tasks, task] }))
          return task
        },
        updateTask: (id, patch) =>
          set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
        completeTask: (id, actualMin) =>
          set((s) => ({
            tasks: s.tasks.map((t) =>
              t.id === id ? { ...t, done: true, doneAt: nowISO(), actualMin } : t,
            ),
          })),
        reopenTask: (id) =>
          set((s) => ({
            tasks: s.tasks.map((t) =>
              t.id === id ? { ...t, done: false, doneAt: undefined, actualMin: undefined } : t,
            ),
          })),
        deleteTask: (id) =>
          set((s) => ({
            tasks: s.tasks.filter((t) => t.id !== id),
            sessions: s.sessions.map((x) => (x.taskId === id ? { ...x, taskId: undefined } : x)),
            timer: s.timer.link.taskId === id ? { ...s.timer, link: { ...s.timer.link, taskId: undefined } } : s.timer,
          })),

        addTopics: (subjectId, unit, names) => {
          const clean = names.map((n) => n.trim()).filter(Boolean)
          const topics: Topic[] = clean.map((name) => ({
            id: uid(),
            subjectId,
            unit: unit.trim() || 'General',
            name,
            stability: 1,
            lastReviewed: null,
            reviews: [],
            createdAt: nowISO(),
          }))
          set((s) => ({ topics: [...s.topics, ...topics] }))
          return topics.length
        },
        updateTopic: (id, patch) =>
          set((s) => ({ topics: s.topics.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
        reviewTopic: (id, grade) =>
          set((s) => ({ topics: s.topics.map((t) => (t.id === id ? applyReview(t, grade) : t)) })),
        deleteTopic: (id) =>
          set((s) => ({
            topics: s.topics.filter((t) => t.id !== id),
            doubts: s.doubts.map((d) => (d.topicId === id ? { ...d, topicId: undefined } : d)),
            timer: s.timer.link.topicId === id ? { ...s.timer, link: { ...s.timer.link, topicId: undefined } } : s.timer,
          })),

        addDoubt: (input) => {
          const doubt: Doubt = { status: 'open', ...input, id: uid(), createdAt: nowISO() }
          set((s) => ({ doubts: [doubt, ...s.doubts] }))
          return doubt
        },
        updateDoubt: (id, patch) =>
          set((s) => ({
            doubts: s.doubts.map((d) => {
              if (d.id !== id) return d
              const next = { ...d, ...patch }
              if (patch.status === 'cleared' && !d.clearedAt) next.clearedAt = nowISO()
              if (patch.status && patch.status !== 'cleared') next.clearedAt = undefined
              return next
            }),
          })),
        deleteDoubt: (id) => set((s) => ({ doubts: s.doubts.filter((d) => d.id !== id) })),

        addSession: (input) => {
          const session = { ...input, id: uid() }
          set((s) => ({
            sessions: [...s.sessions, session],
            tasks: input.taskId
              ? s.tasks.map((t) =>
                  t.id === input.taskId ? { ...t, trackedMin: t.trackedMin + input.minutes } : t,
                )
              : s.tasks,
          }))
          return session
        },
        rateSession: (id, rating) =>
          set((s) => ({ sessions: s.sessions.map((x) => (x.id === id ? { ...x, rating } : x)) })),
        deleteSession: (id) =>
          set((s) => {
            const gone = s.sessions.find((x) => x.id === id)
            return {
              sessions: s.sessions.filter((x) => x.id !== id),
              tasks:
                gone?.taskId
                  ? s.tasks.map((t) =>
                      t.id === gone.taskId
                        ? { ...t, trackedMin: Math.max(0, t.trackedMin - gone.minutes) }
                        : t,
                    )
                  : s.tasks,
            }
          }),
        dismissRating: () => set({ pendingRating: null }),
        park: (text) =>
          set((s) => ({ parked: [...s.parked, { id: uid(), text: text.trim(), createdAt: nowISO() }] })),
        unpark: (id) => set((s) => ({ parked: s.parked.filter((p) => p.id !== id) })),

        setTimerDuration: (min) =>
          set((s) =>
            s.timer.phase === 'idle'
              ? { timer: { ...s.timer, durationSec: Math.round(min * 60) } }
              : {},
          ),
        setTimerLink: (link) => set((s) => ({ timer: { ...s.timer, link } })),
        startTimer: (link) =>
          set((s) => ({
            timer: {
              ...s.timer,
              phase: 'focus',
              running: true,
              segmentStart: Date.now(),
              elapsedBefore: 0,
              sessionStart: nowISO(),
              link: link ?? s.timer.link,
            },
          })),
        pauseTimer: () =>
          set((s) => ({
            timer: {
              ...s.timer,
              running: false,
              segmentStart: null,
              elapsedBefore: timerElapsed(s.timer),
            },
          })),
        resumeTimer: () =>
          set((s) => ({ timer: { ...s.timer, running: true, segmentStart: Date.now() } })),
        stopTimer: (log) => {
          const { timer, settings } = get()
          const minutes = Math.floor(timerElapsed(timer) / 60)
          if (log && timer.phase === 'focus' && minutes >= 1 && timer.sessionStart) {
            const session = logFocus(minutes, timer.sessionStart, timer.link)
            set({ pendingRating: session.id })
          }
          set({ timer: { ...idleTimer(settings.focusMin), link: timer.link } })
        },
        completePhase: () => {
          const { timer, settings } = get()
          if (timer.phase === 'focus') {
            const minutes = Math.round(timer.durationSec / 60)
            const session = logFocus(minutes, timer.sessionStart ?? nowISO(), timer.link)
            set({
              pendingRating: session.id,
              timer: {
                ...timer,
                phase: 'break',
                running: true,
                durationSec: settings.breakMin * 60,
                segmentStart: Date.now(),
                elapsedBefore: 0,
                sessionStart: null,
              },
            })
            return 'focus'
          }
          if (timer.phase === 'break') {
            set({ timer: { ...idleTimer(settings.focusMin), link: timer.link } })
            return 'break'
          }
          return null
        },
        skipBreak: () =>
          set((s) => ({ timer: { ...idleTimer(s.settings.focusMin), link: s.timer.link } })),
      }
    },
    {
      name: 'benchmate',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        const out: Partial<Store> = {}
        for (const k of [...DATA_KEYS, 'settings', 'onboarded', 'timer', 'pendingRating'] as const) {
          ;(out as Record<string, unknown>)[k] = s[k]
        }
        return out
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Store>
        return {
          ...current,
          ...p,
          // New settings keys get their defaults when an older save is loaded.
          settings: { ...defaultSettings(), ...(p.settings ?? {}) },
        }
      },
    },
  ),
)

/** Validates an imported backup well enough to not crash the app. */
export function parseBackup(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const data = (r.data && typeof r.data === 'object' ? r.data : r) as Record<string, unknown>
  for (const k of DATA_KEYS) if (!Array.isArray(data[k])) return null
  if (!data.settings || typeof data.settings !== 'object') return null
  return {
    ...(data as unknown as AppData),
    settings: { ...defaultSettings(), ...(data.settings as Partial<Settings>) },
    onboarded: true,
  }
}

export function exportPayload(s: Store) {
  const data: Record<string, unknown> = {}
  for (const k of [...DATA_KEYS, 'settings', 'onboarded'] as const) data[k] = s[k]
  return { app: 'benchmate', version: 1, exportedAt: nowISO(), data }
}

// Keep several open tabs in step: when another tab saves, reload our copy
// instead of overwriting its changes with stale data on our next save.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'benchmate') void useStore.persist.rehydrate()
  })
}
