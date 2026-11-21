import { APIError, type Access, type CollectionAfterChangeHook, type CollectionBeforeChangeHook, type CollectionConfig } from 'payload'

import { roleOf, type StaffUser } from '../../lib/access'
import { asLearner, teachesCourse, tenantIdsOf } from '../../lib/lms-access'

// Access grants and requests (whitespacelearning-access-payments AP1).
// A grant lets a person, or a whole group (learners.cohort), into an
// invite-only or hidden course, and past a closed enrolment window or a
// prerequisite. A request is a learner asking for an invite-only course; an
// approval creates the grant and the enrolment. Admins and the course's
// teachers manage both in the studio; TAs see them.

type Rel = string | { id: string } | null | undefined
const idOf = (rel: Rel) => (!rel ? undefined : typeof rel === 'string' ? rel : rel.id)

const academyReaders: Access = ({ req: { user } }) => {
  const u = user as StaffUser
  const role = roleOf(u)
  if (role === 'admin') return true
  if (role === 'instructor' || role === 'ta') return { tenant: { in: tenantIdsOf(u) } }
  return false
}

/** Write: admins, and teachers of the row's course (checked in the hook below). */
const teacherOrAdmin: Access = ({ req: { user } }) => roleOf(user as StaffUser) === 'admin' || roleOf(user as StaffUser) === 'instructor'

const scopeToCourse: CollectionBeforeChangeHook = async ({ data, originalDoc, req, operation }) => {
  const course = idOf((data?.course ?? originalDoc?.course) as Rel)
  if (req.user && !(await teachesCourse(req as never, course))) throw new APIError('Only admins and this course’s teachers can manage its access.', 403, undefined, true)
  if (!course) throw new APIError('Choose a course.', 400, undefined, true)
  const found = await req.payload.findByID({ collection: 'courses', id: course, depth: 0, overrideAccess: true, req })
  const next: Record<string, unknown> = { ...data, tenant: idOf(found.tenant as Rel) }
  const learner = idOf((data?.learner ?? originalDoc?.learner) as Rel)
  if (!data?.cohort && !learner && operation === 'create') throw new APIError('Give access to a learner or a group.', 400, undefined, true)
  if (learner && !next.learnerName) {
    const l = (await req.payload.findByID({ collection: 'learners', id: learner, depth: 0, overrideAccess: true, req, disableErrors: true })) as { name?: string; email?: string } | null
    next.learnerName = l?.name ?? l?.email ?? 'A learner'
  }
  if (operation === 'create') {
    const u = req.user as { name?: string; email?: string } | null
    next.grantedByName = u ? (u.name ?? u.email ?? 'Staff') : 'Approved request'
  }
  return next
}

export const AccessGrants: CollectionConfig = {
  slug: 'access-grants',
  labels: { singular: 'Access grant', plural: 'People with access' },
  admin: { useAsTitle: 'label', defaultColumns: ['label', 'course', 'source', 'endsAt', 'revoked'], group: 'Access', description: 'Who may join an invite-only or hidden course, and past its locks.' },
  access: { read: academyReaders, create: teacherOrAdmin, update: teacherOrAdmin, delete: teacherOrAdmin },
  hooks: {
    beforeChange: [
      scopeToCourse,
      ({ data }) => ({ ...data, label: data?.cohort ? `Group · ${data.cohort}` : (data?.learnerName ?? data?.label ?? 'A learner') }),
    ],
  },
  fields: [
    { name: 'course', type: 'relationship', relationTo: 'courses', required: true, index: true },
    { name: 'tenant', type: 'relationship', relationTo: 'tenants', index: true, admin: { readOnly: true } },
    { name: 'learner', type: 'relationship', relationTo: 'learners', index: true, admin: { description: 'One person… ' } },
    { name: 'cohort', label: 'Group', type: 'text', index: true, admin: { description: '…or a whole group (the learners’ Group field).' } },
    { name: 'learnerName', type: 'text', admin: { hidden: true } },
    { name: 'label', type: 'text', admin: { readOnly: true } },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'granted',
      options: [
        { label: 'Given by staff', value: 'granted' },
        { label: 'Approved request', value: 'request' },
      ],
      admin: { readOnly: true },
    },
    { name: 'grantedByName', label: 'Given by', type: 'text', admin: { readOnly: true } },
    { name: 'endsAt', label: 'Access ends', type: 'date' },
    { name: 'revoked', label: 'Access removed', type: 'checkbox', defaultValue: false },
  ],
}

