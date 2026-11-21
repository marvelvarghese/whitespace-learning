import { catalogueRows, nextLessonOf, type CatalogueCourse, type Progress } from '@cms/lms/desk-rules'

// WS5 (whitespacelearning-lms): the Courses catalogue and the desk.

const academy = { id: 't1', name: 'Riverside', slug: 'riverside' }
const courses: CatalogueCourse[] = [
  { id: 'c1', title: 'Probability', slug: 'p', academy },
  { id: 'c2', title: 'Linear Algebra', slug: 'la', summary: 'Vectors and matrices', academy },
  { id: 'c3', title: 'Mechanics', slug: 'm', academy: { id: 't2', name: 'Hillside', slug: 'hill' } },
]
const mine = new Map<string, Progress>([['c2', { pct: 62, newThreads: 3, status: 'active' }]])

describe('the Courses catalogue', () => {
  it('lists every course, enrolled ones first', () => {
    expect(catalogueRows(courses, mine).map((c) => [c.id, c.enrolled])).toEqual([
      ['c2', true],
      ['c3', false],
      ['c1', false],
    ])
  })

  it('filters by enrolment, academy and search', () => {
    expect(catalogueRows(courses, mine, { show: 'enrolled' }).map((c) => c.id)).toEqual(['c2'])
    expect(catalogueRows(courses, mine, { show: 'not' }).map((c) => c.id)).toEqual(['c3', 'c1'])
    expect(catalogueRows(courses, mine, { academy: 't2' }).map((c) => c.id)).toEqual(['c3'])
    expect(catalogueRows(courses, mine, { q: 'matrices' }).map((c) => c.id)).toEqual(['c2'])
    expect(catalogueRows(courses, mine, { q: 'hillside' }).map((c) => c.id)).toEqual(['c3'])
  })
})

describe('the next lesson', () => {
  const lessons = [
    { id: 'l3', title: 'Three', slug: '3', order: 3 },
    { id: 'l1', title: 'One', slug: '1', order: 1 },
    { id: 'l2', title: 'Two', slug: '2', order: 2 },
  ]
  it('is the first one, in order, not yet completed', () => {
    expect(nextLessonOf(lessons, new Set(['l1']))?.id).toBe('l2')
    expect(nextLessonOf(lessons, new Set())?.id).toBe('l1')
    expect(nextLessonOf(lessons, new Set(['l1', 'l2', 'l3']))).toBeUndefined()
  })
})
