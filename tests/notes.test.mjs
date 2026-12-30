// The cards over the prose: which words open one, and what an old dollar is worth. A slip in the
// markup prints `[[note:...]]` at a relative; a slip in the matching dots the wrong word or every
// word; a slip in the prices tells them a wage was ten times what it was.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bookDefinition } from '../app/pdf/book.ts'
import { noteMatcher, paragraphs, personBrief, plainText, richSegments, withNotes } from '../app/utils/familyText.ts'
import { dollars, dollarsToday, dollarThen, oldMoney, PRICE_FROM, PRICE_YEAR, roughDollars } from '../app/utils/money.ts'
import { exampleFamily } from './family.fixture.mjs'

const note = (id, more = {}) => ({ id, kind: 'word', label: 'Word', title: id, also: '', text: `What ${id} means.`, match: [], ...more })

/** The made-up family with two notes, and a place that answers to its name. */
function familyWithNotes() {
  const family = exampleFamily()
  family.notes = {
    cooper: note('cooper', { title: 'Cooper', match: ['cooper', 'barrel maker'], text: 'A maker of barrels. See also the [[note:mill|mill]].' }),
    mill: note('mill', { kind: 'company', label: 'Company', title: 'The Example Mill', match: ['Example Mill', 'mill'] })
  }
  family.places.there.match = ['Elsewhere']
  family.places.there.then = { when: 'In 1900', name: 'Old There', text: 'A village.' }
  family.places.there.now = { name: 'There', text: 'A town.' }
  return family
}

/** One text as the page shows it: `kind:ref` for a card, the words for anything else. */
function shown(text, family, skip) {
  const paras = paragraphs(text).map(p => richSegments(p, family))
  return withNotes(paras, noteMatcher(family), skip).map(p => p.map(s => (s.ref ? `<${s.kind}:${s.ref}|${s.text}>` : s.text)).join(''))
}

test('a link names a person, a note, a place or an amount of money', () => {
  const family = familyWithNotes()
  assert.deepEqual(richSegments('[[A-4|Otto]], a [[note:cooper|cooper]] of [[place:there|There]], paid [[$12@1925|twelve dollars]].', family), [
    { kind: 'person', text: 'Otto', person: 'A-4' },
    { kind: 'text', text: ', a ' },
    { kind: 'note', text: 'cooper', ref: 'cooper' },
    { kind: 'text', text: ' of ' },
    { kind: 'place', text: 'There', ref: 'there' },
    { kind: 'text', text: ', paid ' },
    { kind: 'money', text: 'twelve dollars', money: { amount: 12, year: 1925 } },
    { kind: 'text', text: '.' }
  ])
})

test('a name inside bold or emphasis is still a link', () => {
  const family = familyWithNotes()
  const otto = { kind: 'person', text: 'Otto', person: 'A-4' }
  assert.deepEqual(richSegments('**[[A-4|Otto]] was a [[note:cooper|cooper]].** Then *[[A-4|Otto]] left*.', family), [
    { kind: 'bold', text: 'Otto was a cooper.', parts: [otto, { kind: 'text', text: ' was a ' }, { kind: 'note', text: 'cooper', ref: 'cooper' }, { kind: 'text', text: '.' }] },
    { kind: 'text', text: ' Then ' },
    { kind: 'em', text: 'Otto left', parts: [otto, { kind: 'text', text: ' left' }] },
    { kind: 'text', text: '.' }
  ])
  assert.deepEqual(richSegments('**Plain bold**', family), [{ kind: 'bold', text: 'Plain bold' }], 'nothing inside, nothing added')
  assert.equal(plainText('**[[A-4|Otto]] and [[A-99|Nobody]] married.**', family), 'Otto and Nobody married.', 'no brackets in a preview or the search')
  // The cooper is linked by hand inside the bold, so the later mention does not open the card again.
  assert.deepEqual(shown('**A [[note:cooper|barrel man]].** He was a cooper.', family), ['A barrel man. He was a cooper.'])
})

