'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import { useCallback, useEffect, useState } from 'react'

// The course's Content tab (WS-13, design Builder artboard): every lesson and
// quiz of the course in one list, in order, with the video source of each —
// reorder with the arrows, add a lesson by typing its title, open one to edit.
// It writes through the same REST API and access rules as the studio forms.

type Lesson = { id: string | number; title: string; order: number; minutes?: number | null; videoSource?: string | null; _status?: string }
type Quiz = { id: string | number; title: string; questions?: unknown[] }

const SOURCE: Record<string, string> = { upload: 'Upload', youtube: 'YouTube', vimeo: 'Vimeo', gdrive: 'Google Drive', link: 'Link', none: 'No video' }

async function api<T>(url: string, init?: { method: string; json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: init?.method ?? 'GET',
    credentials: 'include',
    headers: init?.json ? { 'content-type': 'application/json' } : undefined,
    body: init?.json ? JSON.stringify(init.json) : undefined,
  })
  const body = (await res.json().catch(() => ({}))) as T & { errors?: Array<{ message?: string }> }
  if (!res.ok) throw new Error(body.errors?.[0]?.message ?? 'Could not save. Try again.')
  return body
}

export function CourseLessons() {
  const { id } = useDocumentInfo()
  const [lessons, setLessons] = useState<Lesson[] | undefined>()
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | undefined>()

  const load = useCallback(async () => {
    if (!id) return
    const q = `where[course][equals]=${encodeURIComponent(String(id))}&limit=500&depth=0`
    try {
      const [l, z] = await Promise.all([api<{ docs: Lesson[] }>(`/api/lessons?${q}&sort=order&draft=true`), api<{ docs: Quiz[] }>(`/api/quizzes?${q}&sort=title`)])
      setLessons(l.docs)
      setQuizzes(z.docs)
    } catch (e) {
      setError((e as Error).message)
      setLessons([])
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError(undefined)
    try {
      await fn()
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // Swap two neighbours, then renumber 1..n so gaps and duplicates heal.
  const move = (index: number, by: -1 | 1) =>
    run(async () => {
      const list = [...(lessons ?? [])]
      const other = index + by
      if (other < 0 || other >= list.length) return
      ;[list[index], list[other]] = [list[other]!, list[index]!]
      await Promise.all(list.map((l, i) => (l.order === i + 1 ? null : api(`/api/lessons/${l.id}`, { method: 'PATCH', json: { order: i + 1 } }))))
    })

  const add = () =>
    run(async () => {
      const name = title.trim()
      if (!name) return
      await api('/api/lessons', { method: 'POST', json: { course: id, title: name, order: (lessons?.length ?? 0) + 1 } })
      setTitle('')
    })

  if (!id) {
    return (
      <div className="studio-lessons">
        <p className="studio-lessons__empty">Save the course first (give it a title and press Save). Then add its lessons here.</p>
      </div>
    )
  }

  return (
    <div className="studio-lessons">
      <div className="studio-lessons__head">
        <h3>Lessons</h3>
        <span className="studio__muted">{lessons ? `${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'} · learners see them in this order` : 'Loading…'}</span>
      </div>
      {error ? (
        <p className="studio-lessons__err" role="alert">
          {error}
        </p>
      ) : null}
      <ol className="studio-lessons__list">
        {lessons?.length === 0 ? <li className="studio-lessons__empty">No lessons yet. Type a title below to add the first one.</li> : null}
        {lessons?.map((l, i) => (
          <li key={l.id}>
            <span className="studio-lessons__n">{i + 1}</span>
            <span className="studio-lessons__kind">Lesson</span>
            <a className="studio-lessons__title" href={`/admin/collections/lessons/${l.id}`}>
              {l.title}
            </a>
            <span className="studio__muted">
              {SOURCE[l.videoSource ?? 'none'] ?? 'Video'}
              {l.minutes ? ` · ${l.minutes} min` : ''}
            </span>
            <span className="studio-lessons__move">
              <button type="button" aria-label={`Move ${l.title} up`} disabled={busy || i === 0} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button type="button" aria-label={`Move ${l.title} down`} disabled={busy || i === lessons.length - 1} onClick={() => move(i, 1)}>
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
      {/* not a <form>: this sits inside the course's own form */}
      <div className="studio-lessons__add">
        <input
          className="ui-field"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void add()
            }
          }}
          placeholder="New lesson title, e.g. 1.1 Welcome" aria-label="New lesson title" maxLength={200} />
        <button type="button" className="ui-btn sm" disabled={busy || !title.trim()} onClick={() => void add()}>
          + Add lesson
        </button>
      </div>
      <p className="studio__muted studio-lessons__tip">After adding, open the lesson to choose its video (upload, YouTube, Vimeo, Drive or a link) and attach files.</p>

      <div className="studio-lessons__head">
        <h3>Quizzes</h3>
        <a href="/admin/collections/quizzes/create" className="ui-btn secondary sm">
          + New quiz
        </a>
      </div>
      <ul className="studio-lessons__list">
        {quizzes.length === 0 ? <li className="studio-lessons__empty">No quizzes on this course.</li> : null}
        {quizzes.map((z) => (
          <li key={z.id}>
            <span className="studio-lessons__kind quiz">Quiz</span>
            <a className="studio-lessons__title" href={`/admin/collections/quizzes/${z.id}`}>
              {z.title}
            </a>
            <span className="studio__muted">{z.questions?.length ?? 0} questions</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
