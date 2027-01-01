// Which family.json this build of the site reads, and the check made when the file arrives.
//
// The file is written in the research folder (site/build.mjs there) and uploaded apart from the
// site, so the two can be out of step: a file of a new shape under a site that has not been
// deployed yet, or the other way round. The file says which shape it is (`version`), the site
// says which it reads (DATA_VERSION), and when they differ the reader is told the site is being
// updated, instead of a page that breaks halfway down.
//
// Raise the number when one side could no longer read the other's file: a field renamed, taken
// away, or changed in kind. Raise it in both places in the one change, here and in the research
// folder's build (DATA_VERSION there). A new field that the site can do without needs no new
// number.
//
// Pure, with no imports, so the push script and the tests read it as it is.

/** The shape of family.json this build reads. */
export const DATA_VERSION = 1

/**
 * What is wrong with a file that has arrived: `newer` and `older` are its version against this
 * build's; `broken` is not the family's data at all (cut short, or another page's words).
 */
export type DataProblem = 'newer' | 'older' | 'broken'

/** What the layout shows in place of the pages. */
export interface DataTrouble {
  problem: DataProblem
  title: string
  text: string
  /** For whoever keeps the site, in the console: which half is behind. */
  hint: string
  /** What the button does: fetch the data again, or load the page again (for a newer site). */
  again: 'fetch' | 'reload'
}

/** The parts every page reads, and what each must be. */
const PARTS: Record<string, 'object' | 'array'> = {
  lines: 'object',
  stats: 'object',
  people: 'object',
  places: 'object',
  events: 'array',
  journeys: 'array',
  artifacts: 'array',
  wanted: 'array',
  summary: 'array',
  map: 'object'
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * The version a file says it is. A file from before there was a number is the first shape, 1;
 * null for anything that is not a whole number from 1 up, or not a file of data at all.
 */
export function dataVersionOf(raw: unknown): number | null {
  if (!isObject(raw)) return null
  const { version } = raw
  if (version === undefined) return 1
  return typeof version === 'number' && Number.isInteger(version) && version >= 1 ? version : null
}

/** Whether this build can read the file, and if not, why not. */
export function dataProblem(raw: unknown, reads: number = DATA_VERSION): DataProblem | null {
  const version = dataVersionOf(raw)
  if (version === null) return 'broken'
  if (version > reads) return 'newer'
  if (version < reads) return 'older'
  const data = raw as Record<string, unknown>
  for (const [key, kind] of Object.entries(PARTS)) {
    if (kind === 'array' ? !Array.isArray(data[key]) : !isObject(data[key])) return 'broken'
  }
  return null
}

/**
 * The words for a file this build cannot read; null when it can. No word of the file itself is in
 * them: only the two numbers.
 */
export function dataTrouble(raw: unknown, reads: number = DATA_VERSION): DataTrouble | null {
  const problem = dataProblem(raw, reads)
  if (!problem) return null
  if (problem === 'broken') {
    return {
      problem,
      title: 'The family tree did not arrive whole',
      text: 'Part of it is missing. Try again; if it stays this way, tell whoever keeps the site.',
      hint: 'family.json is not the shape the site reads: build it again in the research folder and push the content.',
      again: 'fetch'
    }
  }
  const version = dataVersionOf(raw)
  return {
    problem,
    title: 'The site is being updated',
    text: `It will be back in a few minutes. (data ${version}, site ${reads})`,
    hint: problem === 'newer'
      ? `family.json is version ${version} and this build of the site reads ${reads}: deploy the site.`
      : `family.json is version ${version} and this build of the site reads ${reads}: build the data again in the research folder and push the content.`,
    again: 'reload'
  }
}
