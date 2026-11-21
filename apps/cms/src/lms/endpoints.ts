import type { Endpoint, PayloadRequest } from 'payload'

import { asLearner, type LearnerUser } from '../lib/lms-access'
import { requestAccess } from './access'
import { searchCatalogue } from './search'
import { completeLesson, enrol, LmsError, myLearning, submitQuiz, verifyCertificate } from './services'
import { createThread, hideReply, listThreads, replyTo, setThreadStatus, toggleVote, verifyReply } from './threads'

// /api/lms/*: the learner-facing services (design §3). Each answers JSON; a
// learner session (Payload's `learners` auth: the payload-token cookie or an
// `Authorization: JWT …` header) is required except to verify a certificate.

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

type Handler = (req: PayloadRequest, learner: LearnerUser) => Promise<unknown>

function asLearnerEndpoint(fn: Handler): Endpoint['handler'] {
  return async (req) => {
    const learner = asLearner(req.user)
    if (!learner) return json({ error: 'Sign in as a learner first.' }, 401)
    // A cross-site form cannot send JSON without a CORS preflight, and the
    // learner cookie is SameSite=Lax: together, no cross-site write.
    if (req.method === 'POST' && !(req.headers.get('content-type') ?? '').includes('application/json')) {
      return json({ error: 'Send JSON (content-type: application/json).' }, 415)
    }
    try {
      return json(await fn(req, learner))
    } catch (err) {
      return failure(req, err)
    }
  }
}

function failure(req: PayloadRequest, err: unknown) {
  if (err instanceof LmsError) return json({ error: err.message }, err.status)
  req.payload.logger.error({ err, msg: 'lms service failed' })
  return json({ error: 'Something went wrong. Try again.' }, 500)
}

async function body(req: PayloadRequest): Promise<Record<string, unknown>> {
  try {
    const parsed = (await req.json?.()) as unknown
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

const param = (req: PayloadRequest, name: string) => String((req.routeParams as Record<string, unknown> | undefined)?.[name] ?? '')

/** Threads are for learners and staff alike: the service checks who may do what. */
function asMemberEndpoint(fn: (req: PayloadRequest) => Promise<unknown>): Endpoint['handler'] {
  return async (req) => {
    if (!req.user) return json({ error: 'Sign in first.' }, 401)
    if (req.method === 'POST' && !(req.headers.get('content-type') ?? '').includes('application/json')) {
      return json({ error: 'Send JSON (content-type: application/json).' }, 415)
    }
    try {
      return json(await fn(req))
    } catch (err) {
      return failure(req, err)
    }
  }
}
const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined)

const threadEndpoints: Endpoint[] = [
  {
    path: '/lms/courses/:id/threads',
    method: 'get',
    handler: asMemberEndpoint(async (req) => {
      const q = new URL(req.url ?? 'http://x').searchParams
      return { threads: await listThreads(req.payload, req.user, param(req, 'id'), { lesson: q.get('lesson') ?? undefined, status: q.get('status') ?? undefined }) }
    }),
  },
  {
    path: '/lms/threads',
    method: 'post',
    handler: asMemberEndpoint(async (req) => {
      const b = await body(req)
      return createThread(req.payload, req.user, { courseId: str(b.courseId) ?? '', lessonId: str(b.lessonId), at: typeof b.at === 'number' ? b.at : undefined, title: str(b.title), body: str(b.body) })
    }),
  },
  { path: '/lms/threads/:id/replies', method: 'post', handler: asMemberEndpoint(async (req) => replyTo(req.payload, req.user, param(req, 'id'), str((await body(req)).body))) },
  { path: '/lms/threads/:id/status', method: 'post', handler: asMemberEndpoint(async (req) => setThreadStatus(req.payload, req.user, param(req, 'id'), String((await body(req)).status ?? ''))) },
  {
    path: '/lms/votes',
    method: 'post',
    handler: asMemberEndpoint(async (req) => {
      const b = await body(req)
      return toggleVote(req.payload, req.user, { threadId: str(b.threadId), replyId: str(b.replyId) })
    }),
  },
  { path: '/lms/replies/:id/verify', method: 'post', handler: asMemberEndpoint(async (req) => verifyReply(req.payload, req.user, param(req, 'id'), (await body(req)).verified !== false)) },
  { path: '/lms/replies/:id/hide', method: 'post', handler: asMemberEndpoint(async (req) => hideReply(req.payload, req.user, param(req, 'id'), (await body(req)).hidden !== false)) },
]

export const lmsEndpoints: Endpoint[] = [
  ...threadEndpoints,
  {
    // Public: course and lesson titles for the header search.
    path: '/lms/search',
    method: 'get',
    handler: async (req) => {
      try {
        return Response.json({ hits: await searchCatalogue(req.payload, new URL(req.url ?? 'http://x').searchParams.get('q')) }, { headers: { 'cache-control': 'public, max-age=30' } })
      } catch (err) {
        return failure(req, err)
      }
    },
  },
  {
    path: '/lms/courses/:id/request-access',
    method: 'post',
    handler: asLearnerEndpoint(async (req, learner) => requestAccess(req.payload, learner, param(req, 'id'), String((await body(req)).message ?? '') || undefined)),
  },
  {
    path: '/lms/enrol',
    method: 'post',
    handler: asLearnerEndpoint(async (req, learner) => {
      const { courseId } = await body(req)
      if (typeof courseId !== 'string' || !courseId) throw new LmsError('courseId is required.', 400)
      return enrol(req.payload, learner.id, courseId)
    }),
  },
  {
    path: '/lms/lessons/:id/complete',
    method: 'post',
    handler: asLearnerEndpoint((req, learner) => completeLesson(req.payload, learner.id, param(req, 'id'))),
  },
  {
    path: '/lms/quizzes/:id/attempt',
    method: 'post',
    handler: asLearnerEndpoint(async (req, learner) => {
      const { answers } = await body(req)
      if (!Array.isArray(answers)) throw new LmsError('answers must be a list of option numbers.', 400)
      return submitQuiz(req.payload, learner.id, param(req, 'id'), answers)
    }),
  },
  {
    path: '/lms/me',
    method: 'get',
    handler: asLearnerEndpoint(async (req, learner) => ({ courses: await myLearning(req.payload, learner.id) })),
  },
  {
    // Public: anyone holding a serial can check what it certifies.
    path: '/lms/certificates/:serial',
    method: 'get',
    handler: async (req) => {
      try {
        return json(await verifyCertificate(req.payload, param(req, 'serial')))
      } catch (err) {
        return failure(req, err)
      }
    },
  },
]
