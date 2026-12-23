// Small pure helpers over the family's data: the prose markup, names, lookups. No state.

export const LINE_IDS: readonly LineId[] = ['klonowski', 'ott', 'anderson', 'perkio']

/** A piece of a paragraph: plain text, **bold**, *emphasis*, `code` (something to type, or a file
 *  name), or a [[A-4|person link]]. */
export interface RichSegment {
  text: string
  kind: 'text' | 'bold' | 'em' | 'code' | 'person'
  person?: PersonId
}

// `code` comes first: a search term such as `Klonowsk*` holds an asterisk that is not emphasis.
const MARKUP = /`([^`]+)`|\[\[(A-\d+)\|([^\]]+)\]\]|\*\*([^*]+)\*\*|\*([^*]+)\*/g

/** One paragraph of the research folder's prose, split into segments. A link to someone who is
 *  not in the tree comes out as plain text. */
export function richSegments(text: string, people: Record<string, Person>): RichSegment[] {
  const out: RichSegment[] = []
  let last = 0
  for (const m of text.matchAll(MARKUP)) {
    if (m.index > last) out.push({ kind: 'text', text: text.slice(last, m.index) })
    if (m[1]) out.push({ kind: 'code', text: m[1] })
    else if (m[2] && m[3]) {
      out.push(people[m[2]] ? { kind: 'person', text: m[3], person: m[2] as PersonId } : { kind: 'text', text: m[3] })
    }
    else if (m[4]) out.push({ kind: 'bold', text: m[4] })
    else if (m[5]) out.push({ kind: 'em', text: m[5] })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) })
  return out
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

/** The person with this Ahnentafel number, if they are in the tree. */
export function personN(family: Family, n: number): Person | undefined {
  return family.people[`A-${n}`]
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
