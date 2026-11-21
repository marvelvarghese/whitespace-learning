import { LessonFiles } from '@cms/collections/lms/LessonFiles'
import { Lessons } from '@cms/collections/lms/Lessons'
import { parentCourseTeacher, staffOrEnrolledInCourse } from '@cms/lib/lms-access'
import { lessonFileEndpoints, setFilesBucketForTests, type FilesBucket } from '@cms/lms/file-endpoints'
import { canSeek, formatTime, playerSource, toSeconds, transcriptLines } from '@cms/lms/lesson-media'
import { LINK_TTL_SECONDS, PART_SIZE, parseRange, partCount, signFileLink, verifyFileLink } from '@cms/lms/signed-url'
import { driveFileId, videoEmbed } from '@cms/lms/video'

// WS2 (whitespacelearning-lms): private course files on R2 behind signed
// links, every video source in one player, and the times that seek it.

const SECRET = 'test-secret'

describe('signed file links', () => {
  it('verify until they expire, and only for their own file', async () => {
    const { path, expiresAt } = await signFileLink('f1', SECRET, 1000)
    expect(expiresAt).toBe(1000 + LINK_TTL_SECONDS)
    const q = new URL(`https://x${path}`).searchParams
    expect(path.startsWith('/api/lesson-files/f1/raw?')).toBe(true)
    await expect(verifyFileLink('f1', q.get('exp'), q.get('sig'), SECRET, 1000 + LINK_TTL_SECONDS)).resolves.toBe(true)
    await expect(verifyFileLink('f1', q.get('exp'), q.get('sig'), SECRET, 1001 + LINK_TTL_SECONDS)).resolves.toBe(false)
    await expect(verifyFileLink('f2', q.get('exp'), q.get('sig'), SECRET, 1000)).resolves.toBe(false)
    await expect(verifyFileLink('f1', q.get('exp'), q.get('sig'), 'other-secret', 1000)).resolves.toBe(false)
  })

  it('refuse a forged or malformed link', async () => {
    await expect(verifyFileLink('f1', '9999999999', 'a'.repeat(64), SECRET, 1000)).resolves.toBe(false)
    await expect(verifyFileLink('f1', null, null, SECRET, 1000)).resolves.toBe(false)
    await expect(verifyFileLink('f1', 'soon', 'x', SECRET, 1000)).resolves.toBe(false)
    await expect(signFileLink('f1', '', 1)).rejects.toThrow()
  })
})

describe('byte ranges (so video seeks)', () => {
  it('parses single ranges and refuses ones outside the file', () => {
    expect(parseRange(null, 100)).toBeUndefined()
    expect(parseRange('bytes=0-9', 100)).toEqual({ offset: 0, length: 10 })
    expect(parseRange('bytes=90-', 100)).toEqual({ offset: 90, length: 10 })
    expect(parseRange('bytes=-20', 100)).toEqual({ offset: 80, length: 20 })
    expect(parseRange('bytes=50-500', 100)).toEqual({ offset: 50, length: 50 })
    expect(parseRange('bytes=100-', 100)).toBe('unsatisfiable')
    expect(parseRange('bytes=0-1,5-6', 100)).toBeUndefined()
  })

  it('splits a 2 GB video into 16 MiB parts', () => {
    expect(PART_SIZE).toBe(16 * 1024 * 1024)
    expect(partCount(2 * 1024 ** 3)).toBe(128)
    expect(partCount(1)).toBe(1)
  })
})

