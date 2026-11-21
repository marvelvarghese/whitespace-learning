import { redirect } from 'next/navigation'

import { learnerSession } from '../../lms/session'

export const dynamic = 'force-dynamic'

// The landing page (whitespacelearning-lms WS6, design Landing.dc.html).
// Signed-in learners go straight to their desk.
export default async function Landing() {
  const { learner } = await learnerSession()
  if (learner) redirect('/me')
  const rows = [
    ['The desk', 'Your learning home', 'Today’s lesson, your sticky notes and the courses you’re taking, on one calm page.'],
    ['Course threads', 'Questions pinned in place', 'Ask at a second in a video. Only the course’s learners and teachers see the thread.'],
    ['Sticky notes', 'Notes where you need them', 'Jot a private note at any moment in a lesson, and find it again on your desk.'],
    ['The studio', 'For teachers and admins', 'Upload video or paste a YouTube or Drive link, arrange lessons, verify answers.'],
  ]
  return (
    <div data-page="landing" className="landing">
      <section className="hero">
        <div className="hero-copy">
          <span className="kicker">A classroom that never closes</span>
          <h1>
            Learning needs
            <br />
            <em>white space.</em>
          </h1>
          <p className="lede">Watch the lesson. Pin a question to the exact second you got stuck. Classmates and teachers answer in the course’s threads. Keep your own sticky notes beside every lesson.</p>
          <div className="hero-actions">
            <a className="btn big" href="/register">
              Start learning
            </a>
            <a className="btn secondary big" href="/courses">
              Browse courses
            </a>
          </div>
        </div>
        <div className="hero-board" role="img" aria-label="A whiteboard with a lesson, two notebook threads and a sticky note">
          <span className="chalk">Diagonalisation</span>
          <span className="chalk teal">A = P D P⁻¹</span>
          <span className="mini-thread one">
            <span className="time">▶ 6:12 · thread</span>Why must P be invertible?<span className="ok">✓ answered · 12 replies</span>
          </span>
          <span className="mini-thread two">
            <span className="time">▶ 15:40 · thread</span>Used in PageRank?
          </span>
          <span className="sticky mini">My note: arrows that only stretch!</span>
        </div>
      </section>
      <section aria-labelledby="how" className="how">
        <h2 id="how">Everything a classroom has, nothing it doesn’t.</h2>
        <div className="how-grid">
          {rows.map(([k, t, b]) => (
            <div key={k}>
              <span className="kicker">{k}</span>
              <span className="how-t">{t}</span>
              <span className="muted">{b}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
