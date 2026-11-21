'use client'

import { useMemo, useState } from 'react'
import { Breadcrumbs } from '../../../components/learn/Breadcrumbs'

import { NOTE_BG, organise, parseTags, tagCounts, whereFrom, type GroupBy, type NoteRow } from '../../../lms/notes-view'

// The Notes page's board: filter by course, pinned or tag; group by course,
// lesson or source; pin, tag, delete; and write a free note.

const tilt = (id: string) => `${((id.charCodeAt(0) + id.charCodeAt(id.length - 1)) % 5) * 0.6 - 1.2}deg`

export function NotesBoard({ initial }: { initial: NoteRow[] }) {
  const [notes, setNotes] = useState(initial)
  const [filter, setFilter] = useState<{ course?: string; pinned?: boolean; tag?: string }>({})
  const [by, setBy] = useState<GroupBy>('course')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | undefined>()

  const courses = useMemo(() => {
    const m = new Map<string, { title: string; count: number }>()
    for (const n of notes) if (n.courseId) m.set(n.courseId, { title: n.courseTitle ?? 'Course', count: (m.get(n.courseId)?.count ?? 0) + 1 })
    return [...m.entries()]
  }, [notes])
  const tags = useMemo(() => tagCounts(notes), [notes])
  const groups = useMemo(() => organise(notes, filter, by), [notes, filter, by])

  const patch = async (id: string, data: Partial<NoteRow>): Promise<void> => {
    const res = await fetch(`/api/notes/${id}`, { method: 'PATCH', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
    if (!res.ok) {
      setError('Could not save that change.')
      return
    }
    setNotes((ns) => ns.map((n) => (n.id === id ? { ...n, ...data } : n)))
  }
  const remove = async (id: string) => {
    const res = await fetch(`/api/notes/${id}`, { method: 'DELETE', credentials: 'include' })
    if (res.ok) setNotes((ns) => ns.filter((n) => n.id !== id))
  }
  const add = async (): Promise<void> => {
    const text = draft.trim()
    if (!text) return
    const tagsFromText = parseTags((text.match(/#[\p{L}\p{N}-]+/gu) ?? []).join(' '))
    const res = await fetch('/api/notes', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, source: 'none', tags: tagsFromText }) })
    if (!res.ok) {
      setError('Could not save the note.')
      return
    }
    const { doc } = (await res.json()) as { doc: NoteRow & { updatedAt?: string } }
    setNotes((ns) => [{ ...doc, tags: tagsFromText, source: 'none' }, ...ns])
    setDraft('')
  }

  const side = (key: string, label: string, n: number, on: boolean, pick: () => void) => (
    <button key={key} type="button" className={on ? 'side on' : 'side'} aria-pressed={on} onClick={pick}>
      <span className="side-label">{label}</span>
      <span className="side-n">{n}</span>
    </button>
  )

  return (
    <div className="notes-page">
      <aside className="notes-side" aria-label="Organise notes">
        <span className="outline-group">Notes</span>
        {side('all', 'All notes', notes.length, !filter.course && !filter.pinned && !filter.tag, () => setFilter({}))}
        {side('pinned', 'Pinned', notes.filter((n) => n.pinned).length, !!filter.pinned, () => setFilter({ pinned: true }))}
        {courses.length ? <span className="outline-group">Courses</span> : null}
        {courses.map(([id, c]) => side(id, c.title, c.count, filter.course === id, () => setFilter({ course: id })))}
        {tags.length ? <span className="outline-group">Tags</span> : null}
        {tags.map((t) => side(`t-${t.tag}`, `#${t.tag}`, t.count, filter.tag === t.tag, () => setFilter({ tag: t.tag })))}
      </aside>
      <div className="notes-main">
        <Breadcrumbs items={[{ label: 'Desk', href: '/me' }, { label: 'Notes' }]} />
        <div>
          <h1 className="page-title">My notes</h1>
          <p className="muted">Private to you. Every note remembers where it came from. Open its source to jump back.</p>
        </div>
        <form
          className="ask"
          onSubmit={(e) => {
            e.preventDefault()
            void add()
          }}
        >
          <label className="ask-input">
            <span className="sr">New note</span>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a note… add #tags to organise it" maxLength={2000} />
          </label>
          <button className="btn" type="submit" disabled={!draft.trim()}>
            Stick it
          </button>
        </form>
        <div className="thread-filters">
          <div role="radiogroup" aria-label="Group by" className="pills">
            {(['course', 'lesson', 'source'] as GroupBy[]).map((g) => (
              <button key={g} type="button" role="radio" aria-checked={by === g} className={by === g ? 'pill on' : 'pill'} onClick={() => setBy(g)}>
                {g[0]!.toUpperCase() + g.slice(1)}
              </button>
            ))}
          </div>
          <span className="muted small">{groups.reduce((a, g) => a + g.notes.length, 0)} notes · pinned first</span>
        </div>
        {error ? <p className="notice warn">{error}</p> : null}
        {notes.length === 0 ? <p className="muted">No notes yet. Take one on any lesson with “+ Note”, or write one above.</p> : null}
        {groups.map((g) => (
          <section key={g.title} className="notes-group">
            <h2>
              {g.title} <span className="side-n">{g.notes.length}</span>
            </h2>
            <div className="notes-grid">
              {g.notes.map((n) => (
                <div key={n.id} className="sticky" style={{ background: NOTE_BG[n.colour ?? 'yellow'] ?? NOTE_BG.yellow, transform: `rotate(${tilt(n.id)})` }}>
                  <button type="button" className="pin" aria-pressed={!!n.pinned} aria-label={n.pinned ? 'Unpin note' : 'Pin note'} onClick={() => patch(n.id, { pinned: !n.pinned })}>
                    {n.pinned ? '★' : '☆'}
                  </button>
                  <span className="sticky-text">{n.text}</span>
                  {n.href ? (
                    <a className="sticky-source" href={n.href}>
                      {whereFrom(n)}
                    </a>
                  ) : (
                    <span className="sticky-source">{whereFrom(n)}</span>
                  )}
                  <span className="sticky-foot">
                    {(n.tags ?? []).map((t) => (
                      <span key={t} className="tag">
                        #{t}
                      </span>
                    ))}
                    <button
                      type="button"
                      className="linkish"
                      onClick={() => {
                        const raw = window.prompt('Tags for this note (e.g. #exam #todo)', (n.tags ?? []).map((t) => `#${t}`).join(' '))
                        if (raw !== null) void patch(n.id, { tags: parseTags(raw) })
                      }}
                    >
                      Tags
                    </button>
                    <button type="button" className="linkish" onClick={() => void remove(n.id)}>
                      Delete
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
