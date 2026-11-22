import { isCurrent, navFor, STUDIO_NAV } from '@cms/components/admin/studio/nav-model'

describe('studio nav (WS-12)', () => {
  it('shows only collections the person may open, and drops empty groups', () => {
    const groups = navFor(['courses', 'lessons'])
    expect(groups.map((g) => g.title)).toEqual(['Learning', 'Academy'])
    expect(groups[0]!.items.map((i) => i.label)).toEqual(['Dashboard', 'Courses', 'Lessons'])
    expect(groups[1]!.items.map((i) => i.label)).toEqual(['Your account'])
  })

  it('lists every group for an admin who can see everything', () => {
    const all = STUDIO_NAV.flatMap((g) => g.items.map((i) => i.slug)).filter((s): s is string => Boolean(s))
    expect(navFor(all)).toHaveLength(STUDIO_NAV.length)
  })

  it('marks the dashboard only on /admin, and a collection on its documents', () => {
    expect(isCurrent('/admin', '/admin')).toBe(true)
    expect(isCurrent('/admin', '/admin/collections/courses')).toBe(false)
    expect(isCurrent('/admin/collections/courses', '/admin/collections/courses/42')).toBe(true)
    expect(isCurrent('/admin/collections/courses', '/admin/collections/courses-old')).toBe(false)
  })
})
