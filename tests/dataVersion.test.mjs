// The check made when family.json arrives (shared/utils/dataVersion.ts): which version it is,
// whether this build reads it, and what the reader is told when it does not. The family here is
// the invented one (family.fixture.mjs).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { DATA_VERSION, dataProblem, dataTrouble, dataVersionOf } from '../shared/utils/dataVersion.ts'
import { exampleFamily } from './family.fixture.mjs'

test('the version this build reads is a whole number from 1 up', () => {
  assert.ok(Number.isInteger(DATA_VERSION) && DATA_VERSION >= 1)
})

test('a file says its version; one from before there was a number is 1', () => {
  assert.equal(dataVersionOf({ ...exampleFamily(), version: 3 }), 3)
  assert.equal(dataVersionOf(exampleFamily()), 1)
})

test('a version that is not a whole number from 1 up is no version', () => {
  for (const version of [0, -1, 1.5, '2', null, Number.NaN, {}, []]) {
    assert.equal(dataVersionOf({ ...exampleFamily(), version }), null, String(version))
  }
})

test('what is not a file of data has no version', () => {
  for (const raw of [undefined, null, '', '<!DOCTYPE html>', 7, [], [exampleFamily()]]) {
    assert.equal(dataVersionOf(raw), null)
    assert.equal(dataProblem(raw), 'broken')
  }
})

test('the file this build reads passes', () => {
  assert.equal(dataProblem({ ...exampleFamily(), version: DATA_VERSION }), null)
  assert.equal(dataTrouble({ ...exampleFamily(), version: DATA_VERSION }), null)
})

test('a file from before the number passes a build that reads 1, and no later one', () => {
  assert.equal(dataProblem(exampleFamily(), 1), null)
  assert.equal(dataProblem(exampleFamily(), 2), 'older')
})

test('a file ahead of the build is newer, one behind it older', () => {
  const file = { ...exampleFamily(), version: 4 }
  assert.equal(dataProblem(file, 3), 'newer')
  assert.equal(dataProblem(file, 4), null)
  assert.equal(dataProblem(file, 5), 'older')
})

test('a file of the right version with a part missing or of the wrong kind is broken', () => {
  for (const key of ['lines', 'stats', 'people', 'places', 'events', 'journeys', 'artifacts', 'wanted', 'summary', 'map']) {
    const file = exampleFamily()
    delete file[key]
    assert.equal(dataProblem(file), 'broken', `without ${key}`)
  }
  assert.equal(dataProblem({ ...exampleFamily(), people: [] }), 'broken')
  assert.equal(dataProblem({ ...exampleFamily(), events: {} }), 'broken')
  assert.equal(dataProblem({ ...exampleFamily(), map: null }), 'broken')
})

test('the parts the site can do without may be absent', () => {
  const file = exampleFamily()
  for (const key of ['research', 'updates', 'notes', 'say', 'origins', 'siblings']) delete file[key]
  assert.equal(dataProblem(file), null)
})

test('another version: the site is being updated, and the button loads the page again', () => {
  for (const [version, reads] of [[2, 1], [1, 2]]) {
    const trouble = dataTrouble({ ...exampleFamily(), version }, reads)
    assert.equal(trouble.title, 'The site is being updated')
    assert.match(trouble.text, new RegExp(`data ${version}, site ${reads}`))
    assert.equal(trouble.again, 'reload')
  }
})

test('the note for whoever keeps the site says which half is behind', () => {
  assert.match(dataTrouble({ ...exampleFamily(), version: 2 }, 1).hint, /deploy the site/)
  assert.match(dataTrouble({ ...exampleFamily(), version: 1 }, 2).hint, /push the content/)
})

test('a broken file: the button fetches it again', () => {
  const trouble = dataTrouble('<!DOCTYPE html>')
  assert.equal(trouble.problem, 'broken')
  assert.equal(trouble.again, 'fetch')
})

test('no word of the file is in what the reader is told', () => {
  const family = exampleFamily()
  const words = [family.title, family.subtitle, ...Object.values(family.people).flatMap(p => [p.given, p.surname])]
  for (const raw of [{ ...family, version: 9 }, { ...family, people: [] }]) {
    const trouble = dataTrouble(raw)
    const said = `${trouble.title} ${trouble.text} ${trouble.hint}`
    for (const word of words) assert.ok(!said.includes(word), word)
  }
})

test('the layout asks the check before any page reads the file, and the push asks it too', () => {
  const load = readFileSync(new URL('../app/composables/useFamily.ts', import.meta.url), 'utf8')
  assert.match(load, /dataTrouble\(raw\)/)
  const push = readFileSync(new URL('../scripts/push-content.mjs', import.meta.url), 'utf8')
  assert.match(push, /dataVersionOf\(family\)/)
  assert.match(push, /version !== DATA_VERSION/)
})
