import { APIError, type Access, type CollectionBeforeChangeHook, type CollectionConfig } from 'payload'

import { asLearner, enrolledCourseIds } from '../../lib/lms-access'

// Private sticky notes (whitespacelearning-lms WS4). A note belongs to one
// learner and nobody else reads it: not classmates, not teachers, not admins
// through the API. It may quote where it came from: a moment in a lesson's
// video, a thread, a course file, a lesson, or the course itself.

/** Only the note's own learner. */
const ownNotes: Access = ({ req: { user } }) => {
  const learner = asLearner(user)
  return learner ? { learner: { equals: learner.id } } : false
}

type Rel = string | { id: string } | null | undefined
const idOf = (rel: Rel) => (!rel ? undefined : typeof rel === 'string' ? rel : rel.id)

/** The note is the signed-in learner's, in a course they are enrolled in; its academy comes from the course. */
const ownAndEnrolled: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  const learner = asLearner(req.user)
  if (!learner) throw new APIError('Sign in as a learner to keep notes.', 403, undefined, true)
  const course = idOf((data?.course ?? originalDoc?.course) as Rel)
  if (course && !(await enrolledCourseIds(req as never)).has(course)) throw new APIError('You can keep notes only in courses you are enrolled in.', 403, undefined, true)
  const next: Record<string, unknown> = { ...data, learner: operation === 'create' ? learner.id : (originalDoc?.learner ?? learner.id) }
  if (course) {
    const found = await req.payload.findByID({ collection: 'courses', id: course, depth: 0, overrideAccess: true, req })
    next.tenant = idOf(found.tenant as Rel)
  }
  return next
}

export const NOTE_COLOURS = ['yellow', 'mint', 'sky', 'lilac', 'peach'] as const

export const Notes: CollectionConfig = {
  slug: 'notes',
  admin: { hidden: true },
  access: { read: ownNotes, create: ({ req: { user } }) => Boolean(asLearner(user)), update: ownNotes, delete: ownNotes },
  hooks: { beforeChange: [ownAndEnrolled] },
  fields: [
    { name: 'learner', type: 'relationship', relationTo: 'learners', index: true, access: { update: () => false } },
    { name: 'tenant', type: 'relationship', relationTo: 'tenants', index: true },
    { name: 'course', type: 'relationship', relationTo: 'courses', index: true },
    { name: 'text', type: 'textarea', required: true, maxLength: 2000 },
    { name: 'colour', type: 'select', defaultValue: 'yellow', options: NOTE_COLOURS.map((c) => ({ label: c, value: c })) },
    { name: 'pinned', type: 'checkbox', defaultValue: false, index: true },
    { name: 'tags', type: 'text', hasMany: true, maxRows: 8 },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'course',
      options: [
        { label: 'A moment in a video', value: 'video' },
        { label: 'A thread', value: 'thread' },
        { label: 'A course file', value: 'file' },
        { label: 'A lesson', value: 'lesson' },
        { label: 'A course', value: 'course' },
        { label: 'Nothing (a free note)', value: 'none' },
      ],
    },
    { name: 'lesson', type: 'relationship', relationTo: 'lessons' },
    { name: 'thread', type: 'relationship', relationTo: 'threads' },
    { name: 'file', type: 'relationship', relationTo: 'lesson-files' },
    { name: 'at', label: 'Seconds into the video', type: 'number', min: 0 },
    { name: 'quote', type: 'text', maxLength: 300 },
  ],
}
