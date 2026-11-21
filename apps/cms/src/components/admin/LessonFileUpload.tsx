'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

// The course-file uploader (whitespacelearning-lms WS2). It sends the file to
// /api/lesson-files/<id>/upload/* in parts, so a 2 GB lesson video uploads
// with progress and never meets the 10 MiB form limit. The bytes go to R2;
// this row keeps the name, type, size and status.

type Part = { partNumber: number; etag: string }

const human = (n: number) => (n >= 1 << 30 ? `${(n / (1 << 30)).toFixed(1)} GB` : n >= 1 << 20 ? `${(n / (1 << 20)).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`)

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: 'include', ...init })
  const body = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new Error(body.error ?? `Upload failed (${res.status}).`)
  return body
}

export function LessonFileUpload() {
  const { id } = useDocumentInfo()
  const router = useRouter()
  const status = useFormFields(([fields]) => fields.status?.value as string | undefined)
  const filename = useFormFields(([fields]) => fields.filename?.value as string | undefined)
  const size = useFormFields(([fields]) => fields.size?.value as number | undefined)
  const [progress, setProgress] = useState<number | undefined>()
  const [error, setError] = useState<string | undefined>()

  if (!id) return <p style={{ margin: '12px 0' }}>Save this course file first, then upload the video or document here.</p>

  async function upload(file: File) {
    setError(undefined)
    setProgress(0)
    const base = `/api/lesson-files/${id}/upload`
    try {
      const start = await call<{ partSize: number; parts: number }>(`${base}/start`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ filename: file.name, mimeType: file.type || 'application/octet-stream', size: file.size }),
      })
      const parts: Part[] = []
      for (let n = 1; n <= start.parts; n++) {
        const chunk = file.slice((n - 1) * start.partSize, n * start.partSize)
        parts.push(await call<Part>(`${base}/part?part=${n}`, { method: 'PUT', body: chunk }))
        setProgress(Math.round((n / start.parts) * 100))
      }
      await call(`${base}/complete`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ parts }) })
      setProgress(undefined)
      router.refresh()
    } catch (err) {
      setProgress(undefined)
      setError(err instanceof Error ? err.message : 'Upload failed.')
    }
  }

  return (
    <div style={{ margin: '16px 0', padding: 16, border: '1.5px dashed var(--theme-elevation-250)', borderRadius: 12 }}>
      <p style={{ margin: '0 0 8px', fontWeight: 600 }}>
        {status === 'ready' && filename ? `${filename} · ${size ? human(size) : ''}` : status === 'uploading' ? 'An upload was started and not finished.' : 'No file yet'}
      </p>
      <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--theme-elevation-600)' }}>
        Stored privately on R2 · MP4, WEBM, MOV, PDF, PPTX, DOCX, XLSX, ZIP, notebooks · up to 5 GB. Learners open it through the course with a link that expires after 15 minutes.
      </p>
      {progress === undefined ? (
        <label style={{ display: 'inline-flex', alignItems: 'center', height: 34, padding: '0 14px', borderRadius: 999, background: 'var(--theme-text)', color: 'var(--theme-bg)', cursor: 'pointer' }}>
          {status === 'ready' ? 'Replace file' : 'Choose file'}
          <input type="file" hidden onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
        </label>
      ) : (
        <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
          <div style={{ height: 4, background: 'var(--theme-elevation-100)', borderRadius: 2 }}>
            <div style={{ width: `${progress}%`, height: 4, background: 'var(--theme-success-500)', borderRadius: 2 }} />
          </div>
          <span style={{ fontSize: 12 }}>Uploading {progress}%</span>
        </div>
      )}
      {error ? (
        <p role="alert" style={{ margin: '8px 0 0', color: 'var(--theme-error-500)' }}>
          {error}
        </p>
      ) : null}
    </div>
  )
}
