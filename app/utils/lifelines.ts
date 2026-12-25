// The Timeline page's two pictures, as plain numbers: every dated life on one axis of years, and
// how many events each decade holds. No state, no DOM: tests/lifelines.test.mjs runs them in Node.

export interface Life {
  p: Person
  /** Which dates are known. With only one, the line is a short stub at that end. */
  known: 'both' | 'birth' | 'death'
  /** Where the line starts and ends, in percent of the axis. The same number twice for a stub. */
  start: number
  end: number
  /** The side of the line with more room, where the name goes. */
  side: 'left' | 'right'
}

export interface Lifelines {
  /** Oldest first, like the timeline. */
  lives: Life[]
  ticks: { year: number, at: number }[]
  /** How many who have died have no year at all, and so no line. */
  undated: number
}

/** Where a person with no birth year is sorted: about a lifetime before their death. */
const LIFETIME = 60

/**
 * Everyone who has died and has a year to draw. The axis covers the whole family whichever line is
 * asked for, so a life stays where it is when the reader changes lines.
 */
export function lifelines(people: Record<string, Person>, line: LineId | 'all' = 'all'): Lifelines {
  // Living people are names only: never drawn, and not counted as missing either.
  const all = Object.values(people).filter(p => !p.living)
  const years = all.flatMap(p => [p.by, p.dy]).filter(y => y != null)
  const asked = all.filter(p => line === 'all' || p.line === line)
  const dated = asked.filter(p => p.by != null || p.dy != null)
  const undated = asked.length - dated.length
  if (!dated.length) return { lives: [], ticks: [], undated }

  const lo = Math.floor(Math.min(...years) / 10) * 10
  const hi = Math.max(lo + 10, Math.ceil(Math.max(...years) / 10) * 10)
  const at = (year: number) => (year - lo) / (hi - lo) * 100

  const order = (p: Person) => p.by ?? p.dy! - LIFETIME
  const lives = dated.sort((a, b) => order(a) - order(b) || a.n - b.n).map((p): Life => {
    const start = at(p.by ?? p.dy!)
    const end = Math.max(start, at(p.dy ?? p.by!))
    return {
      p,
      known: p.by == null ? 'death' : p.dy == null ? 'birth' : 'both',
      start,
      end,
      side: 100 - end >= start ? 'right' : 'left'
    }
  })

  const step = hi - lo > 150 ? 50 : hi - lo > 60 ? 20 : 10
  const ticks: Lifelines['ticks'] = []
  for (let year = Math.ceil(lo / step) * step; year <= hi; year += step) {
    // A label at the very edge would hang outside the page.
    if (at(year) >= 4 && at(year) <= 96) ticks.push({ year, at: at(year) })
  }
  return { lives, ticks, undated }
}

/** The decade a year falls in: 1874 is in 1870. */
export function decadeOf(year: number): number {
  return Math.floor(year / 10) * 10
}

/** Events per decade from the first to the last, the empty decades between them included. */
export function decadeCounts(events: readonly Pick<FamilyEvent, 'y'>[]): { decade: number, count: number }[] {
  if (!events.length) return []
  const counts = new Map<number, number>()
  for (const e of events) counts.set(decadeOf(e.y), (counts.get(decadeOf(e.y)) ?? 0) + 1)
  const first = Math.min(...counts.keys())
  const last = Math.max(...counts.keys())
  return Array.from({ length: (last - first) / 10 + 1 }, (_, i) => ({ decade: first + i * 10, count: counts.get(first + i * 10) ?? 0 }))
}
