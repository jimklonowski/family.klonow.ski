// The site's pages, and what a link to each one says about itself: the browser tab's title, and
// the title, description and picture a messaging app shows when the link is shared.
//
// Everything here is PUBLIC. A link preview is fetched by a stranger with no family cookie, so
// these words are in the HTML of the unlock page and the pictures are open files
// (shared/utils/access.ts). Page names and the family's surname only: never a person, a date, a
// place or a document. Nothing here is read from the family's data.
//
// One list for four readers: the header's nav (app/layouts/default.vue), the tags (app/app.vue),
// the gate's open paths, and scripts/make-og.mjs, which draws the pictures.

export const SITE_NAME = 'The Klonowski family'

/** What every description ends with, so a relative who gets the link knows what it will ask. */
const FAMILY_ONLY = 'Family only: opens with the PIN.'

export interface SitePage {
  /** The page's route. */
  path: string
  /** Its name: in the header's nav, in the tab's title and large on its picture. */
  label: string
  /** Its short name in the header's nav; a page without one is reached from other pages. */
  nav?: string
  /** One sentence for the preview, under the title. */
  description: string
  /** Its picture is public/og/<image>.png. */
  image: string
}

/** The tree first: it is also what a link to no page in particular shows. */
export const SITE_PAGES: readonly SitePage[] = [
  { path: '/', label: 'Family tree', nav: 'Tree', description: 'A fan chart of the family to walk, generation by generation.', image: 'tree' },
  { path: '/artifacts', label: 'Artifacts', nav: 'Artifacts', description: 'The documents behind the tree, to open and read.', image: 'artifacts' },
  { path: '/timeline', label: 'Timeline', nav: 'Timeline', description: 'The family\u2019s stories and dated events, in order.', image: 'timeline' },
  { path: '/places', label: 'Places', nav: 'Places', description: 'A map of the places the family is tied to.', image: 'places' },
  { path: '/summary', label: 'Summary', nav: 'Summary', description: 'The written history of the family, to read or keep as a PDF.', image: 'summary' },
  { path: '/glossary', label: 'Glossary', nav: 'Glossary', description: 'The old words, trades and records the family history mentions, and how to say the names.', image: 'glossary' },
  { path: '/tasks', label: 'Research tasks', nav: 'Tasks', description: 'The research still to do: records to find and questions to answer.', image: 'tasks' },
  { path: '/updates', label: 'Updates', description: 'What has been added and what has been corrected, newest first.', image: 'updates' },
  { path: '/search', label: 'Search', description: 'Find a name, a place or a word anywhere in the family history.', image: 'search' }
]

const HOME = SITE_PAGES[0]!

/** The path of a page's picture. */
export function cardImagePath(page: SitePage): string {
  return `/og/${page.image}.png`
}

/**
 * The page a path belongs to, whatever query or fragment it carries. A path that is no page of
 * the site (a mistyped link, a path the app once had) gets the tree's.
 */
export function pageFor(path: string): SitePage {
  const bare = (path.split(/[?#]/)[0] ?? '').replace(/\/+$/, '') || '/'
  return SITE_PAGES.find(p => p.path === bare) ?? HOME
}

/** What a link to this page shows: the shape the base layer's useSuiteCard() takes. */
export function pageCard(page: SitePage): { title: string, description: string, image: string, alt: string } {
  return {
    title: page === HOME ? SITE_NAME : `${page.label} \u00B7 ${SITE_NAME}`,
    description: `${page.description} ${FAMILY_ONLY}`,
    image: cardImagePath(page),
    alt: `${page.label}. ${SITE_NAME}. Family only.`
  }
}
