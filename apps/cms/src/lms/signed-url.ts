// Short-lived links to private lesson files (whitespacelearning-lms WS2).
// A link is /api/lesson-files/<id>/raw?exp=<unix seconds>&sig=<hex>, where sig
// is HMAC-SHA256 over "<id>.<exp>" with the CMS's secret. The raw route checks
// the signature and the expiry, so the bytes never need a session cookie and a
// copied link stops working after LINK_TTL_SECONDS. Pure (Web Crypto only):
// tests/cms exercises it.

export const LINK_TTL_SECONDS = 15 * 60

const encoder = new TextEncoder()

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(message)))
  return Array.from(mac, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** A signed path for a file, valid until now + ttl. */
export async function signFileLink(id: string, secret: string, nowSeconds: number, ttl = LINK_TTL_SECONDS): Promise<{ path: string; expiresAt: number }> {
  if (!secret) throw new Error('signFileLink needs a secret')
  const exp = Math.floor(nowSeconds) + ttl
  const sig = await hmacHex(secret, `${id}.${exp}`)
  return { path: `/api/lesson-files/${encodeURIComponent(id)}/raw?exp=${exp}&sig=${sig}`, expiresAt: exp }
}

/** True when sig is the signature of id and exp, and exp has not passed. */
export async function verifyFileLink(id: string, exp: string | null, sig: string | null, secret: string, nowSeconds: number): Promise<boolean> {
  if (!secret || !exp || !sig || !/^\d{1,12}$/.test(exp) || !/^[0-9a-f]{64}$/.test(sig)) return false
  if (Number(exp) < Math.floor(nowSeconds)) return false
  const expected = await hmacHex(secret, `${id}.${exp}`)
  let diff = 0
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i)
  return diff === 0
}

export type ByteRange = { offset: number; length: number }

/**
 * Parses a single "bytes=a-b" Range header against a file size. Returns
 * undefined for no header (send the whole file) and 'unsatisfiable' for a
 * range outside the file. Multi-range requests get the whole file.
 */
export function parseRange(header: string | null, size: number): ByteRange | 'unsatisfiable' | undefined {
  if (!header) return undefined
  const m = header.match(/^bytes=(\d*)-(\d*)$/)
  if (!m || (m[1] === '' && m[2] === '')) return undefined
  let start: number
  let end: number
  if (m[1] === '') {
    const suffix = Number(m[2])
    if (suffix === 0) return 'unsatisfiable'
    start = Math.max(0, size - suffix)
    end = size - 1
  } else {
    start = Number(m[1])
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1)
  }
  if (start >= size || start > end) return 'unsatisfiable'
  return { offset: start, length: end - start + 1 }
}

/** Upload parts are this big (the last may be smaller). R2 needs ≥5 MiB for every part but the last, and a Worker buffers one part in memory. */
export const PART_SIZE = 16 * 1024 * 1024
/** Largest file accepted: 5 GiB. */
export const MAX_FILE_BYTES = 5 * 1024 * 1024 * 1024

/** How many parts a file of this size uploads in. */
export const partCount = (size: number) => Math.max(1, Math.ceil(size / PART_SIZE))