describe('video sources', () => {
  it('embeds YouTube and Vimeo with their APIs on, and Drive in its preview player', () => {
    expect(videoEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toEqual({ kind: 'iframe', provider: 'youtube', src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?enablejsapi=1&rel=0' })
    expect(videoEmbed('https://vimeo.com/123456789')).toEqual({ kind: 'iframe', provider: 'vimeo', src: 'https://player.vimeo.com/video/123456789?api=1' })
    expect(videoEmbed('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view?usp=sharing')).toEqual({
      kind: 'iframe',
      provider: 'gdrive',
      src: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/preview',
    })
  })

  it('reads a Drive file id from either link shape', () => {
    expect(driveFileId('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view')).toBe('1AbCdEfGhIjKlMnOp')
    expect(driveFileId('https://drive.google.com/open?id=1AbCdEfGhIjKlMnOp')).toBe('1AbCdEfGhIjKlMnOp')
    expect(driveFileId('https://evil.example/file/d/1AbCdEfGhIjKlMnOp')).toBeUndefined()
  })

  it('plays an upload only through its signed link, and nothing before the upload is ready', () => {
    expect(playerSource({ videoSource: 'upload' }, '/api/lesson-files/f1/raw?exp=1&sig=x')).toEqual({ kind: 'file', src: '/api/lesson-files/f1/raw?exp=1&sig=x' })
    expect(playerSource({ videoSource: 'upload', videoUrl: 'https://youtu.be/dQw4w9WgXcQ' }, undefined)).toEqual({ kind: 'none' })
    expect(playerSource({ videoSource: 'youtube', videoUrl: 'https://youtu.be/dQw4w9WgXcQ' }, undefined).kind).toBe('iframe')
    expect(playerSource({}, undefined)).toEqual({ kind: 'none' })
  })

  it('seeks everything but Drive, whose preview player has no API', () => {
    expect(canSeek({ kind: 'file', src: 'x' })).toBe(true)
    expect(canSeek({ kind: 'iframe', src: 'x', provider: 'youtube' })).toBe(true)
    expect(canSeek({ kind: 'iframe', src: 'x', provider: 'gdrive' })).toBe(false)
    expect(canSeek({ kind: 'none' })).toBe(false)
  })
})

describe('transcript times', () => {
  it('turns m:ss into seconds and back', () => {
    expect(toSeconds('6:12')).toBe(372)
    expect(toSeconds('0:05')).toBe(5)
    expect(toSeconds('6:72')).toBeUndefined()
    expect(formatTime(372)).toBe('6:12')
  })

  it('orders lines by time and drops malformed ones', () => {
    expect(transcriptLines({ transcript: [{ at: '6:12', text: 'b' }, { at: 'x', text: 'bad' }, { at: '3:40', text: 'a' }, { at: '1:00', text: '' }] })).toEqual([
      { at: '3:40', seconds: 220, text: 'a' },
      { at: '6:12', seconds: 372, text: 'b' },
    ])
  })
})

describe('the lesson-files collection', () => {
  it('is private: read by staff and enrolled learners, written by the course’s teachers', () => {
    expect(LessonFiles.access).toMatchObject({ read: staffOrEnrolledInCourse, update: parentCourseTeacher, delete: parentCourseTeacher })
    const hidden = LessonFiles.fields.filter((f) => 'name' in f && (f.name === 'objectKey' || f.name === 'uploadId')) as Array<{ access: { read: () => boolean } }>
    expect(hidden).toHaveLength(2)
    for (const f of hidden) expect(f.access.read()).toBe(false)
  })

  it('learners read only files of courses they are enrolled in', async () => {
    const req = {
      user: { id: 'l1', collection: 'learners' },
      context: {},
      payload: { find: async () => ({ docs: [{ course: 'c1' }, { course: { id: 'c2' } }] }) },
    }
    await expect((staffOrEnrolledInCourse as (a: unknown) => Promise<unknown>)({ req })).resolves.toEqual({ course: { in: ['c1', 'c2'] } })
    await expect((staffOrEnrolledInCourse as (a: unknown) => Promise<unknown>)({ req: { user: null } })).resolves.toBe(false)
  })

  it('lessons offer every video source, and an uploaded video from the course', () => {
    const source = Lessons.fields.find((f) => 'name' in f && f.name === 'videoSource') as { options: Array<{ value: string }> }
    expect(source.options.map((o) => o.value)).toEqual(['upload', 'youtube', 'vimeo', 'gdrive', 'link'])
  })
})

describe('upload endpoints', () => {
  const ep = (path: string) => lessonFileEndpoints.find((e) => e.path === path)!.handler as (req: unknown) => Promise<Response>
  const teacher = { id: 'i', collection: 'users', role: 'instructor', tenants: ['t1'] }
  let row: Record<string, unknown>
  const parts: Array<{ n: number; size: number }> = []
  const bucket: FilesBucket = {
    createMultipartUpload: async () => ({ uploadId: 'up1', uploadPart: async () => ({ partNumber: 0, etag: '' }), complete: async () => ({}), abort: async () => {} }),
    resumeMultipartUpload: () => ({
      uploadId: 'up1',
      uploadPart: async (n, body) => {
        parts.push({ n, size: body.byteLength })
        return { partNumber: n, etag: `e${n}` }
      },
      complete: async () => ({}),
      abort: async () => {},
    }),
    get: async () => ({ size: 10, body: new Blob(['0123456789']).stream() }),
    head: async () => ({ size: 10 }),
  }
  const payload = {
    secret: SECRET,
    findByID: async ({ collection, id }: { collection: string; id: string }) => {
      if (collection === 'courses') return { id, tenant: 't1', teachers: id === 'c1' ? ['i'] : ['x'] }
      if (id !== row.id) throw new Error('not found')
      return row
    },
    update: async ({ data }: { data: Record<string, unknown> }) => {
      row = { ...row, ...data }
      return row
    },
  }
  const req = (id: string, init: { user?: unknown; url?: string; json?: unknown; body?: ArrayBuffer; range?: string } = {}) => ({
    user: init.user ?? teacher,
    payload,
    routeParams: { id },
    url: init.url ?? `https://cms.test/api/lesson-files/${id}/x`,
    headers: new Headers(init.range ? { range: init.range } : {}),
    json: async () => init.json,
    arrayBuffer: async () => init.body ?? new ArrayBuffer(0),
  })

  beforeEach(() => {
    row = { id: 'f1', course: 'c1', tenant: 't1', status: 'empty' }
    parts.length = 0
    setFilesBucketForTests(bucket)
  })
  afterAll(() => setFilesBucketForTests(undefined))

  it('a teacher of the course uploads in parts; the file becomes ready', async () => {
    const start = await ep('/:id/upload/start')(req('f1', { json: { filename: 'Lesson 4.3.mp4', mimeType: 'video/mp4', size: 20 * 1024 * 1024 } }))
    expect(start.status).toBe(200)
    await expect(start.json()).resolves.toEqual({ uploadId: 'up1', partSize: PART_SIZE, parts: 2 })
    expect(row).toMatchObject({ status: 'uploading', objectKey: 'lesson-files/t1/f1/Lesson-4.3.mp4', uploadId: 'up1' })
    const part = await ep('/:id/upload/part')(req('f1', { url: 'https://cms.test/x?part=1', body: new ArrayBuffer(1024) }))
    await expect(part.json()).resolves.toEqual({ partNumber: 1, etag: 'e1' })
    const done = await ep('/:id/upload/complete')(req('f1', { json: { parts: [{ partNumber: 1, etag: 'e1' }] } }))
    await expect(done.json()).resolves.toEqual({ status: 'ready', size: 10 })
    expect(row).toMatchObject({ status: 'ready', uploadId: null })
  })

  it('refuses anyone who does not teach the course, and files it does not accept', async () => {
    row.course = 'c2'
    expect((await ep('/:id/upload/start')(req('f1', { json: { filename: 'a.mp4', mimeType: 'video/mp4', size: 10 } }))).status).toBe(403)
    row.course = 'c1'
    const ta = { id: 'ta', collection: 'users', role: 'ta', tenants: ['t1'] }
    expect((await ep('/:id/upload/start')(req('f1', { user: ta, json: { filename: 'a.mp4', mimeType: 'video/mp4', size: 10 } }))).status).toBe(403)
    expect((await ep('/:id/upload/start')(req('f1', { json: { filename: 'a.html', mimeType: 'text/html', size: 10 } }))).status).toBe(415)
    expect((await ep('/:id/upload/start')(req('f1', { json: { filename: 'a.mp4', mimeType: 'video/mp4', size: 6 * 1024 ** 3 } }))).status).toBe(413)
  })

  it('serves the bytes only behind a valid, unexpired link, with ranges', async () => {
    row = { ...row, status: 'ready', objectKey: 'k', size: 10, mimeType: 'video/mp4', filename: 'v.mp4' }
    const { path } = await signFileLink('f1', SECRET, Date.now() / 1000)
    const ok = await ep('/:id/raw')(req('f1', { url: `https://cms.test${path}`, range: 'bytes=0-3' }))
    expect(ok.status).toBe(206)
    expect(ok.headers.get('content-range')).toBe('bytes 0-3/10')
    expect(ok.headers.get('content-disposition')).toMatch(/^inline/)
    const stale = await signFileLink('f1', SECRET, Date.now() / 1000 - 2 * LINK_TTL_SECONDS)
    expect((await ep('/:id/raw')(req('f1', { url: `https://cms.test${stale.path}` }))).status).toBe(403)
    expect((await ep('/:id/raw')(req('f1', { url: 'https://cms.test/x' }))).status).toBe(403)
  })
})
