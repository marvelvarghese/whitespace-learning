import { APIError, type Access, type CollectionBeforeChangeHook, type CollectionBeforeValidateHook, type FieldAccess, type Where } from 'payload'

import { roleOf, type StaffUser } from './access'

// Tenancy for the learning domain. Every course, lesson and quiz belongs to
// one academy (a `tenants` row). Admins manage every academy. A teacher
// (`instructor`) reads their academies and edits only the courses that list
// them in `teachers`, with those courses' lessons and quizzes. A teaching
// assistant (`ta`) reads their academies and moderates threads but edits no
// course content. Everyone else sees what is published.

type Rel = string | { id: string } | null | undefined
const idOf = (rel: Rel): string | undefined => (!rel ? undefined : typeof rel === 'string' ? rel : rel.id)

/** The academies an instructor manages (ids), whether `tenants` is populated or not. */
export function tenantIdsOf(user: StaffUser): string[] {
  const raw = (user as { tenants?: Rel[] } | null | undefined)?.tenants
  if (!Array.isArray(raw)) return []
  return raw.map(idOf).filter((id): id is string => typeof id === 'string' && id.length > 0)
}

const isInstructor = (user: StaffUser) => roleOf(user) === 'instructor'
const isTA = (user: StaffUser) => roleOf(user) === 'ta'
const isAdminUser = (user: StaffUser) => roleOf(user) === 'admin'
/** Teachers and teaching assistants: staff who belong to academies. */
const isAcademyStaff = (user: StaffUser) => isInstructor(user) || isTA(user)
const userIdOf = (user: StaffUser): string | undefined => (typeof user?.id === 'string' && user.id ? user.id : undefined)

/** The user ids in a `teachers` relationship, whether populated or not. */
export function teacherIdsOf(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map((v) => idOf(v as Rel)).filter((id): id is string => typeof id === 'string' && id.length > 0)
}

/** Admins: all. Teachers and TAs: their academies, plus what is published anywhere. Others: published. */
export const publishedOrTenantStaff =
  (published: Where): Access =>
  ({ req: { user } }) => {
    const u = user as StaffUser
    if (isAdminUser(u)) return true
    if (isAcademyStaff(u)) return { or: [{ tenant: { in: tenantIdsOf(u) } }, published] }
    return published
  }

/** Course update: admins; teachers on courses that list them, in their own academies. TAs never. */
export const courseTeacher: Access = ({ req: { user } }) => {
  const u = user as StaffUser
  if (isAdminUser(u)) return true
  const id = userIdOf(u)
  if (isInstructor(u) && id) return { and: [{ tenant: { in: tenantIdsOf(u) } }, { teachers: { in: [id] } }] }
  return false
}

/** Lesson and quiz update/delete: admins; teachers of the row's course. TAs never. */
export const parentCourseTeacher: Access = ({ req: { user } }) => {
  const u = user as StaffUser
  if (isAdminUser(u)) return true
  const id = userIdOf(u)
  if (isInstructor(u) && id) return { and: [{ tenant: { in: tenantIdsOf(u) } }, { 'course.teachers': { in: [id] } }] }
  return false
}

/** A teacher who creates a course teaches it: they are added to `teachers`. */
export const addCreatorAsTeacher: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  const u = req.user as StaffUser
  const id = userIdOf(u)
  if (operation !== 'create' || !data || !isInstructor(u) || !id) return data
  const teachers = teacherIdsOf(data.teachers)
  return teachers.includes(id) ? data : { ...data, teachers: [...teachers, id] }
}

/** A teacher may add or change a lesson or quiz only in a course they teach. */
export const enforceCourseTeacher: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const u = req.user as StaffUser
  if (!u || !isInstructor(u)) return data
  const course = idOf((data?.course ?? originalDoc?.course) as Rel)
  const id = userIdOf(u)
  if (course && id) {
    const found = await req.payload.findByID({ collection: 'courses', id: course, depth: 0, overrideAccess: true, req })
    if (teacherIdsOf((found as { teachers?: unknown }).teachers).includes(id)) return data
  }
  throw new APIError('You can only change courses you teach.', 403, undefined, true)
}

/** Admins: all. Instructors: rows of their academies. Others: nothing. */
export const tenantStaff: Access = ({ req: { user } }) => {
  const u = user as StaffUser
  if (isAdminUser(u)) return true
  if (isInstructor(u)) return { tenant: { in: tenantIdsOf(u) } }
  return false
}

/**
 * Create: admins, and instructors with at least one academy. Which academy
 * the row lands in is checked by `enforceTenantScope`, after the tenant is
 * known (lessons and quizzes take it from their course).
 */
export const canCreateInTenant: Access = ({ req: { user } }) => {
  const u = user as StaffUser
  return isAdminUser(u) || (isInstructor(u) && tenantIdsOf(u).length > 0)
}

