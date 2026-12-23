import type { H3Event } from 'h3'

// Reads from the private content bucket (wrangler.jsonc `CONTENT`): family.json and evidence/**,
// put there by `pnpm content:push:local` / `:remote`. Only the gated routes call this; the gate
// (server/middleware/gate.ts) has already refused anyone without the family cookie.

/** Streams one object, honouring If-None-Match. 404 when it is not in the bucket. */
export async function sendContent(event: H3Event, key: string, cacheControl: string): Promise<ReadableStream | null> {
  const bucket = cloudflareEnv(event).CONTENT
  if (!bucket) {
    throw createError({ statusCode: 503, statusMessage: 'No content bucket', message: 'The content bucket is not bound.' })
  }
  const object = await bucket.get(key)
  if (!object) {
    throw createError({ statusCode: 404, statusMessage: 'Not found', message: `Nothing at ${key}. Has the content been pushed?` })
  }

  const headers = new Headers()
  object.writeHttpMetadata(headers)
  const type = headers.get('content-type')
  if (type) setHeader(event, 'Content-Type', type)
  setHeader(event, 'ETag', object.httpEtag)
  // `private`: a shared cache must never hold a copy that would outlive the PIN check.
  setHeader(event, 'Cache-Control', cacheControl)

  if (getHeader(event, 'if-none-match') === object.httpEtag) {
    setResponseStatus(event, 304)
    return null
  }
  setHeader(event, 'Content-Length', object.size)
  return object.body
}
