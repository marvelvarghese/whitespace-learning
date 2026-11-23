'use client'

import { learnerFetch } from '@/lib/learner-fetch'
import { useEffect, useRef, useState } from 'react'

// The header search (whitespacelearning-lms WS-9): suggests courses and
// lessons while you type, "/" focuses it from anywhere, arrows move through
// the suggestions, and Enter opens /courses with the query.

type Hit = { kind: 'course' | 'lesson'; title: string; sub: string; href: string }

export function SearchBox() {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (e.key === '/' && !(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable))) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) {
      setHits([])
      return
    }
    const ctl = new AbortController()
    const t = setTimeout(() => {
      learnerFetch(`/api/lms/search?q=${encodeURIComponent(term)}`, { signal: ctl.signal, credentials: 'include' })
        .then(async (r): Promise<{ hits: Hit[] }> => (r.ok ? ((await r.json()) as { hits: Hit[] }) : { hits: [] }))
        .then((b): void => {
          setHits(b.hits)
          setActive(-1)
        })
        .catch((): void => undefined)
    }, 160)
    return () => {
      clearTimeout(t)
      ctl.abort()
    }
  }, [q])

  const go = (href: string) => {
    window.location.href = href
  }
  const all = `/courses?q=${encodeURIComponent(q.trim())}`

  return (
    <form
      className="ws-search"
      role="search"
      action="/courses"
      onSubmit={(e) => {
        if (active >= 0 && hits[active]) {
          e.preventDefault()
          go(hits[active]!.href)
        }
      }}
    >
      <svg className="ws-search-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <label className="sr" htmlFor="ws-q">
        Search courses and lessons
      </label>
      <input
        ref={input}
        id="ws-q"
        name="q"
        type="search"
        autoComplete="off"
        placeholder="Search courses and lessons"
        value={q}
        role="combobox"
        aria-expanded={open && hits.length > 0}
        aria-controls="ws-search-list"
        aria-activedescendant={active >= 0 ? `ws-hit-${active}` : undefined}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((a) => Math.min(hits.length - 1, a + 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => Math.max(-1, a - 1))
          } else if (e.key === 'Escape') {
            setOpen(false)
            input.current?.blur()
          }
        }}
      />
      {q ? (
        <button type="button" className="ws-search-clear" aria-label="Clear search" onClick={() => (setQ(''), input.current?.focus())}>
          ×
        </button>
      ) : (
        <kbd className="ws-search-kbd" aria-hidden="true">
          /
        </kbd>
      )}
      {open && q.trim().length >= 2 ? (
        <ul id="ws-search-list" role="listbox" className="ws-search-list">
          {hits.map((h, i) => (
            <li key={h.href} id={`ws-hit-${i}`} role="option" aria-selected={i === active} className={i === active ? 'on' : undefined} onMouseDown={() => go(h.href)}>
              <span className="hit-kind">{h.kind === 'course' ? 'Course' : 'Lesson'}</span>
              <span className="hit-title">{h.title}</span>
              <span className="hit-sub">{h.sub}</span>
            </li>
          ))}
          <li role="option" aria-selected={false} className="hit-all" onMouseDown={() => go(all)}>
            Search all courses for “{q.trim()}” ↵
          </li>
        </ul>
      ) : null}
    </form>
  )
}
