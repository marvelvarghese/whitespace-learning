import type { CollectionConfig } from 'payload'

import { isAdmin, isAdminField } from '../../lib/access'
import { addCreatorAsTeacher, canCreateInTenant, courseTeacher, enforceTenantScope, publishedOrTenantStaff } from '../../lib/lms-access'
import { slugField } from '../../lib/slug'

export const Courses: CollectionConfig = {
  slug: 'courses',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'tenant', 'level', '_status', 'updatedAt'], group: 'Learning' },
  versions: { drafts: true, maxPerDoc: 25 },
  access: {
    read: publishedOrTenantStaff({ _status: { equals: 'published' } }),
    create: canCreateInTenant,
    update: courseTeacher,
    delete: isAdmin,
  },
  // A course's slug is unique within its academy: /courses/<academy>/<course>.
  indexes: [{ fields: ['tenant', 'slug'], unique: true }],
  hooks: { beforeChange: [enforceTenantScope, addCreatorAsTeacher] },
  fields: [
    { name: 'tenant', label: 'Academy', type: 'relationship', relationTo: 'tenants', required: true, index: true, admin: { position: 'sidebar' } },
    { name: 'title', type: 'text', required: true },
    slugField('title', { unique: false }),
    { name: 'summary', type: 'textarea' },
    {
      name: 'level',
      type: 'select',
      defaultValue: 'beginner',
      options: [
        { label: 'Beginner', value: 'beginner' },
        { label: 'Intermediate', value: 'intermediate' },
        { label: 'Advanced', value: 'advanced' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'coverUrl', label: 'Cover image URL', type: 'text' },
    {
      // Who may edit this course, its lessons and its quizzes. A teacher who
      // creates a course is added here; only admins change the list after.
      name: 'teachers',
      type: 'relationship',
      relationTo: 'users',
      hasMany: true,
      index: true,
      admin: { position: 'sidebar', description: 'Teachers who can edit this course. Only admins change this list.' },
      filterOptions: { role: { equals: 'instructor' } },
      access: { update: isAdminField },
    },
    {
      name: 'instructor',
      label: 'Lead teacher',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', description: 'Shown to learners as the course’s teacher.' },
      filterOptions: { role: { equals: 'instructor' } },
    },
  ],
}
