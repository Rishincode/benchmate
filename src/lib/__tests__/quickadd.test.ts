import { describe, expect, it } from 'vitest'
import { acronym, parseQuickAdd } from '../quickadd'
import type { Subject } from '../types'

const mk = (id: string, code: string, name: string): Subject => ({
  id,
  code,
  name,
  color: 'cobalt',
  credits: 3,
  baseHeld: 0,
  baseAttended: 0,
  assessments: [],
  finalMax: 60,
  createdAt: '',
})
const subjects = [mk('db', 'DBMS', 'Database Management Systems'), mk('cn', 'CN', 'Computer Networks')]
const today = '2026-09-30' // Wednesday

describe('parseQuickAdd', () => {
  it('pulls out subject, weekday and duration', () => {
    const p = parseQuickAdd('DBMS assignment 3 fri 2h', subjects, today)
    expect(p).toMatchObject({
      title: 'DBMS assignment 3',
      subjectId: 'db',
      due: '2026-10-02',
      estimateMin: 120,
      kind: 'assignment',
    })
  })

  it('understands #tags, dates like "14 oct" and minutes', () => {
    const p = parseQuickAdd('#cn lab record by 14 oct 90m', subjects, today)
    expect(p).toMatchObject({ title: 'Lab record', subjectId: 'cn', due: '2026-10-14', estimateMin: 90, kind: 'lab' })
  })

  it('handles tomorrow, 1h30m and day-first numeric dates', () => {
    expect(parseQuickAdd('read notes tomorrow 1h30m', subjects, today)).toMatchObject({ due: '2026-10-01', estimateMin: 90, kind: 'reading' })
    expect(parseQuickAdd('quiz prep 5/10', subjects, today).due).toBe('2026-10-05')
  })

  it('falls back to sensible defaults', () => {
    const p = parseQuickAdd('something', subjects, today)
    expect(p.dueExplicit).toBe(false)
    expect(p.estimateExplicit).toBe(false)
    expect(p.due).toBe('2026-10-07')
    expect(p.kind).toBe('other')
  })

  it('matches subjects by acronym of their name', () => {
    expect(acronym('Database Management Systems')).toBe('dms')
    expect(parseQuickAdd('dms revision', subjects, today).subjectId).toBe('db')
  })
})

describe('parseQuickAdd edge cases', () => {
  it('does not mistake decimals for dates', () => {
    const p = parseQuickAdd('Read chapter 3.2 notes', subjects, today)
    expect(p.title).toBe('Read chapter 3.2 notes')
    expect(p.dueExplicit).toBe(false)
  })

  it('ignores absurd day counts instead of crashing', () => {
    expect(() => parseQuickAdd('lab in 99999999 days', subjects, today)).not.toThrow()
  })
})
