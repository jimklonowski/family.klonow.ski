// What every answer from the Worker tells the browser, and the content policy a page goes out
// with. Plain values and functions with nothing of Nuxt's in them, so tests/headers.test.mjs can
// load this file as it is. server/middleware/gate.ts sends the first list; server/plugins/
// pageHeaders.ts sends the policy.
//
// Not covered: the app's own compiled files (`/_nuxt/**`, the fonts, the preview pictures).
// Cloudflare serves those before the Worker runs, and they hold nothing about the family.

/** Sent with every answer: pages, data, document images, redirects and refusals. */
export const RESPONSE_HEADERS: Record<string, string> = {
  // A file is what its content type says it is, never what a browser guesses from its bytes.
  'X-Content-Type-Options': 'nosniff',
  // No other site may show these pages inside a frame (the policy's frame-ancestors says the
  // same to newer browsers).
  'X-Frame-Options': 'DENY',
  // A link out to an archive carries no word of where it was clicked. Within the site the
  // address is still sent, and so is the Origin of the PIN form's request.
  'Referrer-Policy': 'same-origin',
  // The site uses none of these, so nothing running in it may ask for them.
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()'
}

/**
 * Sent as well outside development: for a year, the browser asks for this host over https only.
 * Held back in development because it is kept per hostname, not per port, and the development
 * hostname is shared with projects that may be plain http.
 */
export const HTTPS_ONLY_HEADER = ['Strict-Transport-Security', 'max-age=31536000'] as const

/** A new value for one page's policy: 16 random bytes, never used twice. */
export function newNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return btoa(String.fromCharCode(...bytes))
}

/**
 * The content policy of one page. Everything the site runs, shows or talks to is its own:
 *
 * - scripts: the app's own files, and the few inline ones the page is rendered with, which carry
 *   this page's nonce. An inline script without it does not run.
 * - styles: the app's own, and inline ones (Nuxt UI and the fan chart write style attributes).
 * - pictures: the app's own, `data:` (icons are drawn from them) and `blob:`.
 * - sound: the app's own and `blob:` (a spoken name is fetched, then played from memory).
 * - requests and forms: this site only, so nothing on a page can send the family's data elsewhere.
 * - no plugins, no frames around the page, no `<base>` pointing somewhere else.
 *
 * Cloudflare adds a small script of its own to each page (its check for automated visitors); it
 * reads the nonce from this header and uses it, and its files are under this site's own
 * `/cdn-cgi/`.
 */
export function contentPolicy(nonce: string): string {
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}'`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `font-src 'self' data:`,
    `media-src 'self' blob:`,
    `connect-src 'self'`,
    `worker-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`
  ].join('; ')
}

/**
 * Marks each `<script>` in a piece of the page's own markup with the nonce. Only for the parts
 * Nuxt writes (the head and the scripts after the body), never for anything made from data: a
 * script that got in some other way must stay without the nonce, and so not run.
 */
export function withNonce(html: string, nonce: string): string {
  return html.replace(/<script(?=[\s>])(?![^>]*\snonce=)/gi, `<script nonce="${nonce}"`)
}
