'use client'

import { useState } from 'react'

export type RequestRow = { id: string; who: string; what: string; message?: string | undefined }

// Approve or decline right on the dashboard. Approving runs the same hook as
// the studio's form: it creates the grant and the enrolment.
export function DashboardRequests({ requests }: { requests: RequestRow[] }) {
  const [done, setDone] = useState<Record<string, 'approved' | 'declined' | 'error'>>({})
  const pending = requests.filter((r) => !done[r.id] || done[r.id] === 'error').length

  const decide = async (id: string, status: 'approved' | 'declined') => {
    const res = await fetch(`/api/access-requests/${id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status }),
    }).catch((): undefined => undefined)
    setDone((d) => ({ ...d, [id]: res?.ok ? status : 'error' }))
  }

  return (
    <section className="studio__card" aria-labelledby="reqs">
      <h2 id="reqs">
        Access requests <span className="studio__muted">· {pending}</span>
      </h2>
      {requests.length === 0 ? <p className="studio__muted studio__pad">Nobody is waiting. Requests to join invite-only courses show up here.</p> : null}
      {requests.map((r) => {
        const state = done[r.id]
        return (
          <div key={r.id} className="studio__req">
            <span className="studio__req-who">
              <strong>{r.who}</strong>
              <span className="studio__muted">{r.what}</span>
              {r.message ? <span className="studio__quote">“{r.message}”</span> : null}
            </span>
            {state === 'approved' ? (
              <span className="studio__ok">✓ Approved and enrolled</span>
            ) : state === 'declined' ? (
              <span className="studio__muted">Declined</span>
            ) : (
              <span className="studio__req-actions">
                {state === 'error' ? <span className="studio__err">Could not save. Try again.</span> : null}
                <button type="button" className="ui-btn secondary sm" onClick={() => decide(r.id, 'declined')}>
                  Decline
                </button>
                <button type="button" className="ui-btn sm" onClick={() => decide(r.id, 'approved')}>
                  Approve
                </button>
              </span>
            )}
          </div>
        )
      })}
    </section>
  )
}
