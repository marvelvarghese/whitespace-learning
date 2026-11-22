'use client'

import { useState } from 'react'

export type PersonRow = { id: string; href: string; name: string; email: string; role: string; kind: 'Learner' | 'Teacher' | 'Admin'; group: string; last: string; status: string }

const FILTERS = ['All', 'Learner', 'Teacher', 'Admin'] as const

export function DashboardPeople({ people }: { people: PersonRow[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All')
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const rows = people.filter((p) => (filter === 'All' || p.kind === filter) && (!needle || `${p.name} ${p.email}`.toLowerCase().includes(needle)))
  return (
    <section className="studio__people" aria-labelledby="people">
      <div className="studio__row">
        <h2 id="people">People</h2>
        <input className="ui-field studio__search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find by name or email" aria-label="Find a person" />
        <div role="radiogroup" aria-label="Filter by role" className="studio__seg">
          {FILTERS.map((f) => (
            <button key={f} type="button" role="radio" aria-checked={f === filter} className={f === filter ? 'on' : ''} onClick={() => setFilter(f)}>
              {f === 'All' ? 'All' : `${f}s`}
            </button>
          ))}
        </div>
      </div>
      <div className="studio__table">
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Role</th>
              <th scope="col">Group</th>
              <th scope="col">Last active</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="studio__empty">
                  {people.length === 0 ? 'No one here yet. Invite staff, or share the learner site so learners can sign up.' : 'Nobody matches.'}
                </td>
              </tr>
            ) : (
              rows.map((p) => (
                <tr key={`${p.kind}-${p.id}`}>
                  <th scope="row">
                    <a href={p.href}>{p.name}</a>
                    <div className="studio__muted">{p.email}</div>
                  </th>
                  <td>{p.role}</td>
                  <td>{p.group}</td>
                  <td className="studio__muted">{p.last}</td>
                  <td>
                    <span className={`studio__status ${p.status === 'Active' ? 'ok' : 'wait'}`}>
                      <span className="dot" aria-hidden="true" />
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
