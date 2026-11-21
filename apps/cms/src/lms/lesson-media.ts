import { videoEmbed, type EmbedProvider } from './video'

// What the course page plays and lists for a lesson (whitespacelearning-lms
// WS2). Pure: tests/cms exercises it. Uploaded files get a signed link from
// the caller; everything else comes from the lesson's own fields.

export type PlayerSource =
  | { kind: 'iframe'; src: string; provider: EmbedProvider }
  | { kind: 'file'; src: string }
  | { kind: 'link'; href: string }
  | { kind: 'none' }

export type TranscriptLine = { at: string; seconds: number; text: string }
export type Material = { id: string; title: string; ext: string; size?: number; href?: string }

/** "6:12" → 372; anything else → undefined. */
export function toSeconds(at: string | null | undefined): number | undefined {
  const m = at?.trim().match(/^(\d{1,3}):([0-5]\d)$/)
  return m ? Number(m[1]) * 60 + Number(m[2]) : undefined
}

/** 372 → "6:12". */
export const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

type LessonFields = { videoSource?: string | null; videoUrl?: string | null; transcript?: Array<{ at?: string | null; text?: string | null }> | null }

/** The player for a lesson. `uploadedSrc` is the signed link of an uploaded, ready video. */
export function playerSource(lesson: LessonFields, uploadedSrc: string | undefined): PlayerSource {
  if (lesson.videoSource === 'upload') return uploadedSrc ? { kind: 'file', src: uploadedSrc } : { kind: 'none' }
  return videoEmbed(lesson.videoUrl) ?? { kind: 'none' }
}

/** Transcript lines in time order, with their seconds; malformed lines are dropped. */
export function transcriptLines(lesson: LessonFields): TranscriptLine[] {
  return (lesson.transcript ?? [])
    .map((l) => ({ at: (l.at ?? '').trim(), seconds: toSeconds(l.at), text: (l.text ?? '').trim() }))
    .filter((l): l is TranscriptLine => l.seconds !== undefined && l.text.length > 0)
    .sort((a, b) => a.seconds - b.seconds)
}

/** Whether the course page can jump this player to a time. Drive's preview player has no API. */
export const canSeek = (p: PlayerSource) => p.kind === 'file' || (p.kind === 'iframe' && p.provider !== 'gdrive')
