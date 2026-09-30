import { describe, expect, it } from 'vitest'
import { allCatalogSubjects, findInCatalog, suggestSubjects } from '../catalog'

describe('subject catalogue', () => {
  it('suggests first-year subjects for everyone in year 1', () => {
    expect(suggestSubjects('ece', 1).map((s) => s.code)).toContain('M1')
    expect(suggestSubjects('', 1).length).toBeGreaterThan(0)
  })

  it('suggests branch subjects for later years, each with topics', () => {
    const cse3 = suggestSubjects('cse', 3)
    expect(cse3.map((s) => s.code)).toEqual(expect.arrayContaining(['DBMS', 'OS', 'CN']))
    expect(cse3.every((s) => s.topics.length >= 4)).toBe(true)
  })

  it('finds an existing subject by name or code', () => {
    expect(findInCatalog('XYZ', 'Operating Systems')?.code).toBe('OS')
    expect(findInCatalog('DBMS', 'Databases')?.name).toBe('Database Management Systems')
    expect(findInCatalog('Q', 'Underwater basket weaving')).toBeUndefined()
  })

  it('lists each subject once', () => {
    const names = allCatalogSubjects().map((s) => s.name)
    expect(new Set(names).size).toBe(names.length)
  })
})
