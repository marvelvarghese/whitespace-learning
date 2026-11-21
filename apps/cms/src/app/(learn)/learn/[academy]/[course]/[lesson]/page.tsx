import { RichText } from '@payloadcms/richtext-lexical/react'
import { notFound, redirect } from 'next/navigation'

import { LESSON_FILE_TYPES } from '../../../../../../collections/lms/LessonFiles'
import { courseView } from '../../../../../../lms/catalogue'
import { canSeek, playerSource, transcriptLines, type Material } from '../../../../../../lms/lesson-media'
import { nextStep } from '../../../../../../lms/navigation'
import { asVisitor, learnerSession } from '../../../../../../lms/session'
import { signFileLink } from '../../../../../../lms/signed-url'
import { completeLessonAction } from '../../../../actions'
import { LessonStage } from './LessonStage'

export const dynamic = 'force-dynamic'

type Params = { academy: string; course: string; lesson: string }
type FileDoc = { id: string; title?: string; mimeType?: string | null; size?: number | null; status?: string | null }
type Rel<T> = string | T | null | undefined

// The course page (whitespacelearning-lms WS2, design `Course.dc.html`): the
// course outline on the left; the lesson in the middle (video, title, tabs);
// the right column takes the video while it plays out of view.
export default async function LessonPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<{ error?: string }> }) {
  const { academy, course, lesson: lessonSlug } = await params
  const { error } = await searchParams
  const { payload, learner } = await learnerSession()
  const here = `/learn/${academy}/${course}/${lessonSlug}`
  if (!learner) redirect(`/login?next=${encodeURIComponent(here)}`)
  const view = await courseView(payload, learner, academy, course)
  const row = view?.lessons.find((l) => l.slug === lessonSlug)
  if (!view || !row) notFound()
  const coursePage = `/courses/${academy}/${course}`
  if (!view.enrolment) redirect(coursePage)
  // Read through the learner's own access: the body, video and files are there because they are enrolled.
  const lesson = (await payload.findByID({ collection: 'lessons', id: row.id, depth: 1, ...asVisitor(learner) })) as {
    title: string
    content?: Parameters<typeof RichText>[0]['data'] | null
    videoSource?: string | null
    videoUrl?: string | null
    videoFile?: Rel<FileDoc>
    attachments?: Array<Rel<FileDoc>> | null
    transcript?: Array<{ at?: string | null; text?: string | null }> | null
  }
  const nowS = Date.now() / 1000
  const link = async (f: FileDoc) => (f.status === 'ready' ? (await signFileLink(f.id, payload.secret, nowS)).path : undefined)
  const videoDoc = typeof lesson.videoFile === 'object' && lesson.videoFile ? lesson.videoFile : undefined
  const source = playerSource(lesson, videoDoc ? await link(videoDoc) : undefined)
  const materials: Material[] = await Promise.all(
    (lesson.attachments ?? [])
      .filter((a): a is FileDoc => typeof a === 'object' && a !== null)
      .map(async (f) => ({ id: f.id, title: f.title ?? 'File', ext: LESSON_FILE_TYPES[f.mimeType ?? ''] ?? 'FILE', size: f.size ?? undefined, href: await link(f) })),
  )
  const index = view.lessons.findIndex((l) => l.id === row.id)
  const done = view.completedLessons.has(row.id)
  const next = nextStep(view, academy, row)
  const pct = view.lessons.length ? Math.round((view.completedLessons.size / view.lessons.length) * 100) : 0

  const actions = done ? (
    <a className="btn" href={next}>
      Next
    </a>
  ) : (
    <form action={completeLessonAction}>
      <input type="hidden" name="lessonId" value={row.id} />
      <input type="hidden" name="back" value={here} />
      <input type="hidden" name="next" value={next} />
      <button className="btn" type="submit">
        Done, next lesson
      </button>
    </form>
  )

  return (
    <div data-page="course" className="course-page">
      <nav className="outline" aria-label="Course outline">
        <div className="outline-head">
          <a className="crumb" href={coursePage}>
            {view.academy.name}
          </a>
          <span className="outline-title">{view.course.title}</span>
          <span className="progress" aria-label={`${pct}% complete`}>
            <span className="bar">
              <span style={{ width: `${pct}%` }} />
            </span>
            {pct}%
          </span>
        </div>
        <span className="outline-group">Lessons</span>
        {view.lessons.map((l) => {
          const state = l.id === row.id ? 'now' : view.completedLessons.has(l.id) ? 'done' : 'todo'
          return (
            <a key={l.id} href={`/learn/${academy}/${course}/${l.slug}`} className={`step ${state}`} aria-current={l.id === row.id ? 'page' : undefined}>
              <span className="dot" aria-hidden="true" />
              <span className="name">{l.title}</span>
              <span className="meta">{l.minutes ? `${l.minutes}m` : ''}</span>
            </a>
          )
        })}
        {view.quizzes.length ? <span className="outline-group">Quizzes</span> : null}
        {view.quizzes.map((q) => (
          <a key={q.id} href={`/learn/${academy}/${course}/quiz/${q.slug}`} className={`step ${view.passedQuizzes.has(q.id) ? 'done' : 'todo'}`}>
            <span className="dot" aria-hidden="true" />
            <span className="name">{q.title}</span>
          </a>
        ))}
      </nav>
      <div className="stage">
        {error ? (
          <p className="notice warn" role="alert">
            {error}
          </p>
        ) : null}
        <LessonStage
          courseId={view.course.id}
          lessonId={row.id}
          title={lesson.title}
          kicker={`Lesson ${index + 1} of ${view.lessons.length}${done ? ' · ✓ done' : ''}`}
          source={source}
          seekable={canSeek(source)}
          transcript={transcriptLines(lesson)}
          materials={materials}
          body={lesson.content ? <RichText data={lesson.content} /> : <p className="muted">This lesson has no text yet.</p>}
          actions={actions}
        />
      </div>
    </div>
  )
}
