// Small pure helpers over the family's data: the prose markup, names, lookups. No state.
import { oldMoney } from './money.ts'
import type { OldMoney } from './money.ts'

export const LINE_IDS: readonly LineId[] = ['klonowski', 'ott', 'anderson', 'perkio']

/** A piece of a paragraph: plain text, **bold**, *emphasis*, `code` (something to type, or a file
 *  name), or a link: to a person, a note, a place, or an old amount of money. */
export interface RichSegment {
  text: string
  kind: 'text' | 'bold' | 'em' | 'code' | 'person' | 'note' | 'place' | 'money'
  person?: PersonId
  /** The id of the note or the place. */
  ref?: string
  money?: OldMoney
  /** What a **bold** or *emphasis* holds, when it holds a link or `code`: `text` is then its words alone. */
  parts?: RichSegment[]
}

/** What a link can point at: the family's data, or as much of it as the caller has. */
export type RichSource = Pick<Family, 'people'> & Partial<Pick<Family, 'places' | 'notes'>>

// `code` comes first: a search term such as `Klonowsk*` holds an asterisk that is not emphasis.
const MARKUP = /`([^`]+)`|\[\[([^\]|]+)\|([^\]]+)\]\]|\*\*([^*]+)\*\*|\*([^*]+)\*/g

const has = (o: object | undefined, key: string): boolean => !!o && Object.hasOwn(o, key)

/** One `[[key|words]]` link. A key that names nothing here leaves the words as plain text: a
 *  person who is not in the tree, a note since removed, a kind of link a later build invents. */
function linked(key: string, text: string, from: RichSource): RichSegment {
  if (/^A-\d+$/.test(key)) return has(from.people, key) ? { kind: 'person', text, person: key as PersonId } : { kind: 'text', text }
  if (key.startsWith('note:') && has(from.notes, key.slice(5))) return { kind: 'note', text, ref: key.slice(5) }
  if (key.startsWith('place:') && has(from.places, key.slice(6))) return { kind: 'place', text, ref: key.slice(6) }
  const money = key.startsWith('$') ? oldMoney(key, text) : undefined
  return money ? { kind: 'money', text, money } : { kind: 'text', text }
}

/** **Bold** or *emphasis*. The names in a bold sentence are still links: without this the page
 *  prints `[[A-4|Otto]]` as it was typed. */
function styled(kind: 'bold' | 'em', inner: string, from: RichSource): RichSegment {
  if (!/\[\[|`/.test(inner)) return { kind, text: inner }
  const parts = richSegments(inner, from)
  return { kind, text: parts.map(s => s.text).join(''), parts }
}

/** One paragraph of the research folder's prose, split into segments. */
export function richSegments(text: string, from: RichSource): RichSegment[] {
  const out: RichSegment[] = []
  let last = 0
  for (const m of text.matchAll(MARKUP)) {
    if (m.index > last) out.push({ kind: 'text', text: text.slice(last, m.index) })
    if (m[1]) out.push({ kind: 'code', text: m[1] })
    else if (m[2] && m[3]) out.push(linked(m[2], m[3], from))
    else if (m[4]) out.push(styled('bold', m[4], from))
    else if (m[5]) out.push(styled('em', m[5], from))
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) })
  return out
}

/** The prose without its markup: for a clipped preview. */
export function plainText(text: string, from: RichSource): string {
  return richSegments(text, from).map(s => s.text).join('')
}

// ---------- notes that open on a mention ----------
// A note or a place can list the words that stand for it (`match`). The first time one of them
// turns up in a text, it opens the card, with nothing marked in the prose: write the note once
// and every story that uses the word has it.

/** Finds the listed words in plain text, and says which card each one opens. */
export interface NoteMatcher {
  pattern: RegExp
  /** Lower-cased word → `note:id` or `place:id`. */
  cards: Map<string, string>
}

const matchers = new WeakMap<object, NoteMatcher | null>()

/** The matcher for this family's notes and places; null when none of them lists a word. */
export function noteMatcher(from: RichSource): NoteMatcher | null {
  const made = matchers.get(from)
  if (made !== undefined) return made
  const cards = new Map<string, string>()
  const list = (prefix: string, all: Record<string, { match?: string[] }> | undefined) => {
    for (const [id, item] of Object.entries(all ?? {})) {
      for (const word of item.match ?? []) {
        const w = word.trim().toLowerCase()
        // Two notes that list the same word: the first one keeps it.
        if (w && !cards.has(w)) cards.set(w, `${prefix}:${id}`)
      }
    }
  }
  list('note', from.notes)
  list('place', from.places)
  let matcher: NoteMatcher | null = null
  if (cards.size) {
    // Longest first, so "barrel maker" is not read as "barrel".
    const words = [...cards.keys()].sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'))
    // Whole words only, in any case, with a plural's ending allowed: "coopers", "marshes".
    matcher = { cards, pattern: new RegExp(`(?<![\\p{L}\\p{N}])(${words.join('|')})(?:e?s)?(?![\\p{L}\\p{N}])`, 'giu') }
  }
  matchers.set(from, matcher)
  return matcher
}

