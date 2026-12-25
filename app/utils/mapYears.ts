// The map as it stood in a given year: which places the family was tied to by then, and which
// crossings had been made. No state: tests/mapYears.test.mjs runs it in Node.

/** One leg of a journey. */
export interface Crossing {
  key: string
  line: LineId
  label: string
  unsure: boolean
  a: [number, number]
  b: [number, number]
  /** The town it ends at. */
  to: string
  /** The year by which it had been made; null when the data does not say. */
  year: number | null
}

export function crossingsOf(family: Pick<Family, 'journeys' | 'places'>): Crossing[] {
  return family.journeys.flatMap((j, n) => j.pts.slice(1).map((b, i): Crossing => ({
    key: `${n}-${i}`, line: j.line, label: j.label, unsure: !!j.unsure, a: j.pts[i]!, b,
    to: (family.places[j.path[i + 1]!]?.name ?? '').split(',')[0]!,
    year: j.years?.[i] ?? null
  })))
}

/** Since when each person has been tied to a place: a year each, and how many have none. */
export interface PlaceTies {
  years: number[]
  undated: number
}

/**
 * A person is tied to a place from the first dated thing that puts them there: their birth, an
 * event, their death or burial. Having lived there with no date for it says nothing about when,
 * and a living person is never given one.
 */
export function placeTies(family: Pick<Family, 'places' | 'people' | 'events'>): Record<string, PlaceTies> {
  const out: Record<string, PlaceTies> = {}
  for (const p of Object.values(family.places)) {
    const events = p.events.map(i => family.events[i]).filter(e => !!e)
    const ties: PlaceTies = { years: [], undated: 0 }
    for (const id of new Set([...p.born, ...p.lived, ...p.died, ...p.buried, ...events.flatMap(e => e.people)])) {
      const x = family.people[id]
      const years = !x || x.living
        ? []
        : [
            p.born.includes(id) ? x.by : null,
            p.died.includes(id) || p.buried.includes(id) ? x.dy : null,
            ...events.filter(e => e.people.includes(id)).map(e => e.y)
          ].filter(y => y != null)
      if (years.length) ties.years.push(Math.min(...years))
      else ties.undated++
    }
    out[p.id] = ties
  }
  return out
}

/** How many people were tied to a place by a year. Null is all years, the undated among them. */
export function tiedBy(ties: PlaceTies | undefined, until: number | null): number {
  if (!ties) return 0
  return until === null ? ties.years.length + ties.undated : ties.years.filter(y => y <= until).length
}

/** The crossings made by a year; null is all of them, the undated among them. */
export function madeBy(crossings: readonly Crossing[], until: number | null): Crossing[] {
  return until === null ? [...crossings] : crossings.filter(c => c.year !== null && c.year <= until)
}

/** The crossings of the latest year that has any, up to and including this one. */
export function latestOf(crossings: readonly Crossing[], until: number): Crossing[] {
  const made = madeBy(crossings, until)
  const year = Math.max(...made.map(c => c.year!))
  return made.filter(c => c.year === year)
}

/**
 * Those crossings in words: "Otto to Here". A journey's label ends with the dates of the whole of
 * it, which are left out (the year is beside it already); of several legs in one year, the last.
 */
export function movesOf(crossings: readonly Crossing[]): string[] {
  const moves = new Map(crossings.map(c => [c.label, c.to]))
  return [...moves].map(([label, to]) => `${label.replace(/,[^,]*\d{4}.*$/, '')}${to ? ` to ${to}` : ''}`)
}

/** The first and last year anything on the map is dated; null when nothing is. */
export function mapSpan(ties: Record<string, PlaceTies>, crossings: readonly Crossing[]): { from: number, to: number } | null {
  const years = [...Object.values(ties).flatMap(t => t.years), ...crossings.map(c => c.year).filter(y => y !== null)]
  return years.length ? { from: Math.min(...years), to: Math.max(...years) } : null
}
