import { describe, expect, it } from 'vitest'
import { splitTopics } from '../topics'

describe('splitTopics', () => {
  it('splits pasted syllabus lines and strips bullets and numbering', () => {
    expect(splitTopics('1. Paging\n2) Segmentation\n• Page replacement\n- TLB\n\n')).toEqual([
      'Paging',
      'Segmentation',
      'Page replacement',
      'TLB',
    ])
  })

  it('splits a single comma-separated line', () => {
    expect(splitTopics('ACID, Serializability; Two-phase locking')).toEqual(['ACID', 'Serializability', 'Two-phase locking'])
  })

  it('drops duplicates', () => {
    expect(splitTopics('Paging\nPaging')).toEqual(['Paging'])
  })
})
