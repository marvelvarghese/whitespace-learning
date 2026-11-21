import { AccessGrants, AccessRequests } from '@cms/collections/lms/Access'
import { accessEndsAt, blockedBy, enrolLock, listed, lockLabel, type LearnerFacts } from '@cms/lms/access-rules'

import { APIError } from './stubs/payload'

// AP1 (whitespacelearning-access-payments): access modes, locks, grants and
// requests — no money yet.

const now = new Date('2026-11-21T12:00:00Z')
const none: LearnerFacts = { granted: false, requested: false, enrolled: false, prerequisiteDone: false }
const granted = { ...none, granted: true }

describe('who may enrol', () => {
  it('free courses are open to anyone, and enrolled learners are never locked', () => {
    expect(enrolLock({}, none, now)).toBeUndefined()
    expect(enrolLock({ accessMode: 'invite' }, { ...none, enrolled: true }, now)).toBeUndefined()
  })

  it('invite-only needs a grant; a waiting request shows as such', () => {
    expect(enrolLock({ accessMode: 'invite' }, none, now)).toEqual({ kind: 'invite', requested: false })
    expect(enrolLock({ accessMode: 'invite' }, { ...none, requested: true }, now)).toEqual({ kind: 'invite', requested: true })
    expect(enrolLock({ accessMode: 'invite' }, granted, now)).toBeUndefined()
  })

  it('hidden courses are unlisted and locked unless given access', () => {
    expect(enrolLock({ accessMode: 'hidden' }, none, now)).toEqual({ kind: 'hidden' })
    expect(listed({ accessMode: 'hidden' }, none)).toBe(false)
    expect(listed({ accessMode: 'hidden' }, granted)).toBe(true)
    expect(listed({ accessMode: 'hidden' }, { ...none, enrolled: true })).toBe(true)
    expect(listed({ accessMode: 'invite' }, none)).toBe(true)
  })

  it('an opening date holds for everyone; a closed window and a prerequisite yield to a grant', () => {
    expect(enrolLock({ opensAt: '2026-12-01T00:00:00Z' }, granted, now)).toEqual({ kind: 'opens', at: '2026-12-01T00:00:00Z' })
    expect(enrolLock({ enrolUntil: '2026-11-01T00:00:00Z' }, none, now)).toEqual({ kind: 'closed', at: '2026-11-01T00:00:00Z' })
    expect(enrolLock({ enrolUntil: '2026-11-01T00:00:00Z' }, granted, now)).toBeUndefined()
    expect(enrolLock({ prerequisite: 'c0', prerequisiteTitle: 'Linear Algebra' }, none, now)).toEqual({ kind: 'prerequisite', title: 'Linear Algebra' })
    expect(enrolLock({ prerequisite: 'c0' }, { ...none, prerequisiteDone: true }, now)).toBeUndefined()
  })

  it('says each lock in plain words', () => {
    expect(lockLabel({ kind: 'opens', at: '2026-12-01T00:00:00Z' })).toBe('🔒 Opens 1 Dec 2026')
    expect(lockLabel({ kind: 'prerequisite', title: 'Linear Algebra' })).toBe('🔒 Finish Linear Algebra first')
    expect(lockLabel({ kind: 'invite', requested: true })).toMatch(/waiting/)
  })
})

describe('lessons in order, and access that ends', () => {
  const lessons = [
    { id: 'a', order: 1 },
    { id: 'b', order: 2 },
    { id: 'c', order: 3 },
  ]
  it('a lesson opens when every lesson before it is done', () => {
    expect(blockedBy(true, lessons, new Set(), 'a')).toBeUndefined()
    expect(blockedBy(true, lessons, new Set(), 'c')?.id).toBe('a')
    expect(blockedBy(true, lessons, new Set(['a']), 'c')?.id).toBe('b')
    expect(blockedBy(true, lessons, new Set(['a', 'b']), 'c')).toBeUndefined()
    expect(blockedBy(false, lessons, new Set(), 'c')).toBeUndefined()
  })

  it('access ends a number of days after joining, or never', () => {
    expect(accessEndsAt({ accessDays: 30 }, '2026-11-01T00:00:00Z')?.toISOString()).toBe('2026-12-01T00:00:00.000Z')
    expect(accessEndsAt({}, '2026-11-01T00:00:00Z')).toBeUndefined()
  })
})

describe('grants and requests in the studio', () => {
  type Fn = (args: Record<string, unknown>) => unknown
  const run = (fn: unknown, args: Record<string, unknown>) => (fn as Fn)(args)
  const ta = { id: 'ta', collection: 'users', role: 'ta', tenants: ['t1'] }
  const teacher = { id: 'i', collection: 'users', role: 'instructor', tenants: ['t1'], name: 'Dr. Rao' }
  const learner = { id: 'l1', collection: 'learners' }

  it('TAs read but cannot give access; learners see only their own requests and never create one directly', () => {
    expect(run(AccessGrants.access!.read, { req: { user: ta } })).toEqual({ tenant: { in: ['t1'] } })
    expect(run(AccessGrants.access!.create, { req: { user: ta } })).toBe(false)
    expect(run(AccessGrants.access!.read, { req: { user: learner } })).toBe(false)
    expect(run(AccessRequests.access!.read, { req: { user: learner } })).toEqual({ learner: { equals: 'l1' } })
    expect(run(AccessRequests.access!.create, { req: { user: learner } })).toBe(false)
  })

  const payload = {
    findByID: async ({ collection, id }: { collection: string; id: string }) =>
      collection === 'courses' ? { id, tenant: 't1', teachers: id === 'c1' ? ['i'] : ['x'] } : { id, name: 'Asha' },
  }
  const scope = AccessGrants.hooks!.beforeChange![0]!

  it('a teacher of the course gives access to a person or a group; others are refused', async () => {
    await expect(run(scope, { data: { course: 'c1', learner: 'l1' }, operation: 'create', req: { user: teacher, payload } })).resolves.toMatchObject({ tenant: 't1', learnerName: 'Asha', grantedByName: 'Dr. Rao' })
    await expect(run(scope, { data: { course: 'c1', cohort: '2026 · A' }, operation: 'create', req: { user: teacher, payload } })).resolves.toMatchObject({ cohort: '2026 · A', tenant: 't1' })
    await expect(run(scope, { data: { course: 'c2', learner: 'l1' }, req: { user: teacher, payload } })).rejects.toThrow(APIError)
    await expect(run(scope, { data: { course: 'c1' }, operation: 'create', req: { user: teacher, payload } })).rejects.toThrow(/learner or a group/)
  })

  it('an approved request becomes a grant (and an enrolment), once', async () => {
    const created: unknown[] = []
    const hook = AccessRequests.hooks!.afterChange![0]!
    const req = { user: teacher, payload: { create: async (a: { data: unknown }) => created.push(a.data) } }
    // the second decision on an already-approved request does nothing
    await run(hook, { operation: 'update', doc: { status: 'approved', course: 'c1', learner: 'l1' }, previousDoc: { status: 'approved' }, req })
    await run(hook, { operation: 'update', doc: { status: 'declined', course: 'c1', learner: 'l1' }, previousDoc: { status: 'pending' }, req })
    expect(created).toEqual([])
  })
})
