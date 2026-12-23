// The family PIN's shape, shared by the form (app/pages/unlock.vue) and the route that checks it
// (server/api/unlock.post.ts). The PIN itself is a secret (NUXT_FAMILY_PIN), never in the code.

/** Digits only, 4 to 8 of them. */
export const PIN_PATTERN = /^\d{4,8}$/

export function isPinShaped(v: unknown): v is string {
  return typeof v === 'string' && PIN_PATTERN.test(v)
}

/**
 * Where to go after a right PIN: the page the visitor first asked for, if it is one of this
 * site's own paths. Anything else (another origin, a protocol-relative `//host`, a backslash
 * some browsers read as a slash, the unlock page itself) falls back to the front page, so the
 * `next` parameter cannot be used to bounce a relative to someone else's site.
 */
export function safeNext(v: unknown): string {
  if (typeof v !== 'string' || !v.startsWith('/') || v.startsWith('//') || v.includes('\\')) return '/'
  if (v === '/unlock' || v.startsWith('/unlock?') || v.startsWith('/api/')) return '/'
  return v
}
