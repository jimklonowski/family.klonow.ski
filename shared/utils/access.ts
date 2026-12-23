// What a visitor without the family cookie may ask for. Everything else is behind the PIN
// (server/middleware/gate.ts). Kept here, apart from the middleware, so node can test the list.

import { SITE_PAGES, cardImagePath } from './pages.ts'

/**
 * Exact paths anyone may read. The last are the link-preview pictures, one per page
 * (public/og/*.png): a messaging app fetches them with no cookie. They are drawn from page names
 * alone (scripts/make-og.mjs), and only the ones the page list names are open.
 */
const OPEN_PATHS = new Set(['/unlock', '/api/unlock', '/favicon.svg', '/favicon.ico', '/robots.txt', ...SITE_PAGES.map(cardImagePath)])

/**
 * Path prefixes anyone may read: the app's own compiled code and styles, its fonts and icons, and
 * the dev server's plumbing. None of them carries anything about the family; that all comes from
 * /api/family and /evidence/**, which are not listed here.
 */
const OPEN_PREFIXES = ['/_nuxt/', '/_fonts/', '/api/_nuxt_icon/', '/__nuxt', '/_vercel/', '/.well-known/']

/** `path` is the request path with or without its query string. */
export function isOpenPath(path: string): boolean {
  const p = path.split('?')[0] ?? ''
  return OPEN_PATHS.has(p) || OPEN_PREFIXES.some(prefix => p.startsWith(prefix))
}

/** A request for data or a file, as opposed to a page: refused with 401 instead of a redirect. */
export function isDataPath(path: string): boolean {
  return path.startsWith('/api/') || path.startsWith('/evidence/')
}
