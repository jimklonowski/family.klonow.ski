import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'

// The family cookie. A right PIN earns a token `v1.<expiry>.<signature>`: the expiry in seconds
// since 1970 and an HMAC-SHA256 of it under NUXT_SESSION_SECRET. Nothing is stored server-side;
// changing the secret signs everyone out. node:crypto comes with the Worker's nodejs_compat flag,
// and being synchronous it lets the gate check every request without awaiting.
//
// The token functions take the secret as an argument and use nothing of Nuxt's, so
// tests/session.test.mjs can load this file as it is.

export const SESSION_COOKIE = 'family'
/** A relative unlocks a device once and it stays unlocked for half a year. */
export const SESSION_DAYS = 180

const VERSION = 'v1'

function sign(secret: string, payload: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

/** Constant-time string comparison (both sides are hashed first, so lengths never leak). */
export function sameSecret(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

/** A token good until `expires` (seconds since 1970). */
export function mintToken(secret: string, expires: number): string {
  const payload = `${VERSION}.${Math.floor(expires)}`
  return `${payload}.${sign(secret, payload)}`
}

/** True for a token this secret signed that has not expired. `now` in seconds. */
export function verifyToken(secret: string, token: string | undefined, now = Date.now() / 1000): boolean {
  if (!secret || !token) return false
  const parts = token.split('.')
  if (parts.length !== 3) return false
  const [version, expires, signature] = parts as [string, string, string]
  if (version !== VERSION || !/^\d{1,12}$/.test(expires)) return false
  if (!sameSecret(signature, sign(secret, `${version}.${expires}`))) return false
  return Number(expires) > now
}

/**
 * The gate's two secrets, as text. Nuxt parses environment values on the way into the runtime
 * config, so a PIN of digits arrives as a number (and so would a secret of digits): read them
 * through here, never straight from useRuntimeConfig.
 */
export function gateSecrets(event: H3Event): { familyPin: string, sessionSecret: string } {
  const config = useRuntimeConfig(event)
  return { familyPin: String(config.familyPin ?? ''), sessionSecret: String(config.sessionSecret ?? '') }
}

/** Whether this request carries a good family cookie. False when the secret is not configured. */
export function hasFamilySession(event: H3Event): boolean {
  return verifyToken(gateSecrets(event).sessionSecret, getCookie(event, SESSION_COOKIE))
}

/** Sets the family cookie on the response. */
export function startFamilySession(event: H3Event): void {
  const { sessionSecret } = gateSecrets(event)
  const maxAge = SESSION_DAYS * 86400
  setCookie(event, SESSION_COOKIE, mintToken(sessionSecret, Date.now() / 1000 + maxAge), {
    httpOnly: true,
    // Plain-http localhost in development has to be able to keep the cookie.
    secure: !import.meta.dev || getRequestProtocol(event) === 'https',
    sameSite: 'lax',
    path: '/',
    maxAge
  })
}
