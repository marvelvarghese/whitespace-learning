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
    // The course editor reads like the design's Builder (WS-13): Content,
    // Overview, and Access tabs. Tabs without names change only the layout,
    // never a column.
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          description: 'The lessons and quizzes of this course, in the order learners take them.',
          fields: [
            { name: 'title', type: 'text', required: true, admin: { placeholder: 'e.g. Linear Algebra' } },
            { name: 'contentList', type: 'ui', admin: { components: { Field: '/components/admin/studio/fields/CourseLessons#CourseLessons' } } },
          ],
        },
        {
          label: 'Overview',
          description: 'What learners read on the Courses page before they join.',
          fields: [
            slugField('title', { unique: false }),
            { name: 'summary', type: 'textarea', admin: { placeholder: 'Two or three sentences: what learners will be able to do after this course.' } },
            { name: 'coverUrl', label: 'Cover image URL', type: 'text', admin: { placeholder: 'https://…/cover.jpg' } },
          ],
        },
        {
          label: 'Access & locks',
          description: 'Who can join, and when.',
          fields: [
            {
              name: 'accessMode',
              label: 'Who can join',
              type: 'select',
              defaultValue: 'open',
              options: [
                { label: 'Free: anyone in the academy can enrol', value: 'open' },
                { label: 'Invite only: people you add, or who ask and are approved', value: 'invite' },
                { label: 'Hidden: only people you add can see it', value: 'hidden' },
              ],
              admin: { components: { Field: '/components/admin/studio/fields/ChoiceCards#ChoiceCards' }, description: 'Learners see this on the Courses page. Give people access under People with access.' },
            },
            {
              type: 'row',
              fields: [
                { name: 'opensAt', label: 'Opens on', type: 'date', admin: { width: '50%', description: 'Nobody can enrol before this date.' } },
                { name: 'enrolUntil', label: 'Enrolment closes', type: 'date', admin: { width: '50%', description: 'No new enrolments after this date (people you add still can).' } },
              ],
            },
            { name: 'prerequisite', label: 'Requires finishing', type: 'relationship', relationTo: 'courses', admin: { description: 'Learners must complete this course first.' } },
            { name: 'sequential', label: 'Unlock lessons in order', type: 'checkbox', defaultValue: false, admin: { description: 'Each lesson opens when the one before it is done.' } },
            { name: 'accessDays', label: 'Access ends after (days)', type: 'number', min: 1, admin: { description: 'Empty: access never ends.' } },
          ],
        },
      ],
    },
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
