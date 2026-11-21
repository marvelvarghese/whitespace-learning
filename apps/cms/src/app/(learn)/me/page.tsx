import { redirect } from 'next/navigation'

import { deskFor } from '../../../lms/desk'
import { NOTE_BG } from '../../../lms/notes-view'
import { learnerSession } from '../../../lms/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Your desk' }

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

// The desk (whitespacelearning-lms WS5, design Main.dc.html): what to do next,
// the courses to continue, what is new in their threads, and recent notes.
export default async function Desk() {
  const { payload, learner } = await learnerSession()
  if (!learner) redirect('/login?next=/me')
  const desk = await deskFor(payload, learner.id)
  const first = (learner.name ?? '').split(' ')[0]
  return (
    <div data-page="desk" className="desk">
      <h1 className="page-title">{first ? `Good to see you, ${first}.` : 'Your desk'}</h1>
      {desk.today ? (
        <section className="board" aria-label="Up next">
          <span className="kicker">On the board today · {desk.today.course.title}</span>
          <span className="board-title">{desk.today.progress.next?.title}</span>
          <span className="muted small">{desk.today.progress.pct}% through the course</span>
          <a className="btn" href={desk.today.progress.next?.href}>
            Continue
          </a>
        </section>
      ) : (
        <section className="board">
          <span className="board-title">Nothing on the board yet.</span>
          <a className="btn" href="/courses">
            Find a course
          </a>
        </section>
      )}
      <div className="desk-grid">
        <section aria-labelledby="cont">
          <h2 id="cont" className="desk-h">
            Continue your courses
          </h2>
          {desk.continuing.length === 0 ? <p className="muted">You have finished everything you enrolled in. <a href="/courses">Browse courses</a>.</p> : null}
          <ul className="course-cards slim">
            {desk.continuing.map((c) => (
              <li key={c.course.id} className="course-card">
                <span className="spine" aria-hidden="true" />
                <div className="course-body">
                  <span className="course-kicker">
                    <span>{c.course.academy}</span>
                    {c.progress.newThreads ? <span className="amber">{c.progress.newThreads} new in threads</span> : null}
                  </span>
                  <a className="course-title" href={c.progress.next?.href}>
                    {c.course.title}
                  </a>
                  <span className="progress">
                    <span className="bar">
                      <span style={{ width: `${c.progress.pct}%` }} />
                    </span>
                    {c.progress.pct}%
                  </span>
                  <span className="small">Next · {c.progress.next?.title}</span>
                </div>
              </li>
            ))}
          </ul>
          <h2 className="desk-h">New in your course threads</h2>
          {desk.threads.length === 0 ? <p className="muted">No threads yet. Ask the class from any lesson.</p> : null}
          <ul className="thread-list">
            {desk.threads.map((t) => (
              <li key={t.id} className="thread">
                <div className="thread-main">
                  <span className="thread-meta">
                    <span className={`status ${t.status}`}>
                      <span className="dot" aria-hidden="true" />
                      {t.status === 'closed' ? 'Closed' : t.replies === 0 ? 'Open · needs an answer' : 'Open'}
                    </span>
                    <span className="time chip">
                      {t.course}
                      {typeof t.at === 'number' ? ` · ▶ ${fmt(t.at)}` : ''}
                    </span>
                  </span>
                  <a className="thread-title" href={t.href}>
                    {t.title}
                  </a>
                  <span className="thread-by">
                    {t.replies} {t.replies === 1 ? 'reply' : 'replies'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <aside aria-labelledby="nts" className="desk-notes">
          <h2 id="nts" className="desk-h">
            Your notes
          </h2>
          {desk.notes.length === 0 ? <p className="muted small">Notes you take on lessons show up here.</p> : null}
          {desk.notes.map((n) => (
            <div key={n.id} className="sticky" style={{ background: NOTE_BG[n.colour ?? 'yellow'] ?? NOTE_BG.yellow }}>
              <span className="sticky-text">{n.text}</span>
              {n.course ? <span className="sticky-from">{n.course}</span> : null}
            </div>
          ))}
          <a className="all-notes" href="/notes">
            All my notes →
          </a>
        </aside>
      </div>
    </div>
  )
}
