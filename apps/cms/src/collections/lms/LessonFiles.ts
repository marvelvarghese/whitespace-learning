import type { CollectionConfig } from 'payload'

import { canCreateInTenant, enforceCourseTeacher, enforceTenantScope, parentCourseTeacher, staffOrEnrolledInCourse, tenantFromCourse } from '../../lib/lms-access'
import { lessonFileEndpoints } from '../../lms/file-endpoints'

/** What a lesson file may be: video, slides and documents, notebooks and archives. Never HTML or SVG. */
export const LESSON_FILE_TYPES: Record<string, string> = {
  'video/mp4': 'MP4',
  'video/webm': 'WEBM',
  'video/quicktime': 'MOV',
  'application/pdf': 'PDF',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
  'application/zip': 'ZIP',
  'application/x-ipynb+json': 'IPYNB',
  'text/plain': 'TXT',
  'text/csv': 'CSV',
  'image/png': 'PNG',
  'image/jpeg': 'JPG',
}

// Private course files on R2 (whitespacelearning-lms WS2). Unlike `media`,
// nothing here has a public URL. The bytes live under lesson-files/<academy>/<id>/
// in the CMS bucket, and are read only through a signed link that expires
// after 15 minutes. The link is handed out by /api/lesson-files/<id>/link to
// someone who may read this row: the academy's staff, or a learner enrolled in
// the course. Uploads go in 16 MiB parts (multipart), so a 2 GB video never
// meets the 10 MiB form limit.
export const LessonFiles: CollectionConfig = {
  slug: 'lesson-files',
  labels: { singular: 'Course file', plural: 'Course files' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'course', 'kind', 'status', 'updatedAt'],
    group: 'Learning',
    description: 'Private videos and files for a course. Learners reach them only through the course, with a link that expires.',
  },
  access: {
    read: staffOrEnrolledInCourse,
    create: canCreateInTenant,
    update: parentCourseTeacher,
    delete: parentCourseTeacher,
  },
  hooks: { beforeValidate: [tenantFromCourse], beforeChange: [enforceTenantScope, enforceCourseTeacher] },
  endpoints: lessonFileEndpoints,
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
    { name: 'title', type: 'text', required: true },
    {
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'document',
      options: [
        { label: 'Video', value: 'video' },
        { label: 'Document or file', value: 'document' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'upload',
      type: 'ui',
      admin: { components: { Field: '/components/admin/LessonFileUpload#LessonFileUpload' } },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'empty',
      options: [
        { label: 'No file yet', value: 'empty' },
        { label: 'Uploading', value: 'uploading' },
        { label: 'Ready', value: 'ready' },
      ],
      admin: { readOnly: true, position: 'sidebar' },
    },
    { name: 'filename', type: 'text', admin: { readOnly: true } },
    { name: 'mimeType', type: 'text', admin: { readOnly: true } },
    { name: 'size', type: 'number', admin: { readOnly: true, description: 'Bytes.' } },
    // Where the bytes live, and the open multipart upload: server-only.
    { name: 'objectKey', type: 'text', admin: { hidden: true }, access: { read: () => false, create: () => false, update: () => false } },
    { name: 'uploadId', type: 'text', admin: { hidden: true }, access: { read: () => false, create: () => false, update: () => false } },
  ],
}
