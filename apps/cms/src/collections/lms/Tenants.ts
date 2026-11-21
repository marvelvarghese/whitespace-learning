import type { CollectionConfig } from 'payload'

import { anyone, isAdmin } from '../../lib/access'
import { slugField } from '../../lib/slug'

// An academy: the tenant every course, lesson, quiz and learner record
// belongs to. Admins create academies and assign instructors to them.
export const Tenants: CollectionConfig = {
  slug: 'tenants',
  labels: { singular: 'Academy', plural: 'Academies' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'slug', 'enrolment'], group: 'Learning' },
  access: { read: anyone, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    { name: 'description', type: 'textarea' },
    {
      // Academy branding on its sign-in page (whitespacelearning-lms WS6).
      name: 'logoUrl',
      label: 'Logo URL',
      type: 'text',
      admin: { description: 'An https image shown on this academy’s sign-in page.' },
      validate: (v: string | null | undefined) => (!v || /^https:\/\/[^\s"'<>]+$/.test(v) ? true : 'Use an https:// image URL.'),
    },
    {
      name: 'accent',
      label: 'Accent colour',
      type: 'text',
      admin: { description: 'A hex colour such as #2F6F73, for this academy’s sign-in page.' },
      validate: (v: string | null | undefined) => (!v || /^#[0-9a-fA-F]{6}$/.test(v) ? true : 'Use a 6-digit hex colour like #2F6F73.'),
    },
    {
      name: 'enrolment',
      type: 'select',
      required: true,
      defaultValue: 'open',
      options: [
        { label: 'Open: any learner can enrol', value: 'open' },
        { label: 'Closed: no new enrolments', value: 'closed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      // The operator's WhiteSpaceLearning organization, for billing. Recorded, not enforced.
      name: 'whitespaceLearningOrgId',
      type: 'text',
      admin: { position: 'sidebar', description: 'WhiteSpaceLearning organization id, for the operator. Optional.' },
      access: { read: ({ req: { user } }) => Boolean(user && (user as { collection?: string }).collection !== 'learners') },
    },
  ],
}
