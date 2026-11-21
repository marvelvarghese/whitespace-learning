import { Notes } from '@cms/collections/lms/Notes'
import { organise, parseTags, tagCounts, whereFrom, type NoteRow } from '@cms/lms/notes-view'

import { APIError } from './stubs/payload'

// WS4 (whitespacelearning-lms): notes are private to their learner, quote
// where they came from, and organise by course, lesson or source.

type Fn = (args: Record<string, unknown>) => unknown
const run = (fn: unknown, args: Record<string, unknown>) => (fn as Fn)(args)
const asha = { id: 'l1', collection: 'learners' }

describe('the notes collection', () => {
  it('is private: only the note’s own learner reads, edits or deletes it — not staff, not admins', () => {
    for (const op of ['read', 'update', 'delete'] as const) {
      expect(run(Notes.access![op], { req: { user: asha } })).toEqual({ learner: { equals: 'l1' } })
      expect(run(Notes.access![op], { req: { user: { id: 'a', collection: 'users', role: 'admin' } } })).toBe(false)
      expect(run(Notes.access![op], { req: { user: null } })).toBe(false)
    }
    expect(run(Notes.access!.create, { req: { user: asha } })).toBe(true)
    expect(run(Notes.access!.create, { req: { user: { id: 'i', collection: 'users', role: 'instructor' } } })).toBe(false)
  })

  const hook = Notes.hooks!.beforeChange![0]!
  const req = (user: unknown) => ({
    user,
    context: {},
    payload: {
      find: async () => ({ docs: [{ course: 'c1' }] }),
      findByID: async () => ({ id: 'c1', tenant: 't1' }),
    },
  })

  it('belongs to whoever writes it, in a course they are enrolled in; the academy comes from the course', async () => {
    await expect(run(hook, { data: { text: 'x', course: 'c1', learner: 'someone-else' }, operation: 'create', req: req(asha) })).resolves.toEqual({ text: 'x', course: 'c1', learner: 'l1', tenant: 't1' })
    await expect(run(hook, { data: { text: 'x' }, operation: 'create', req: req(asha) })).resolves.toEqual({ text: 'x', learner: 'l1' })
    await expect(run(hook, { data: { text: 'x', course: 'c9' }, operation: 'create', req: req(asha) })).rejects.toThrow(APIError)
    await expect(run(hook, { data: { text: 'x' }, operation: 'create', req: req({ id: 'i', collection: 'users', role: 'instructor' }) })).rejects.toThrow(APIError)
  })
})

describe('organising notes', () => {
  const notes: NoteRow[] = [
    { id: '1', text: 'a', courseId: 'c1', courseTitle: 'Linear Algebra', lessonTitle: '4.3', source: 'video', at: 372, tags: ['exam'], updatedAt: '1' },
    { id: '2', text: 'b', courseId: 'c1', courseTitle: 'Linear Algebra', source: 'thread', quote: 'Why P?', pinned: true, updatedAt: '0' },
    { id: '3', text: 'c', courseId: 'c2', courseTitle: 'Mechanics', source: 'lesson', lessonTitle: '2.1', tags: ['exam', 'todo'], updatedAt: '2' },
    { id: '4', text: 'd', source: 'none', updatedAt: '3' },
  ]

  it('says where each note came from', () => {
    expect(whereFrom(notes[0]!)).toBe('Linear Algebra · 4.3 · ▶ 6:12')
    expect(whereFrom(notes[1]!)).toBe('Thread · Why P?')
    expect(whereFrom(notes[2]!)).toBe('Mechanics · 2.1')
    expect(whereFrom(notes[3]!)).toBe('Written on the Notes page')
  })

  it('groups by course with pinned notes first, and filters by course, pin or tag', () => {
    const byCourse = organise(notes, {}, 'course')
    expect(byCourse.map((g) => g.title)).toEqual(['Linear Algebra', 'Mechanics', 'No course'])
    expect(byCourse[0]!.notes.map((n) => n.id)).toEqual(['2', '1'])
    expect(organise(notes, { tag: 'exam' }, 'source').map((g) => g.title)).toEqual(['Video moments', 'Lessons'])
    expect(organise(notes, { pinned: true }, 'lesson')[0]!.title).toBe('Linear Algebra · Whole course')
    expect(organise(notes, { course: 'c2' }, 'course').flatMap((g) => g.notes.map((n) => n.id))).toEqual(['3'])
  })

  it('counts and parses tags', () => {
    expect(tagCounts(notes)).toEqual([
      { tag: 'exam', count: 2 },
      { tag: 'todo', count: 1 },
    ])
    expect(parseTags('#Exam #todo exam #read-later')).toEqual(['exam', 'todo', 'read-later'])
  })
})
