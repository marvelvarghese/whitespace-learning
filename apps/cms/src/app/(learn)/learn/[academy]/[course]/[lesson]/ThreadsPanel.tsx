'use client'

import { learnerFetch } from '@/lib/learner-fetch'
import { useCallback, useEffect, useState } from 'react'

import { useConfirm } from '../../../../../../components/ui/Dialog'
import type { ThreadView } from '../../../../../../lms/threads'

// The Threads tab (whitespacelearning-lms WS3): ask the class about the moment
// you are on, read this lesson's or the whole course's threads, and reply,
// vote, close, verify or hide where the rules allow. Notebook-style cards.

type Props = { courseId: string; lessonId: string; now: number; seekable: boolean; onSeek: (s: number) => void; onMarkers: (ats: Array<{ at: number; title: string }>) => void }

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

async function api<T>(url: string, init?: { method?: string; json?: unknown }): Promise<T> {
  const res = await learnerFetch(url, {
    method: init?.method ?? 'GET',
    credentials: 'include',
    headers: init?.json ? { 'content-type': 'application/json' } : undefined,
    body: init?.json ? JSON.stringify(init.json) : undefined,
  })
  const body = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new Error(body.error ?? 'Something went wrong. Try again.')
  return body
}

export function ThreadsPanel({ courseId, lessonId, now, seekable, onSeek, onMarkers }: Props) {
  const [scope, setScope] = useState<'lesson' | 'course'>('lesson')
  const [status, setStatus] = useState<'open' | 'closed' | 'all'>('open')
  const [threads, setThreads] = useState<ThreadView[] | undefined>()
  const [openId, setOpenId] = useState<string | undefined>()
  const [question, setQuestion] = useState('')
  const [quote, setQuote] = useState(true)
  const [reply, setReply] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)
  const confirm = useConfirm()

  const load = useCallback(async () => {
    const q = new URLSearchParams()
    if (scope === 'lesson') q.set('lesson', lessonId)
    if (status !== 'all') q.set('status', status)
    try {
      const { threads: list } = await api<{ threads: ThreadView[] }>(`/api/lms/courses/${courseId}/threads?${q}`)
      setThreads(list)
    } catch (e) {
      setError((e as Error).message)
      setThreads([])
    }
  }, [courseId, lessonId, scope, status])

  useEffect(() => {
    void load()
  }, [load, version])

  // Markers on the timeline: every thread on this lesson that has a time.
  useEffect(() => {
    void api<{ threads: ThreadView[] }>(`/api/lms/courses/${courseId}/threads?lesson=${lessonId}`)
      .then(({ threads: list }) => onMarkers(list.filter((t) => typeof t.at === 'number').map((t) => ({ at: t.at!, title: t.title }))))
      .catch(() => onMarkers([]))
  }, [courseId, lessonId, onMarkers, version])

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError(undefined)
    try {
      await fn()
      setVersion((v) => v + 1)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const ask = () =>
    act(async () => {
      await api('/api/lms/threads', { method: 'POST', json: { courseId, lessonId, at: quote && seekable ? Math.floor(now) : undefined, title: question } })
      setQuestion('')
      setScope('lesson')
      setStatus('open')
    })

  const pills = <K extends string>(list: Array<[K, string]>, value: K, set: (k: K) => void, label: string) => (
    <div role="radiogroup" aria-label={label} className="pills">
      {list.map(([k, l]) => (
        <button key={k} type="button" role="radio" aria-checked={value === k} className={value === k ? 'pill on' : 'pill'} onClick={() => set(k)}>
          {l}
        </button>
      ))}
    </div>
  )

  return (
    <div className="threads">
      <form
        className="ask"
        onSubmit={(e) => {
          e.preventDefault()
          void ask()
        }}
      >
        {seekable ? (
          <button type="button" className={quote ? 'quote on' : 'quote'} aria-pressed={quote} onClick={() => setQuote(!quote)} title="Pin your question to this moment in the video">
            {quote ? `Quoting ▶ ${fmt(now)}` : 'Not pinned to a time'}
          </button>
        ) : null}
        <label className="ask-input">
          <span className="sr">Ask the class</span>
          <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask the class about this moment…" maxLength={200} />
        </label>
        <button className="btn" type="submit" disabled={busy || !question.trim()}>
          Ask the class
        </button>
      </form>
      <div className="thread-filters">
        {pills([['lesson', 'This lesson'], ['course', 'Whole course']], scope, setScope, 'Which threads')}
        {pills([['open', 'Open'], ['closed', 'Closed'], ['all', 'All']], status, setStatus, 'Status')}
      </div>
      {error ? (
        <p className="notice warn" role="alert">
          {error}
        </p>
      ) : null}
      {threads === undefined ? <p className="muted">Loading threads…</p> : null}
      {threads?.length === 0 ? <p className="muted">{status === 'open' ? 'No open questions. Be the first to ask.' : 'Nothing here yet.'}</p> : null}
      <ul className="thread-list">
        {threads?.map((t) => {
          const open = openId === t.id
          const closed = t.status === 'closed'
          return (
            <li key={t.id} className={open ? 'thread on' : 'thread'}>
              <div className="thread-row">
                <div className="thread-main">
                  <span className="thread-meta">
                    <span className={`status ${t.status}`}>
                      <span className="dot" aria-hidden="true" />
                      {t.status === 'hidden' ? 'Hidden' : closed ? 'Closed' : t.replies === 0 ? 'Open · needs an answer' : 'Open'}
                    </span>
                    {typeof t.at === 'number' ? (
                      seekable ? (
                        <button type="button" className="time chip" onClick={() => onSeek(t.at!)} aria-label={`Play from ${fmt(t.at)}`}>
                          ▶ {fmt(t.at)}
                        </button>
                      ) : (
                        <span className="time chip">{fmt(t.at)}</span>
                      )
                    ) : null}
                  </span>
                  <button type="button" className="thread-title" aria-expanded={open} onClick={() => setOpenId(open ? undefined : t.id)}>
                    {t.title}
                  </button>
                  <span className="thread-by">
                    {t.author}
                    {t.authorIsStaff ? ' · staff' : ''} · {t.replies} {t.replies === 1 ? 'reply' : 'replies'}
                  </span>
                </div>
                <button type="button" className={t.voted ? 'vote on' : 'vote'} aria-pressed={t.voted} aria-label="Mark helpful" onClick={() => act(() => api('/api/lms/votes', { method: 'POST', json: { threadId: t.id } }))}>
                  <span aria-hidden="true">▲</span>
                  {t.score}
                </button>
              </div>
              {open ? (
                <div className="thread-open">
                  {t.answers.map((a) => (
                    <div key={a.id} className={a.verified ? 'answer verified' : 'answer'}>
                      {a.verified ? <span className="verified-tag">✓ Verified by your teacher</span> : null}
                      <p>{a.body}</p>
                      <span className="thread-by">
                        {a.author}
                        {a.authorIsStaff ? ' · staff' : ''}
                        <button type="button" className={a.voted ? 'linkvote on' : 'linkvote'} aria-pressed={a.voted} aria-label="Mark this reply helpful" onClick={() => act(() => api('/api/lms/votes', { method: 'POST', json: { replyId: a.id } }))}>
                          ▲ {a.score}
                        </button>
                        {t.canVerify ? (
                          <button type="button" className="linkish" onClick={() => act(() => api(`/api/lms/replies/${a.id}/verify`, { method: 'POST', json: { verified: !a.verified } }))}>
                            {a.verified ? 'Unverify' : 'Verify answer'}
                          </button>
                        ) : null}
                        {t.canModerate ? (
                          <button type="button" className="linkish" onClick={async () => {
                            if (await confirm({ title: 'Hide this reply?', description: 'Learners will no longer see it. Teachers and TAs still can, and can show it again from the studio.', confirm: 'Hide reply', danger: true })) void act(() => api(`/api/lms/replies/${a.id}/hide`, { method: 'POST', json: { hidden: true } }))
                          }}>
                            Hide
                          </button>
                        ) : null}
                      </span>
                    </div>
                  ))}
                  <form
                    className="reply"
                    onSubmit={(e) => {
                      e.preventDefault()
                      void act(async () => {
                        await api(`/api/lms/threads/${t.id}/replies`, { method: 'POST', json: { body: reply } })
                        setReply('')
                      })
                    }}
                  >
                    <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply…" aria-label="Reply" maxLength={4000} />
                    <button className="btn secondary" type="submit" disabled={busy || !reply.trim()}>
                      Reply
                    </button>
                    {t.canClose ? (
                      <button className={closed ? 'btn secondary' : 'btn'} type="button" onClick={() => act(() => api(`/api/lms/threads/${t.id}/status`, { method: 'POST', json: { status: closed ? 'open' : 'closed' } }))}>
                        {closed ? 'Reopen' : 'Close thread'}
                      </button>
                    ) : null}
                    <button
                      className="btn secondary"
                      type="button"
                      onClick={() =>
                        act(async () => {
                          const res = await learnerFetch('/api/notes', {
                            method: 'POST',
                            credentials: 'include',
                            headers: { 'content-type': 'application/json' },
                            body: JSON.stringify({ course: courseId, lesson: t.lesson ?? lessonId, thread: t.id, source: 'thread', text: t.title, quote: t.title.slice(0, 300), colour: 'sky' }),
                          })
                          if (!res.ok) throw new Error('Could not save it to your notes.')
                          window.dispatchEvent(new Event('ws:notes'))
                        })
                      }
                    >
                      Save to my notes
                    </button>
                    {t.canModerate && t.status !== 'hidden' ? (
                      <button className="btn secondary" type="button" onClick={async () => {
                        if (await confirm({ title: 'Hide this thread?', description: `“${t.title}” and its replies will be hidden from learners. You can show it again from the studio.`, confirm: 'Hide thread', danger: true })) void act(() => api(`/api/lms/threads/${t.id}/status`, { method: 'POST', json: { status: 'hidden' } }))
                      }}>
                        Hide
                      </button>
                    ) : null}
                  </form>
                  <span className="thread-hint">
                    {t.mine ? 'You asked this. Close it when you have your answer.' : closed ? `Closed${t.closedBy ? ` by ${t.closedBy}` : ''}.` : 'Only the student who asked, or a teacher, can close it.'}
                  </span>
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
