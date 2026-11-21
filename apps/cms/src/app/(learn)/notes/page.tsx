import { redirect } from 'next/navigation'

import { asVisitor, learnerSession } from '../../../lms/session'
import type { NoteRow } from '../../../lms/notes-view'
import { NotesBoard } from './NotesBoard'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'My notes' }

type Rel<T> = string | T | null | undefined
type Doc = {
  id: string
  text: string
  colour?: string | null
  pinned?: boolean | null
  tags?: string[] | null
  source?: string | null
  at?: number | null
  quote?: string | null
  updatedAt?: string
  course?: Rel<{ id: string; title?: string; slug?: string; tenant?: Rel<{ slug?: string }> }>
  lesson?: Rel<{ id: string; title?: string; slug?: string }>
}

// The Notes page (whitespacelearning-lms WS4): every private note the learner
// has, from any course, organised by course, lesson or where it came from.
export default async function NotesPage() {
  const { payload, learner } = await learnerSession()
  if (!learner) redirect('/login?next=/notes')
  const { docs } = await payload.find({ collection: 'notes', sort: '-updatedAt', depth: 2, limit: 500, ...asVisitor(learner) })
  const notes: NoteRow[] = (docs as unknown as Doc[]).map((d) => {
    const course = typeof d.course === 'object' && d.course ? d.course : undefined
    const lesson = typeof d.lesson === 'object' && d.lesson ? d.lesson : undefined
    const academy = course && typeof course.tenant === 'object' && course.tenant ? course.tenant.slug : undefined
    const href = course?.slug && academy ? (lesson?.slug ? `/learn/${academy}/${course.slug}/${lesson.slug}` : `/courses/${academy}/${course.slug}`) : undefined
    return {
      id: d.id,
      text: d.text,
      colour: d.colour,
      pinned: d.pinned,
      tags: d.tags,
      source: d.source,
      at: d.at,
      quote: d.quote,
      courseId: course?.id,
      courseTitle: course?.title,
      lessonTitle: lesson?.title,
      href,
      updatedAt: d.updatedAt,
    }
  })
  return <NotesBoard initial={notes} />
}
