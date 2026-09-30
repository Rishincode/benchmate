import { describe, expect, it } from 'vitest'
import { applyReview, band, bySlipping, daysUntil, nextStability, retention, REVIEW_AT } from '../retention'
import type { Topic } from '../types'

const DAY = 86_400_000
const base: Topic = {
  id: 't',
  subjectId: 's',
  unit: 'Unit 1',
  name: 'Subnetting',
  stability: 1,
  lastReviewed: null,
  reviews: [],
  createdAt: '2026-09-01T00:00:00.000Z',
}

describe('retention', () => {
  it('is null for topics never studied', () => {
    expect(retention(base)).toBeNull()
  })

  it('decays as e^(-t/S)', () => {
    const now = Date.parse('2026-09-30T12:00:00Z')
    const t = { ...base, stability: 5, lastReviewed: new Date(now - 5 * DAY).toISOString() }
    expect(retention(t, now)).toBeCloseTo(Math.exp(-1))
  })

  it('reaches the review line after S·ln(1/0.7) days', () => {
    const now = Date.parse('2026-09-30T12:00:00Z')
    const s = 10
    const t = { ...base, stability: s, lastReviewed: new Date(now - daysUntil(s) * DAY).toISOString() }
    expect(retention(t, now)).toBeCloseTo(REVIEW_AT)
  })
})

describe('nextStability', () => {
  it('rewards better recall with longer memory', () => {
    const grades = [0, 1, 2, 3] as const
    const s = grades.map((g) => nextStability(10, g, 0.6))
    expect(s[0]).toBeLessThan(s[1])
    expect(s[1]).toBeLessThan(s[2])
    expect(s[2]).toBeLessThan(s[3])
  })

  it('gives a bigger boost when the review happens after more forgetting (spacing effect)', () => {
    expect(nextStability(10, 2, 0.4)).toBeGreaterThan(nextStability(10, 2, 0.9))
  })

  it('shrinks stability on a blank', () => {
    expect(nextStability(10, 0, 0.3)).toBeLessThan(10)
  })
})

describe('applyReview', () => {
  it('records the review and resets the clock', () => {
    const now = Date.parse('2026-09-30T12:00:00Z')
    const t = applyReview(base, 2, now)
    expect(t.reviews).toHaveLength(1)
    expect(t.lastReviewed).toBe(new Date(now).toISOString())
    expect(retention(t, now)).toBe(1)
    expect(t.stability).toBe(5)
  })
})

describe('bySlipping', () => {
  it('puts just-slipped topics first, then long-gone ones, and skips healthy ones', () => {
    const order = bySlipping([
      { id: 'healthy', r: 0.9 },
      { id: 'gone', r: 0.05 },
      { id: 'slipping', r: 0.65 },
      { id: 'fading', r: 0.45 },
      { id: 'new', r: null },
    ]).map((t) => t.id)
    expect(order).toEqual(['fading', 'slipping', 'gone'])
  })
})

describe('band', () => {
  it('labels recall levels', () => {
    expect(band(null)).toBe('new')
    expect(band(0.9)).toBe('fresh')
    expect(band(0.75)).toBe('good')
    expect(band(0.5)).toBe('fading')
    expect(band(0.1)).toBe('faded')
  })
})
