// The Artifacts page's arithmetic: which documents a choice of kind and of family line leaves,
// and where Previous and Next lead from one of them. A slip here would hide a document from the
// family it belongs to, or walk a reader out of the line they chose.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { artifactStep, artifactsShown } from '../app/utils/artifacts.ts'
import { exampleFamily } from './family.fixture.mjs'

const titles = artifacts => artifacts.map(a => a.title)

/** The fixture's one passenger list, and three more documents on other lines. */
function library() {
  const family = exampleFamily()
  const more = (title, kind, people, line) => ({ ...family.artifacts[0], i: family.artifacts.length, file: `${title}.jpg`, src: `evidence/x/${title}.jpg`, kind, title, people, line })
  family.artifacts.push(more('A marriage', 'Papers', ['A-4', 'A-5'], 'klonowski'))
  family.artifacts.push(more('A stone', 'Grave markers', ['A-7'], 'perkio'))
  family.artifacts.push(more('A census', 'Census', ['A-5'], 'ott'))
  return family
}

test('a choice of line leaves the documents that name someone on it', () => {
  const family = library()

  assert.equal(artifactsShown(family, {}).length, 4)
  assert.equal(artifactsShown(family, { kind: 'all', line: 'all' }).length, 4)
  assert.deepEqual(titles(artifactsShown(family, { line: 'klonowski' })), ['A passenger list', 'A marriage'])
  assert.deepEqual(titles(artifactsShown(family, { line: 'ott' })), ['A marriage', 'A census'], 'a marriage is on both spouses\' lines')
  assert.deepEqual(titles(artifactsShown(family, { line: 'perkio' })), ['A stone'])
  assert.deepEqual(titles(artifactsShown(family, { line: 'anderson' })), [])
})

test('a kind and a line together leave what is both', () => {
  const family = library()

  assert.deepEqual(titles(artifactsShown(family, { kind: 'Papers' })), ['A passenger list', 'A marriage'])
  assert.deepEqual(titles(artifactsShown(family, { kind: 'Papers', line: 'ott' })), ['A marriage'])
  assert.deepEqual(titles(artifactsShown(family, { kind: 'Census', line: 'klonowski' })), [])
})

test('Previous and Next stay among the documents the reader chose, round and round', () => {
  const ott = artifactsShown(library(), { line: 'ott' }).map(a => a.i)
  assert.deepEqual(ott, [1, 3])

  assert.equal(artifactStep(1, 1, ott, 4), 3, 'past the stone, which is on another line')
  assert.equal(artifactStep(3, 1, ott, 4), 1)
  assert.equal(artifactStep(1, -1, ott, 4), 3)
  assert.equal(artifactStep(1, 1, [1], 4), 1, 'the only one of its kind stays put')
})

test('a document opened from anywhere else steps through them all', () => {
  assert.equal(artifactStep(0, 1, [], 4), 1)
  assert.equal(artifactStep(3, 1, [], 4), 0)
  assert.equal(artifactStep(0, -1, [], 4), 3)
  assert.equal(artifactStep(2, 1, [1, 3], 4), 3, 'not one of those chosen: on through the library')
})
