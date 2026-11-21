import { cleanQuery } from '@cms/lms/search'

// WS-9 (whitespacelearning-lms): the header search ignores one-letter and
// empty queries and caps long ones.

describe('header search queries', () => {
  it('needs two characters, trims, and caps at 80', () => {
    expect(cleanQuery('  ')).toBeUndefined()
    expect(cleanQuery('a')).toBeUndefined()
    expect(cleanQuery(null)).toBeUndefined()
    expect(cleanQuery('  eigen ')).toBe('eigen')
    expect(cleanQuery('x'.repeat(200))).toHaveLength(80)
  })
})
