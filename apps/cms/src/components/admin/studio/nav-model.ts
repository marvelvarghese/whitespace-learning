// The studio's nav (whitespacelearning-lms WS-12, design Admin artboard): the
// collections people actually work in, grouped the way an academy thinks
// about them — not Payload's alphabetical list. Plain data, so tests can read it.

export type NavItem = { label: string; href: string; slug?: string; hint?: string }
export type NavGroupSpec = { title: string; items: NavItem[] }

const c = (slug: string, label: string, hint?: string): NavItem => ({ slug, label, href: `/admin/collections/${slug}`, ...(hint ? { hint } : {}) })

export const STUDIO_NAV: NavGroupSpec[] = [
  { title: 'Learning', items: [{ label: 'Dashboard', href: '/admin' }, c('courses', 'Courses'), c('lessons', 'Lessons'), c('quizzes', 'Quizzes'), c('threads', 'Threads'), c('lesson-files', 'Files')] },
  { title: 'People', items: [c('learners', 'Learners'), c('users', 'Staff'), c('enrolments', 'Enrolments'), c('certificates', 'Certificates')] },
  { title: 'Access', items: [c('access-requests', 'Access requests'), c('access-grants', 'People with access')] },
  { title: 'Site', items: [c('pages', 'Pages'), c('posts', 'Posts'), c('categories', 'Categories'), c('media', 'Media')] },
  {
    title: 'Academy',
    items: [c('tenants', 'Academies'), c('thread-replies', 'Replies'), c('lesson-progress', 'Lesson progress'), c('quiz-attempts', 'Quiz attempts'), { label: 'Your account', href: '/admin/account' }],
  },
]

/** The groups a person sees: only collections Payload lets them into, and no empty groups. */
export function navFor(visible: readonly string[]): NavGroupSpec[] {
  const allowed = new Set(visible)
  return STUDIO_NAV.map((g) => ({ ...g, items: g.items.filter((i) => !i.slug || allowed.has(i.slug)) })).filter((g) => g.items.length > 0)
}

/** Whether a nav link is the page being viewed: the dashboard only on /admin itself; a collection on its list and documents. */
export function isCurrent(href: string, pathname: string): boolean {
  if (href === '/admin') return pathname === '/admin' || pathname === '/admin/'
  return pathname === href || pathname.startsWith(`${href}/`)
}
