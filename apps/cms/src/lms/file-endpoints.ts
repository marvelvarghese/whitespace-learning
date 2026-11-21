import type { Endpoint, PayloadRequest } from 'payload'

import { teachesCourse } from '../lib/lms-access'
import { MAX_FILE_BYTES, PART_SIZE, parseRange, signFileLink, verifyFileLink } from './signed-url'

// /api/lesson-files/:id/* (whitespacelearning-lms WS2): the multipart upload a
// teacher's browser drives, the short-lived link a reader asks for, and the
// raw bytes behind that link. The bucket is the CMS's R2_MEDIA binding.

type Part = { partNumber: number; etag: string }
type Multipart = { uploadId: string; uploadPart(n: number, body: ArrayBuffer): Promise<Part>; complete(parts: Part[]): Promise<unknown>; abort(): Promise<void> }
type R2Object = { size: number; body?: ReadableStream; httpEtag?: string }
export type FilesBucket = {
  createMultipartUpload(key: string, opts?: { httpMetadata?: { contentType?: string } }): Promise<Multipart>
  resumeMultipartUpload(key: string, uploadId: string): Multipart
  get(key: string, opts?: { range?: { offset: number; length: number } }): Promise<R2Object | null>
  head(key: string): Promise<R2Object | null>
}

let bucketOverride: FilesBucket | undefined
/** Tests hand in a fake bucket. */
export const setFilesBucketForTests = (b: FilesBucket | undefined) => {
  bucketOverride = b
}

async function filesBucket(): Promise<FilesBucket> {
  if (bucketOverride) return bucketOverride
  const { getCloudflareContext } = await import('@opennextjs/cloudflare')
  const env = (await getCloudflareContext({ async: true })).env as { R2_MEDIA?: FilesBucket }
  if (!env.R2_MEDIA) throw new Error('R2_MEDIA binding is missing: this Worker has no media bucket (infra/terraform/cloudflare-r2-cms).')
  return env.R2_MEDIA
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const idParam = (req: PayloadRequest) => String((req.routeParams as Record<string, unknown> | undefined)?.id ?? '')
type Rel = string | { id: string } | null | undefined
const idOf = (rel: Rel) => (!rel ? undefined : typeof rel === 'string' ? rel : rel.id)
const safeName = (name: string) => name.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120) || 'file'

type FileRow = { id: string; course?: Rel; tenant?: Rel; status?: string; filename?: string; mimeType?: string; size?: number; objectKey?: string; uploadId?: string; kind?: string }

/** The row, read past access (the caller checks who may write it). */
async function rowFor(req: PayloadRequest, id: string): Promise<FileRow | undefined> {
  try {
    return (await req.payload.findByID({ collection: 'lesson-files' as never, id, depth: 0, overrideAccess: true, showHiddenFields: true, req })) as unknown as FileRow
  } catch {
    return undefined
  }
}

async function writableRow(req: PayloadRequest): Promise<FileRow | Response> {
  const row = await rowFor(req, idParam(req))
  if (!row) return json({ error: 'No such file.' }, 404)
  if (!(await teachesCourse(req as never, idOf(row.course)))) return json({ error: 'Only teachers of this course can upload its files.' }, 403)
  return row
}

const save = (req: PayloadRequest, id: string, data: Record<string, unknown>) =>
  req.payload.update({ collection: 'lesson-files' as never, id, data: data as never, overrideAccess: true, req, context: { lessonFileServer: true } })

