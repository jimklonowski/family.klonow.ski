// The site's search: every word the pages show, in one list, and which of it a query finds. A
// person's name and story, a document's title, caption and what to look for in it, an event, a
// place, a note, a chapter of the summary, an update, a research task. Worked out in the browser
// from the data the page already holds: nothing typed here is sent anywhere.
//
// Plain functions of the data, so node can test them (tests/search.test.mjs).
import { EVENT_KINDS, personBrief, plainText, shortRelation } from './familyText.ts'
import { formatDay } from './updates.ts'

export type SearchKind = 'person' | 'document' | 'event' | 'place' | 'note' | 'chapter' | 'update' | 'task'

/** The kinds, each with the name of its group, in the order that settles a tie between groups. */
export const SEARCH_KINDS: readonly { kind: SearchKind, label: string }[] = [
  { kind: 'person', label: 'People' },
  { kind: 'document', label: 'Documents' },
  { kind: 'event', label: 'Timeline' },
  { kind: 'place', label: 'Places' },
  { kind: 'note', label: 'Notes' },
  { kind: 'chapter', label: 'Summary' },
  { kind: 'update', label: 'Updates' },
  { kind: 'task', label: 'Tasks' }
]

/** One piece of an entry's words: its title, its caption, its story. */
interface SearchField {
  /** What the piece is called where a result quotes it: "What to look for". '' for the main text. */
  label: string
  text: string
  /** `text` as `foldSame` leaves it: the same length, so a place in one is the place in the other. */
  folded: string
  /** How much a word found here counts. */
  weight: number
  /** Searched but never quoted: a bag of other spellings, or words the result shows anyway. */
  hidden?: boolean
  /** For a person: the tab of their panel that holds these words. */
  tab?: 'story' | 'family' | 'sources' | 'find'
  /** For a document: these words are in its transcription, which the viewer keeps folded. */
  transcript?: boolean
}

/** One thing a search can find. `fields[0]` is its title. */
export interface SearchEntry {
  kind: SearchKind
  /** What opens it: a person's id, a document's index, an event's, the id of anything else. */
  id: string
  title: string
  /** The line under the title: "Census · 1910", "Great-grandfather · 1860–1931". */
  meta: string
  line: LineId | null
  fields: SearchField[]
}

/** A run of text, and whether it is one of the words searched for. */
export interface Marked {
  text: string
  hit: boolean
}

export interface SearchHit {
  entry: SearchEntry
  score: number
  title: Marked[]
  /** Where the quoted words are from, when that is not the entry's main text. */
  where: string
  /** A few words around the first find; the start of the main text when only the title matched. */
  snippet: Marked[]
  /** For a person: the tab the words are on. */
  tab?: SearchField['tab']
  /** For a document: the words are in its transcription. */
  transcript?: boolean
}

// Letters that Unicode does not take apart into a plain letter and an accent, and the curly
// quotes, which a keyboard types straight.
const FOLD: Record<string, string> = {
  'ł': 'l', 'Ł': 'l', 'ø': 'o', 'Ø': 'o', 'đ': 'd', 'Đ': 'd', 'ß': 's', 'æ': 'a', 'Æ': 'a', 'œ': 'o', 'Œ': 'o', 'þ': 't', 'Þ': 't', 'ð': 'd', 'Ð': 'd',
  '\u2018': '\'', '\u2019': '\'', '\u201C': '"', '\u201D': '"'
}

/**
 * Lower case, without accents, every kind of space a plain one: and exactly as long as it was, so
 * what is found in the folded text can be shown in the text itself. For text in Unicode's composed
 * form (`normalize('NFC')`), where an accented letter is one character.
 */
export function foldSame(s: string): string {
  return s
    .replace(/[\u0080-\uffff]/g, c => FOLD[c] ?? c.normalize('NFD').charAt(0).toLowerCase().charAt(0))
    .replace(/\s/g, ' ')
    .toLowerCase()
}

/** A letter or a digit, in folded text. Anything past ASCII counts: another alphabet's letters. */
function isWordCode(code: number): boolean {
  return (code >= 97 && code <= 122) || (code >= 48 && code <= 57) || code > 127
}

const EDGES = /^[^a-z0-9\u0080-\uffff]+|[^a-z0-9\u0080-\uffff]+$/g

/**
 * What a query asks for: its words, folded, and anything in "double quotes" as one phrase. Each
 * must be found, in any order. Empty for a query too short to mean anything.
 */
