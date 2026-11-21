import { Threads, ThreadReplies, ThreadVotes } from '@cms/collections/lms/Threads'
import { actorKey, canClose, canModerate, canParticipate, canVerify, sortReplies, textProblem, type Actor } from '@cms/lms/thread-rules'
import { createThread, listThreads, replyTo, setThreadStatus, toggleVote, verifyReply } from '@cms/lms/threads'

// WS3 (whitespacelearning-lms): threads are for the course's own people; the
// asker or a teacher closes; a teacher verifies; teachers and TAs moderate.

const learner: Actor = { kind: 'learner', id: 'l1', name: 'Asha', enrolled: true }
const stranger: Actor = { kind: 'learner', id: 'l9', name: 'Zed', enrolled: false }
const teacher: Actor = { kind: 'staff', id: 'i', name: 'Dr. Rao', role: 'instructor', tenants: ['t1'] }
const otherTeacher: Actor = { kind: 'staff', id: 'j', name: 'Ms. Paul', role: 'instructor', tenants: ['t1'] }
const ta: Actor = { kind: 'staff', id: 'ta', name: 'Neha', role: 'ta', tenants: ['t1'] }
const admin: Actor = { kind: 'staff', id: 'a', name: 'Rhea', role: 'admin', tenants: [] }
const editor: Actor = { kind: 'staff', id: 'e', name: 'Ed', role: 'editor', tenants: ['t1'] }
const facts = { tenant: 't1', authorKey: 'learners:l1', courseTeachers: ['i'] }

describe('thread rules', () => {
  it('only enrolled learners and the academy’s staff take part', () => {
    expect(canParticipate(learner, 't1')).toBe(true)
    expect(canParticipate(stranger, 't1')).toBe(false)
    expect(canParticipate(teacher, 't1')).toBe(true)
    expect(canParticipate(ta, 't1')).toBe(true)
    expect(canParticipate(teacher, 't2')).toBe(false)
    expect(canParticipate(editor, 't1')).toBe(false)
    expect(canParticipate(admin, 't9')).toBe(true)
  })

  it('the asker, a teacher of the course, or an admin closes a thread; nobody else', () => {
    expect(canClose(learner, facts)).toBe(true)
    expect(canClose(teacher, facts)).toBe(true)
    expect(canClose(admin, facts)).toBe(true)
    expect(canClose(otherTeacher, facts)).toBe(false)
    expect(canClose(ta, facts)).toBe(false)
    expect(canClose({ ...learner, id: 'l2' }, facts)).toBe(false)
  })

  it('a teacher of the course verifies answers; TAs moderate', () => {
    expect(canVerify(teacher, facts)).toBe(true)
    expect(canVerify(otherTeacher, facts)).toBe(false)
    expect(canVerify(ta, facts)).toBe(false)
    expect(canModerate(ta, 't1')).toBe(true)
    expect(canModerate(learner, 't1')).toBe(false)
    expect(actorKey(teacher)).toBe('users:i')
  })

  it('verified answers come first, then the most helpful', () => {
    const rs = sortReplies([
      { id: 'a', score: 9, createdAt: '1' },
      { id: 'b', score: 1, verified: true, createdAt: '2' },
      { id: 'c', score: 9, createdAt: '0' },
    ])
    expect(rs.map((r) => r.id)).toEqual(['b', 'c', 'a'])
  })

  it('checks question and reply text', () => {
    expect(textProblem('', undefined, true)).toMatch(/Write your question/)
    expect(textProblem('x'.repeat(201), undefined, true)).toMatch(/200/)
    expect(textProblem(undefined, '  ', false)).toMatch(/Write a reply/)
    expect(textProblem('Why?', undefined, true)).toBeUndefined()
  })

  it('collections: learners never write directly, never read hidden posts or votes', async () => {
    for (const c of [Threads, ThreadReplies]) expect((c.access!.create as (a: unknown) => boolean)({ req: { user: { id: 'l1', collection: 'learners' } } })).toBe(false)
    const req = { user: { id: 'l1', collection: 'learners' }, context: {}, payload: { find: async () => ({ docs: [{ course: 'c1' }] }) } }
    await expect((Threads.access!.read as (a: unknown) => Promise<unknown>)({ req })).resolves.toEqual({ and: [{ course: { in: ['c1'] } }, { status: { not_equals: 'hidden' } }] })
    expect((ThreadVotes.access!.read as (a: unknown) => boolean)({ req })).toBe(false)
  })
})

