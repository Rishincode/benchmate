import { SUBJECT_COLORS, type SubjectColor } from './types'

/** Picks the first colour no other subject is using. */
export function freeColor(taken: SubjectColor[]): SubjectColor {
  return SUBJECT_COLORS.find((c) => !taken.includes(c)) ?? SUBJECT_COLORS[taken.length % SUBJECT_COLORS.length]
}
