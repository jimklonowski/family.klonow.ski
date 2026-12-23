import type { H3Event } from 'h3'

// The brake on PIN guesses: 5 a minute per address, through the Workers Rate Limiting binding in
// wrangler.jsonc (the same pattern as jim.klonow.ski's server/utils/rateLimit.ts). The binding
// counts in the location the request hit and answers at once.
//
// What it does and does not do: a PIN of four digits has ten thousand values, and five tries a
// minute from one address is still 7,200 a day. The limit stops a casual visitor and slows a
// script; it does not make a short PIN strong. A longer PIN (up to 8 digits) is the real fix if
// that ever matters.
//
// Fails OPEN: a missing binding (a local proxy without one) is logged once and not enforced, and
// a binding that throws lets the request through. The PIN check itself still applies.

let warned = false

/** The caller's address as Cloudflare saw it (cf-connecting-ip is set by the edge, unspoofable). */
export function clientIp(event: H3Event): string {
  return getHeader(event, 'cf-connecting-ip') || getRequestIP(event, { xForwardedFor: false }) || 'unknown'
}

/** Refuses with 429 once this address has used up its PIN tries for the minute. */
export async function enforcePinLimit(event: H3Event): Promise<void> {
  const binding = cloudflareEnv(event).LIMIT_PIN
  if (!binding) {
    if (!warned) {
      warned = true
      console.warn('[rate-limit] LIMIT_PIN binding missing: PIN tries are not limited')
    }
    return
  }
  let success: boolean
  try {
    ({ success } = await binding.limit({ key: `pin:${clientIp(event)}` }))
  }
  catch (err) {
    console.error('[rate-limit] limit() failed', err)
    return
  }
  if (!success) {
    setHeader(event, 'Retry-After', 60)
    throw createError({ statusCode: 429, statusMessage: 'Too many tries', message: 'Too many tries. Wait a minute and try again.' })
  }
}
