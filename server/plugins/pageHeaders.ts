// A rendered page goes out with a content policy (server/utils/headers.ts), and without the
// `x-powered-by` header Nuxt adds: what the site is built with is nobody's business.
//
// The policy allows inline scripts only by a nonce, new for each page. Nuxt writes a few inline
// scripts into every page (the display mode before first paint, the import map, the app's
// settings); each is given the nonce here, in the head and after the body. The body itself is
// left alone: it is the only part made from components, and nothing in it is a script.
//
// Not in development: Vite's own client needs inline scripts and a socket the policy would
// refuse. `pnpm preview` runs the built Worker, policy and all.
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('render:html', (html, { event }) => {
    if (import.meta.dev) return
    const nonce = newNonce()
    html.head = html.head.map(part => withNonce(part, nonce))
    html.bodyPrepend = html.bodyPrepend.map(part => withNonce(part, nonce))
    html.bodyAppend = html.bodyAppend.map(part => withNonce(part, nonce))
    setResponseHeader(event, 'Content-Security-Policy', contentPolicy(nonce))
  })

  nitro.hooks.hook('render:response', (response) => {
    if (response.headers) delete response.headers['x-powered-by']
  })
})
