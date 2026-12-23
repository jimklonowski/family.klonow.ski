// The family PIN's gate. Every request passes here first. Without the family cookie a visitor can
// read only what shared/utils/access.ts lists (the unlock page, the app's own code and the
// link-preview pictures); a page request is sent to /unlock, a request for data or a document
// image gets 401. The redirect keeps the page asked for in `next`, which is also how a shared
// link gets that page's preview card (app/app.vue).
//
// The family's data never sits in a public file: Cloudflare serves the files in .output/public
// before this Worker runs, so nothing there could be guarded (see wrangler.jsonc).
export default defineEventHandler((event) => {
  // Belt and braces with the robots meta tag: nothing on this host is for a search engine.
  setHeader(event, 'X-Robots-Tag', 'noindex, nofollow')

  const path = event.path
  if (isOpenPath(path) || hasFamilySession(event)) return

  if (isDataPath(path)) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: 'Enter the family PIN first.' })
  }
  const next = safeNext(path)
  return sendRedirect(event, next === '/' ? '/unlock' : `/unlock?next=${encodeURIComponent(next)}`, 302)
})
