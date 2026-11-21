import { publishedCourses } from '../../../lms/catalogue'
import { catalogueRows, progressFor, type CatalogueCourse } from '../../../lms/desk'
import { learnerSession } from '../../../lms/session'
import { enrolAction } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Courses' }

type Search = { show?: string; academy?: string; q?: string }
const LEVELS: Record<string, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }

// The Courses page (whitespacelearning-lms WS5, design Courses.dc.html): every
// published course, enrolled ones first with progress and Continue; the rest
// with Enrol. Locked, invite-only and paid courses come with the AP epic.
export default async function CoursesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const { payload, learner } = await learnerSession()
  const courses = (await publishedCourses(payload, learner)) as unknown as CatalogueCourse[]
  const { byCourse } = learner ? await progressFor(payload, learner.id) : { byCourse: new Map() }
  const show = sp.show === 'enrolled' || sp.show === 'not' ? sp.show : 'all'
  const rows = catalogueRows(courses, byCourse, { show, academy: sp.academy, q: sp.q })
  const academies = [...new Map(courses.map((c) => [c.academy.id, c.academy])).values()]
  const enrolledCount = courses.filter((c) => byCourse.has(c.id)).length
  const link = (patch: Search) => {
    const q = new URLSearchParams({ ...(sp.show ? { show: sp.show } : {}), ...(sp.academy ? { academy: sp.academy } : {}), ...(sp.q ? { q: sp.q } : {}), ...patch } as Record<string, string>)
    for (const [k, v] of [...q.entries()]) if (!v || v === 'all') q.delete(k)
    return `/courses${q.size ? `?${q}` : ''}`
  }
  return (
    <div data-page="courses" className="courses-page">
      <div className="courses-head">
        <div>
          <h1 className="page-title">Courses</h1>
          <p className="muted">Every course in your academies. Enrol to see its lessons, threads and classmates.</p>
        </div>
        <form action="/courses" className="ask courses-search">
          {sp.show ? <input type="hidden" name="show" value={sp.show} /> : null}
          {sp.academy ? <input type="hidden" name="academy" value={sp.academy} /> : null}
          <label className="ask-input">
            <span className="sr">Search courses</span>
            <input type="search" name="q" defaultValue={sp.q ?? ''} placeholder="Search courses" />
          </label>
        </form>
      </div>
      <div className="thread-filters">
        <nav className="pills" aria-label="Show">
          {(
            [
              ['all', `All · ${courses.length}`],
              ['enrolled', `Enrolled · ${enrolledCount}`],
              ['not', `Not enrolled · ${courses.length - enrolledCount}`],
            ] as const
          ).map(([k, label]) => (
            <a key={k} href={link({ show: k })} className={show === k ? 'pill on' : 'pill'} aria-current={show === k ? 'page' : undefined}>
              {label}
            </a>
          ))}
        </nav>
        {academies.length > 1 ? (
          <nav className="pills" aria-label="Academy">
            <a href={link({ academy: '' })} className={!sp.academy ? 'pill on' : 'pill'}>
              All academies
            </a>
            {academies.map((a) => (
              <a key={a.id} href={link({ academy: a.id })} className={sp.academy === a.id ? 'pill on' : 'pill'}>
                {a.name}
              </a>
            ))}
          </nav>
        ) : null}
      </div>
      {rows.length === 0 ? <p className="muted">No courses match.</p> : null}
      <ul className="course-cards">
        {rows.map((c) => (
          <li key={c.id} className="course-card">
            <span className="spine" aria-hidden="true" />
            <div className="course-body">
              <span className="course-kicker">
                <span>
                  {c.academy.name}
                  {c.level ? ` · ${LEVELS[c.level] ?? c.level}` : ''}
                </span>
                {c.enrolled ? <span className="amber">{c.progress?.newThreads ? `${c.progress.newThreads} new in threads` : c.progress?.status === 'completed' ? '✓ Completed' : 'Enrolled'}</span> : null}
              </span>
              <a className="course-title" href={`/courses/${c.academy.slug}/${c.slug}`}>
                {c.title}
              </a>
              {c.summary ? <span className="muted small">{c.summary}</span> : null}
              {c.enrolled && c.progress ? (
                <>
                  <span className="progress">
                    <span className="bar">
                      <span style={{ width: `${c.progress.pct}%` }} />
                    </span>
                    {c.progress.pct}%
                  </span>
                  {c.progress.next ? <span className="small">Next · {c.progress.next.title}</span> : null}
                </>
              ) : null}
              <span className="course-foot">
                {c.enrolled ? (
                  <a className="btn" href={c.progress?.next?.href ?? `/courses/${c.academy.slug}/${c.slug}`}>
                    {c.progress?.pct ? 'Continue' : 'Start'}
                  </a>
                ) : learner ? (
                  <form action={enrolAction}>
                    <input type="hidden" name="courseId" value={c.id} />
                    <input type="hidden" name="back" value="/courses" />
                    <input type="hidden" name="next" value={`/courses/${c.academy.slug}/${c.slug}`} />
                    <button className="btn secondary" type="submit">
                      Enrol
                    </button>
                  </form>
                ) : (
                  <a className="btn secondary" href={`/login?next=${encodeURIComponent(`/courses/${c.academy.slug}/${c.slug}`)}`}>
                    Sign in to enrol
                  </a>
                )}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
