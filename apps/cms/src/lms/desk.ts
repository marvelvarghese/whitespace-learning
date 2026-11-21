import type { Payload } from 'payload'

import { myLearning, type MyCourse } from './services'

// The learner's desk and the courses catalogue (whitespacelearning-lms WS5).
// The pure parts live in desk-rules.ts.

type Id = string
type Rel = Id | { id: Id } | null | undefined
const idOf = (rel: Rel): Id | undefined => (!rel ? undefined : typeof rel === 'string' ? rel : rel.id)
const sys = { overrideAccess: true, depth: 0, pagination: false } as const

export { catalogueRows, nextLessonOf, type CatalogueCourse, type CatalogueRow, type Progress } from './desk-rules'
import { nextLessonOf, type Progress } from './desk-rules'

/** Progress, next lesson and new thread activity (others' threads, last 7 days) per enrolled course. */
export async function progressFor(payload: Payload, learner: Id): Promise<{ courses: MyCourse[]; byCourse: Map<Id, Progress> }> {
  const courses = await myLearning(payload, learner)
  const ids = courses.map((c) => c.course.id)
  const byCourse = new Map<Id, Progress>()
  if (!ids.length) return { courses, byCourse }
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString()
  const [lessons, done, threads] = await Promise.all([
    payload.find({ collection: 'lessons', where: { course: { in: ids } }, select: { title: true, slug: true, order: true, course: true }, ...sys }),
    payload.find({ collection: 'lesson-progress', where: { learner: { equals: learner } }, select: { lesson: true }, ...sys }),
    payload.find({ collection: 'threads', where: { and: [{ course: { in: ids } }, { status: { not_equals: 'hidden' } }, { updatedAt: { greater_than: weekAgo } }, { authorKey: { not_equals: `learners:${learner}` } }] }, select: { course: true }, ...sys }),
  ])
  const doneIds = new Set(done.docs.map((d) => idOf((d as { lesson?: Rel }).lesson)).filter((x): x is Id => Boolean(x)))
  for (const c of courses) {
    const ls = (lessons.docs as unknown as Array<{ id: Id; title: string; slug: string; order: number; course: Rel }>).filter((l) => idOf(l.course) === c.course.id)
    const next = nextLessonOf(ls, doneIds)
    byCourse.set(c.course.id, {
      pct: c.lessonsTotal ? Math.round((c.lessonsDone * 100) / c.lessonsTotal) : 0,
      next: next ? { title: next.title, href: `/learn/${c.course.academySlug}/${c.course.slug}/${next.slug}` } : undefined,
      newThreads: threads.docs.filter((t) => idOf((t as { course?: Rel }).course) === c.course.id).length,
      status: c.status,
      ...(c.certificate ? { certificate: c.certificate } : {}),
    })
  }
  return { courses, byCourse }
}

export type DeskThread = { id: Id; title: string; course: string; href: string; status: string; replies: number; at?: number }
export type DeskNote = { id: Id; text: string; colour?: string | null; course?: string }

/** The desk: courses to continue, the latest threads in them, and recent notes. */
export async function deskFor(payload: Payload, learner: Id) {
  const { courses, byCourse } = await progressFor(payload, learner)
  const ids = courses.map((c) => c.course.id)
  const [threads, notes] = await Promise.all([
    ids.length
      ? payload.find({ collection: 'threads', where: { and: [{ course: { in: ids } }, { status: { not_equals: 'hidden' } }] }, sort: '-updatedAt', limit: 5, depth: 1, overrideAccess: true })
      : Promise.resolve({ docs: [] as unknown[] }),
    payload.find({ collection: 'notes', where: { learner: { equals: learner } }, sort: '-updatedAt', limit: 4, depth: 1, overrideAccess: true }),
  ])
  const titleOf = (id: Id | undefined) => courses.find((c) => c.course.id === id)
  const deskThreads: DeskThread[] = (threads.docs as Array<{ id: Id; title: string; course: Rel; lesson?: { slug?: string } | string | null; status: string; replyCount?: number; anchorSeconds?: number | null }>).map((t) => {
    const c = titleOf(idOf(t.course))
    const lessonSlug = typeof t.lesson === 'object' && t.lesson ? t.lesson.slug : undefined
    const href = c ? (lessonSlug ? `/learn/${c.course.academySlug}/${c.course.slug}/${lessonSlug}` : byCourse.get(c.course.id)?.next?.href ?? `/courses/${c.course.academySlug}/${c.course.slug}`) : '/courses'
    return { id: t.id, title: t.title, course: c?.course.title ?? '', href, status: t.status, replies: t.replyCount ?? 0, at: t.anchorSeconds ?? undefined }
  })
  const deskNotes: DeskNote[] = (notes.docs as Array<{ id: Id; text: string; colour?: string | null; course?: { title?: string } | string | null }>).map((n) => ({
    id: n.id,
    text: n.text,
    colour: n.colour,
    course: typeof n.course === 'object' && n.course ? n.course.title : undefined,
  }))
  const continuing = courses.filter((c) => byCourse.get(c.course.id)?.next).map((c) => ({ ...c, progress: byCourse.get(c.course.id)! }))
  return { today: continuing[0], continuing, threads: deskThreads, notes: deskNotes }
}
