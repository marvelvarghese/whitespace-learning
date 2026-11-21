import type { CollectionAfterLogoutHook, CollectionConfig } from 'payload'

import { adminOrSelf, isAdmin, isAdminField, isStaff, selfOrAdmin } from '../lib/access'
import { whitespaceLearningStrategy } from '../lib/whitespace-learning/strategy'

// Sign-out from Payload's own endpoint (/api/users/logout, which the admin
// calls on inactivity) ends the Whitespace Learning session too, so the cookie cannot sign
// the person straight back in.
const endWhitespaceLearningSession: CollectionAfterLogoutHook = async ({ req }) => {
  const [{ whitespaceLearningTransport }, { endSession }] = await Promise.all([import('../lib/whitespace-learning/transport'), import('../lib/whitespace-learning/logout')])
  const secure = new URL(req.url ?? 'https://cms.invalid').protocol === 'https:'
  const { setCookie } = await endSession(await whitespaceLearningTransport(), req.headers, secure)
  req.responseHeaders ??= new Headers()
  req.responseHeaders.append('set-cookie', setCookie)
}

// Staff accounts (whitespace-learning-console design §2–§3). Staff sign in
// with their Whitespace Learning account; there are no Payload passwords for staff.
// Learners are a different collection with their own sign-in and are not
// touched. A row is created on first sign-in and linked by whitespaceLearningUserId. No
// role means pending: signed in but not let into the admin. An admin can also
// add a row by email beforehand, with a role, as an invitation: it is linked
// when that email signs in.
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Staff member', plural: 'Staff' },
  auth: {
    // enableFields keeps the auth columns (email, sessions, ...) so the
    // schema stays as migration 200 made it; only the password flows go.
    disableLocalStrategy: { enableFields: true },
    strategies: [whitespaceLearningStrategy],
  },
  admin: { useAsTitle: 'email', defaultColumns: ['email', 'name', 'role', 'whitespaceLearningUserId'] },
  access: {
    admin: isStaff,
    read: selfOrAdmin,
    create: isAdmin,
    update: adminOrSelf,
    delete: isAdmin,
  },
  hooks: { afterLogout: [endWhitespaceLearningSession] },
  fields: [
    { name: 'name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      saveToJWT: true,
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Editor (site pages and posts)', value: 'editor' },
        { label: 'Teacher (edits the courses that list them)', value: 'instructor' },
        { label: 'Teaching assistant (reads courses, moderates threads, cannot publish)', value: 'ta' },
      ],
      admin: { description: 'Empty means pending: signed in with Whitespace Learning, but not let into the admin yet.' },
      access: { create: isAdminField, update: isAdminField },
    },
    {
      // The academies a teacher or TA works in. Only admins assign them.
      name: 'tenants',
      label: 'Academies',
      type: 'relationship',
      relationTo: 'tenants',
      hasMany: true,
      saveToJWT: true,
      access: { create: isAdminField, update: isAdminField },
      admin: { condition: (data) => data?.role === 'instructor' || data?.role === 'ta' },
    },
    {
      name: 'whitespaceLearningUserId',
      label: 'Whitespace Learning user',
      type: 'text',
      unique: true,
      index: true,
      admin: { readOnly: true, position: 'sidebar', description: 'Set on first Whitespace Learning sign-in.' },
      access: { create: () => false, update: () => false },
    },
  ],
}
