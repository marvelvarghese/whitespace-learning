// Who may join a course, and which lessons are open (whitespacelearning-
// access-payments AP1). Pure: tests/cms exercises it. Payments come in AP2.

export type AccessMode = 'open' | 'invite' | 'hidden'

export type CourseAccess = {
  accessMode?: AccessMode | null
  opensAt?: string | null
  enrolUntil?: string | null
  prerequisite?: string | null
  prerequisiteTitle?: string | null
  sequential?: boolean | null
  accessDays?: number | null
}

export type LearnerFacts = { granted: boolean; requested: boolean; enrolled: boolean; prerequisiteDone: boolean }

export type Lock =
  | { kind: 'hidden' }
  | { kind: 'invite'; requested: boolean }
  | { kind: 'opens'; at: string }
  | { kind: 'closed'; at: string }
  | { kind: 'prerequisite'; title: string }

/** Why this learner cannot enrol now, or undefined when they can (or already are). */
export function enrolLock(c: CourseAccess, f: LearnerFacts, now: Date): Lock | undefined {
  if (f.enrolled) return undefined
  const mode = c.accessMode ?? 'open'
  if (mode === 'hidden' && !f.granted) return { kind: 'hidden' }
  if (mode === 'invite' && !f.granted) return { kind: 'invite', requested: f.requested }
  if (c.opensAt && new Date(c.opensAt) > now) return { kind: 'opens', at: c.opensAt }
  if (c.enrolUntil && new Date(c.enrolUntil) < now && !f.granted) return { kind: 'closed', at: c.enrolUntil }
  if (c.prerequisite && !f.prerequisiteDone && !f.granted) return { kind: 'prerequisite', title: c.prerequisiteTitle ?? 'the earlier course' }
  return undefined
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** The words a learner sees for a lock. */
export function lockLabel(l: Lock): string {
  switch (l.kind) {
    case 'hidden':
      return 'Not available'
    case 'invite':
      return l.requested ? 'Requested · waiting for approval' : 'Invite only'
    case 'opens':
      return `🔒 Opens ${day(l.at)}`
    case 'closed':
      return `Enrolment closed ${day(l.at)}`
    case 'prerequisite':
      return `🔒 Finish ${l.title} first`
  }
}

/** A hidden course is listed only for people who were given access or are enrolled. */
export const listed = (c: CourseAccess, f: Pick<LearnerFacts, 'granted' | 'enrolled'>) => (c.accessMode ?? 'open') !== 'hidden' || f.granted || f.enrolled

/** When an enrolment's access runs out (accessDays after joining), or undefined for never. */
export function accessEndsAt(c: CourseAccess, enrolledAt: string | null | undefined): Date | undefined {
  if (!c.accessDays || c.accessDays <= 0 || !enrolledAt) return undefined
  return new Date(new Date(enrolledAt).getTime() + c.accessDays * 86_400_000)
}

/**
 * In a sequential course a lesson opens once every lesson before it (by
 * order) is done. Returns the first unfinished earlier lesson, or undefined.
 */
export function blockedBy<L extends { id: string; order: number }>(sequential: boolean | null | undefined, lessons: L[], done: Set<string>, lessonId: string): L | undefined {
  if (!sequential) return undefined
  const ordered = [...lessons].sort((a, b) => a.order - b.order)
  const i = ordered.findIndex((l) => l.id === lessonId)
  return i <= 0 ? undefined : ordered.slice(0, i).find((l) => !done.has(l.id))
}
