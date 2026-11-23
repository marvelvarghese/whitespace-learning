'use client'

import { learnerFetch } from '@/lib/learner-fetch'
import { useCallback, useEffect, useState } from 'react'

import { NOTE_BG } from '../../../../../../lms/notes-view'

// "My notes" in the course page's right column (whitespacelearning-lms WS4):
// private sticky notes for this course. "+ Note at 6:12" quotes the moment the
// video is on; a note's ▶ time jumps back there. Notes saved from a thread
// arrive here too (the `ws:notes` event).

type Note = { id: string; text: string; colour?: string; source?: string; at?: number | null; quote?: string | null; lesson?: string | { id: string } | null }
type Props = { courseId: string; lessonId: string; now: number; seekable: boolean; onSeek: (s: number) => void; docked: boolean }

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const tilt = (id: string) => `${((id.charCodeAt(0) + id.charCodeAt(id.length - 1)) % 5) * 0.6 - 1.2}deg`
const lessonOf = (n: Note) => (typeof n.lesson === 'string' ? n.lesson : n.lesson?.id)

export function NotesRail({ courseId, lessonId, now, seekable, onSeek, docked }: Props) {
  const [notes, setNotes] = useState<Note[]>([])
  const [draft, setDraft] = useState<string | undefined>()
  const [at, setAt] = useState(0)
  const [error, setError] = useState<string | undefined>()

  const load = useCallback(async () => {
    const q = new URLSearchParams({ 'where[course][equals]': courseId, sort: '-updatedAt', depth: '0', limit: '100' })
    const res = await learnerFetch(`/api/notes?${q}`, { credentials: 'include' })
    if (res.ok) setNotes(((await res.json()) as { docs: Note[] }).docs)
  }, [courseId])

  useEffect(() => {
    void load()
    const on = (): void => {
      void load()
    }
    window.addEventListener('ws:notes', on)
    return () => window.removeEventListener('ws:notes', on)
  }, [load])

  const save = async (): Promise<void> => {
    const text = draft?.trim()
    if (!text) {
      setDraft(undefined)
      return
    }
    setError(undefined)
    const res = await learnerFetch('/api/notes', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ course: courseId, lesson: lessonId, text, source: seekable ? 'video' : 'lesson', at: seekable ? Math.floor(at) : undefined }),
    })
    if (!res.ok) {
      setError('Could not save the note. Try again.')
      return
    }
    setDraft(undefined)
    await load()
  }

  const here = notes.filter((n) => lessonOf(n) === lessonId)
  const elsewhere = notes.filter((n) => lessonOf(n) !== lessonId)

  return (
    <section className={docked ? 'notes-rail below-dock' : 'notes-rail'} aria-labelledby="mynotes">
      <div className="notes-head">
        <h2 id="mynotes">My notes</h2>
        {draft === undefined ? (
          <button
            type="button"
            className="btn secondary small"
            onClick={() => {
              setAt(now)
              setDraft('')
            }}
          >
            + Note{seekable ? ` at ${fmt(now)}` : ''}
          </button>
        ) : null}
      </div>
      {draft !== undefined ? (
        <form
          className="sticky new"
          style={{ background: NOTE_BG.lilac }}
          onSubmit={(e) => {
            e.preventDefault()
            void save()
          }}
        >
          <textarea autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a note…" aria-label="New note" maxLength={2000} rows={3} />
          <span className="sticky-actions">
            <button className="btn small" type="submit">
              Stick it
            </button>
            <button className="linkish" type="button" onClick={() => setDraft(undefined)}>
              Cancel
            </button>
          </span>
        </form>
      ) : null}
      {error ? <p className="notice warn">{error}</p> : null}
      {[...here, ...elsewhere].map((n) => (
        <div key={n.id} className="sticky" style={{ background: NOTE_BG[n.colour ?? 'yellow'] ?? NOTE_BG.yellow, transform: `rotate(${tilt(n.id)})` }}>
          <span className="sticky-text">{n.text}</span>
          {n.source === 'video' && typeof n.at === 'number' && lessonOf(n) === lessonId && seekable ? (
            <button type="button" className="time" onClick={() => onSeek(n.at!)}>
              ▶ {fmt(n.at)}
            </button>
          ) : (
            <span className="sticky-from">{n.source === 'thread' ? `Thread · ${n.quote ?? ''}` : lessonOf(n) === lessonId ? 'This lesson' : 'Another lesson'}</span>
          )}
        </div>
      ))}
      {notes.length === 0 && draft === undefined ? <p className="muted small">Notes you take here are private to you.</p> : null}
      <a className="all-notes" href="/notes">
        All my notes →
      </a>
    </section>
  )
}
