import type { AdminViewServerProps, Payload, Where } from 'payload'

import { staffRoleOf } from '@/lib/access'

import { DashboardPeople, type PersonRow } from './DashboardPeople'
import { DashboardRequests, type RequestRow } from './DashboardRequests'

// The studio's home (whitespacelearning-lms WS-12, design Admin artboard):
// what an admin or teacher needs on arrival — the academy at a glance, the
// next steps if it is new, people, and access requests to decide — instead of
// Payload's grid of every collection.

const WEEK = 7 * 24 * 3600 * 1000
const ROLE_LABEL: Record<string, string> = { admin: 'Admin', editor: 'Editor', instructor: 'Teacher', ta: 'TA' }

async function count(payload: Payload, user: unknown, collection: string, where?: Where): Promise<number> {
  try {
    const r = await payload.count({ collection: collection as never, where: where as never, user: user as never, overrideAccess: false })
    return r.totalDocs
  } catch {
    return 0
  }
}

function ago(iso?: string | null): string {
  if (!iso) return '—'
  const ms = Date.now() - Date.parse(iso)
  const m = Math.round(ms / 60000)
  if (m < 2) return 'Just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  return d === 1 ? 'Yesterday' : `${d} days ago`
}

export async function StudioDashboard(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  const { payload, user } = req
  const role = staffRoleOf(user)
  const isAdmin = role === 'admin'
  const since = new Date(Date.now() - WEEK).toISOString()

  const [tenants, learners, newLearners, teachers, published, drafts, lessons, threadsWeek, openThreads, enrolments, completed, staffDocs, learnerDocs, requestDocs] = await Promise.all([
    payload.find({ collection: 'tenants', limit: 1, depth: 0, user, overrideAccess: false }).catch((): undefined => undefined),
    count(payload, user, 'learners'),
    count(payload, user, 'learners', { createdAt: { greater_than: since } }),
    count(payload, user, 'users', { role: { in: ['instructor', 'ta'] } }),
    count(payload, user, 'courses', { _status: { equals: 'published' } }),
    count(payload, user, 'courses', { _status: { not_equals: 'published' } }),
    count(payload, user, 'lessons'),
    count(payload, user, 'threads', { createdAt: { greater_than: since } }),
    count(payload, user, 'threads', { and: [{ status: { equals: 'open' } }, { replyCount: { equals: 0 } }] }),
    count(payload, user, 'enrolments'),
    count(payload, user, 'enrolments', { status: { equals: 'completed' } }),
    payload.find({ collection: 'users', limit: 50, depth: 0, sort: '-updatedAt', user, overrideAccess: false }).catch((): undefined => undefined),
    payload.find({ collection: 'learners', limit: 50, depth: 0, sort: '-updatedAt', user, overrideAccess: false }).catch((): undefined => undefined),
    payload.find({ collection: 'access-requests', where: { status: { equals: 'pending' } }, limit: 20, depth: 1, sort: '-createdAt', user, overrideAccess: false }).catch((): undefined => undefined),
  ])

  const academy = tenants?.docs[0] as { id?: string; name?: string } | undefined
  const stats = [
    { label: 'Learners', value: learners, note: newLearners ? `+${newLearners} this week` : 'none new this week', href: '/admin/collections/learners' },
    { label: 'Teachers & TAs', value: teachers, note: 'on staff', href: '/admin/collections/users' },
    { label: 'Published courses', value: published, note: drafts ? `${drafts} in draft` : 'no drafts', href: '/admin/collections/courses' },
    { label: 'Lessons', value: lessons, note: 'across all courses', href: '/admin/collections/lessons' },
    { label: 'Threads this week', value: threadsWeek, note: openThreads ? `${openThreads} need an answer` : 'all answered', href: '/admin/collections/threads' },
    { label: 'Completion', value: enrolments ? `${Math.round((completed / enrolments) * 100)}%` : '—', note: `${enrolments} enrolments`, href: '/admin/collections/enrolments' },
  ]

  type Doc = Record<string, unknown>
  const people: PersonRow[] = [
    ...((staffDocs?.docs ?? []) as unknown as Doc[]).map((d) => ({
      id: String(d.id),
      href: `/admin/collections/users/${d.id}`,
      name: String(d.name || d.email || 'Staff member'),
      email: String(d.email ?? ''),
      role: d.role ? (ROLE_LABEL[String(d.role)] ?? String(d.role)) : 'Waiting for a role',
      kind: (d.role === 'admin' ? 'Admin' : 'Teacher') as PersonRow['kind'],
      group: '—',
      last: ago(d.updatedAt as string),
      status: d.role ? 'Active' : 'Pending',
    })),
    ...((learnerDocs?.docs ?? []) as unknown as Doc[]).map((d) => ({
      id: String(d.id),
      href: `/admin/collections/learners/${d.id}`,
      name: String(d.name || d.email || 'Learner'),
      email: String(d.email ?? ''),
      role: 'Learner',
      kind: 'Learner' as const,
      group: String(d.cohort || '—'),
      last: ago(d.updatedAt as string),
      status: 'Active',
    })),
  ]

  const requests: RequestRow[] = ((requestDocs?.docs ?? []) as unknown as Doc[]).map((d) => {
    const course = d.course as { title?: string } | string | undefined
    return { id: String(d.id), who: String(d.learnerName || 'A learner'), what: typeof course === 'object' && course ? (course.title ?? 'a course') : 'a course', message: d.message ? String(d.message) : undefined }
  })

  const steps = [
    { done: Boolean(academy), label: 'Name your academy', hint: 'Its name, logo and colour show to learners.', href: academy?.id ? `/admin/collections/tenants/${academy.id}` : '/admin/collections/tenants/create', admin: true },
    { done: published + drafts > 0, label: 'Create your first course', hint: 'A title and a summary is enough to start.', href: '/admin/collections/courses/create' },
    { done: lessons > 0, label: 'Add a lesson', hint: 'Upload a video or paste a YouTube, Vimeo or Drive link.', href: '/admin/collections/lessons/create' },
    { done: published > 0, label: 'Publish a course', hint: 'Learners only see published courses.', href: '/admin/collections/courses' },
    { done: teachers > 0, label: 'Invite a teacher', hint: 'Add their email with the Teacher role; it links when they sign in.', href: '/admin/collections/users/create', admin: true },
  ].filter((s) => isAdmin || !s.admin)
  const left = steps.filter((s) => !s.done).length

  return (
    <div className="studio">
      <header className="studio__bar">
        <span className="studio__crumb">Dashboard</span>
        <div className="studio__actions">
          {isAdmin ? (
            <a className="ui-btn secondary sm" href="/admin/collections/users/create">
              Invite staff
            </a>
          ) : null}
          <a className="ui-btn sm" href="/admin/collections/courses/create">
            New course
          </a>
        </div>
      </header>
      <main className="studio__main">
        <div>
          <h1 className="studio__title">{academy?.name ?? 'Your academy'}</h1>
          <p className="studio__sub">{greeting(user as { name?: string } | null)}</p>
        </div>

        <dl className="studio__stats">
          {stats.map((s) => (
            <a key={s.label} className="studio__stat" href={s.href}>
              <dt>{s.label}</dt>
              <dd className="studio__stat-value">{s.value}</dd>
              <dd className="studio__stat-note">{s.note}</dd>
            </a>
          ))}
        </dl>

        {left > 0 ? (
          <section className="studio__card studio__steps" aria-labelledby="steps">
            <h2 id="steps">
              Get started <span className="studio__muted">· {steps.length - left} of {steps.length} done</span>
            </h2>
            <ol>
              {steps.map((s) => (
                <li key={s.label} className={s.done ? 'done' : ''}>
                  <span className="studio__check" aria-hidden="true">
                    {s.done ? '✓' : ''}
                  </span>
                  <span className="studio__step-text">
                    {s.done ? (
                      <span>{s.label}</span>
                    ) : (
                      <a href={s.href}>{s.label}</a>
                    )}
                    <span className="studio__muted">{s.hint}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <div className="studio__cols">
          <DashboardPeople people={people} />
          <aside className="studio__side">
            <DashboardRequests requests={requests} />
            <section className="studio__card" aria-labelledby="quick">
              <h2 id="quick">Quick links</h2>
              <nav className="studio__links">
                <a href="/admin/collections/courses">Courses and lessons</a>
                <a href="/admin/collections/access-grants">People with access</a>
                <a href="/admin/collections/threads">Threads that need an answer</a>
                {isAdmin ? <a href={academy?.id ? `/admin/collections/tenants/${academy.id}` : '/admin/collections/tenants'}>Branding: name, logo, colour</a> : null}
                {isAdmin ? <a href="/admin/collections/users">Staff and roles</a> : null}
                <a href="/" target="_blank" rel="noreferrer">
                  Open the learner site ↗
                </a>
              </nav>
            </section>
          </aside>
        </div>
      </main>
    </div>
  )
}

function greeting(user: { name?: string } | null): string {
  const h = new Date().getUTCHours() + 5.5
  const part = h % 24 < 12 ? 'Good morning' : h % 24 < 17 ? 'Good afternoon' : 'Good evening'
  const first = user?.name?.split(' ')[0]
  return first ? `${part}, ${first}.` : `${part}.`
}