export function searchTerms(query: string): string[] {
  const out: string[] = []
  // An opening quote with no partner yet still starts a phrase: the reader is typing it.
  for (const m of foldSame(query.normalize('NFC')).matchAll(/"([^"]*)"?|(\S+)/g)) {
    const term = (m[1] ?? m[2] ?? '').replace(/ +/g, ' ').replace(EDGES, '')
    if (term && !out.includes(term)) out.push(term)
  }
  return out.join('').length < 2 ? [] : out
}

const isDigitCode = (code: number): boolean => code >= 48 && code <= 57

/**
 * Where `term` next starts a word in folded text, from `from` on; -1 when it does not. "bak"
 * finds "baker" and not "Zumbaker": a search is for the start of a word. A number is the whole
 * number: "1" finds "1 day" and "1st", not "1925".
 */
function findTerm(folded: string, term: string, from = 0): number {
  const number = /^\d+$/.test(term)
  let at = folded.indexOf(term, from)
  while (at >= 0 && ((at > 0 && isWordCode(folded.charCodeAt(at - 1))) || (number && isDigitCode(folded.charCodeAt(at + term.length))))) {
    at = folded.indexOf(term, at + 1)
  }
  return at
}

/** Where the word that holds `at` ends. */
function wordEnd(folded: string, at: number): number {
  let end = at
  while (end < folded.length && isWordCode(folded.charCodeAt(end))) end++
  return end
}

/** How a term is found in a field: where first, and whether anywhere as a whole word. */
function found(field: SearchField, term: string): { at: number, whole: boolean } | null {
  const first = findTerm(field.folded, term)
  if (first < 0) return null
  for (let at = first, tries = 0; at >= 0 && tries < 50; at = findTerm(field.folded, term, at + 1), tries++) {
    if (!isWordCode(field.folded.charCodeAt(at + term.length))) return { at: first, whole: true }
  }
  return { at: first, whole: false }
}

/**
 * `text` from `from` to `to`, cut into runs, with every word the terms find marked. A term marks
 * the whole word it starts: "horse" marks "horses".
 */
export function markTerms(text: string, folded: string, terms: readonly string[], from = 0, to = text.length): Marked[] {
  const ranges: [number, number][] = []
  for (const term of terms) {
    for (let at = findTerm(folded, term, from); at >= 0 && at < to; at = findTerm(folded, term, at + 1)) {
      ranges.push([at, Math.min(to, wordEnd(folded, at + term.length))])
    }
  }
  ranges.sort((a, b) => a[0] - b[0])
  const out: Marked[] = []
  let last = from
  for (const [start, end] of ranges) {
    if (end <= last) continue
    const begin = Math.max(start, last)
    if (begin > last) out.push({ text: text.slice(last, begin), hit: false })
    out.push({ text: text.slice(begin, end), hit: true })
    last = end
  }
  if (last < to) out.push({ text: text.slice(last, to), hit: false })
  return out
}

/** About `size` characters of a field around `at`, cut at spaces, with an ellipsis where cut. */
function excerpt(field: SearchField, terms: readonly string[], at: number, size: number): Marked[] {
  const { text, folded } = field
  let from = Math.max(0, at - Math.round(size / 3))
  let to = Math.min(text.length, from + size)
  // A text that ends inside the window gives its room to the words before.
  from = Math.max(0, Math.min(from, to - size))
  if (from > 0) {
    const space = folded.indexOf(' ', from)
    from = space >= 0 && space < at ? space + 1 : from
  }
  if (to < text.length) {
    const space = folded.lastIndexOf(' ', to)
    to = space > at ? space : to
  }
  const out = markTerms(text, folded, terms, from, to)
  if (from > 0) out.unshift({ text: '… ', hit: false })
  if (to < text.length) out.push({ text: ' …', hit: false })
  return out
}

/**
 * What a query finds in the index: kind by kind, the kind with the best find first, and best
 * first within each. Every term has to be somewhere in an entry; a find in a title counts for
 * more than one deep in a story, and a whole word for more than the start of one. `snippet`: how
 * many characters of the text to quote.
 */
