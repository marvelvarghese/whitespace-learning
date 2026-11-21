// Who may do what in a course's threads (whitespacelearning-lms WS3). Pure:
// tests/cms exercises it. Threads are for the course's own people: learners
// enrolled in it, and the staff of its academy.

export type Actor =
  | { kind: 'learner'; id: string; name: string; enrolled: boolean }
  | { kind: 'staff'; id: string; name: string; role: 'admin' | 'editor' | 'instructor' | 'ta'; tenants: string[] }

export type ThreadFacts = { tenant: string; authorKey: string; courseTeachers: string[] }

/** A stable key for an author or voter: "learners:<id>" or "users:<id>". */
export const actorKey = (a: Actor) => `${a.kind === 'learner' ? 'learners' : 'users'}:${a.id}`

const isAdmin = (a: Actor) => a.kind === 'staff' && a.role === 'admin'
const academyStaff = (a: Actor, tenant: string) => a.kind === 'staff' && (a.role === 'instructor' || a.role === 'ta') && a.tenants.includes(tenant)
const teaches = (a: Actor, f: ThreadFacts) => a.kind === 'staff' && a.role === 'instructor' && a.tenants.includes(f.tenant) && f.courseTeachers.includes(a.id)

/** Read and post: enrolled learners, the academy's teachers and TAs, admins. */
export const canParticipate = (a: Actor, tenant: string) => (a.kind === 'learner' ? a.enrolled : isAdmin(a) || academyStaff(a, tenant))

/** Close or reopen: the person who asked, a teacher of the course, or an admin. */
export const canClose = (a: Actor, f: ThreadFacts) => actorKey(a) === f.authorKey || teaches(a, f) || isAdmin(a)

/** Mark a reply as the verified answer: a teacher of the course, or an admin. */
export const canVerify = (a: Actor, f: ThreadFacts) => teaches(a, f) || isAdmin(a)

/** Hide or unhide a post (moderation): the academy's teachers and TAs, or an admin. */
export const canModerate = (a: Actor, tenant: string) => isAdmin(a) || academyStaff(a, tenant)

export type ReplyLike = { verified?: boolean | null; score?: number | null; createdAt?: string }
/** Verified answers first, then most helpful, then oldest. */
export const sortReplies = <T extends ReplyLike>(rs: T[]) =>
  [...rs].sort((a, b) => Number(!!b.verified) - Number(!!a.verified) || (b.score ?? 0) - (a.score ?? 0) || String(a.createdAt).localeCompare(String(b.createdAt)))

export const MAX_TITLE = 200
export const MAX_BODY = 4000

/** Trims and checks a thread or reply's text; returns an error message or undefined. */
export function textProblem(title: string | undefined, body: string | undefined, needsTitle: boolean): string | undefined {
  if (needsTitle && !(title ?? '').trim()) return 'Write your question.'
  if ((title ?? '').length > MAX_TITLE) return `Keep the question under ${MAX_TITLE} characters.`
  if (!needsTitle && !(body ?? '').trim()) return 'Write a reply.'
  if ((body ?? '').length > MAX_BODY) return `Keep it under ${MAX_BODY} characters.`
  return undefined
}
