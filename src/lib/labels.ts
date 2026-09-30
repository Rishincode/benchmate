import type { ClassKind, DoubtStatus, TaskKind } from './types'

export const TASK_KIND_LABEL: Record<TaskKind, string> = {
  assignment: 'Assignment',
  lab: 'Lab / record',
  project: 'Project',
  exam: 'Exam prep',
  reading: 'Reading',
  other: 'Other',
}

export const TASK_KIND_PLURAL: Record<TaskKind, string> = {
  assignment: 'assignments',
  lab: 'lab records',
  project: 'projects',
  exam: 'exam prep',
  reading: 'reading',
  other: 'other tasks',
}

export const CLASS_KIND_LABEL: Record<ClassKind, string> = {
  lecture: 'Lecture',
  lab: 'Lab',
  tutorial: 'Tutorial',
}

export const DOUBT_STATUS_LABEL: Record<DoubtStatus, string> = {
  open: 'Open',
  asked: 'Asked',
  cleared: 'Cleared',
}

export const FOCUS_RATING_LABEL = { 1: 'Foggy', 2: 'Okay', 3: 'Locked in' } as const
