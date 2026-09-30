import { describe, expect, it } from 'vitest'
import { attendanceStats, classesToRecover, pctAfter, remainingClasses, safeSkips, semesterBudget } from '../attendance'
import type { AttendanceMark, ClassSlot, Subject } from '../types'

const subject = (held: number, attended: number): Subject => ({
  id: 's1',
  name: 'Computer Networks',
  code: 'CN',
  color: 'tomato',
  credits: 4,
  baseHeld: held,
  baseAttended: attended,
  assessments: [],
  finalMax: 60,
  createdAt: '2026-08-01T00:00:00.000Z',
})

describe('safeSkips', () => {
  it('counts consecutive bunks that keep you at or above the threshold', () => {
    // 30/36 = 83.3%. After 4 bunks: 30/40 = 75% exactly — allowed. After 5: 30/41 < 75%.
    expect(safeSkips(30, 36, 0.75)).toBe(4)
  })
  it('is zero when already below the line', () => {
    expect(safeSkips(20, 30, 0.75)).toBe(0)
  })
  it('is zero when exactly on the line', () => {
    expect(safeSkips(30, 40, 0.75)).toBe(0)
  })
})

describe('classesToRecover', () => {
  it('counts classes you must attend in a row to climb back', () => {
    // 20/30 = 66.7%. Need n with (20+n)/(30+n) >= .75 → n >= 10.
    expect(classesToRecover(20, 30, 0.75)).toBe(10)
    expect((20 + 10) / (30 + 10)).toBeGreaterThanOrEqual(0.75)
    expect((20 + 9) / (30 + 9)).toBeLessThan(0.75)
  })
  it('is zero when safe', () => {
    expect(classesToRecover(30, 36, 0.75)).toBe(0)
  })
})

describe('semesterBudget', () => {
  it('spreads the allowance over remaining classes', () => {
    // 30/36 now, 40 more classes → 76 total, need 57 attended, can reach 70 → 13 spare.
    expect(semesterBudget(30, 36, 40, 0.75)).toBe(13)
  })
  it('goes negative when even perfect attendance is not enough', () => {
    expect(semesterBudget(10, 30, 5, 0.75)).toBeLessThan(0)
  })
})

describe('pctAfter', () => {
  it('projects the percentage after skipping', () => {
    expect(pctAfter(30, 36, 2)).toBeCloseTo((30 / 38) * 100)
  })
})

describe('remainingClasses', () => {
  const slots: ClassSlot[] = [
    { id: 'a', subjectId: 's1', weekday: 1, start: '09:00', end: '09:50', kind: 'lecture' }, // Mon
    { id: 'b', subjectId: 's1', weekday: 3, start: '10:00', end: '10:50', kind: 'lecture' }, // Wed
    { id: 'c', subjectId: 'other', weekday: 3, start: '11:00', end: '11:50', kind: 'lecture' },
  ]

  it('counts timetable slots between two dates, inclusive', () => {
    // Wed 30 Sep 2026 → Wed 14 Oct 2026: Wed 30, Mon 5, Wed 7, Mon 12, Wed 14 = 5
    expect(remainingClasses('s1', slots, [], '2026-09-30', '2026-10-14')).toBe(5)
  })

  it('skips holidays and slots already marked today', () => {
    const marks: AttendanceMark[] = [
      { id: 'm', subjectId: 's1', slotId: 'b', date: '2026-09-30', status: 'present', createdAt: '' },
    ]
    expect(remainingClasses('s1', slots, marks, '2026-09-30', '2026-10-14', ['2026-10-05'])).toBe(3)
  })
})

describe('attendanceStats', () => {
  it('combines the baseline with logged marks and ignores cancelled classes', () => {
    const marks: AttendanceMark[] = [
      { id: '1', subjectId: 's1', date: '2026-09-28', status: 'present', createdAt: '' },
      { id: '2', subjectId: 's1', date: '2026-09-29', status: 'absent', createdAt: '' },
      { id: '3', subjectId: 's1', date: '2026-09-29', status: 'cancelled', createdAt: '' },
    ]
    const s = attendanceStats(subject(10, 8), marks, [], {
      threshold: 75,
      today: '2026-09-30',
      semesterEnd: '2026-12-01',
      holidays: [],
    })
    expect(s.held).toBe(12)
    expect(s.attended).toBe(9)
    expect(s.pct).toBeCloseTo(75)
    expect(s.health).toBe('careful')
  })
})
