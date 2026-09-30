import { describe, expect, it } from 'vitest'
import { DEFAULT_SCALE, gradeOutlook, sgpa } from '../grades'
import type { Subject } from '../types'

const subject = (scores: (number | null)[]): Subject => ({
  id: 's',
  name: 'DBMS',
  code: 'DBMS',
  color: 'cobalt',
  credits: 4,
  baseHeld: 0,
  baseAttended: 0,
  finalMax: 60,
  createdAt: '',
  assessments: [
    { id: '1', name: 'T1', max: 20, scored: scores[0] },
    { id: '2', name: 'T2', max: 20, scored: scores[1] },
  ],
})

describe('gradeOutlook', () => {
  it('works out the end-sem marks needed for each grade', () => {
    // 36/40 in internals, total 100. A+ (80) needs 44/60. O (90) needs 54/60.
    const o = gradeOutlook(subject([18, 18]), DEFAULT_SCALE, 35)
    const row = (label: string) => o.rows.find((r) => r.band.label === label)!
    expect(o.totalMax).toBe(100)
    expect(row('O')).toMatchObject({ state: 'possible', need: 54 })
    expect(row('A+')).toMatchObject({ state: 'possible', need: 44 })
  })

  it('marks grades as secured when only the final pass mark is left', () => {
    const o = gradeOutlook(subject([20, 20]), DEFAULT_SCALE, 35)
    // P needs 40 overall — already have 40 — so just the 21/60 pass mark.
    expect(o.rows.find((r) => r.band.label === 'P')).toMatchObject({ state: 'secured', need: 21 })
  })

  it('marks grades as out of reach', () => {
    const o = gradeOutlook(subject([5, 5]), DEFAULT_SCALE, 35)
    expect(o.rows.find((r) => r.band.label === 'O')?.state).toBe('out')
    expect(o.rows.find((r) => r.band.label === 'A+')?.state).toBe('out')
    // 10/40 + a perfect 60/60 = 70% → A is the best still possible.
    expect(o.ceiling?.label).toBe('A')
  })

  it('assumes pending assessments go like the graded ones', () => {
    const o = gradeOutlook(subject([15, null]), DEFAULT_SCALE, 35)
    expect(o.rate).toBeCloseTo(0.75)
    expect(o.expectedPending).toBeCloseTo(15)
  })
})

describe('sgpa', () => {
  it('is the credit-weighted mean of grade points', () => {
    expect(sgpa([{ credits: 4, points: 10 }, { credits: 2, points: 7 }])).toBeCloseTo(9)
    expect(sgpa([])).toBeNull()
  })
})
