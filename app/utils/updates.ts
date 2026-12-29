// The Updates page's arithmetic: what has changed since a device last made a PDF. Pure, so node
// can test it. A PDF is made in the browser from the data as it is that day, so the device can
// remember how far its copy reached and say later what the copy is missing.

/** What a device remembers of the last PDF it made. */
export interface PdfMark {
  /** The newest update the PDF holds; '' when the data had no log yet. */
  id: string
  /** That update's day, or the day the PDF was made when there was none: YYYY-MM-DD. */
  date: string
  /** The day the PDF was made, YYYY-MM-DD. */
  made: string
}

const DAY = /^\d{4}-\d{2}-\d{2}$/
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** A day as YYYY-MM-DD, in the reader's own time zone. */
export function localDay(now: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

/** "2026-12-22" as "22 December 2026", or "22 Dec 2026". Anything else comes back as it is. */
export function formatDay(day: string, short = false): string {
  if (!DAY.test(day)) return day
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  const month = MONTHS[m - 1]
  return month ? `${d} ${short ? month.slice(0, 3) : month} ${y}` : day
}

/** The mark a PDF made now leaves: it holds everything up to the newest update. */
export function markFor(updates: readonly FamilyUpdate[] | undefined, now: Date): PdfMark {
  const made = localDay(now)
  const newest = updates?.[0]
  return { id: newest?.id ?? '', date: newest?.date ?? made, made }
}

/** A stored mark read back, or null for anything that is not one (nothing stored, or damaged). */
export function readMark(raw: string | null | undefined): PdfMark | null {
  if (!raw) return null
  try {
    const m: unknown = JSON.parse(raw)
    if (!m || typeof m !== 'object') return null
    const { id, date, made } = m as Record<string, unknown>
    return typeof id === 'string' && typeof date === 'string' && DAY.test(date) && typeof made === 'string' && DAY.test(made) ? { id, date, made } : null
  }
  catch {
    return null
  }
}

/**
 * The updates a PDF does not have, newest first: those above the one its mark names. If that
 * entry is no longer in the log (retitled, removed), those of a later day than the mark's: a
 * change made the same day is then left out, which is better than calling an old one new.
 */
export function updatesSince(updates: readonly FamilyUpdate[] | undefined, mark: Pick<PdfMark, 'id' | 'date'> | null | undefined): FamilyUpdate[] {
  if (!updates || !mark) return []
  const at = mark.id ? updates.findIndex(u => u.id === mark.id) : -1
  return at >= 0 ? updates.slice(0, at) : updates.filter(u => u.date > mark.date)
}

/** The Updates page's strip: every change, then each kind there is, with how many of it. */
export function updateKinds(updates: readonly FamilyUpdate[]): { label: string, value: string, count: number }[] {
  const kinds = new Map<string, { label: string, value: string, count: number }>()
  for (const u of updates) {
    const kind = kinds.get(u.kind) ?? { label: u.kindLabel, value: u.kind, count: 0 }
    kind.count++
    kinds.set(u.kind, kind)
  }
  return [{ label: 'All', value: 'all', count: updates.length }, ...kinds.values()]
}

/** The changes of one kind (or 'all'), a day at a time, in the order the log has them: newest first. */
export function updatesByDay(updates: readonly FamilyUpdate[], kind = 'all'): { date: string, entries: FamilyUpdate[] }[] {
  const days: { date: string, entries: FamilyUpdate[] }[] = []
  for (const u of updates) {
    if (kind !== 'all' && u.kind !== kind) continue
    const last = days[days.length - 1]
    if (last?.date === u.date) last.entries.push(u)
    else days.push({ date: u.date, entries: [u] })
  }
  return days
}
