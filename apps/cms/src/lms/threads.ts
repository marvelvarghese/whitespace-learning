import type { Payload } from 'payload'

import { roleOf, type StaffUser } from '../lib/access'
import { asLearner, teacherIdsOf, tenantIdsOf } from '../lib/lms-access'
import { LmsError } from './errors'
import { actorKey, canClose, canModerate, canParticipate, canVerify, sortReplies, textProblem, type Actor, type ThreadFacts } from './thread-rules'

// The threads services (whitespacelearning-lms WS3). Every write checks the
// rules in thread-rules.ts, then writes past collection access.

type Id = string
type Rel = Id | { id: Id } | null | undefined
const idOf = (rel: Rel): Id | undefined => (!rel ? undefined : typeof rel === 'string' ? rel : rel.id)
const sys = { overrideAccess: true, depth: 0 } as const

type Course = { id: Id; tenant: Rel; teachers?: unknown; _status?: string | null }
type ThreadDoc = {
  id: Id
  course: Rel
  tenant: Rel
  lesson?: Rel
  anchorSeconds?: number | null
  title: string
  body?: string | null
  authorKey: string
  authorName: string
  authorIsStaff?: boolean | null
  status: 'open' | 'closed' | 'hidden'
  closedAt?: string | null
  closedByName?: string | null
  replyCount?: number | null
  score?: number | null
  createdAt?: string
}
type ReplyDoc = { id: Id; thread: Rel; body: string; authorKey: string; authorName: string; authorIsStaff?: boolean | null; score?: number | null; verified?: boolean | null; hidden?: boolean | null; createdAt?: string }

async function courseFacts(payload: Payload, courseId: Id | undefined): Promise<{ course: Course; tenant: Id; teachers: Id[] }> {
  const course = courseId ? ((await payload.findByID({ collection: 'courses', id: courseId, ...sys, disableErrors: true })) as Course | null) : null
  const tenant = idOf(course?.tenant)
  if (!course || !tenant) throw new LmsError('Course not found.', 404)
  return { course, tenant, teachers: teacherIdsOf(course.teachers) }
}

/** Who is asking, as the rules see them, for one course. */
export async function actorFor(payload: Payload, user: unknown, courseId: Id): Promise<Actor | undefined> {
  const learner = asLearner(user)
  if (learner) {
    const { totalDocs } = await payload.count({ collection: 'enrolments', where: { and: [{ learner: { equals: learner.id } }, { course: { equals: courseId } }] }, overrideAccess: true })
    return { kind: 'learner', id: learner.id, name: learner.name ?? learner.email ?? 'A classmate', enrolled: totalDocs > 0 }
  }
  const u = user as StaffUser & { name?: string; email?: string }
  const role = roleOf(u)
  if (!role || !u?.id) return undefined
  return { kind: 'staff', id: u.id, name: u.name ?? u.email ?? 'Staff', role, tenants: tenantIdsOf(u) }
}

async function participant(payload: Payload, user: unknown, courseId: Id) {
  const facts = await courseFacts(payload, courseId)
  const actor = await actorFor(payload, user, courseId)
  if (!actor) throw new LmsError('Sign in first.', 401)
  if (!canParticipate(actor, facts.tenant)) throw new LmsError('Only this course’s learners and teachers can see its threads.', 403)
  return { actor, ...facts }
}

const factsOf = (t: ThreadDoc, tenant: Id, teachers: Id[]): ThreadFacts => ({ tenant, authorKey: t.authorKey, courseTeachers: teachers })

export type ThreadView = {
  id: Id
  lesson?: Id | undefined
  at?: number | undefined
  title: string
  body?: string | undefined
  author: string
  authorIsStaff: boolean
  status: 'open' | 'closed' | 'hidden'
  closedBy?: string | undefined
  replies: number
  score: number
  voted: boolean
  mine: boolean
  canClose: boolean
  canModerate: boolean
  canVerify: boolean
  createdAt?: string | undefined
  answers: Array<{ id: Id; body: string; author: string; authorIsStaff: boolean; score: number; voted: boolean; verified: boolean; createdAt?: string | undefined }>
}

