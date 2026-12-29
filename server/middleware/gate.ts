// The family PIN's gate. Every request passes here first. Without the family cookie a visitor can
// read only what shared/utils/access.ts lists (the unlock page, the app's own code and the
// link-preview pictures); a page request is sent to /unlock, a request for data or a document
// image gets 401. The redirect keeps the page asked for in `next`, which is also how a shared
// link gets that page's preview card (app/app.vue). A visitor who is already in and asks for the
// unlock page is sent on to the page they were going to: there is nothing left to unlock.
//
// Every answer also leaves with the headers of server/utils/headers.ts, set here because this is
// the one place every request passes, the refused ones included.
//
// The family's data never sits in a public file: Cloudflare serves the files in .output/public
// before this Worker runs, so nothing there could be guarded (see wrangler.jsonc).
export default defineEventHandler((event) => {
  // Belt and braces with the robots meta tag: nothing on this host is for a search engine.
  setHeader(event, 'X-Robots-Tag', 'noindex, nofollow')
  setHeaders(event, RESPONSE_HEADERS)
  if (!import.meta.dev) setHeader(event, ...HTTPS_ONLY_HEADER)

  const path = event.path
  const unlocked = hasFamilySession(event)
  if (unlocked && isUnlockPath(path)) return sendRedirect(event, safeNext(getQuery(event).next), 302)
  if (isOpenPath(path) || unlocked) return

  if (isDataPath(path)) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: 'Enter the family PIN first.' })
  }
  const next = safeNext(path)
  return sendRedirect(event, next === '/' ? '/unlock' : `/unlock?next=${encodeURIComponent(next)}`, 302)
})