async function readJson(req: PayloadRequest): Promise<Record<string, unknown>> {
  try {
    const v = (await req.json?.()) as unknown
    return v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export const lessonFileEndpoints: Endpoint[] = [
  {
    // { filename, mimeType, size } → { uploadId, partSize, parts }
    path: '/:id/upload/start',
    method: 'post',
    handler: async (req) => {
      const row = await writableRow(req)
      if (row instanceof Response) return row
      const { LESSON_FILE_TYPES } = await import('../collections/lms/LessonFiles')
      const { filename, mimeType, size } = await readJson(req)
      if (typeof filename !== 'string' || typeof mimeType !== 'string' || typeof size !== 'number') return json({ error: 'Send filename, mimeType and size.' }, 400)
      if (!LESSON_FILE_TYPES[mimeType]) return json({ error: `Files of type ${mimeType} are not accepted.` }, 415)
      if (!(size > 0) || size > MAX_FILE_BYTES) return json({ error: 'Files are limited to 5 GiB.' }, 413)
      const key = `lesson-files/${idOf(row.tenant) ?? 'none'}/${row.id}/${safeName(filename)}`
      const upload = await (await filesBucket()).createMultipartUpload(key, { httpMetadata: { contentType: mimeType } })
      await save(req, row.id, { status: 'uploading', filename, mimeType, size, objectKey: key, uploadId: upload.uploadId })
      return json({ uploadId: upload.uploadId, partSize: PART_SIZE, parts: Math.max(1, Math.ceil(size / PART_SIZE)) })
    },
  },
  {
    // ?part=<n>, the part's bytes as the body → { partNumber, etag }
    path: '/:id/upload/part',
    method: 'put',
    handler: async (req) => {
      const row = await writableRow(req)
      if (row instanceof Response) return row
      const n = Number(new URL(req.url ?? 'http://x').searchParams.get('part'))
      if (!row.uploadId || !row.objectKey || row.status !== 'uploading') return json({ error: 'Start the upload first.' }, 409)
      if (!Number.isInteger(n) || n < 1 || n > 10_000) return json({ error: 'part must be 1–10000.' }, 400)
      const bytes = await (req as unknown as Request).arrayBuffer()
      if (bytes.byteLength === 0 || bytes.byteLength > PART_SIZE) return json({ error: `A part is 1 byte to ${PART_SIZE} bytes.` }, 413)
      const part = await (await filesBucket()).resumeMultipartUpload(row.objectKey, row.uploadId).uploadPart(n, bytes)
      return json(part)
    },
  },
  {
    // { parts: [{ partNumber, etag }] } → { status: 'ready', size }
    path: '/:id/upload/complete',
    method: 'post',
    handler: async (req) => {
      const row = await writableRow(req)
      if (row instanceof Response) return row
      if (!row.uploadId || !row.objectKey) return json({ error: 'Start the upload first.' }, 409)
      const { parts } = await readJson(req)
      if (!Array.isArray(parts) || parts.length === 0) return json({ error: 'Send the uploaded parts.' }, 400)
      const clean = (parts as Part[]).map((p) => ({ partNumber: Number(p.partNumber), etag: String(p.etag) })).sort((a, b) => a.partNumber - b.partNumber)
      const bucket = await filesBucket()
      await bucket.resumeMultipartUpload(row.objectKey, row.uploadId).complete(clean)
      const head = await bucket.head(row.objectKey)
      await save(req, row.id, { status: 'ready', uploadId: null, size: head?.size ?? row.size })
      return json({ status: 'ready', size: head?.size ?? row.size })
    },
  },
  {
    // → { url, expiresAt } for anyone who may read the row (staff, or an enrolled learner)
    path: '/:id/link',
    method: 'get',
    handler: async (req) => {
      const id = idParam(req)
      let row: FileRow | undefined
      try {
        row = (await req.payload.findByID({ collection: 'lesson-files' as never, id, depth: 0, overrideAccess: false, user: req.user, req })) as unknown as FileRow
      } catch {
        row = undefined
      }
      if (!row) return json({ error: 'No such file, or it is not yours to open.' }, 404)
      if (row.status !== 'ready') return json({ error: 'This file is still uploading.' }, 409)
      const link = await signFileLink(id, req.payload.secret, Date.now() / 1000)
      return json({ url: link.path, expiresAt: link.expiresAt })
    },
  },
  {
    // ?exp&sig → the bytes (Range supported, so video seeks)
    path: '/:id/raw',
    method: 'get',
    handler: async (req) => {
      const id = idParam(req)
      const q = new URL(req.url ?? 'http://x').searchParams
      if (!(await verifyFileLink(id, q.get('exp'), q.get('sig'), req.payload.secret, Date.now() / 1000))) {
        return new Response('This link has expired. Reload the lesson to get a new one.', { status: 403, headers: { 'cache-control': 'no-store' } })
      }
      const row = await rowFor(req, id)
      if (!row?.objectKey || row.status !== 'ready') return new Response('Not found', { status: 404 })
      const bucket = await filesBucket()
      const size = row.size ?? (await bucket.head(row.objectKey))?.size ?? 0
      const range = parseRange(req.headers.get('range'), size)
      if (range === 'unsatisfiable') return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } })
      const obj = await bucket.get(row.objectKey, range ? { range } : undefined)
      if (!obj?.body) return new Response('Not found', { status: 404 })
      const inline = /^(video\/|application\/pdf|image\/)/.test(row.mimeType ?? '')
      const headers = new Headers({
        'content-type': row.mimeType ?? 'application/octet-stream',
        'accept-ranges': 'bytes',
        'content-length': String(range ? range.length : size),
        'cache-control': 'private, max-age=600',
        'x-content-type-options': 'nosniff',
        'content-disposition': `${inline ? 'inline' : 'attachment'}; filename="${safeName(row.filename ?? 'file')}"`,
      })
      if (range) headers.set('content-range', `bytes ${range.offset}-${range.offset + range.length - 1}/${size}`)
      return new Response(obj.body, { status: range ? 206 : 200, headers })
    },
  },
]
