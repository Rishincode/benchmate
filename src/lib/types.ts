export type ID = string
/** Calendar day in local time, formatted `yyyy-MM-dd`. */
export type DayKey = string

export const SUBJECT_COLORS = [
  'tomato',
  'marigold',
  'leaf',
  'cobalt',
  'grape',
  'rose',
  'teal',
  'sand',
  'slate',
] as const
export type SubjectColor = (typeof SUBJECT_COLORS)[number]

export interface Assessment {
  id: ID
  name: string
  max: number
  /** `null` while the marks are not out yet. */
  scored: number | null
}

export interface Subject {
  id: ID
  name: string
  code: string
  color: SubjectColor
  credits: number
  faculty?: string
  /** Classes held / attended before the student started tracking in the app. */
  baseHeld: number
  baseAttended: number
  examDate?: DayKey
  assessments: Assessment[]
  finalMax: number
  createdAt: string
}

export type ClassKind = 'lecture' | 'lab' | 'tutorial'

export interface ClassSlot {
  id: ID
  subjectId: ID
  /** ISO weekday: 1 = Monday … 7 = Sunday */
  weekday: number
  start: string
  end: string
  room?: string
  kind: ClassKind
}

export type AttendanceStatus = 'present' | 'absent' | 'cancelled'

export interface AttendanceMark {
  id: ID
  subjectId: ID
  slotId?: ID
  date: DayKey
  status: AttendanceStatus
  createdAt: string
}

export const TASK_KINDS = ['assignment', 'lab', 'project', 'exam', 'reading', 'other'] as const
export type TaskKind = (typeof TASK_KINDS)[number]

export interface Task {
  id: ID
  title: string
  subjectId?: ID
  kind: TaskKind
  due: DayKey
  /** What the student thinks it will take. */
  estimateMin: number
  /** Minutes logged against this task from focus sessions. */
  trackedMin: number
  /** What it really took — asked for when the task is ticked off. */
  actualMin?: number
  done: boolean
  doneAt?: string
  notes?: string
  createdAt: string
}

/** 0 = blank, 1 = fuzzy, 2 = got it, 3 = nailed it */
export type RecallGrade = 0 | 1 | 2 | 3

export interface Review {
  at: string
  grade: RecallGrade
}

export interface Topic {
  id: ID
  subjectId: ID
  unit: string
  name: string
  /** Memory stability in days — how slowly this topic fades. */
  stability: number
  lastReviewed: string | null
  reviews: Review[]
  createdAt: string
}

export type DoubtStatus = 'open' | 'asked' | 'cleared'

export interface Doubt {
  id: ID
  subjectId?: ID
  topicId?: ID
  question: string
  askWho?: string
  status: DoubtStatus
  answer?: string
  createdAt: string
  clearedAt?: string
}

export type FocusRating = 1 | 2 | 3

export interface FocusSession {
  id: ID
  startedAt: string
  endedAt: string
  minutes: number
  subjectId?: ID
  taskId?: ID
  topicId?: ID
  rating?: FocusRating
}

export interface ParkedThought {
  id: ID
  text: string
  createdAt: string
}

export interface GradeBand {
  label: string
  /** Minimum overall percentage for this grade. */
  min: number
  points: number
}

export type ThemePref = 'system' | 'light' | 'dark'

export interface Settings {
  name: string
  college: string
  /** Branch id from the subject catalogue ('' when not chosen). */
  branch: string
  /** Year of study, 1–4 (0 when not chosen). */
  year: number
  semesterStart: DayKey
  semesterEnd: DayKey
  holidays: DayKey[]
  /** Minimum attendance percentage, e.g. 75 */
  threshold: number
  /** How many minutes a day the student can realistically study outside class. */
  dailyCapacityMin: number
  /** Minimum percentage needed in the final exam alone to pass. */
  minFinalPct: number
  gradeScale: GradeBand[]
  theme: ThemePref
  focusMin: number
  breakMin: number
  sound: boolean
}

export interface TimerLink {
  subjectId?: ID
  taskId?: ID
  topicId?: ID
}

export interface TimerState {
  phase: 'idle' | 'focus' | 'break'
  running: boolean
  durationSec: number
  /** Epoch ms when the current running segment started. */
  segmentStart: number | null
  /** Seconds accumulated before the current segment (pauses). */
  elapsedBefore: number
  /** ISO timestamp of when the focus phase first started. */
  sessionStart: string | null
  link: TimerLink
}

export interface AppData {
  subjects: Subject[]
  slots: ClassSlot[]
  marks: AttendanceMark[]
  tasks: Task[]
  topics: Topic[]
  doubts: Doubt[]
  sessions: FocusSession[]
  parked: ParkedThought[]
  settings: Settings
  onboarded: boolean
}