test('a link to nothing is its words and no more', () => {
  const family = familyWithNotes()
  const plain = text => richSegments(text, family)
  for (const text of ['[[A-99|Nobody]]', '[[note:gone|Nobody]]', '[[place:nowhere|Nobody]]', '[[note:constructor|Nobody]]', '[[place:__proto__|Nobody]]', '[[later:thing|Nobody]]', '[[$5@1700|Nobody]]', '[[$@1925|Nobody]]']) {
    assert.deepEqual(plain(text), [{ kind: 'text', text: 'Nobody' }], text)
  }
  assert.deepEqual(richSegments('[[note:cooper|cooper]]', { people: family.people }), [{ kind: 'text', text: 'cooper' }], 'data from before there were notes')
  assert.equal(plainText('**Otto**, a [[note:cooper|cooper]] with [[$@1925|$12]] and `a file`.', family), 'Otto, a cooper with $12 and a file.')
})

test('the first mention of a listed word opens its card, and only the first', () => {
  const family = familyWithNotes()
  assert.deepEqual(shown('Otto was a cooper. His father was a cooper too.\n\nThe cooper retired.', family), [
    'Otto was a <note:cooper|cooper>. His father was a cooper too.',
    'The cooper retired.'
  ])
  assert.deepEqual(shown('Coopers and barrel  makers came from Elsewhere.', family), ['<note:cooper|Coopers> and barrel  makers came from <place:there|Elsewhere>.'], 'a capital, a plural, a place')
  assert.deepEqual(shown('He worked at the Example Mill, the mill by the river.', family), ['He worked at the <note:mill|Example Mill>, the mill by the river.'], 'the longest word wins')
})

test('a word inside another word, a name, bold or code is left alone', () => {
  const family = familyWithNotes()
  assert.deepEqual(shown('The cooperage and the windmill; Coopersmith and Miller.', family), ['The cooperage and the windmill; Coopersmith and Miller.'])
  assert.deepEqual(shown('A **cooper**, an *old cooper*, `cooper`, and [[A-4|Otto the cooper]].', family), ['A cooper, an old cooper, cooper, and Otto the cooper.'])
  assert.deepEqual(shown('The cooper\'s shop.', family), ['The <note:cooper|cooper>\'s shop.'])
})

test('a card linked by hand is not opened a second time by a mention', () => {
  const family = familyWithNotes()
  assert.deepEqual(shown('A cooper by trade.\n\nHe was what the records call a [[note:cooper|tunnbindare]].', family), [
    'A cooper by trade.',
    'He was what the records call a <note:cooper|tunnbindare>.'
  ])
  assert.deepEqual(shown(family.notes.cooper.text, family, ['note:cooper']), ['A maker of barrels. See also the <note:mill|mill>.'], 'a note does not open itself')
})

test('with no listed words nothing is matched', () => {
  const family = exampleFamily()
  assert.equal(noteMatcher(family), null)
  assert.deepEqual(shown('Otto was a cooper.', family), ['Otto was a cooper.'])
})

test('a person in brief: dates with their places, and the other names the records use', () => {
  const family = exampleFamily()
  const otto = { ...family.people['A-4'], names: ['Otho', 'O. Exemple'] }
  assert.deepEqual(personBrief(otto, family), [
    ['Born', '1 Jan 1900, There, Elsewhere'],
    ['Died', '2 Feb 1980'],
    ['Buried', 'Here, Somewhere'],
    ['Lived', 'Here, Somewhere'],
    ['Also', 'Otho · O. Exemple']
  ])
  assert.deepEqual(personBrief(otto, family, ['Born', 'Also']).map(([label]) => label), ['Born', 'Also'], 'the card over a name shows a few rows')
  assert.deepEqual(personBrief(family.people['A-4'], family).map(([label]) => label), ['Born', 'Died', 'Buried', 'Lived'], 'no names, no row')
  assert.deepEqual(personBrief(family.people['A-2'], family), [], 'a living person is a name and nothing else')
})