/** A course's threads, newest activity first, each with its replies. */
export async function listThreads(payload: Payload, user: unknown, courseId: Id, opts: { lesson?: Id; status?: string } = {}): Promise<ThreadView[]> {
  const { actor, tenant, teachers } = await participant(payload, user, courseId)
  const moderator = canModerate(actor, tenant)
  const where: Record<string, unknown>[] = [{ course: { equals: courseId } }]
  if (opts.lesson) where.push({ lesson: { equals: opts.lesson } })
  if (opts.status === 'open' || opts.status === 'closed') where.push({ status: { equals: opts.status } })
  else if (!moderator) where.push({ status: { not_equals: 'hidden' } })
  const { docs } = await payload.find({ collection: 'threads', where: { and: where } as never, sort: '-updatedAt', limit: 200, ...sys })
  const threads = docs as unknown as ThreadDoc[]
  if (!threads.length) return []
  const ids = threads.map((t) => t.id)
  const key = actorKey(actor)
  const [{ docs: replyDocs }, { docs: votes }] = await Promise.all([
    payload.find({ collection: 'thread-replies', where: { and: [{ thread: { in: ids } }, ...(moderator ? [] : [{ hidden: { not_equals: true } }])] } as never, sort: 'createdAt', pagination: false, ...sys }),
    payload.find({ collection: 'thread-votes', where: { key: { contains: `${key}:` } } as never, pagination: false, ...sys }),
  ])
  const votedKeys = new Set((votes as unknown as Array<{ key: string }>).map((v) => v.key))
  const byThread = new Map<Id, ReplyDoc[]>()
  for (const r of replyDocs as unknown as ReplyDoc[]) {
    const t = idOf(r.thread)!
    byThread.set(t, [...(byThread.get(t) ?? []), r])
  }
  return threads.map((t) => {
    const f = factsOf(t, tenant, teachers)
    return {
      id: t.id,
      lesson: idOf(t.lesson),
      at: t.anchorSeconds ?? undefined,
      title: t.title,
      body: t.body ?? undefined,
      author: t.authorKey === key ? 'You' : t.authorName,
      authorIsStaff: !!t.authorIsStaff,
      status: t.status,
      closedBy: t.closedByName ?? undefined,
      replies: t.replyCount ?? 0,
      score: t.score ?? 0,
      voted: votedKeys.has(`${key}:thread:${t.id}`),
      mine: t.authorKey === key,
      canClose: canClose(actor, f),
      canModerate: moderator,
      canVerify: canVerify(actor, f),
      createdAt: t.createdAt,
      answers: sortReplies(byThread.get(t.id) ?? []).map((r) => ({
        id: r.id,
        body: r.body,
        author: r.authorKey === key ? 'You' : r.authorName,
        authorIsStaff: !!r.authorIsStaff,
        score: r.score ?? 0,
        voted: votedKeys.has(`${key}:reply:${r.id}`),
        verified: !!r.verified,
        createdAt: r.createdAt,
      })),
    }
  })
}

/** Ask the class: a question on a course, a lesson, or a moment in its video. */
export async function createThread(payload: Payload, user: unknown, input: { courseId: Id; lessonId?: Id; at?: number; title?: string; body?: string }) {
  const { actor, tenant } = await participant(payload, user, input.courseId)
  const problem = textProblem(input.title, input.body, true)
  if (problem) throw new LmsError(problem, 400)
  if (input.lessonId) {
    const lesson = (await payload.findByID({ collection: 'lessons', id: input.lessonId, ...sys, disableErrors: true })) as { course?: Rel } | null
    if (idOf(lesson?.course) !== input.courseId) throw new LmsError('That lesson is not in this course.', 400)
  }
  const at = typeof input.at === 'number' && input.at >= 0 && input.lessonId ? Math.floor(input.at) : undefined
  const doc = await payload.create({
    collection: 'threads',
    data: {
      course: input.courseId,
      tenant,
      lesson: input.lessonId,
      anchorSeconds: at,
      title: input.title!.trim(),
      body: input.body?.trim() || undefined,
      authorKey: actorKey(actor),
      authorName: actor.name,
      authorIsStaff: actor.kind === 'staff',
      status: 'open',
    } as never,
    overrideAccess: true,
  })
  return { id: String(doc.id) }
}

async function threadAndParticipant(payload: Payload, user: unknown, threadId: Id) {
  const t = (await payload.findByID({ collection: 'threads', id: threadId, ...sys, disableErrors: true })) as ThreadDoc | null
  if (!t) throw new LmsError('Thread not found.', 404)
  const p = await participant(payload, user, idOf(t.course)!)
  if (t.status === 'hidden' && !canModerate(p.actor, p.tenant)) throw new LmsError('Thread not found.', 404)
  return { t, ...p }
}

