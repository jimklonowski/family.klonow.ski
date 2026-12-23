// The PDF: both editions are laid out for real, with the same library and font the browser uses,
// from a made-up family. A node that the library cannot place, a font it cannot find or a name
// that leaks from one sibling's copy into another's fails here and not on a relative's phone.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { bookDefinition } from '../app/pdf/book.ts'
import { PDF_FONT } from '../app/pdf/figures.ts'
import { familyAs } from '../app/utils/siblings.ts'
import { exampleFamily } from './family.fixture.mjs'

const pdfmake = createRequire(import.meta.url)('pdfmake')
const font = weight => fileURLToPath(new URL(`../node_modules/@expo-google-fonts/crimson-pro/${weight}/CrimsonPro_${weight}.ttf`, import.meta.url))
pdfmake.setFonts({ [PDF_FONT]: { normal: font('400Regular'), italics: font('400Regular_Italic'), bold: font('600SemiBold'), bolditalics: font('600SemiBold_Italic') } })
// Nothing is fetched, and only the font files are read.
pdfmake.setUrlAccessPolicy(() => false)
pdfmake.setLocalAccessPolicy(path => path.endsWith('.ttf'))

const palette = {
  ink: '#111111', body: '#222222', dim: '#444444', muted: '#666666', line: '#cccccc', accent: '#993355',
  kin: { klonowski: '#b5523a', ott: '#c28a2a', anderson: '#4c6f94', perkio: '#4b7d5e', plum: '#8b5c86', grey: '#9a8f80', root: '#666666' }
}

/** Every piece of text in a document definition, joined. */
function words(node) {
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(words).join(' ')
  if (node && typeof node === 'object') return Object.entries(node).filter(([key]) => key !== 'images').map(([, value]) => words(value)).join(' ')
  return ''
}

for (const edition of ['summary', 'book']) {
  test(`the ${edition} is a PDF`, async () => {
    const definition = bookDefinition({ family: exampleFamily(), edition, palette })
    const bytes = await pdfmake.createPdf(definition).getBuffer()
    assert.equal(bytes.subarray(0, 5).toString('latin1'), '%PDF-')
    assert.ok(bytes.length > 20_000, `${bytes.length} bytes`)
  })
}

test('the summary holds the summary and the tree; the book, everything else as well', () => {
  const summary = words(bookDefinition({ family: exampleFamily(), edition: 'summary', palette }).content)
  const book = words(bookDefinition({ family: exampleFamily(), edition: 'book', palette }).content)
  for (const text of [summary, book]) {
    assert.match(text, /The Example family/)
    assert.match(text, /The short version/)
    assert.match(text, /The family tree/)
  }
  assert.doesNotMatch(summary, /A passenger list|Every dated event|His baptism/)
  for (const part of [/Everyone in the tree/, /Otto Example/, /His baptism/, /Every dated event/, /The crossing/, /Here, Somewhere/, /A passenger list/]) assert.match(book, part)
})

test('a sibling\'s copy carries their name and not the first sibling\'s', () => {
  const family = exampleFamily()
  const robin = bookDefinition({ family: familyAs(family, 'robin'), edition: 'book', palette })
  assert.match(robin.info.title, /Robin Example/)
  assert.match(words(robin.content), /The ancestors of Robin Example/)
  assert.doesNotMatch(`${words(robin.content)} ${words(robin.info)}`, /\bPat\b/)
  assert.match(words(bookDefinition({ family, edition: 'book', palette }).content), /The ancestors of Pat Example/)
})

test('a document\'s picture is in the book only when one was handed in', () => {
  const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=='
  const without = bookDefinition({ family: exampleFamily(), edition: 'book', palette })
  const withOne = bookDefinition({ family: exampleFamily(), edition: 'book', palette, images: new Map([[0, { data: pixel, w: 1, h: 1 }]]) })
  assert.deepEqual(without.images, {})
  assert.deepEqual(Object.keys(withOne.images), ['artifact-0'])
  assert.deepEqual(bookDefinition({ family: exampleFamily(), edition: 'summary', palette, images: new Map([[0, { data: pixel, w: 1, h: 1 }]]) }).images, {})
})
