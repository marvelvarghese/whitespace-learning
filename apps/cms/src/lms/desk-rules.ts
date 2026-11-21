// The pure parts of the catalogue and desk (whitespacelearning-lms WS5).
// tests/cms exercises them.

import type { Lock } from './access-rules'

type Id = string

export type CatalogueCourse = { id: Id; title: string; slug: string; summary?: string | null; level?: string | null; academy: { id: Id; name: string; slug: string } }
export type Progress = { pct: number; next?: { title: string; href: string }; newThreads: number; status: string; certificate?: string }
export type CatalogueRow = CatalogueCourse & { enrolled: boolean; progress?: Progress | undefined; lock?: Lock | undefined }

/** Every course, enrolled ones first, filtered by enrolment, academy and a search. */
export function catalogueRows(courses: CatalogueCourse[], mine: Map<Id, Progress>, f: { show?: 'all' | 'enrolled' | 'not'; academy?: Id; q?: string } = {}): CatalogueRow[] {
  const q = (f.q ?? '').trim().toLowerCase()
  return courses
    .map((c) => ({ ...c, enrolled: mine.has(c.id), progress: mine.get(c.id) }))
    .filter((c) => (f.show === 'enrolled' ? c.enrolled : f.show === 'not' ? !c.enrolled : true))
    .filter((c) => !f.academy || c.academy.id === f.academy)
    .filter((c) => !q || `${c.title} ${c.summary ?? ''} ${c.academy.name}`.toLowerCase().includes(q))
    .sort((a, b) => Number(b.enrolled) - Number(a.enrolled) || a.title.localeCompare(b.title))
}

/** The first lesson, in order, that the learner has not completed. */
export function nextLessonOf(lessons: Array<{ id: Id; title: string; slug: string; order: number }>, done: Set<Id>) {
  return [...lessons].sort((a, b) => a.order - b.order).find((l) => !done.has(l.id))
}

