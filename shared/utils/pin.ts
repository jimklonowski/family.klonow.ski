// The family PIN's shape, shared by the form (app/pages/unlock.vue) and the route that checks it
// (server/api/unlock.post.ts). The PIN itself is a secret (NUXT_FAMILY_PIN), never in the code.

/** Digits only, 4 to 8 of them. */
export const PIN_PATTERN = /^\d{4,8}$/

export function isPinShaped(v: unknown): v is string {
  return typeof v === 'string' && PIN_PATTERN.test(v)
}

/**
 * Whether a path is the unlock page, however it is written: with a slash after it, a query or a
 * fragment. `/unlockx` and `/unlock/more` are other paths, and not pages of the site.
 */
export function isUnlockPath(path: string): boolean {
  return (path.split(/[?#]/)[0] ?? '').replace(/\/+$/, '') === '/unlock'
}

/**
 * Where to go after a right PIN: the page the visitor first asked for, if it is one of this
 * site's own paths. Anything else (another origin, a protocol-relative `//host`, a backslash
 * some browsers read as a slash, the unlock page itself) falls back to the front page, so the
 * `next` parameter cannot be used to bounce a relative to someone else's site, or back to the
 * form they have just filled in.
 */
export function safeNext(v: unknown): string {
  if (typeof v !== 'string' || !v.startsWith('/') || v.startsWith('//') || v.includes('\\')) return '/'
  if (isUnlockPath(v) || v.startsWith('/api/')) return '/'
  return v
}
