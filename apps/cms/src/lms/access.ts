import type { Payload } from 'payload'

import { enrolLock, listed, type CourseAccess, type LearnerFacts, type Lock } from './access-rules'
import { LmsError } from './errors'

// The access facts behind every lock (whitespacelearning-access-payments AP1):
// is this learner granted (themselves or their group), have they asked, are
// they enrolled, and have they finished the prerequisite.

type Id = string
type Rel = Id | { id: Id } | null | undefined
const idOf = (rel: Rel): Id | undefined => (!rel ? undefined : typeof rel === 'string' ? rel : rel.id)
const sys = { overrideAccess: true, depth: 0, pagination: false } as const

export type CourseWithAccess = CourseAccess & { id: Id; title?: string; tenant?: Rel }

/** Learner facts for many courses at once. */
export async function factsFor(payload: Payload, learnerId: Id | undefined, courses: CourseWithAccess[]): Promise<Map<Id, LearnerFacts>> {
  const out = new Map<Id, LearnerFacts>()
  const ids = courses.map((c) => c.id)
  if (!learnerId || !ids.length) {
    for (const id of ids) out.set(id, { granted: false, requested: false, enrolled: false, prerequisiteDone: false })
    return out
  }
  const learner = (await payload.findByID({ collection: 'learners', id: learnerId, depth: 0, overrideAccess: true, disableErrors: true })) as { cohort?: string | null } | null
  const now = new Date().toISOString()
  const prereqs = courses.map((c) => c.prerequisite).filter((x): x is Id => Boolean(x))
  const [grants, requests, enrolments] = await Promise.all([
    payload.find({
      collection: 'access-grants',
      where: {
        and: [
          { course: { in: ids } },
          { revoked: { not_equals: true } },
          { or: [{ endsAt: { exists: false } }, { endsAt: { greater_than: now } }] },
          { or: [{ learner: { equals: learnerId } }, ...(learner?.cohort ? [{ cohort: { equals: learner.cohort } }] : [])] },
        ],
      },
      ...sys,
    }),
    payload.find({ collection: 'access-requests', where: { and: [{ course: { in: ids } }, { learner: { equals: learnerId } }, { status: { equals: 'pending' } }] }, ...sys }),
    payload.find({ collection: 'enrolments', where: { and: [{ learner: { equals: learnerId } }, { course: { in: [...ids, ...prereqs] } }] }, ...sys }),
  ])
  const has = (docs: unknown[], course: Id) => docs.some((d) => idOf((d as { course?: Rel }).course) === course)
  const completed = new Set(enrolments.docs.filter((e) => (e as { status?: string }).status === 'completed').map((e) => idOf((e as { course?: Rel }).course)))
  for (const c of courses) {
    out.set(c.id, {
      granted: has(grants.docs, c.id),
      requested: has(requests.docs, c.id),
      enrolled: has(enrolments.docs, c.id),
      prerequisiteDone: !c.prerequisite || completed.has(c.prerequisite),
    })
  }
  return out
}

/** Prerequisite titles, so a lock can name the course to finish first. */
export async function withPrerequisiteTitles<C extends CourseWithAccess>(payload: Payload, courses: C[]): Promise<C[]> {
  const ids = [...new Set(courses.map((c) => idOf(c.prerequisite as Rel)).filter((x): x is Id => Boolean(x)))]
  if (!ids.length) return courses.map((c) => ({ ...c, prerequisite: idOf(c.prerequisite as Rel) ?? null }))
  const { docs } = await payload.find({ collection: 'courses', where: { id: { in: ids } }, select: { title: true }, ...sys })
  const title = new Map(docs.map((d) => [String(d.id), (d as { title?: string }).title]))
  return courses.map((c) => {
    const p = idOf(c.prerequisite as Rel)
    return { ...c, prerequisite: p ?? null, prerequisiteTitle: p ? title.get(p) : undefined }
  })
}

/** The lock for one learner and course, read fresh (used by enrol). */
export async function lockFor(payload: Payload, learnerId: Id, courseId: Id): Promise<Lock | undefined> {
  const course = (await payload.findByID({ collection: 'courses', id: courseId, depth: 0, overrideAccess: true, disableErrors: true })) as CourseWithAccess | null
  if (!course) throw new LmsError('Course not found.', 404)
  const [c] = await withPrerequisiteTitles(payload, [course])
  const facts = (await factsFor(payload, learnerId, [c!])).get(courseId)!
  return enrolLock(c!, facts, new Date())
}

/** Whether a hidden course may be shown to this learner. */
export async function visibleTo(payload: Payload, learnerId: Id | undefined, course: CourseWithAccess): Promise<boolean> {
  if ((course.accessMode ?? 'open') !== 'hidden') return true
  const f = (await factsFor(payload, learnerId, [course])).get(course.id)!
  return listed(course, f)
}

/** Ask to join an invite-only course. One waiting request per learner and course. */
export async function requestAccess(payload: Payload, learner: { id: Id; name?: string; email?: string }, courseId: Id, message?: string) {
  const course = (await payload.findByID({ collection: 'courses', id: courseId, depth: 0, overrideAccess: true, disableErrors: true })) as CourseWithAccess | null
  if (!course || (course as { _status?: string })._status !== 'published' || (course.accessMode ?? 'open') === 'hidden') throw new LmsError('Course not found.', 404)
  if ((course.accessMode ?? 'open') !== 'invite') throw new LmsError('This course does not need an invitation. Enrol instead.', 400)
  const facts = (await factsFor(payload, learner.id, [course])).get(courseId)!
  if (facts.enrolled || facts.granted) return { status: 'granted' as const }
  if (facts.requested) return { status: 'pending' as const }
  await payload.create({
    collection: 'access-requests',
    data: { course: courseId, tenant: idOf(course.tenant), learner: learner.id, learnerName: learner.name ?? learner.email ?? 'A learner', message: message?.slice(0, 500), status: 'pending' } as never,
    overrideAccess: true,
  })
  return { status: 'pending' as const }
}
