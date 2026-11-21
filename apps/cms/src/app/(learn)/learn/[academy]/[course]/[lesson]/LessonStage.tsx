'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

import type { Material, PlayerSource, TranscriptLine } from '../../../../../../lms/lesson-media'
import { NotesRail } from './NotesRail'
import { ThreadsPanel } from './ThreadsPanel'

// The middle and right columns of the course page (whitespacelearning-lms WS2).
// The middle column scrolls as one: video, title, tabs. The tabs stick to its
// top. Every ▶ time seeks the video there and pauses it. While the video plays
// and has scrolled out of view, it docks into the right column, so nothing
// covers what the learner reads, and it comes back when they scroll up.

type Props = {
  courseId: string
  lessonId: string
  title: string
  kicker: string
  source: PlayerSource
  seekable: boolean
  transcript: TranscriptLine[]
  materials: Material[]
  body: ReactNode
  actions: ReactNode
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const human = (n?: number) => (!n ? '' : n >= 1 << 30 ? `${(n / (1 << 30)).toFixed(1)} GB` : n >= 1 << 20 ? `${(n / (1 << 20)).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`)

export function LessonStage({ courseId, lessonId, title, kicker, source, seekable, transcript, materials, body, actions }: Props) {
  const [tab, setTab] = useState<'threads' | 'lesson' | 'materials' | 'transcript'>('threads')
  const [duration, setDuration] = useState(0)
  const [markers, setMarkers] = useState<Array<{ at: number; title: string }>>([])
  const [playing, setPlaying] = useState(false)
  const [outOfView, setOutOfView] = useState(false)
  const [now, setNow] = useState(0)
  const slot = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const [wide, setWide] = useState(false)
  // Docking needs the right column, which only wide screens have.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1100px)')
    const on = () => setWide(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const docked = playing && outOfView && wide

  // Out of view: the slot the player normally sits in has left the column.
  useEffect(() => {
    const el = slot.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setOutOfView(!e.isIntersecting), { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // YouTube and Vimeo report play/pause and time over postMessage.
  useEffect(() => {
    if (source.kind !== 'iframe') return
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return
      let data: unknown = e.data
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data)
        } catch {
          return
        }
      }
      const d = data as { event?: string; method?: string; value?: number; info?: { playerState?: number; currentTime?: number; duration?: number }; data?: { seconds?: number; duration?: number } }
      if (source.provider === 'youtube' && d.event === 'infoDelivery' && d.info) {
        if (typeof d.info.playerState === 'number') setPlaying(d.info.playerState === 1)
        if (typeof d.info.currentTime === 'number') setNow(d.info.currentTime)
        if (typeof d.info.duration === 'number' && d.info.duration > 0) setDuration(d.info.duration)
      }
      if (source.provider === 'vimeo') {
        if (d.event === 'play') setPlaying(true)
        if (d.event === 'pause' || d.event === 'ended') setPlaying(false)
        if (d.event === 'timeupdate' && typeof d.data?.seconds === 'number') setNow(d.data.seconds)
        if (d.event === 'timeupdate' && typeof d.data?.duration === 'number') setDuration(d.data.duration)
        if (d.method === 'getDuration' && typeof d.value === 'number') setDuration(d.value)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [source])

  const post = useCallback((msg: unknown) => frame.current?.contentWindow?.postMessage(JSON.stringify(msg), '*'), [])
  const onFrameLoad = () => {
    if (source.kind !== 'iframe') return
    if (source.provider === 'youtube') post({ event: 'listening', id: 'ws', channel: 'widget' })
    if (source.provider === 'vimeo') {
      for (const ev of ['play', 'pause', 'ended', 'timeupdate']) post({ method: 'addEventListener', value: ev })
      post({ method: 'getDuration' })
    }
  }

  const seek = useCallback(
    (seconds: number) => {
      if (video.current) {
        video.current.currentTime = seconds
        video.current.pause()
      } else if (source.kind === 'iframe' && source.provider === 'youtube') {
        post({ event: 'command', func: 'seekTo', args: [seconds, true] })
        post({ event: 'command', func: 'pauseVideo', args: [] })
      } else if (source.kind === 'iframe' && source.provider === 'vimeo') {
        post({ method: 'setCurrentTime', value: seconds })
        post({ method: 'pause' })
      }
      setNow(seconds)
      setPlaying(false)
    },
    [post, source],
  )

  const player =
    source.kind === 'file' ? (
      <video
        ref={video}
        className="player-media"
        src={source.src}
        controls
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
      />
    ) : source.kind === 'iframe' ? (
      <iframe ref={frame} className="player-media" src={source.src} title={`Video: ${title}`} allow="encrypted-media; picture-in-picture; fullscreen; autoplay" onLoad={onFrameLoad} />
    ) : source.kind === 'link' ? (
      <div className="player-empty">
        <a href={source.href} rel="noopener noreferrer" target="_blank">Watch the video</a>
      </div>
    ) : null

  const time = (seconds: number, label: string) =>
    seekable ? (
      <button type="button" className="time" onClick={() => seek(seconds)} aria-label={`Play from ${label}`}>
        ▶ {label}
      </button>
    ) : (
      <span className="time" title="This video’s player cannot jump to a time.">{label}</span>
    )

  const tabs: Array<[typeof tab, string]> = [
    ['threads', 'Threads'],
    ['lesson', 'Lesson'],
    ['materials', `Materials · ${materials.length}`],
    ['transcript', 'Transcript'],
  ]

  return (
    <>
      <div className="stage-main">
        {player ? (
          <div ref={slot} className="player-slot">
            {docked ? (
              <div className="player-placeholder">
                <span className="time">▶ {fmt(now)}</span> Playing beside the lesson
              </div>
            ) : null}
            <div className={docked ? 'player docked' : 'player'}>
              {player}
              {docked ? (
                <button type="button" className="undock" aria-label="Back to the lesson video" onClick={() => slot.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                  ⤢
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
        {seekable && duration > 0 && markers.length ? (
          <div className="markers" aria-label="Threads on this video">
            <span className="markers-line" style={{ width: `${Math.min(100, (now / duration) * 100)}%` }} />
            {markers.map((m) => (
              <button
                key={`${m.at}-${m.title}`}
                type="button"
                className="marker"
                style={{ left: `${Math.min(100, (m.at / duration) * 100)}%` }}
                title={`${fmt(m.at)} · ${m.title}`}
                aria-label={`Jump to ${fmt(m.at)}: ${m.title}`}
                onClick={() => seek(m.at)}
              />
            ))}
          </div>
        ) : null}
        <div className="lesson-head">
          <div>
            <span className="kicker">{kicker}</span>
            <h1>{title}</h1>
          </div>
          {actions}
        </div>
        <div className="stage-bar">
          <div role="tablist" aria-label="Under the lesson" className="tabs">
            {tabs.map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'tab on' : 'tab'} onClick={() => setTab(k)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {tab === 'threads' ? <ThreadsPanel courseId={courseId} lessonId={lessonId} now={now} seekable={seekable} onSeek={seek} onMarkers={setMarkers} /> : null}
        {tab === 'lesson' ? <div className="prose">{body}</div> : null}
        {tab === 'materials' ? (
          materials.length ? (
            <ul className="materials">
              {materials.map((m) => (
                <li key={m.id}>
                  <span className="ext">{m.ext}</span>
                  <span className="name">{m.title}</span>
                  <span className="size">{human(m.size)}</span>
                  {m.href ? (
                    <a href={m.href} target="_blank" rel="noopener">
                      Open
                    </a>
                  ) : (
                    <span className="size">Uploading…</span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">This lesson has no materials.</p>
          )
        ) : null}
        {tab === 'transcript' ? (
          transcript.length ? (
            <div className="transcript">
              {transcript.map((l) => (
                <p key={`${l.seconds}-${l.text.slice(0, 12)}`}>
                  {time(l.seconds, l.at)} {l.text}
                </p>
              ))}
            </div>
          ) : (
            <p className="muted">This lesson has no transcript yet.</p>
          )
        ) : null}
      </div>
      <aside className="stage-rail" aria-label="Beside the lesson">
        <NotesRail courseId={courseId} lessonId={lessonId} now={now} seekable={seekable} onSeek={seek} docked={docked} />
      </aside>
    </>
  )
}
