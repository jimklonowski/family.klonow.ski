// The Glossary page's lists: the notes behind the dotted words, how to say the hard names, and
// where the surnames come from. All three are otherwise met one at a time, on a card over the
// prose or in a person's panel; here they are whole, in order. The words are the research
// folder's (site/notes.mjs, say.mjs and origins.mjs there). Pure, so node can test it.
import { addressId } from './address.ts'
import { sayWords, type SayLine } from './say.ts'

export interface GlossaryTab<V extends string = string> {
  label: string
  value: V
  count: number
}

type Notes = Pick<Family, 'notes'>
type Said = Pick<Family, 'say' | 'people' | 'places' | 'notes'>
type Named = Pick<Family, 'origins' | 'people' | 'say'>

/** Alphabetical as a reader expects it: case and accents aside, and not by a leading "The". */
function byWord<T>(word: (item: T) => string): (a: T, b: T) => number {
  const key = (item: T) => word(item).replace(/^(the|an?)\s+/i, '').replace(/^[^\p{L}\p{N}]+/u, '')
  return (a, b) => key(a).localeCompare(key(b), 'en', { sensitivity: 'base' }) || word(a).localeCompare(word(b), 'en')
}

/** "Company" as the name of several: "Companies". The kinds are the research folder's to add to. */
export function pluralLabel(label: string): string {
  if (/[^aeiou]y$/i.test(label)) return `${label.slice(0, -1)}ies`
  return /(s|x|ch|sh)$/i.test(label) ? `${label}es` : `${label}s`
}

// ---- the notes ------------------------------------------------------------------------------

/** The kinds of note there are, the commonest first, after "All". */
export function noteKinds(family: Notes): GlossaryTab[] {
  const notes = Object.values(family.notes ?? {})
  const kinds = new Map<string, GlossaryTab>()
  for (const n of notes) {
    const tab = kinds.get(n.kind) ?? { label: pluralLabel(n.label), value: n.kind, count: 0 }
    tab.count++
    kinds.set(n.kind, tab)
  }
  return [
    { label: 'All', value: 'all', count: notes.length },
    ...[...kinds.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'en'))
  ]
}

/** The notes of one kind, or of every kind for 'all', in alphabetical order. */
export function notesShown(family: Notes, kind = 'all'): Note[] {
  return Object.values(family.notes ?? {})
    .filter(n => kind === 'all' || n.kind === kind)
    .sort(byWord(n => n.title))
}

/**
 * The id of a note's entry on the page: where `/glossary?at=…` scrolls to. Made from the note's
 * own id and saying nothing of it, like everything else an address holds (see address.ts).
 */
export function noteAnchor(id: string): string {
  return `word-${addressId(`note:${id}`)}`
}

/** The note an anchor names, or undefined. */
export function noteAt(family: Notes, anchor: string): Note | undefined {
  return Object.values(family.notes ?? {}).find(n => noteAnchor(n.id) === anchor)
}

// ---- how to say it --------------------------------------------------------------------------

/** One word to say, ready to show (see say.ts), with its id in `Family.say`. */
export interface SaidWord extends SayLine {
  id: string
}

export type SaidOf = 'name' | 'place' | 'word'

export interface SaidGroup {
  of: SaidOf
  title: string
  words: SaidWord[]
}

const SAID_GROUPS: readonly { of: SaidOf, title: string }[] = [
  { of: 'name', title: 'Names' },
  { of: 'place', title: 'Places' },
  { of: 'word', title: 'Old words' }
]

/** Every word there is to say, in the data's own order. */
function allSaid(family: Pick<Family, 'say'>): SaidWord[] {
  return Object.keys(family.say ?? {}).flatMap(id => sayWords([id], family).map(w => ({ ...w, id })))
}

/** The languages the words are in, the one with most first, after "All". */
export function sayLanguages(family: Pick<Family, 'say'>): GlossaryTab[] {
  const words = Object.values(family.say ?? {})
  const langs = new Map<string, number>()
  for (const w of words) langs.set(w.lang, (langs.get(w.lang) ?? 0) + 1)
  return [
    { label: 'All', value: 'all', count: words.length },
    ...[...langs].map(([lang, count]) => ({ label: lang, value: lang, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'en'))
  ]
}

/**
 * The words to say in one language, or in every one for 'all': the names of people, then the
 * places, then the old words of the notes, each in alphabetical order. A word is of the first of
 * those that uses it; one nothing uses is listed with the old words.
 */
export function saidGroups(family: Said, lang = 'all'): SaidGroup[] {
  const of = new Map<string, SaidOf>()
  const claim = (ids: readonly string[] | undefined, what: SaidOf) => {
    for (const id of ids ?? []) if (!of.has(id)) of.set(id, what)
  }
  for (const p of Object.values(family.people)) claim(p.say, 'name')
  for (const p of Object.values(family.places)) claim(p.say, 'place')
  for (const n of Object.values(family.notes ?? {})) claim(n.say, 'word')

  const words = allSaid(family)
    .filter(w => lang === 'all' || w.lang === lang)
    .sort(byWord(w => w.word))
  return SAID_GROUPS
    .map(g => ({ ...g, words: words.filter(w => (of.get(w.id) ?? 'word') === g.of) }))
    .filter(g => g.words.length)
}

// ---- the surnames ---------------------------------------------------------------------------

export interface SurnameOrigin {
  id: string
  /** The surnames it explains, the one most people in the tree bear first; at most `SURNAMES_NAMED`. */
  surnames: string[]
  /** How many more surnames it explains than are named. */
  more: number
  /** How many people in the tree bear one of them. */
  people: number
  /** Prose, marked up like a story. */
  text: string
  /** How to say the surnames named: the words to say that are spelt as one of them. */
  say: SaidWord[]
}

/** One explanation can cover a great many surnames (every patronymic): this many are named. */
export const SURNAMES_NAMED = 3

/**
 * Where the surnames come from, in alphabetical order of surname. An origin nobody in the tree
 * bears a name of is left out: it would have no surname to be listed under.
 */
export function surnameOrigins(family: Named): SurnameOrigin[] {
  const borne = new Map<string, Map<string, number>>()
  for (const p of Object.values(family.people)) {
    if (!p.origin || !p.surname) continue
    const names = borne.get(p.origin) ?? new Map<string, number>()
    names.set(p.surname, (names.get(p.surname) ?? 0) + 1)
    borne.set(p.origin, names)
  }
  const said = allSaid(family)
  return Object.entries(family.origins ?? {})
    .flatMap(([id, text]): SurnameOrigin[] => {
      const names = [...(borne.get(id) ?? [])].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'))
      if (!names.length) return []
      const surnames = names.slice(0, SURNAMES_NAMED).map(([name]) => name)
      return [{
        id,
        surnames,
        more: names.length - surnames.length,
        people: names.reduce((sum, [, n]) => sum + n, 0),
        text,
        say: surnames.flatMap(name => said.filter(w => w.word === name))
      }]
    })
    .sort(byWord(o => o.surnames[0]!))
}
