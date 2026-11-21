import { whitespaceLearningCall, type WhitespaceLearningTransport } from './client'
import { clearedSessionCookie, WHITESPACE_LEARNING_SESSION_COOKIE, readCookie } from './cookies'
import { forgetSession } from './session'

/**
 * End a Whitespace Learning session: revoke it at api-edge (POST /v1/auth/logout), forget it
 * here, and return the Set-Cookie that removes it from the browser. A failed
 * revoke still clears the cookie: the person asked to leave.
 */
export async function endSession(
  transport: WhitespaceLearningTransport,
  headers: Headers,
  secure: boolean,
): Promise<{ revoked: boolean; setCookie: string }> {
  const token = readCookie(headers, WHITESPACE_LEARNING_SESSION_COOKIE)
  let revoked = false
  if (token) {
    const result = await whitespaceLearningCall(transport, '/v1/auth/logout', { token, method: 'POST' })
    revoked = result.ok || result.status === 401
    await forgetSession(token)
  }
  return { revoked, setCookie: clearedSessionCookie(secure) }
}
