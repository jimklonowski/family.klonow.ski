// GET /evidence/<folder>/<file> → a document image, or a clip of how a name is said, from the
// private bucket. Behind the gate.
// The key is checked against the only shape the research folder produces (plain names, one or
// two levels, an image extension; the clips are say/<word>-<voice>.mp3), so the route cannot be used to read anything else.
const KEY = /^(?:[\w.-]+(?:\/[\w.-]+)?\.(?:jpe?g|png|webp|gif)|say\/[a-z]+-(?:wo)?man\.mp3)$/i

export default defineEventHandler((event) => {
  const path = getRouterParam(event, 'path') ?? ''
  if (!KEY.test(path) || path.includes('..')) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  // A document image never changes under the same name (a clip that is made again gets a new `?v=`);
  // a day in the reader's own cache.
  return sendContent(event, `evidence/${path}`, 'private, max-age=86400')
})