/** Field read for staff of the row's academy only (answer keys, unpublished detail). */
export const tenantStaffField: FieldAccess = ({ req: { user }, doc, siblingData }) => {
  const u = user as StaffUser
  if (isAdminUser(u)) return true
  if (!isInstructor(u)) return false
  const tenant = idOf((doc as { tenant?: Rel } | undefined)?.tenant ?? (siblingData as { tenant?: Rel } | undefined)?.tenant)
  return tenant !== undefined && tenantIdsOf(u).includes(tenant)
}

/** Lessons and quizzes belong to their course's academy: derive it, never trust it. */
export const tenantFromCourse: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  const course = idOf((data?.course ?? originalDoc?.course) as Rel)
  if (!course || !data) return data
  const found = await req.payload.findByID({ collection: 'courses', id: course, depth: 0, overrideAccess: true, req })
  return { ...data, tenant: idOf(found.tenant as Rel) }
}

/** An instructor may write only inside their own academies. */
export const enforceTenantScope: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const u = req.user as StaffUser
  if (!u || isAdminUser(u)) return data
  const tenant = idOf((data?.tenant ?? originalDoc?.tenant) as Rel)
  if (isInstructor(u) && tenant && tenantIdsOf(u).includes(tenant)) return data
  throw new APIError('You can only change content in your own academies.', 403, undefined, true)
}

// --- Learners ---------------------------------------------------------------

export type LearnerUser = { id: string; collection: 'learners'; name?: string; email?: string }
export const asLearner = (user: unknown): LearnerUser | undefined => {
  const u = user as { id?: unknown; collection?: unknown } | null | undefined
  return u && u.collection === 'learners' && typeof u.id === 'string' ? (u as LearnerUser) : undefined
}

/** Records (enrolments, progress, attempts, certificates): admins, the academy's instructors, and the learner's own. */
export const ownOrTenantStaff: Access = ({ req: { user } }) => {
  const u = user as StaffUser
  if (isAdminUser(u)) return true
  if (isInstructor(u)) return { tenant: { in: tenantIdsOf(u) } }
  const learner = asLearner(user)
  if (learner) return { learner: { equals: learner.id } }
  return false
}

/** The course ids a learner is enrolled in, fetched once per request. */
export async function enrolledCourseIds(req: Parameters<FieldAccess>[0]['req']): Promise<Set<string>> {
  const learner = asLearner(req.user)
  if (!learner) return new Set()
  const ctx = req.context as { lmsEnrolledCourses?: Promise<Set<string>> }
  ctx.lmsEnrolledCourses ??= req.payload
    .find({
      collection: 'enrolments',
      where: { learner: { equals: learner.id } },
      depth: 0,
      pagination: false,
      overrideAccess: true,
      req,
    })
    .then((r) => new Set(r.docs.map((d) => idOf(d.course as Rel)).filter((id): id is string => Boolean(id))))
  return ctx.lmsEnrolledCourses
}

/** Lesson bodies and quiz questions: the academy's staff (teachers and TAs), and learners enrolled in the course. */
export const tenantStaffOrEnrolledField: FieldAccess = async (args) => {
  if (tenantStaffField(args)) return true
  const u = args.req.user as StaffUser
  if (isTA(u)) {
    const tenant = idOf((args.doc as { tenant?: Rel } | undefined)?.tenant ?? (args.siblingData as { tenant?: Rel } | undefined)?.tenant)
    return tenant !== undefined && tenantIdsOf(u).includes(tenant)
  }
  if (!asLearner(args.req.user)) return false
  const course = idOf((args.doc as { course?: Rel } | undefined)?.course)
  return course !== undefined && (await enrolledCourseIds(args.req)).has(course)
}

/** Lesson files: admins; teachers and TAs of the academy; learners enrolled in the file's course. */
export const staffOrEnrolledInCourse: Access = async ({ req }) => {
  const u = req.user as StaffUser
  if (isAdminUser(u)) return true
  if (isAcademyStaff(u)) return { tenant: { in: tenantIdsOf(u) } }
  if (asLearner(req.user)) return { course: { in: [...(await enrolledCourseIds(req as never))] } }
  return false
}

/** True when this user may change a row of this course: admins, and the course's teachers. */
export async function teachesCourse(req: Parameters<Access>[0]['req'], courseId: string | undefined): Promise<boolean> {
  const u = req.user as StaffUser
  if (isAdminUser(u)) return true
  const id = userIdOf(u)
  if (!isInstructor(u) || !id || !courseId) return false
  const found = await req.payload.findByID({ collection: 'courses', id: courseId, depth: 0, overrideAccess: true, req })
  return tenantIdsOf(u).includes(idOf((found as { tenant?: Rel }).tenant) ?? '') && teacherIdsOf((found as { teachers?: unknown }).teachers).includes(id)
}