/** Answer a thread. Closed threads still take replies. */
export async function replyTo(payload: Payload, user: unknown, threadId: Id, body?: string) {
  const { t, actor, tenant } = await threadAndParticipant(payload, user, threadId)
  const problem = textProblem(undefined, body, false)
  if (problem) throw new LmsError(problem, 400)
  const r = await payload.create({
    collection: 'thread-replies',
    data: { thread: t.id, course: idOf(t.course), tenant, body: body!.trim(), authorKey: actorKey(actor), authorName: actor.name, authorIsStaff: actor.kind === 'staff' } as never,
    overrideAccess: true,
  })
  await payload.update({ collection: 'threads', id: t.id, data: { replyCount: (t.replyCount ?? 0) + 1 } as never, overrideAccess: true })
  return { id: String(r.id) }
}

/** Open, close or hide a thread. */
export async function setThreadStatus(payload: Payload, user: unknown, threadId: Id, status: string) {
  const { t, actor, tenant, teachers } = await threadAndParticipant(payload, user, threadId)
  const f = factsOf(t, tenant, teachers)
  if (status === 'hidden' ? !canModerate(actor, tenant) : status === 'open' || status === 'closed' ? !canClose(actor, f) : true) {
    throw new LmsError(status === 'hidden' ? 'Only the academy’s teachers and TAs can hide a thread.' : 'Only the student who asked, or a teacher, can close it.', 403)
  }
  await payload.update({
    collection: 'threads',
    id: t.id,
    data: (status === 'closed' ? { status, closedAt: new Date().toISOString(), closedByName: actor.name } : { status, closedAt: null, closedByName: null }) as never,
    overrideAccess: true,
  })
  return { status }
}

/** Mark a reply helpful, or take the vote back. */
export async function toggleVote(payload: Payload, user: unknown, target: { threadId?: Id; replyId?: Id }) {
  let threadId = target.threadId
  let reply: ReplyDoc | null = null
  if (target.replyId) {
    reply = (await payload.findByID({ collection: 'thread-replies', id: target.replyId, ...sys, disableErrors: true })) as ReplyDoc | null
    if (!reply || reply.hidden) throw new LmsError('Reply not found.', 404)
    threadId = idOf(reply.thread)
  }
  if (!threadId) throw new LmsError('Say what you are voting on.', 400)
  const { t, actor, tenant } = await threadAndParticipant(payload, user, threadId)
  const key = `${actorKey(actor)}:${reply ? 'reply' : 'thread'}:${reply ? reply.id : t.id}`
  const { docs } = await payload.find({ collection: 'thread-votes', where: { key: { equals: key } }, limit: 1, ...sys })
  const on = docs.length === 0
  if (on) await payload.create({ collection: 'thread-votes', data: { key, thread: reply ? undefined : t.id, reply: reply?.id, tenant } as never, overrideAccess: true })
  else await payload.delete({ collection: 'thread-votes', id: (docs[0] as { id: Id }).id, overrideAccess: true })
  const delta = on ? 1 : -1
  if (reply) await payload.update({ collection: 'thread-replies', id: reply.id, data: { score: Math.max(0, (reply.score ?? 0) + delta) } as never, overrideAccess: true })
  else await payload.update({ collection: 'threads', id: t.id, data: { score: Math.max(0, (t.score ?? 0) + delta) } as never, overrideAccess: true })
  return { voted: on }
}

/** A teacher marks a reply as the verified answer (or takes it back). */
export async function verifyReply(payload: Payload, user: unknown, replyId: Id, verified: boolean) {
  const reply = (await payload.findByID({ collection: 'thread-replies', id: replyId, ...sys, disableErrors: true })) as ReplyDoc | null
  if (!reply) throw new LmsError('Reply not found.', 404)
  const { t, actor, tenant, teachers } = await threadAndParticipant(payload, user, idOf(reply.thread)!)
  if (!canVerify(actor, factsOf(t, tenant, teachers))) throw new LmsError('Only a teacher of this course can verify an answer.', 403)
  await payload.update({ collection: 'thread-replies', id: reply.id, data: { verified } as never, overrideAccess: true })
  return { verified }
}

/** Hide or show a reply (moderation). */
export async function hideReply(payload: Payload, user: unknown, replyId: Id, hidden: boolean) {
  const reply = (await payload.findByID({ collection: 'thread-replies', id: replyId, ...sys, disableErrors: true })) as ReplyDoc | null
  if (!reply) throw new LmsError('Reply not found.', 404)
  const { actor, tenant } = await threadAndParticipant(payload, user, idOf(reply.thread)!)
  if (!canModerate(actor, tenant)) throw new LmsError('Only the academy’s teachers and TAs can hide a reply.', 403)
  await payload.update({ collection: 'thread-replies', id: reply.id, data: { hidden } as never, overrideAccess: true })
  return { hidden }
}
