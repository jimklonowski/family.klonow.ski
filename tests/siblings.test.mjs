// The sibling switch: the same tree read as another brother or sister. The research folder's
// build writes what differs for each (a patch); the app lays it over the data. A slip here would
// put one sibling's name in another's copy, or change the data every page shares.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { familyAs, overlaid } from '../app/utils/siblings.ts'
import { exampleFamily } from './family.fixture.mjs'

test('a patch changes only what it names, and never the data it is laid over', () => {
  const base = { title: 'a', people: { x: { name: 'One', tags: ['p', 'q'] }, y: { name: 'Two' } }, list: [{ t: 'first' }, { t: 'second' }], n: null }
  const before = structuredClone(base)
  const out = overlaid(base, { people: { x: { name: 'Uno', tags: ['r'] } }, list: { 1: { t: 'zweite' } }, n: 4 })

  assert.deepEqual(out, { title: 'a', people: { x: { name: 'Uno', tags: ['r'] }, y: { name: 'Two' } }, list: [{ t: 'first' }, { t: 'zweite' }], n: 4 })
  assert.ok(Array.isArray(out.list), 'a list patched by position is still a list')
  assert.deepEqual(base, before, 'the base is untouched')
  assert.equal(out.people.y, base.people.y, 'what the patch does not reach is shared, not copied')
  assert.equal(overlaid(base, undefined), base)
  assert.equal(overlaid(base, {}).title, 'a')
})

test('a patch cannot reach an object\'s prototype', () => {
  const out = overlaid({ a: 1 }, JSON.parse('{"__proto__": {"hacked": true}, "constructor": {"x": 1}, "a": 2}'))
  assert.equal(out.a, 2)
  assert.equal(out.hacked, undefined)
  assert.equal({}.hacked, undefined)
  assert.equal(out.constructor, Object)
})

test('each sibling reads the same tree with their own name at its start', () => {
  const family = exampleFamily()
  const robin = familyAs(family, 'robin')

  assert.equal(robin.subtitle, 'The ancestors of Robin Example')
  assert.equal(robin.people['A-1'].name, 'Robin Example')
  assert.equal(robin.people['A-1'].relation, 'Subject', 'the rest of the person stays')
  assert.equal(robin.people['A-4'], family.people['A-4'], 'the ancestors are the very same')
  assert.match(robin.events[1].text, /Robin's country/)
  assert.equal(robin.events[0], family.events[0])
  assert.deepEqual(robin.places.here.born, [])
  assert.equal(robin.siblings, family.siblings, 'the list of siblings stays, to switch back')

  // The data as written is whoever comes first, and stays so after someone else was chosen.
  assert.equal(family.subtitle, 'The ancestors of Pat Example')
  assert.equal(family.people['A-1'].name, 'Pat Example')
  assert.equal(familyAs(family, 'pat'), family)
  assert.equal(familyAs(family, ''), family)
  assert.equal(familyAs(family, 'nobody'), family, 'a choice that no longer exists falls back to the first')
  assert.equal(familyAs(family, 'robin'), robin, 'one copy per sibling, shared by every page')
})

test('data with no siblings in it is read as it is', () => {
  const family = exampleFamily()
  delete family.siblings
  assert.equal(familyAs(family, 'robin'), family)
})
