import type { H3Event } from 'h3'
import type { RateLimiter } from './cloudflare'

// The brakes on PIN guesses, through the Workers Rate Limiting bindings in wrangler.jsonc (the
// same pattern as jim.klonow.ski's server/utils/rateLimit.ts). There are two:
//
// - LIMIT_PIN: 5 tries a minute from one address.
// - LIMIT_PIN_ALL: 10 tries a minute from everyone together, for a guesser who spreads the tries
//   over many addresses. An address is checked against its own limit first, and a try refused
//   there is not counted here: one address cannot use up the family's share by itself.
//
// What they do and do not do: a PIN of four digits has ten thousand values. Ten tries a minute is
// 14,400 a day, and a binding counts in the location the request hit, so tries sent through many
// locations each get their own ten. The limits stop a casual visitor and slow a script from
// minutes to most of a day; they do not make a short PIN strong. What a guessing run cannot do is
// go unseen: every wrong PIN and every refusal is logged (`[gate]`, see logGate).
//
// Fail OPEN: a missing binding (a local proxy without one) is logged once and not enforced, and
// a binding that throws lets the request through. The PIN check itself still applies.

const warned = new Set<string>()

/** The caller's address as Cloudflare saw it (cf-connecting-ip is set by the edge, unspoofable). */
export function clientIp(event: H3Event): string {
  return getHeader(event, 'cf-connecting-ip') || getRequestIP(event, { xForwardedFor: false }) || 'unknown'
}

/**
 * One line in the Worker's log about the gate: what happened, from which address and country.
 * Logged as an object so the log's search can filter on its fields. Never what was typed: a
 * relative's slip is one digit away from the PIN.
 */
export function logGate(event: H3Event, level: 'log' | 'warn', what: string): void {
  console[level]({ message: `[gate] ${what}`, address: clientIp(event), country: getHeader(event, 'cf-ipcountry') ?? '' })
}

/** Counts one try against a limiter; false once its tries for the minute are used up. */
async function allowed(binding: RateLimiter | undefined, name: string, key: string): Promise<boolean> {
  if (!binding) {
    if (!warned.has(name)) {
      warned.add(name)
      console.warn(`[rate-limit] ${name} binding missing: that limit on PIN tries is not enforced`)
    }
    return true
  }
  try {
    return (await binding.limit({ key })).success
  }
  catch (err) {
    console.error(`[rate-limit] ${name} limit() failed`, err)
    return true
  }
}

/** Refuses with 429 once this address, or everyone together, has used up the minute's PIN tries. */
export async function enforcePinLimit(event: H3Event): Promise<void> {
  const env = cloudflareEnv(event)
  let over = ''
  if (!(await allowed(env.LIMIT_PIN, 'LIMIT_PIN', `pin:${clientIp(event)}`))) over = 'this address'
  else if (!(await allowed(env.LIMIT_PIN_ALL, 'LIMIT_PIN_ALL', 'pin:all'))) over = 'everyone together'
  if (!over) return

  logGate(event, 'warn', `PIN try refused: too many from ${over}`)
  setHeader(event, 'Retry-After', 60)
  throw createError({ statusCode: 429, statusMessage: 'Too many tries', message: 'Too many tries. Wait a minute and try again.' })
}
