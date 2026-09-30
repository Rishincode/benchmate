import { describe, expect, it } from 'vitest'
import { calibrate, describeBias, realisticMinutes, remainingMinutes } from '../calibration'
import type { Task, TaskKind } from '../types'

let n = 0
const done = (kind: TaskKind, estimateMin: number, actualMin: number): Task => ({
  id: String(n++),
  title: 't',
  kind,
  due: '2026-09-01',
  estimateMin,
  actualMin,
  trackedMin: actualMin,
  done: true,
  doneAt: `2026-09-${String(10 + n).padStart(2, '0')}T10:00:00.000Z`,
  createdAt: '2026-09-01T00:00:00.000Z',
})

describe('calibrate', () => {
  it('learns a per-kind multiplier from the median ratio', () => {
    const cal = calibrate([done('lab', 60, 120), done('lab', 60, 90), done('lab', 60, 180), done('reading', 60, 60)])
    expect(cal.byKind.lab?.ratio).toBe(2)
    expect(cal.byKind.lab?.samples).toBe(3)
  })

  it('does not correct anything until there is enough data', () => {
    const cal = calibrate([done('lab', 60, 120)])
    expect(realisticMinutes(60, 'lab', cal)).toBe(60)
  })

  it('falls back to the overall bias for kinds with little data', () => {
    const cal = calibrate([done('assignment', 60, 90), done('assignment', 60, 90), done('lab', 60, 90)])
    // Only 1 lab sample, but 3 overall at 1.5× → lab gets 1.5× too.
    expect(realisticMinutes(60, 'lab', cal)).toBe(90)
  })

  it('subtracts time already tracked', () => {
    const cal = calibrate([done('project', 100, 200), done('project', 100, 200), done('project', 100, 200)])
    const open: Task = { ...done('project', 60, 0), done: false, actualMin: undefined, trackedMin: 30 }
    expect(remainingMinutes(open, cal)).toBe(90)
  })
})

describe('describeBias', () => {
  it('reads like a human', () => {
    expect(describeBias(1.4)).toBe('Takes 40% longer than you think')
    expect(describeBias(0.8)).toBe('Done 20% faster than you think')
    expect(describeBias(1.05)).toBe('Pretty accurate')
  })
})
