// GET /api/family → the whole site's data (people, events, places, documents, summary), as the
// research folder's build wrote it. Behind the gate. `no-cache`: the browser keeps its copy but
// asks each time whether it is still current (the ETag), so a content push shows on next load.
export default defineEventHandler(event => sendContent(event, 'family.json', 'private, no-cache'))
