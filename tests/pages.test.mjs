// The page list (shared/utils/pages.ts): what a shared link says about itself. Its words and its
// pictures are public, so the list is held to the pages that exist and the pictures to the list.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { CARD_HEIGHT, CARD_WIDTH } from '@klonowski/base/card'
import { isOpenPath } from '../shared/utils/access.ts'
import { SITE_NAME, SITE_PAGES, cardImagePath, pageCard, pageFor } from '../shared/utils/pages.ts'
import { safeNext } from '../shared/utils/pin.ts'

test('every page of the site is in the list, and nothing else is', () => {
  const routes = readdirSync(new URL('../app/pages', import.meta.url))
    .map(name => name.replace(/\.vue$/, ''))
    .filter(name => name !== 'unlock')
    .map(name => (name === 'index' ? '/' : `/${name}`))
  assert.deepEqual(SITE_PAGES.map(p => p.path).sort(), routes.sort())
  assert.equal(new Set(SITE_PAGES.map(p => p.image)).size, SITE_PAGES.length, 'a picture each')
  assert.equal(SITE_PAGES[0].path, '/', 'the tree is first: it is the card of a link to no page')
})

test('a link finds its page whatever it carries', () => {
  assert.equal(pageFor('/timeline').path, '/timeline')
  assert.equal(pageFor('/timeline?v=2').path, '/timeline')
  assert.equal(pageFor('/timeline/#top').path, '/timeline')
  for (const other of ['/', '', '/people/A-14', '/timelines', '/unlock', '/api/family', '//example.com']) {
    assert.equal(pageFor(other).path, '/', other)
  }
})

// A stranger's request for /timeline is answered by /unlock?next=%2Ftimeline, and that is the
// page whose tags a messaging app reads.
test('the unlock page shows the card of the page the visitor asked for', () => {
  const card = next => pageCard(pageFor(safeNext(next)))
  assert.equal(card('/timeline').title, `Timeline \u00B7 ${SITE_NAME}`)
  assert.equal(card('/timeline').image, '/og/timeline.png')
  assert.equal(card(undefined).title, SITE_NAME)
  // `next` picks a card; it is never written into one.
  for (const bad of ['https://example.com/timeline', '/<script>', '/timeline"><b>', ['/timeline']]) {
    assert.deepEqual(card(bad), card('/'), String(bad))
  }
})

test('every card says the site is the family\'s own', () => {
  for (const page of SITE_PAGES) {
    const card = pageCard(page)
    assert.ok(card.title.endsWith(SITE_NAME), card.title)
    assert.match(card.description, /Family only: opens with the PIN\.$/)
    assert.ok(card.description.length <= 160, `${page.path}: a preview cuts a longer description`)
  }
})

test('each page has its picture, a PNG of the size the tags give, and a stranger can fetch it', () => {
  const dir = new URL('../public/og/', import.meta.url)
  assert.deepEqual(readdirSync(dir).sort(), SITE_PAGES.map(p => `${p.image}.png`).sort(), 'run `pnpm og`')
  for (const page of SITE_PAGES) {
    const png = readFileSync(new URL(`${page.image}.png`, dir))
    assert.equal(png.subarray(1, 4).toString('latin1'), 'PNG', page.image)
    // The header chunk: width and height, four bytes each, from byte 16.
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [CARD_WIDTH, CARD_HEIGHT], page.image)
    // WhatsApp leaves out a picture much over 300 KB.
    assert.ok(png.length < 300 * 1024, `${page.image}: ${png.length} bytes`)
    assert.ok(isOpenPath(cardImagePath(page)), cardImagePath(page))
  }
})
