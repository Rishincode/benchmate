import { describe, expect, it } from 'vitest'
import { planBackwards, radarWeeks } from '../schedule'

const today = '2026-09-30' // a Wednesday

describe('planBackwards', () => {
  it('starts a single task as late as capacity allows', () => {
    // 5h of work, 2h a day, due Sat 3 Oct → Sat 2h, Fri 2h, Thu 1h → start by Thu.
    const plan = planBackwards([{ id: 'a', due: '2026-10-03', remainingMin: 300 }], 120, today)
    expect(plan.items.a.startBy).toBe('2026-10-01')
    expect(plan.items.a.alloc).toEqual({ '2026-10-03': 120, '2026-10-02': 120, '2026-10-01': 60 })
    expect(plan.items.a.late).toBe(false)
  })

  it('pushes earlier deadlines earlier when later work already fills the days', () => {
    const plan = planBackwards(
      [
        { id: 'late', due: '2026-10-04', remainingMin: 240 }, // takes Sun + Sat
        { id: 'early', due: '2026-10-03', remainingMin: 120 }, // Sat is full → Fri
      ],
      120,
      today,
    )
    expect(plan.items.late.startBy).toBe('2026-10-03')
    expect(plan.items.early.startBy).toBe('2026-10-02')
  })

  it('flags work that no longer fits before the deadline', () => {
    const plan = planBackwards([{ id: 'a', due: '2026-10-01', remainingMin: 600 }], 120, today)
    expect(plan.items.a.late).toBe(true)
    expect(plan.items.a.overflowMin).toBe(360)
    expect(plan.overflowMin).toBe(360)
    expect(plan.items.a.startBy < today).toBe(true)
  })

  it('treats past-due tasks as overdue and piles them onto today', () => {
    const plan = planBackwards([{ id: 'a', due: '2026-09-28', remainingMin: 45 }], 120, today)
    expect(plan.items.a.overdue).toBe(true)
    expect(plan.load[today]).toBe(45)
  })
})

describe('radarWeeks', () => {
  it('marks a week as crunch when it is mostly booked', () => {
    const plan = planBackwards([{ id: 'a', due: '2026-10-11', remainingMin: 120 * 7 }], 120, today)
    const weeks = radarWeeks(plan, ['2026-10-11'], 120, today, 3)
    expect(weeks[0].crunch).toBe(false)
    expect(weeks[1].start).toBe('2026-10-05')
    expect(weeks[1].crunch).toBe(true)
    expect(weeks[1].utilization).toBeCloseTo(1)
  })
})

describe('planBackwards with overdue work', () => {
  it('counts overdue minutes that push today past capacity as being behind', () => {
    const plan = planBackwards(
      [
        { id: 'old', due: '2026-09-28', remainingMin: 120 },
        { id: 'next', due: '2026-10-01', remainingMin: 360 },
      ],
      180,
      today,
    )
    // Today: 120 overdue + 60 of "next"; tomorrow 180; 120 of "next" can't fit.
    expect(plan.load[today]).toBe(120 + 60 + 120)
    expect(plan.overflowMin).toBe(120)
    expect(plan.items.next.late).toBe(true)
  })
})