/** An approved request becomes a grant, and the learner is enrolled. */
const onDecision: CollectionAfterChangeHook = async ({ doc, previousDoc, req, operation }) => {
  if (operation !== 'update' || doc.status !== 'approved' || previousDoc?.status === 'approved') return doc
  const course = idOf(doc.course)!
  const learner = idOf(doc.learner)!
  await req.payload.create({
    collection: 'access-grants',
    data: { course, learner, learnerName: doc.learnerName, source: 'request' } as never,
    overrideAccess: true,
    req: { ...req, user: null } as never,
  })
  // Enrol them (idempotent: the enrolment may already exist).
  const { totalDocs } = await req.payload.count({ collection: 'enrolments', where: { and: [{ learner: { equals: learner } }, { course: { equals: course } }] }, overrideAccess: true, req })
  if (totalDocs === 0) {
    const at = new Date().toISOString()
    await req.payload.create({
      collection: 'enrolments',
      data: { tenant: idOf(doc.tenant), learner, course, status: 'active', enrolledAt: at, lastActivityAt: at } as never,
      overrideAccess: true,
      req,
    })
  }
  return doc
}

const decide: CollectionBeforeChangeHook = async ({ data, originalDoc, req, operation }) => {
  if (operation === 'create') {
    // Learners create requests only through /api/lms/courses/:id/request-access.
    if (req.user && !roleOf(req.user as StaffUser)) throw new APIError('Ask from the course page.', 403, undefined, true)
    return data
  }
  if (!(await teachesCourse(req as never, idOf(originalDoc?.course)))) throw new APIError('Only admins and this course’s teachers can decide.', 403, undefined, true)
  const u = req.user as { name?: string; email?: string }
  return data?.status && data.status !== originalDoc?.status ? { ...data, decidedByName: u?.name ?? u?.email ?? 'Staff' } : data
}

export const AccessRequests: CollectionConfig = {
  slug: 'access-requests',
  labels: { singular: 'Access request', plural: 'Access requests' },
  admin: { useAsTitle: 'learnerName', defaultColumns: ['learnerName', 'course', 'status', 'createdAt'], group: 'Access', description: 'Learners asking to join invite-only courses. Approve to let them in.' },
  access: {
    read: ({ req: { user } }) => {
      const learner = asLearner(user)
      if (learner) return { learner: { equals: learner.id } }
      return academyReaders({ req: { user } } as never)
    },
    create: () => false,
    update: teacherOrAdmin,
    delete: ({ req: { user } }) => roleOf(user as StaffUser) === 'admin',
  },
  hooks: { beforeChange: [decide], afterChange: [onDecision] },
  fields: [
    { name: 'course', type: 'relationship', relationTo: 'courses', required: true, index: true, admin: { readOnly: true } },
    { name: 'tenant', type: 'relationship', relationTo: 'tenants', index: true, admin: { readOnly: true } },
    { name: 'learner', type: 'relationship', relationTo: 'learners', required: true, index: true, admin: { readOnly: true } },
    { name: 'learnerName', type: 'text', admin: { readOnly: true } },
    { name: 'message', type: 'textarea', maxLength: 500, admin: { readOnly: true } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Waiting', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Declined', value: 'declined' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'decidedByName', label: 'Decided by', type: 'text', admin: { readOnly: true, position: 'sidebar' } },
  ],
}
