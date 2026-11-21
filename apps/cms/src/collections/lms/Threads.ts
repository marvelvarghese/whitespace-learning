import type { Access, CollectionConfig, Field, Where } from 'payload'

import { isAdmin, roleOf, type StaffUser } from '../../lib/access'
import { asLearner, enrolledCourseIds, tenantIdsOf } from '../../lib/lms-access'

// Course threads (whitespacelearning-lms WS3): questions anchored to a moment
// in a lesson, or to the course, answered by classmates and teachers. Learners
// and staff write only through /api/lms/threads* (src/lms/threads.ts), which
// checks who may post, close, verify or hide. In the studio, the academy's
// teachers and TAs can moderate: edit status and hide.

const academyStaff = (user: StaffUser) => roleOf(user) === 'instructor' || roleOf(user) === 'ta'

/** Read: admins; the academy's teachers and TAs; enrolled learners, never hidden posts. */
const readers =
  (hiddenWhere: Where): Access =>
  async ({ req }) => {
    const u = req.user as StaffUser
    if (roleOf(u) === 'admin') return true
    if (academyStaff(u)) return { tenant: { in: tenantIdsOf(u) } }
    if (asLearner(req.user)) return { and: [{ course: { in: [...(await enrolledCourseIds(req as never))] } }, hiddenWhere] }
    return false
  }

/** Studio moderation: admins; teachers and TAs in their academies. */
const moderators: Access = ({ req: { user } }) => {
  const u = user as StaffUser
  if (roleOf(u) === 'admin') return true
  if (academyStaff(u)) return { tenant: { in: tenantIdsOf(u) } }
  return false
}

const author: Field[] = [
  { name: 'authorKey', type: 'text', required: true, index: true, admin: { readOnly: true, description: 'learners:<id> or users:<id>' } },
  { name: 'authorName', type: 'text', required: true, admin: { readOnly: true } },
  { name: 'authorIsStaff', type: 'checkbox', defaultValue: false, admin: { readOnly: true } },
]
const scope: Field[] = [
  { name: 'course', type: 'relationship', relationTo: 'courses', required: true, index: true, admin: { readOnly: true } },
  { name: 'tenant', label: 'Academy', type: 'relationship', relationTo: 'tenants', required: true, index: true, admin: { readOnly: true, position: 'sidebar' } },
]

export const Threads: CollectionConfig = {
  slug: 'threads',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'course', 'status', 'replyCount', 'updatedAt'], group: 'Learning' },
  access: { read: readers({ status: { not_equals: 'hidden' } }), create: isAdmin, update: moderators, delete: isAdmin },
  fields: [
    ...scope,
    { name: 'lesson', type: 'relationship', relationTo: 'lessons', index: true, admin: { readOnly: true } },
    { name: 'anchorSeconds', label: 'At (seconds into the video)', type: 'number', min: 0, admin: { readOnly: true } },
    { name: 'title', type: 'text', required: true, maxLength: 200 },
    { name: 'body', type: 'textarea', maxLength: 4000 },
    ...author,
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'open',
      index: true,
      options: [
        { label: 'Open', value: 'open' },
        { label: 'Closed', value: 'closed' },
        { label: 'Hidden (moderated)', value: 'hidden' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'closedAt', type: 'date', admin: { readOnly: true, position: 'sidebar' } },
    { name: 'closedByName', type: 'text', admin: { readOnly: true, position: 'sidebar' } },
    { name: 'replyCount', type: 'number', defaultValue: 0, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'score', label: 'Helpful votes', type: 'number', defaultValue: 0, admin: { readOnly: true, position: 'sidebar' } },
  ],
}

export const ThreadReplies: CollectionConfig = {
  slug: 'thread-replies',
  labels: { singular: 'Reply', plural: 'Replies' },
  admin: { useAsTitle: 'authorName', defaultColumns: ['authorName', 'thread', 'verified', 'hidden', 'createdAt'], group: 'Learning' },
  access: { read: readers({ hidden: { not_equals: true } }), create: isAdmin, update: moderators, delete: isAdmin },
  fields: [
    { name: 'thread', type: 'relationship', relationTo: 'threads', required: true, index: true, admin: { readOnly: true } },
    ...scope,
    { name: 'body', type: 'textarea', required: true, maxLength: 4000 },
    ...author,
    { name: 'score', label: 'Helpful votes', type: 'number', defaultValue: 0, admin: { readOnly: true } },
    { name: 'verified', label: 'Verified by a teacher', type: 'checkbox', defaultValue: false, admin: { readOnly: true } },
    { name: 'hidden', label: 'Hidden (moderated)', type: 'checkbox', defaultValue: false },
  ],
}

// One row per helpful vote, so nobody votes twice: `key` is <voter>:<post>.
export const ThreadVotes: CollectionConfig = {
  slug: 'thread-votes',
  admin: { hidden: true },
  access: { read: isAdmin, create: isAdmin, update: () => false, delete: isAdmin },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true },
    { name: 'thread', type: 'relationship', relationTo: 'threads', index: true },
    { name: 'reply', type: 'relationship', relationTo: 'thread-replies', index: true },
    { name: 'tenant', type: 'relationship', relationTo: 'tenants', index: true },
  ],
}