test('the price table runs from its first year to its last with no gap', () => {
  assert.equal(PRICE_FROM, 1800)
  assert.equal(PRICE_YEAR, 2026, 'a year was added or lost: the comment over the table says how to add one')
  for (let year = PRICE_FROM; year <= PRICE_YEAR; year++) assert.ok(dollarThen(year) > 0, `no price for ${year}`)
  assert.equal(dollarThen(PRICE_FROM - 1), undefined)
  assert.equal(dollarThen(PRICE_YEAR + 1), undefined)
  assert.equal(dollarThen(1925.5), undefined)
  assert.equal(dollarThen(PRICE_YEAR), 1)
})

test('an old dollar is worth what the index says', () => {
  // 1967 is 100.2 on the index and 2026 is 1001.3.
  assert.equal(dollarsToday(100.2, 1967), 1001.3)
  assert.ok(Math.abs(dollarsToday(12, 1925) - 12 * 1001.3 / 52.7) < 1e-9)
  assert.ok(dollarThen(1933) > dollarThen(1929), 'prices fell in the Depression: a 1933 dollar bought more')
  assert.equal(dollarsToday(25, 1700), undefined)
})

test('today\'s figure is rounded to what the index can support', () => {
  assert.equal(roughDollars(512.3), '$510')
  assert.equal(roughDollars(163400), '$160,000')
  assert.equal(roughDollars(2960.2), '$3,000')
  assert.equal(roughDollars(19.55), '$20')
  assert.equal(roughDollars(4.698), '$4.70')
  assert.equal(dollars(4000), '$4,000')
  assert.equal(dollars(1.5), '$1.50')
  assert.equal(dollars(0.225), '22.5 cents')
  assert.deepEqual(oldMoney('$0.225@1911', '22½ cents an hour'), { amount: 0.225, year: 1911 })
})

test('a money link gives its amount, or leaves it to the words', () => {
  assert.deepEqual(oldMoney('$12@1925', 'twelve dollars'), { amount: 12, year: 1925 })
  assert.deepEqual(oldMoney('$@1931', 'worth $4,000'), { amount: 4000, year: 1931 })
  assert.deepEqual(oldMoney('$1,250.50@1949', 'his pay'), { amount: 1250.5, year: 1949 })
  assert.deepEqual(oldMoney('$@1931', '$18 a month'), { amount: 18, year: 1931 })
  assert.equal(oldMoney('$@1931', 'a month\'s rent'), undefined, 'no amount anywhere')
  assert.equal(oldMoney('$0@1931', 'nothing'), undefined)
  assert.equal(oldMoney(`$5@${PRICE_YEAR}`, '$5'), undefined, 'this year\'s dollar is already today\'s')
  assert.equal(oldMoney('$5@1799', '$5'), undefined)
  assert.equal(oldMoney('5@1931', '$5'), undefined)
})

const palette = {
  ink: '#111111', body: '#222222', dim: '#444444', muted: '#666666', line: '#cccccc', accent: '#993355',
  kin: { klonowski: '#b5523a', ott: '#c28a2a', anderson: '#4c6f94', perkio: '#4b7d5e', plum: '#8b5c86', grey: '#9a8f80', root: '#666666' }
}

/** Every piece of text in a document definition, joined. */
function words(node) {
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(words).join('')
  if (node && typeof node === 'object') return Object.entries(node).filter(([key]) => key !== 'images' && key !== 'svg').map(([, value]) => words(value)).join(' ')
  return ''
}

test('the PDF prints a card\'s words and none of its markup', () => {
  const family = familyWithNotes()
  family.people['A-4'].story = 'A [[note:cooper|cooper]] from [[place:there|There]], paid [[$@1925|$12 a week]] at the [[later:thing|works]].'
  // A document's caption and its "what to look for" carry the same links as a story.
  family.artifacts[0].caption = 'Rent of [[$@1925|$9 a month]].'
  family.artifacts[0].look = 'The [[note:cooper|cooper]] on line 12.'
  const text = words(bookDefinition({ family, edition: 'book', palette }).content)
  assert.match(text, /A cooper from There, paid \$12 a week at the works\./)
  assert.match(text, /Rent of \$9 a month\./)
  assert.match(text, /The cooper on line 12\./)
  assert.doesNotMatch(text, /\[\[|\]\]|note:|place:|@1925/)
})
