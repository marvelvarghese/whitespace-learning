// How notes are shown and organised (whitespacelearning-lms WS4). Pure:
// tests/cms exercises it.

export type NoteRow = {
  id: string
  text: string
  colour?: string | null
  pinned?: boolean | null
  tags?: string[] | null
  source?: string | null
  at?: number | null
  quote?: string | null
  courseId?: string
  courseTitle?: string
  lessonTitle?: string
  href?: string
  updatedAt?: string
}

export const NOTE_BG: Record<string, string> = { yellow: '#FCEFB4', mint: '#D9EFE4', sky: '#DCE8F7', lilac: '#E8E1F4', peach: '#F7D9CF' }

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** The line under a note that says where it came from. */
export function whereFrom(n: NoteRow): string {
  const course = n.courseTitle ?? ''
  if (n.source === 'video' && typeof n.at === 'number') return [course, n.lessonTitle, `▶ ${fmt(n.at)}`].filter(Boolean).join(' · ')
  if (n.source === 'thread') return `Thread${n.quote ? ` · ${n.quote}` : ''}`
  if (n.source === 'file') return `File${n.quote ? ` · ${n.quote}` : ''}`
  if (n.source === 'lesson') return [course, n.lessonTitle].filter(Boolean).join(' · ')
  if (n.source === 'course') return course || 'Course'
  return 'Written on the Notes page'
}

export type GroupBy = 'course' | 'lesson' | 'source'
const SOURCE_LABEL: Record<string, string> = { video: 'Video moments', thread: 'Threads', file: 'Files', lesson: 'Lessons', course: 'Courses', none: 'Free notes' }

/** Notes filtered and grouped for the Notes page; pinned notes first in each group. */
export function organise(notes: NoteRow[], filter: { course?: string; pinned?: boolean; tag?: string }, by: GroupBy) {
  const shown = notes.filter((n) => (!filter.course || n.courseId === filter.course) && (!filter.pinned || n.pinned) && (!filter.tag || (n.tags ?? []).includes(filter.tag)))
  const key = (n: NoteRow) => (by === 'course' ? n.courseTitle ?? 'No course' : by === 'lesson' ? [n.courseTitle ?? 'No course', n.lessonTitle ?? 'Whole course'].join(' · ') : SOURCE_LABEL[n.source ?? 'none'] ?? 'Notes')
  const groups = new Map<string, NoteRow[]>()
  for (const n of shown) groups.set(key(n), [...(groups.get(key(n)) ?? []), n])
  return [...groups.entries()].map(([title, list]) => ({
    title,
    notes: [...list].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || String(b.updatedAt).localeCompare(String(a.updatedAt))),
  }))
}

/** Every tag in use, alphabetically, with how many notes carry it. */
export function tagCounts(notes: NoteRow[]): Array<{ tag: string; count: number }> {
  const m = new Map<string, number>()
  for (const n of notes) for (const t of n.tags ?? []) m.set(t, (m.get(t) ?? 0) + 1)
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([tag, count]) => ({ tag, count }))
}

/** "#exam #todo" → ["exam", "todo"]: lower-case words, no duplicates, at most 8. */
export const parseTags = (raw: string) => [...new Set((raw.match(/#?([\p{L}\p{N}][\p{L}\p{N}-]{0,23})/gu) ?? []).map((t) => t.replace(/^#/, '').toLowerCase()))].slice(0, 8)
