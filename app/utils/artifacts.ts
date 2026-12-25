// Where a document's picture is served from, and which documents a choice on the Artifacts page
// leaves. The paths in family.json are relative to the research folder (`evidence/...`); the app
// serves the same keys from its gated routes.
import { linesOf } from './familyText.ts'

/**
 * The documents of one kind, on one family line, or both; all of them for 'all'. A document is on
 * the line of everyone it names, so a marriage record shows under both families.
 */
export function artifactsShown(family: Family, choice: { kind?: string, line?: LineId | 'all' }): Artifact[] {
  const { kind = 'all', line = 'all' } = choice
  return family.artifacts.filter(a => (kind === 'all' || a.kind === kind)
    && (line === 'all' || linesOf(a, family.people).includes(line)))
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

/** The full image. */
export function artifactSrc(a: Pick<Artifact, 'src'>): string {
  return `/${a.src}`
}

/** A small copy for grids, when the research folder made one; the full image otherwise. */
export function artifactThumb(a: Pick<Artifact, 'src' | 'thumb'>): string {
  return `/${a.thumb || a.src}`
}