/** `note:id` or `place:id` for a linked segment; '' for anything else. */
function cardOf(s: RichSegment): string {
  return (s.kind === 'note' || s.kind === 'place') && s.ref ? `${s.kind}:${s.ref}` : ''
}

/**
 * The paragraphs of one text with the first mention of each listed word turned into its card.
 * A card the prose already links by hand is left to that link, wherever it comes; `skip` names
 * cards not to open at all (`note:cooper`): the one this text is itself the body of.
 */
export function withNotes(paras: RichSegment[][], matcher: NoteMatcher | null, skip: Iterable<string> = []): RichSegment[][] {
  if (!matcher) return paras
  const seen = new Set(skip)
  for (const p of paras) for (const s of p) for (const x of [s, ...(s.parts ?? [])]) if (cardOf(x)) seen.add(cardOf(x))

  return paras.map(p => p.flatMap((s): RichSegment[] => {
    if (s.kind !== 'text') return [s]
    const out: RichSegment[] = []
    let last = 0
    for (const m of s.text.matchAll(matcher.pattern)) {
      const word = m[1]!.toLowerCase().replace(/\s+/g, ' ')
      const card = matcher.cards.get(word)
      if (!card || seen.has(card)) continue
      seen.add(card)
      if (m.index > last) out.push({ kind: 'text', text: s.text.slice(last, m.index) })
      const cut = card.indexOf(':')
      out.push({ kind: card.slice(0, cut) as 'note' | 'place', text: m[0], ref: card.slice(cut + 1) })
      last = m.index + m[0].length
    }
    if (!out.length) return [s]
    if (last < s.text.length) out.push({ kind: 'text', text: s.text.slice(last) })
    return out
  }))
}

/** Blank-line separated paragraphs. */
export function paragraphs(text: string | undefined | null): string[] {
  return String(text ?? '').split(/\n\n+/).map(p => p.trim()).filter(Boolean)
}

/** Two letters for a monogram: given name and, when it is a real surname, the surname. */
export function initials(p: Pick<Person, 'given' | 'surname'>): string {
  const first = (p.given || '?')[0] ?? '?'
  const second = p.surname && /^[A-Za-zÀ-ž]/.test(p.surname) ? p.surname[0] : ''
  return (first + second).toUpperCase()
}

/** The surname as the fan prints it: an unsure one is `Raul?`, not `Raul (?)`. */
export function fanSurname(p: Pick<Person, 'surname'>): string {
  return p.surname.replace(/\s*\(\?\)/, '?')
}

/** Cut to `n` characters with an ellipsis. */
export function clip(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, Math.max(1, n - 1)).trimEnd()}…` : s
}

/** Lower case without accents, for matching a typed name. */
export function fold(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/** "Maternal great-grandfather (father of Ina)" → "Maternal great-grandfather". */
export function shortRelation(p: Pick<Person, 'relation'>): string {
  return p.relation.replace(/\s*\(.*\)$/, '').replace('Subject (Proband)', 'The starting point').replace(/^Subject$/, 'The starting point')
}

/** What to print under a name when there are no years. */
export function lifespan(p: Pick<Person, 'years' | 'living'>): string {
  return p.years || (p.living ? 'living' : '')
}

/**
 * A person in brief, as label and value: born, died, buried, lived, and the other names the
 * records use. The person's panel shows all of it; the card over their name, the rows in `only`.
 */
export function personBrief(x: Person, family: Pick<Family, 'places'>, only?: readonly string[]): [string, string][] {
  const placeName = (id: string) => family.places[id]?.name ?? ''
  const out: [string, string][] = []
  if (x.b) out.push(['Born', `${x.b}${x.bp ? `, ${x.bpNote || placeName(x.bp)}` : ''}`])
  else if (x.bp && !x.living) out.push(['Born', x.bpNote || placeName(x.bp)])
  if (x.d) out.push(['Died', `${x.d}${x.dp ? `, ${placeName(x.dp)}` : ''}`])
  if (x.bur) out.push(['Buried', placeName(x.bur)])
  if (x.lived.length) out.push(['Lived', x.lived.map(placeName).join('; ')])
  if (x.names?.length) out.push(['Also', x.names.join(' · ')])
  return only ? out.filter(([label]) => only.includes(label)) : out
}

/** The person with this Ahnentafel number, if they are in the tree. */
export function personN(family: Family, n: number): Person | undefined {
  return family.people[`A-${n}`]
}

/**
 * The family lines a document or a task touches: its own and those of everyone it is about, in
 * the usual order. A marriage record is on both spouses' lines.
 */
export function linesOf(thing: { line: string | null, people: readonly string[] }, people: Record<string, Person>): LineId[] {
  const lines = new Set<string | null>([thing.line, ...thing.people.map(id => people[id]?.line ?? null)])
  return LINE_IDS.filter(line => lines.has(line))
}

/** The class that sets `--c` to a line's color (main.css). */
export function kinClass(line: string | null | undefined): string {
  return `kin-${line || 'root'}`
}

export const EVENT_KINDS: Record<string, string> = {
  birth: 'Birth',
  death: 'Death',
  marriage: 'Marriage',
  arrival: 'Arrival',
  census: 'Census',
  papers: 'Papers',
  move: 'Move',
  dna: 'DNA',
  story: 'Story'
}
