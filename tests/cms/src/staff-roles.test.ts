import { Courses } from '@cms/collections/lms/Courses'
import { Lessons } from '@cms/collections/lms/Lessons'
import { Quizzes } from '@cms/collections/lms/Quizzes'
import { Users } from '@cms/collections/Users'
import { isStaff } from '@cms/lib/access'
import {
  addCreatorAsTeacher,
  canCreateInTenant,
  courseTeacher,
  enforceCourseTeacher,
  parentCourseTeacher,
  publishedOrTenantStaff,
  teacherIdsOf,
  tenantStaffField,
  tenantStaffOrEnrolledField,
} from '@cms/lib/lms-access'

import { APIError } from './stubs/payload'

// WS1 (whitespacelearning-lms): a teacher edits only the courses that list
// them; a teaching assistant reads their academies and moderates threads but
// never edits or publishes a course; admins keep everything.

type Fn = (args: Record<string, unknown>) => unknown
const run = (fn: unknown, args: Record<string, unknown>) => (fn as Fn)(args)
const withUser = (user: unknown) => ({ req: { user } })

const admin = { id: 'a', collection: 'users', role: 'admin' }
const editor = { id: 'e', collection: 'users', role: 'editor' }
const teacher = { id: 'i', collection: 'users', role: 'instructor', tenants: ['t1'] }
const ta = { id: 'ta1', collection: 'users', role: 'ta', tenants: ['t1'] }
const learner = { id: 'l1', collection: 'learners' }
const published = { _status: { equals: 'published' } }

describe('the Staff collection', () => {
  const role = Users.fields.find((f) => 'name' in f && f.name === 'role') as { options: Array<{ value: string; label: string }> }

  it('is called Staff, and offers Teacher and Teaching assistant', () => {
    expect(Users.labels).toEqual({ singular: 'Staff member', plural: 'Staff' })
    expect(role.options.find((o) => o.value === 'instructor')?.label).toMatch(/^Teacher/)
    expect(role.options.find((o) => o.value === 'ta')?.label).toMatch(/^Teaching assistant/)
  })

  it('lets a TA into the admin', () => {
    expect(isStaff(withUser(ta) as never)).toBe(true)
  })
})

describe('reading', () => {
  it('teachers and TAs read their academies and what is published elsewhere', () => {
    const read = publishedOrTenantStaff(published)
    expect(run(read, withUser(teacher))).toEqual({ or: [{ tenant: { in: ['t1'] } }, published] })
    expect(run(read, withUser(ta))).toEqual({ or: [{ tenant: { in: ['t1'] } }, published] })
  })

  it('a TA reads lesson bodies in their academy, never answer keys', async () => {
    const doc = { tenant: 't1', course: 'c1' }
    expect(run(tenantStaffField, { req: { user: ta }, doc })).toBe(false)
    await expect(run(tenantStaffOrEnrolledField, { req: { user: ta, context: {} }, doc })).resolves.toBe(true)
    await expect(run(tenantStaffOrEnrolledField, { req: { user: ta, context: {} }, doc: { tenant: 't9' } })).resolves.toBe(false)
  })
})

describe('editing courses', () => {
  it('uses courseTeacher for course updates', () => {
    expect(Courses.access!.update).toBe(courseTeacher)
  })

  it('admins edit every course; teachers only courses that list them; TAs, editors and learners none', () => {
    expect(run(courseTeacher, withUser(admin))).toBe(true)
    expect(run(courseTeacher, withUser(teacher))).toEqual({ and: [{ tenant: { in: ['t1'] } }, { teachers: { in: ['i'] } }] })
    expect(run(courseTeacher, withUser(ta))).toBe(false)
    expect(run(courseTeacher, withUser(editor))).toBe(false)
    expect(run(courseTeacher, withUser(learner))).toBe(false)
    expect(run(courseTeacher, withUser(null))).toBe(false)
  })

  it('a TA cannot create a course', () => {
    expect(run(canCreateInTenant, withUser(ta))).toBe(false)
  })

  it('a teacher who creates a course is added to its teachers, once', () => {
    const create = (user: unknown, data: Record<string, unknown>) => run(addCreatorAsTeacher, { data, operation: 'create', req: { user } })
    expect(create(teacher, { title: 'x' })).toEqual({ title: 'x', teachers: ['i'] })
    expect(create(teacher, { teachers: [{ id: 'i' }, 'j'] })).toEqual({ teachers: [{ id: 'i' }, 'j'] })
    expect(create(admin, { title: 'x' })).toEqual({ title: 'x' })
    expect(run(addCreatorAsTeacher, { data: { title: 'y' }, operation: 'update', req: { user: teacher } })).toEqual({ title: 'y' })
  })

  it('only admins change the teachers list after creation', () => {
    const field = Courses.fields.find((f) => 'name' in f && f.name === 'teachers') as { hasMany?: boolean; access?: { update?: unknown } }
    expect(field.hasMany).toBe(true)
    expect(run(field.access!.update, withUser(admin))).toBe(true)
    expect(run(field.access!.update, withUser(teacher))).toBe(false)
  })

  it('teacherIdsOf reads ids whether populated or not', () => {
    expect(teacherIdsOf(['a', { id: 'b' }, null, ''])).toEqual(['a', 'b'])
    expect(teacherIdsOf(undefined)).toEqual([])
  })
})

describe('editing lessons and quizzes', () => {
  it('follow the course: teachers of the course only', () => {
    for (const c of [Lessons, Quizzes]) {
      expect(c.access!.update).toBe(parentCourseTeacher)
      expect(c.access!.delete).toBe(parentCourseTeacher)
    }
    expect(run(parentCourseTeacher, withUser(teacher))).toEqual({ and: [{ tenant: { in: ['t1'] } }, { 'course.teachers': { in: ['i'] } }] })
    expect(run(parentCourseTeacher, withUser(ta))).toBe(false)
    expect(run(parentCourseTeacher, withUser(admin))).toBe(true)
  })

  const req = (user: unknown) => ({
    user,
    payload: { findByID: async ({ id }: { id: string }) => ({ id, teachers: id === 'mine' ? [{ id: 'i' }] : ['someone-else'] }) },
  })

  it('a teacher adds a lesson only to a course they teach', async () => {
    await expect(run(enforceCourseTeacher, { data: { course: 'mine' }, req: req(teacher) })).resolves.toEqual({ course: 'mine' })
    await expect(run(enforceCourseTeacher, { data: { course: 'theirs' }, req: req(teacher) })).rejects.toThrow(APIError)
    await expect(run(enforceCourseTeacher, { data: {}, req: req(teacher) })).rejects.toThrow(APIError)
  })

  it('never stops admins or the server itself', async () => {
    await expect(run(enforceCourseTeacher, { data: { course: 'theirs' }, req: req(admin) })).resolves.toEqual({ course: 'theirs' })
    await expect(run(enforceCourseTeacher, { data: { course: 'theirs' }, req: req(null) })).resolves.toEqual({ course: 'theirs' })
  })
})