export function searchFamily(index: readonly SearchEntry[], query: string, options: { snippet?: number } = {}): SearchHit[] {
  const terms = searchTerms(query)
  if (!terms.length) return []
  const size = options.snippet ?? 170
  const whole = terms.join(' ')
  const hits: SearchHit[] = []

  for (const entry of index) {
    let score = 0
    /** Per field: how many of the terms it holds, and where the first of them is. */
    const held = entry.fields.map(() => ({ terms: 0, at: Infinity }))
    let every = true
    for (const term of terms) {
      let best = 0
      entry.fields.forEach((field, i) => {
        const hit = found(field, term)
        if (!hit) return
        best = Math.max(best, field.weight * (hit.whole ? 1 : 0.75))
        held[i]!.terms++
        held[i]!.at = Math.min(held[i]!.at, hit.at)
      })
      if (!best) {
        every = false
        break
      }
      score += best
    }
    if (!every) continue
    if (terms.length > 1) {
      // The words in one text count for more than the same words scattered over several...
      score += Math.max(0, ...entry.fields.map((field, i) => (held[i]!.terms === terms.length ? field.weight / 2 : 0)))
      // ...and the words together, as typed, for more again.
      for (const field of entry.fields) if (findTerm(field.folded, whole) >= 0) score += field.weight
    }

    // Quote the text that holds the most of the words; the weightiest, where two hold as many.
    let quoted = -1
    entry.fields.forEach((field, i) => {
      if (i === 0 || field.hidden || !held[i]!.terms) return
      const better = quoted < 0 || held[i]!.terms > held[quoted]!.terms
        || (held[i]!.terms === held[quoted]!.terms && field.weight > entry.fields[quoted]!.weight)
      if (better) quoted = i
    })
    const main = entry.fields.find((f, i) => i > 0 && !f.hidden && f.text)
    const field = quoted >= 0 ? entry.fields[quoted]! : main
    const title = entry.fields[0]!
    hits.push({
      entry,
      score,
      title: markTerms(title.text, title.folded, terms),
      where: quoted >= 0 ? field!.label : '',
      snippet: field ? excerpt(field, terms, quoted >= 0 ? held[quoted]!.at : 0, size) : [],
      tab: quoted >= 0 ? field!.tab : undefined,
      transcript: quoted >= 0 ? field!.transcript : undefined
    })
  }

  // A kind stands where its best find puts it: a document whose title holds every word comes
  // before the people whose stories merely have them somewhere.
  const best = new Map<SearchKind, number>()
  for (const hit of hits) best.set(hit.entry.kind, Math.max(best.get(hit.entry.kind) ?? 0, hit.score))
  const order = new Map(SEARCH_KINDS.map((k, i) => [k.kind, i]))
  const rank = (hit: SearchHit) => best.get(hit.entry.kind)!
  // A stable sort: entries that score the same stay in the order of the data.
  return hits.sort((a, b) => (rank(b) - rank(a)) || (order.get(a.entry.kind)! - order.get(b.entry.kind)!) || (b.score - a.score))
}

/** The hits of `searchFamily` kind by kind, in the order they came. */
export function searchGroups(hits: readonly SearchHit[]): { kind: SearchKind, label: string, hits: SearchHit[] }[] {
  const groups = new Map<SearchKind, SearchHit[]>()
  for (const hit of hits) {
    const of = groups.get(hit.entry.kind)
    if (of) of.push(hit)
    else groups.set(hit.entry.kind, [hit])
  }
  return [...groups].map(([kind, of]) => ({ kind, label: SEARCH_KINDS.find(k => k.kind === kind)!.label, hits: of }))
}

// ---------- the index ----------

const indexes = new WeakMap<object, SearchEntry[]>()

/**
 * Everything the site shows of this family's data, as entries to search. Made once for each copy
 * of the data. It holds what the pages show and no more: of a living person, the story and the
 * family, as their panel does.
 */
