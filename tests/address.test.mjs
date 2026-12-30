// What is open, as the address says it: a link sent to a relative has to open the same person or
// document next month, a page's own parameters have to survive, and nothing in an address may
// read as family history (it is in the message that carries the link, and in `next=` on the
// unlock page).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addressBook, addressId, addressLink, addressQuery, addressSays, artifactAddressId, placeAddressId, sameQuery } from '../app/utils/address.ts'
import { safeNext } from '../shared/utils/pin.ts'
import { pageFor } from '../shared/utils/pages.ts'
import { exampleFamily } from './family.fixture.mjs'

const nothing = { person: '', doc: '', root: 1, place: '' }

test('an address id is short, steady and says nothing of its name', () => {
  const id = addressId('doc:A4-1925-list.jpg')

  assert.equal(id, addressId('doc:A4-1925-list.jpg'), 'the same every time')
  assert.match(id, /^[0-9a-z]{1,11}$/)
  assert.notEqual(id, addressId('doc:A4-1925-list.jpeg'))
  for (const word of ['1925', 'list', 'jpg']) assert.ok(!id.includes(word), `${word} is in ${id}`)
  assert.notEqual(artifactAddressId({ file: 'here' }), placeAddressId('here'), 'a document and a place of one name are told apart')
})

test('every document and place of the family has its own address id', () => {
  const family = exampleFamily()
  for (let i = 1; i < 400; i++) family.artifacts.push({ ...family.artifacts[0], i, file: `A${i}-${1800 + i}-page.jpg` })
  const book = addressBook(family)

  assert.equal(book.docs.size, family.artifacts.length)
  assert.equal(book.places.size, Object.keys(family.places).length)
  assert.equal(book.docs.get(artifactAddressId(family.artifacts[7])), 7)
  assert.equal(book.places.get(placeAddressId('there')), 'there')
  assert.equal(book.docs.get('no-such'), undefined)
  assert.equal(addressBook(family), book, 'worked out once for one copy of the data')
})

test('a document keeps its address when others are added before it', () => {
  const family = exampleFamily()
  const before = artifactAddressId(family.artifacts[0])
  family.artifacts.unshift({ ...family.artifacts[0], file: 'newer.jpg' })

  assert.equal(addressBook(family).docs.get(before), 1)
})

test('what is open is written into a page\'s query, and the page\'s own parameters stay', () => {
  assert.deepEqual(addressQuery('/timeline', { at: 'event-3' }, nothing), { at: 'event-3' })
  assert.deepEqual(addressQuery('/timeline', { at: 'event-3' }, { ...nothing, person: 'A-4' }), { at: 'event-3', p: 'A-4' })
  assert.deepEqual(addressQuery('/artifacts', {}, { ...nothing, person: 'A-4', doc: 'abc' }), { p: 'A-4', doc: 'abc' })
  assert.deepEqual(addressQuery('/tasks', { for: 'A-4', p: 'A-9', doc: 'old' }, { ...nothing, person: 'A-4' }), { for: 'A-4', p: 'A-4' }, 'what was there of ours is written afresh')
  assert.deepEqual(addressQuery('/search', { q: 'baker', p: 'A-4' }, nothing), { q: 'baker' }, 'closing takes it out')
})

test('the fan\'s centre is said on the tree, and a place on the map, and nowhere else', () => {
  const open = { person: '', doc: '', root: 12, place: 'xyz' }

  assert.deepEqual(addressQuery('/', {}, open), { root: '12' })
  assert.deepEqual(addressQuery('/places', {}, open), { place: 'xyz' })
  assert.deepEqual(addressQuery('/places/', {}, open), { place: 'xyz' })
  assert.deepEqual(addressQuery('/timeline', {}, open), {})
  assert.deepEqual(addressQuery('/', {}, { ...open, root: 1 }), {}, 'the tree from its start needs no saying')
})

test('an address is read back as what it was written from', () => {
  const open = { person: 'A-4', doc: 'abc', root: 12, place: 'xyz' }

  assert.deepEqual(addressSays('/', addressQuery('/', {}, open)), { person: 'A-4', doc: 'abc', root: 12 })
  assert.deepEqual(addressSays('/places', addressQuery('/places', {}, open)), { person: 'A-4', doc: 'abc', place: 'xyz' })
  assert.deepEqual(addressSays('/timeline', addressQuery('/timeline', { at: 'event-3' }, open)), { person: 'A-4', doc: 'abc' })
  assert.deepEqual(addressSays('/', {}), { person: '', doc: '', root: 1 }, 'the tree with nothing said starts from its start')
  assert.deepEqual(addressSays('/places', {}), { person: '', doc: '', place: '' }, 'the map with nothing said shows its list')
})

test('an address that was typed wrong opens nothing', () => {
  for (const p of ['4', 'A-0', 'A-04', 'A-4x', '../A-4', 'constructor']) assert.equal(addressSays('/', { p }).person, '', p)
  for (const root of ['0', '-3', '1.5', 'x', '']) assert.equal(addressSays('/', { root }).root, 1, root)
  assert.equal(addressSays('/', { p: ['A-4', 'A-5'] }).person, 'A-4', 'a parameter given twice is read once')
  assert.equal(addressSays('/', { p: null }).person, '')
})

test('two queries that say the same are the same in any order', () => {
  assert.ok(sameQuery({ p: 'A-4', doc: 'abc' }, { doc: 'abc', p: 'A-4' }))
  assert.ok(sameQuery({ p: 'A-4', at: undefined }, { p: 'A-4' }))
  assert.ok(!sameQuery({ p: 'A-4' }, { p: 'A-5' }))
  assert.ok(!sameQuery({ p: 'A-4' }, {}))
  assert.ok(!sameQuery({ p: 'A-4' }, { p: ['A-4', 'A-4'] }))
})

test('the link to send is the thing\'s own page with only it open', () => {
  const family = exampleFamily()
  const doc = family.artifacts[0]

  assert.equal(addressLink({ person: 'A-4' }), '/?p=A-4')
  assert.equal(addressLink({ artifact: doc }), `/artifacts?doc=${artifactAddressId(doc)}`)
  assert.equal(addressLink({ place: 'there' }), `/places?place=${placeAddressId('there')}`)
})

test('a link holds no name, date or file of the family', () => {
  const family = exampleFamily()
  const links = [addressLink({ person: 'A-4' }), addressLink({ artifact: family.artifacts[0] }), addressLink({ place: 'there' })].join(' ')

  for (const word of ['Otto', 'Example', '1925', 'list', 'jpg', 'there', 'papers', 'evidence']) assert.ok(!links.toLowerCase().includes(word.toLowerCase()), `${word} is in ${links}`)
})

test('a link survives the PIN: the unlock page sends its reader on to it, and shows its page\'s card', () => {
  const family = exampleFamily()
  for (const link of [addressLink({ person: 'A-4' }), addressLink({ artifact: family.artifacts[0] }), addressLink({ place: 'there' })]) {
    assert.equal(safeNext(link), link)
  }
  assert.equal(pageFor(addressLink({ artifact: family.artifacts[0] })).path, '/artifacts')
  assert.equal(pageFor(addressLink({ place: 'there' })).path, '/places')
  assert.equal(pageFor(addressLink({ person: 'A-4' })).path, '/')
})
