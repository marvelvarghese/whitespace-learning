import type { CollectionConfig, TextFieldSingleValidation } from 'payload'

import { driveFileId } from '../../lms/video'

import { canCreateInTenant, enforceTenantScope, publishedOrTenantStaff, enforceCourseTeacher, parentCourseTeacher, tenantFromCourse, tenantStaffOrEnrolledField } from '../../lib/lms-access'
import { slugField } from '../../lib/slug'

/**
 * A Google Drive link must be shared as "Anyone with the link": a private
 * file sends learners to a Google sign-in page. Checked when the lesson is
 * saved, by asking Drive for the file's preview without credentials.
 */
const driveShared: TextFieldSingleValidation = async (value, { siblingData }) => {
  const source = (siblingData as { videoSource?: string } | undefined)?.videoSource
  if (source !== 'gdrive') return true
  const id = driveFileId(value)
  if (!id) return 'Paste a Google Drive file link (https://drive.google.com/file/d/…).'
  try {
    const res = await fetch(`https://drive.google.com/file/d/${id}/preview`, { redirect: 'manual' })
    if (res.status >= 300 && res.status < 400 && (res.headers.get('location') ?? '').includes('accounts.google.com')) {
      return 'This Drive file is not shared. In Drive, choose Share → General access → “Anyone with the link”.'
    }
  } catch {
    // Drive could not be reached: do not block the save on a network blip.
  }
  return true
}

// A lesson is listed wherever its course is published; its body and video are
// for the academy's staff and for learners enrolled in the course.
export const Lessons: CollectionConfig = {
  slug: 'lessons',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'course', 'order', 'minutes'], group: 'Learning' },
  defaultSort: 'order',
  access: {
    read: publishedOrTenantStaff({ 'course._status': { equals: 'published' } }),
    create: canCreateInTenant,
    update: parentCourseTeacher,
    delete: parentCourseTeacher,
  },
  indexes: [{ fields: ['course', 'slug'], unique: true }],
  hooks: { beforeValidate: [tenantFromCourse], beforeChange: [enforceTenantScope, enforceCourseTeacher] },
  fields: [
    { name: 'course', type: 'relationship', relationTo: 'courses', required: true, index: true },
    {
      name: 'tenant',
      label: 'Academy',
      type: 'relationship',
      relationTo: 'tenants',
      index: true,
      admin: { readOnly: true, position: 'sidebar', description: "Set from the course's academy." },
    },
    { name: 'order', type: 'number', required: true, defaultValue: 1, min: 1, admin: { position: 'sidebar' } },
    { name: 'title', type: 'text', required: true },
    slugField('title', { unique: false }),
    { name: 'minutes', type: 'number', min: 1, admin: { position: 'sidebar' } },
    {
      // Where the lesson's video comes from (whitespacelearning-lms WS2).
      // Learners get the same player for every source.
      name: 'videoSource',
      type: 'select',
      defaultValue: 'link',
      options: [
        { label: 'Upload (private, on R2)', value: 'upload' },
        { label: 'YouTube', value: 'youtube' },
        { label: 'Vimeo', value: 'vimeo' },
        { label: 'Google Drive', value: 'gdrive' },
        { label: 'Link to a video file', value: 'link' },
      ],
      admin: {
        description: 'Uploaded videos stay private. A Drive file must be shared as “Anyone with the link”.',
        components: { Field: '/components/admin/studio/fields/ChoiceCards#ChoicePills' },
      },
    },
    {
      name: 'videoFile',
      label: 'Uploaded video',
      type: 'relationship',
      relationTo: 'lesson-files',
      filterOptions: ({ data }) => ({ and: [{ kind: { equals: 'video' } }, ...(data?.course ? [{ course: { equals: data.course } }] : [])] }),
      admin: { condition: (data) => data?.videoSource === 'upload', description: 'A course file of kind Video, from this course.' },
      access: { read: tenantStaffOrEnrolledField },
    },
    {
      name: 'videoUrl',
      label: 'Video link',
      type: 'text',
      admin: { condition: (data) => data?.videoSource !== 'upload' },
      validate: driveShared,
      access: { read: tenantStaffOrEnrolledField },
    },
    {
      name: 'attachments',
      label: 'Materials',
      type: 'relationship',
      relationTo: 'lesson-files',
      hasMany: true,
      filterOptions: ({ data }) => (data?.course ? { course: { equals: data.course } } : true),
      admin: { description: 'Slides, worksheets and other course files learners can open from the lesson.' },
      access: { read: tenantStaffOrEnrolledField },
    },
    {
      name: 'transcript',
      type: 'array',
      admin: { description: 'Lines with the time they start (m:ss). Learners click a time to jump the video there.', initCollapsed: true },
      access: { read: tenantStaffOrEnrolledField },
      fields: [
        { name: 'at', label: 'Time (m:ss)', type: 'text', required: true, validate: (v: string | null | undefined) => (v && /^\d{1,3}:[0-5]\d$/.test(v) ? true : 'Write the time as m:ss, e.g. 6:12.') },
        { name: 'text', type: 'textarea', required: true },
      ],
    },
    { name: 'content', type: 'richText', access: { read: tenantStaffOrEnrolledField } },
  ],
}