// A small in-memory Payload: enough for the services' finds, creates and updates.
function fakePayload() {
  type Row = Record<string, unknown>
  const db: Record<'courses' | 'lessons' | 'enrolments' | 'threads' | 'thread-replies' | 'thread-votes', Row[]> = {
    courses: [{ id: 'c1', tenant: 't1', teachers: ['i'], _status: 'published' }],
    lessons: [{ id: 'les1', course: 'c1' }],
    enrolments: [{ id: 'e1', learner: 'l1', course: 'c1' }],
    threads: [],
    'thread-replies': [],
    'thread-votes': [],
  }
  let n = 0
  const val = (v: unknown) => (v && typeof v === 'object' ? (v as { id: string }).id : v)
  const match = (doc: Record<string, unknown>, where: Record<string, unknown> | undefined): boolean => {
    if (!where) return true
    return Object.entries(where).every(([k, cond]) => {
      if (k === 'and') return (cond as Array<Record<string, unknown>>).every((w) => match(doc, w))
      const c = cond as Record<string, unknown>
      const d = val(doc[k])
      if ('equals' in c) return d === c.equals
      if ('not_equals' in c) return d !== c.not_equals
      if ('in' in c) return (c.in as unknown[]).includes(d)
      if ('contains' in c) return String(d ?? '').includes(String(c.contains))
      return true
    })
  }
  return {
    db,
    findByID: async ({ collection, id }: { collection: string; id: string }) => db[collection as keyof typeof db].find((d) => d.id === id) ?? null,
    find: async ({ collection, where }: { collection: string; where?: Record<string, unknown> }) => ({ docs: db[collection as keyof typeof db].filter((d) => match(d, where)) }),
    count: async ({ collection, where }: { collection: string; where?: Record<string, unknown> }) => ({ totalDocs: db[collection as keyof typeof db].filter((d) => match(d, where)).length }),
    create: async ({ collection, data }: { collection: string; data: Record<string, unknown> }) => {
      const doc = { id: `${collection}-${++n}`, createdAt: String(n), ...data }
      db[collection as keyof typeof db].push(doc)
      return doc
    },
    update: async ({ collection, id, data }: { collection: string; id: string; data: Record<string, unknown> }) => Object.assign(db[collection as keyof typeof db].find((d) => d.id === id)!, data),
    delete: async ({ collection, id }: { collection: string; id: string }) => {
      db[collection as keyof typeof db] = db[collection as keyof typeof db].filter((d) => d.id !== id)
    },
  }
}

describe('thread services', () => {
  const asha = { id: 'l1', collection: 'learners', name: 'Asha' }
  const sara = { id: 'l2', collection: 'learners', name: 'Sara' }
  const rao = { id: 'i', collection: 'users', role: 'instructor', tenants: ['t1'], name: 'Dr. Rao' }

  it('a learner asks at 6:12, a teacher verifies a reply, the asker closes it', async () => {
    const p = fakePayload()
    p.db.enrolments.push({ id: 'e2', learner: 'l2', course: 'c1' })
    const { id } = await createThread(p as never, asha, { courseId: 'c1', lessonId: 'les1', at: 372.4, title: 'Why must P be invertible?' })
    expect(p.db.threads[0]!).toMatchObject({ anchorSeconds: 372, authorKey: 'learners:l1', status: 'open', tenant: 't1' })
    const r = await replyTo(p as never, sara, id, 'Because its columns must be independent.')
    expect(p.db.threads[0]!.replyCount).toBe(1)
    await expect(verifyReply(p as never, sara, r.id, true)).rejects.toThrow(/teacher/)
    await verifyReply(p as never, rao, r.id, true)
    await expect(setThreadStatus(p as never, sara, id, 'closed')).rejects.toThrow(/student who asked/)
    await setThreadStatus(p as never, asha, id, 'closed')
    expect(p.db.threads[0]!).toMatchObject({ status: 'closed', closedByName: 'Asha' })
    const list = await listThreads(p as never, asha, 'c1', { lesson: 'les1', status: 'closed' })
    expect(list[0]!).toMatchObject({ at: 372, author: 'You', mine: true, canClose: true, canVerify: false, replies: 1 })
    expect(list[0]!.answers[0]!).toMatchObject({ verified: true, author: 'Sara' })
    expect(await listThreads(p as never, asha, 'c1', { status: 'open' })).toEqual([])
  })

  it('a helpful vote counts once and can be taken back', async () => {
    const p = fakePayload()
    const { id } = await createThread(p as never, asha, { courseId: 'c1', title: 'Q?' })
    await expect(toggleVote(p as never, rao, { threadId: id })).resolves.toEqual({ voted: true })
    expect(p.db.threads[0]!.score).toBe(1)
    await expect(toggleVote(p as never, rao, { threadId: id })).resolves.toEqual({ voted: false })
    expect(p.db.threads[0]!.score).toBe(0)
  })

  it('a learner who is not enrolled can neither read nor post', async () => {
    const p = fakePayload()
    await expect(listThreads(p as never, sara, 'c1')).rejects.toThrow(/learners and teachers/)
    await expect(createThread(p as never, sara, { courseId: 'c1', title: 'Q?' })).rejects.toThrow(/learners and teachers/)
  })

  it('refuses a lesson from another course', async () => {
    const p = fakePayload()
    p.db.lessons.push({ id: 'les9', course: 'c9' })
    await expect(createThread(p as never, asha, { courseId: 'c1', lessonId: 'les9', title: 'Q?' })).rejects.toThrow(/not in this course/)
  })
})