export function searchIndex(family: Family): SearchEntry[] {
  const made = indexes.get(family)
  if (made) return made

  const plain = (text: string | undefined | null) => plainText(String(text ?? ''), family).normalize('NFC').trim()
  const field = (label: string, text: string | undefined | null, weight: number, more: Pick<SearchField, 'hidden' | 'tab'> = {}): SearchField => {
    const t = plain(text)
    return { label, text: t, folded: foldSame(t), weight, ...more }
  }
  /** A transcription is plain text: an asterisk or a bracket in it is on the page, not markup. */
  const words = (label: string, text: string | undefined, weight: number): SearchField => {
    const t = (text ?? '').normalize('NFC')
    return { label, text: t, folded: foldSame(t), weight, transcript: true }
  }
  /** The title first, then the fields that have words. */
  const entry = (kind: SearchKind, id: string, title: string, meta: string, line: LineId | null, weight: number, fields: SearchField[]): SearchEntry => {
    const head = field('', title, weight)
    return { kind, id, title: head.text, meta, line, fields: [head, ...fields.filter(f => f.text)] }
  }
  const names = (ids: readonly PersonId[]) => ids.map(id => family.people[id]?.name ?? '').join(', ')
  const placeName = (id: string) => family.places[id]?.name ?? ''

  const out: SearchEntry[] = []

  for (const p of Object.values(family.people).sort((a, b) => a.n - b.n)) {
    const meta = [shortRelation(p), p.years].filter(Boolean).join(' · ')
    out.push(entry('person', p.id, p.name, meta, p.line, 12, [
      field('', `${p.aka} ${p.given} ${p.surname} ${(p.names ?? []).join(' ')}`, 9, { hidden: true }),
      field('', meta, 4, { hidden: true }),
      field('', p.story, 3, { tab: 'story' }),
      field('', p.note, 3, { tab: 'story' }),
      field('In brief', personBrief(p, family).map(([k, v]) => `${k} ${v}`).join('. '), 4, { tab: 'story' }),
      field('The name', p.origin ? family.origins?.[p.origin] : '', 2, { tab: 'story' }),
      field('The rest of the family', p.family, 2, { tab: 'family' }),
      ...(p.living
        ? []
        : [field('Research notes', p.record, 2, { tab: 'sources' }), field('What would take this further', p.need, 1.5, { tab: 'find' })])
    ]))
  }

  for (const a of family.artifacts) {
    const s = a.source
    out.push(entry('document', String(a.i), a.title, [a.kind, a.year].filter(Boolean).join(' · '), a.line, 10, [
      field('', a.caption, 5),
      field('What to look for', a.look, 5),
      field('', [a.kind, a.year].filter(Boolean).join(' '), 4, { hidden: true }),
      field('', names(a.people), 3, { hidden: true }),
      words('Transcription', a.transcript?.english ?? a.transcript?.text, 4),
      words('As written', a.transcript?.english ? a.transcript.text : '', 3.5),
      field('What it is', [s?.type, s?.form].filter(Boolean).join('. '), 3),
      field('Where it was found', [s?.where, a.credit].filter(Boolean).join('. '), 2),
      field('To find it again', s?.find, 2),
      field('How far to trust it', [s?.trust?.label, s?.trust?.text, s?.doubt?.label, s?.doubt?.text].filter(Boolean).join('. '), 1.5),
      field('A better picture', [s?.better?.label, s?.better?.text].filter(Boolean).join('. '), 1),
      field('The file', a.file, 1)
    ]))
  }

  for (const e of family.events) {
    const kind = EVENT_KINDS[e.kind] ?? ''
    out.push(entry('event', String(e.i), e.title, [`${e.approx ? 'about ' : ''}${e.date}`, kind].filter(Boolean).join(' · '), e.line, 8, [
      field('', e.text, 4),
      field('', `${e.date} ${kind}`, 4, { hidden: true }),
      field('', `${names(e.people)} ${placeName(e.place)}`, 2, { hidden: true })
    ]))
  }

  for (const place of Object.values(family.places)) {
    const time = (t: PlaceTime | undefined) => (t ? [t.when, t.name, t.text].filter(Boolean).join('. ') : '')
    out.push(entry('place', place.id, place.name, 'Place', null, 10, [
      field('', place.note, 4),
      field('', (place.match ?? []).join(' '), 6, { hidden: true }),
      field('Then', time(place.then), 3),
      field('Today', time(place.now), 3)
    ]))
  }

  for (const note of Object.values(family.notes ?? {})) {
    out.push(entry('note', note.id, note.title, note.label, null, 10, [
      field('', note.text, 4),
      field('', `${note.also} ${note.match.join(' ')}`, 8, { hidden: true })
    ]))
  }

  for (const c of family.summary) {
    out.push(entry('chapter', c.id, c.title, 'Summary', c.line ?? null, 8, [
      field('', [c.text, ...(c.list ?? []), c.after].filter(Boolean).join('\n\n'), 3)
    ]))
  }

  for (const u of family.updates ?? []) {
    const day = formatDay(u.date, true)
    out.push(entry('update', u.id, u.title, [day, u.kindLabel].filter(Boolean).join(' · '), null, 6, [
      field('', u.text, 2.5),
      field('', `${day} ${u.kindLabel}`, 2, { hidden: true }),
      field('', names(u.people), 1.5, { hidden: true })
    ]))
  }

  for (const t of family.research?.tasks ?? []) {
    out.push(entry('task', t.id, t.title, 'Research task', t.line, 6, [
      field('', t.opens, 3),
      field('What to read on the page', t.look, 3),
      field('Where to search', t.go.map(g => [g.label, g.note].filter(Boolean).join(': ')).join('. '), 1.5),
      field('', `${names(t.people)} ${t.files.map(f => f.file).join(' ')}`, 1.5, { hidden: true })
    ]))
  }

  indexes.set(family, out)
  return out
}
