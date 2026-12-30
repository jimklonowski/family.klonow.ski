// What the reader has open, as the address says it: `?p=A-12` a person's panel, `?doc=…` a document
// in the viewer, `?root=12` the ancestor at the centre of the fan, `?place=…` a place on the map.
// So the browser's Back closes what was opened, a reload keeps the reader's place, and a link can
// be sent to a relative ("look at this document").
//
// An address is seen by more than the family: it is in the message that carries it, and it passes
// through `next=` on the unlock page. So it holds nothing that reads as family history. A person
// is their number in the tree; a document and a place go by a short name made from their own
// (`addressId`), which says nothing about them.

/** A page's query, as the router holds it. */
export type AddressQuery = Record<string, string | null | (string | null)[] | undefined>

/** What is open. `doc` and `place` are address ids; '' and a `root` of 1 are nothing to say. */
export interface AddressOpen {
  person: string
  doc: string
  root: number
  place: string
}

/** The parameters this file owns. A page's own (`at`, `q`, `for`) are left as they are. */
export const ADDRESS_KEYS = ['p', 'doc', 'root', 'place'] as const

/** The fan's centre is the tree's to show, and a picked place the map's. */
const TREE = '/'
const PLACES = '/places'
const ARTIFACTS = '/artifacts'

const bare = (path: string) => (path.split(/[?#]/)[0] ?? '').replace(/\/+$/, '') || '/'

/**
 * A short name for something, made from its own and saying nothing about it: the same every time,
 * so a link still opens the same document after others are added. (A 53-bit hash, in base 36.)
 */
export function addressId(name: string): string {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < name.length; i++) {
    const c = name.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return ((b & 0x1fffff) * 4294967296 + (a >>> 0)).toString(36)
}

/** A document's name in an address: from its file's name, which stays the same between builds. */
export function artifactAddressId(a: Pick<Artifact, 'file'>): string {
  return addressId(`doc:${a.file}`)
}

/** A place's name in an address. */
export function placeAddressId(id: string): string {
  return addressId(`place:${id}`)
}

interface AddressBook {
  /** Address id to the document's index in `Family.artifacts`. */
  docs: Map<string, number>
  /** Address id to the place's id. */
  places: Map<string, string>
}

const books = new WeakMap<object, AddressBook>()

/** Which document and which place each address id means. Worked out once for each copy of the data. */
export function addressBook(family: Pick<Family, 'artifacts' | 'places'>): AddressBook {
  let book = books.get(family)
  if (!book) {
    book = {
      docs: new Map(family.artifacts.map((a, i) => [artifactAddressId(a), i])),
      places: new Map(Object.keys(family.places).map(id => [placeAddressId(id), id]))
    }
    books.set(family, book)
  }
  return book
}

/**
 * The query of a page with these things open: the page's own parameters as they were, and ours
 * written afresh, always in the same order.
 */
export function addressQuery(path: string, query: AddressQuery, open: AddressOpen): AddressQuery {
  const next: AddressQuery = {}
  for (const [key, value] of Object.entries(query)) {
    if (!(ADDRESS_KEYS as readonly string[]).includes(key)) next[key] = value
  }
  const page = bare(path)
  if (open.person) next.p = open.person
  if (open.doc) next.doc = open.doc
  if (page === TREE && open.root > 1) next.root = String(open.root)
  if (page === PLACES && open.place) next.place = open.place
  return next
}

const one = (value: AddressQuery[string]) => (Array.isArray(value) ? value[0] : value) || ''

/**
 * What an address says is open. `root` and `place` are only said on the page that shows them:
 * elsewhere they come back undefined, and whatever was open stays.
 */
export function addressSays(path: string, query: AddressQuery): { person: string, doc: string, root?: number, place?: string } {
  const page = bare(path)
  const n = Number(one(query.root))
  return {
    person: /^A-[1-9]\d*$/.test(one(query.p)) ? one(query.p) : '',
    doc: one(query.doc),
    ...(page === TREE ? { root: Number.isInteger(n) && n > 1 ? n : 1 } : {}),
    ...(page === PLACES ? { place: one(query.place) } : {})
  }
}

/** Whether two queries say the same, in whatever order. */
export function sameQuery(a: AddressQuery, b: AddressQuery): boolean {
  const said = (q: AddressQuery) => Object.entries(q)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => JSON.stringify([key, value]))
    .sort()
    .join()
  return said(a) === said(b)
}

/**
 * The link to send for one thing: the page it belongs on, with only that open. A person opens
 * over the tree, a document over the Artifacts page, a place on the map.
 */
export function addressLink(to: { person: string } | { artifact: Pick<Artifact, 'file'> } | { place: string }): string {
  if ('person' in to) return `${TREE}?p=${encodeURIComponent(to.person)}`
  if ('artifact' in to) return `${ARTIFACTS}?doc=${artifactAddressId(to.artifact)}`
  return `${PLACES}?place=${placeAddressId(to.place)}`
}
