// Where a document's picture is served from, and which documents a choice on the Artifacts page
// leaves. The paths in family.json are relative to the research folder (`evidence/...`); the app
// serves the same keys from its gated routes.
import { linesOf } from './familyText.ts'

/**
 * The documents of one kind, on one family line, or both; all of them for 'all'. `improvable`
 * leaves only those with a better picture still to find. A document is on
 * the line of everyone it names, so a marriage record shows under both families.
 */
export function artifactsShown(family: Family, choice: { kind?: string, line?: LineId | 'all', improvable?: boolean }): Artifact[] {
  const { kind = 'all', line = 'all', improvable = false } = choice
  return family.artifacts.filter(a => (kind === 'all' || a.kind === kind)
    && (line === 'all' || linesOf(a, family.people).includes(line))
    && (!improvable || isImprovable(a)))
}

/** Whether a better picture is still to be found. A cutting is not counted: its page is. */
export function isImprovable(a: Pick<Artifact, 'source'>): boolean {
  return !!a.source?.better?.save && !a.source.cutFrom
}

/**
 * The document after `i` (before it, for -1) among those the reader was looking at, round and
 * round: `among` holds their indexes. Among all `count` documents when `i` is not one of them.
 */
export function artifactStep(i: number, by: 1 | -1, among: readonly number[], count: number): number {
  const at = among.indexOf(i)
  if (at < 0) return (i + by + count) % count
  return among[(at + by + among.length) % among.length]!
}

/**
 * Where document `i` stands in what `artifactStep` walks: its place among `among`, or among all
 * `count` documents when it is not one of them. Counted from 1.
 */
export function artifactPlaceAmong(i: number, among: readonly number[], count: number): { at: number, of: number } {
  const at = among.indexOf(i)
  return at < 0 ? { at: i + 1, of: count } : { at: at + 1, of: among.length }
}

/**
 * The grid's columns: each document goes to the column that is shortest so far, so the first
 * ones sit side by side at the top and the page reads across, newest first, where columns filled
 * one after another would read down. `tall` is a card's height as a multiple of its width.
 */
export function inColumns<T>(items: readonly T[], columns: number, tall: (item: T) => number): T[][] {
  const out: T[][] = Array.from({ length: Math.max(1, columns) }, () => [])
  const heights = out.map(() => 0)
  for (const item of items) {
    const shortest = heights.indexOf(Math.min(...heights))
    out[shortest]!.push(item)
    heights[shortest]! += tall(item)
  }
  return out
}

/** The picture file in a few words: "JPG, 5720 × 3960 pixels, 1.4 MB". */
export function artifactFileFacts(a: Pick<Artifact, 'file' | 'source'>): string {
  const { width, height, bytes } = a.source ?? {}
  return [
    a.file.split('.').pop()!.toUpperCase(),
    width && height ? `${width} × ${height} pixels` : '',
    bytes ? (bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`) : ''
  ].filter(Boolean).join(', ')
}

/** The full image. */
export function artifactSrc(a: Pick<Artifact, 'src'>): string {
  return `/${a.src}`
}

/** A small copy for grids, when the research folder made one; the full image otherwise. */
export function artifactThumb(a: Pick<Artifact, 'src' | 'thumb'>): string {
  return `/${a.thumb || a.src}`
}
