import type { Payload } from 'payload'

// The header search's suggestions (whitespacelearning-lms WS-9): published
// courses and their lessons whose titles match. Hidden courses never appear.
// Titles only: lesson bodies stay for enrolled learners.

type Rel = string | { id: string; slug?: string; name?: string } | null | undefined
const sys = { overrideAccess: true, depth: 1, limit: 6 } as const

export type Hit = { kind: 'course' | 'lesson'; title: string; sub: string; href: string }

/** Lower-cases and trims a query, or undefined when it is too short to search. */
export const cleanQuery = (q: string | null | undefined) => {
  const t = (q ?? '').trim().slice(0, 80)
  return t.length >= 2 ? t : undefined
}

export async function searchCatalogue(payload: Payload, raw: string | null): Promise<Hit[]> {
  const q = cleanQuery(raw)
  if (!q) return []
  const visible = [{ _status: { equals: 'published' } }, { accessMode: { not_equals: 'hidden' } }]
  const [courses, lessons] = await Promise.all([
    payload.find({ collection: 'courses', where: { and: [...visible, { title: { like: q } }] } as never, ...sys }),
    payload.find({ collection: 'lessons', where: { and: [{ 'course._status': { equals: 'published' } }, { 'course.accessMode': { not_equals: 'hidden' } }, { title: { like: q } }] } as never, depth: 2, limit: 6, overrideAccess: true }),
  ])
  const tenantOf = (t: Rel) => (t && typeof t === 'object' ? t : undefined)
  const hits: Hit[] = []
  for (const c of courses.docs as unknown as Array<{ title: string; slug: string; tenant: Rel }>) {
    const a = tenantOf(c.tenant)
    if (a?.slug) hits.push({ kind: 'course', title: c.title, sub: a.name ?? '', href: `/courses/${a.slug}/${c.slug}` })
  }
  for (const l of lessons.docs as unknown as Array<{ title: string; slug: string; course: { title?: string; slug?: string; tenant?: Rel } | string }>) {
    const c = typeof l.course === 'object' ? l.course : undefined
    const a = tenantOf(c?.tenant)
    if (c?.slug && a?.slug) hits.push({ kind: 'lesson', title: l.title, sub: c.title ?? '', href: `/learn/${a.slug}/${c.slug}/${l.slug}` })
  }
  return hits.slice(0, 8)
}
