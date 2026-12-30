// The Glossary page's lists: which notes a kind leaves and in what order, which words to say are
// names, places or old words, and which surnames an origin is listed under. A slip here hides a
// word from the one page meant to hold them all.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { noteAnchor, noteAt, noteKinds, notesShown, pluralLabel, saidGroups, sayLanguages, surnameOrigins } from '../app/utils/glossary.ts'
import { exampleFamily } from './family.fixture.mjs'

const note = (id, kind, label, title, more = {}) => ({ id, kind, label, title, also: '', text: `About ${title}.`, match: [], ...more })
const word = (w, lang, say, clips = {}) => ({ word: w, lang, say, clips })

/** The fixture's family, with invented notes, words to say and surname origins. */
function glossed() {
  const family = exampleFamily()
  family.notes = Object.fromEntries([
    note('cooper', 'trade', 'Trade', 'Cooper', { say: ['kufer'] }),
    note('the-works', 'company', 'Company', 'The Works'),
    note('ostler', 'trade', 'Trade', 'ostler'),
    note('a-banns', 'record', 'Record', 'A reading of banns'),
    note('abbey-mill', 'company', 'Company', 'Abbey Mill'),
    note('ell', 'word', 'Word', 'Ell')
  ].map(n => [n.id, n]))
  family.say = {
    kufer: word('Küfer', 'German', 'KUE-fer', { man: 'evidence/say/kufer-man.mp3?v=1' }),
    example: word('Example', 'French', 'eg-ZOM-pluh', { woman: 'evidence/say/example-woman.mp3?v=1', man: 'evidence/say/example-man.mp3?v=1' }),
    otto: word('Otto', 'German', 'OT-toh'),
    there: word('There', 'German', 'TAIR'),
    aino: word('Aino', 'Finnish', 'EYE-no'),
    spare: word('Spare', 'Finnish', 'SPAH-reh')
  }
  family.people['A-4'].say = ['otto', 'example']
  family.people['A-7'].say = ['aino']
  family.places.there.say = ['there', 'otto']
  family.origins = { example: 'From a word for a **pattern**.', son: 'A father\'s name and *-son*.', unused: 'Nobody bears it.' }
  for (const id of ['A-1', 'A-2', 'A-4']) family.people[id].origin = 'example'
  family.people['A-3'].origin = 'son'
  family.people['A-6'].origin = 'son'
  family.people['A-5'].origin = 'son'
  family.people['A-7'].origin = 'son'
  return family
}

test('the kinds of note are counted, the commonest first, after all of them', () => {
  assert.deepEqual(noteKinds(glossed()), [
    { label: 'All', value: 'all', count: 6 },
    { label: 'Companies', value: 'company', count: 2 },
    { label: 'Trades', value: 'trade', count: 2 },
    { label: 'Records', value: 'record', count: 1 },
    { label: 'Words', value: 'word', count: 1 }
  ])
})

test('a kind is named as several of it', () => {
  assert.equal(pluralLabel('Trade'), 'Trades')
  assert.equal(pluralLabel('Company'), 'Companies')
  assert.equal(pluralLabel('Church'), 'Churches')
  assert.equal(pluralLabel('Day'), 'Days')
})

test('the notes are in alphabetical order, whatever their case or article', () => {
  const titles = kind => notesShown(glossed(), kind).map(n => n.title)

  assert.deepEqual(titles('all'), ['Abbey Mill', 'Cooper', 'Ell', 'ostler', 'A reading of banns', 'The Works'])
  assert.deepEqual(titles(), titles('all'))
  assert.deepEqual(titles('trade'), ['Cooper', 'ostler'])
  assert.deepEqual(titles('custom'), [])
})

test('a note\'s place on the page is found from its anchor, which says nothing of it', () => {
  const family = glossed()
  const anchor = noteAnchor('abbey-mill')

  assert.match(anchor, /^word-[0-9a-z]+$/)
  assert.ok(!anchor.includes('abbey') && !anchor.includes('mill'))
  assert.equal(noteAt(family, anchor)?.id, 'abbey-mill')
  assert.equal(noteAt(family, 'word-nothing'), undefined)
  assert.equal(noteAt(family, 'abbey-mill'), undefined, 'the note\'s own id is not its anchor')
  assert.equal(new Set(Object.keys(family.notes).map(noteAnchor)).size, 6, 'one each')
})

test('the languages are counted, the one with most words first', () => {
  assert.deepEqual(sayLanguages(glossed()), [
    { label: 'All', value: 'all', count: 6 },
    { label: 'German', value: 'German', count: 3 },
    { label: 'Finnish', value: 'Finnish', count: 2 },
    { label: 'French', value: 'French', count: 1 }
  ])
})

test('the words to say are names, then places, then old words, each in alphabetical order', () => {
  const groups = saidGroups(glossed())

  assert.deepEqual(groups.map(g => [g.title, g.words.map(w => w.word)]), [
    ['Names', ['Aino', 'Example', 'Otto']],
    ['Places', ['There']],
    ['Old words', ['Küfer', 'Spare']]
  ])
  assert.deepEqual(groups[0].words[1], {
    id: 'example', word: 'Example', lang: 'French', say: 'eg-ZOM-pluh',
    voices: [{ who: 'woman', src: '/evidence/say/example-woman.mp3?v=1' }, { who: 'man', src: '/evidence/say/example-man.mp3?v=1' }]
  })
})

test('a word a person and a place share is a name; one nothing uses is still listed', () => {
  const words = of => saidGroups(glossed()).find(g => g.of === of).words.map(w => w.id)

  assert.ok(words('name').includes('otto') && !words('place').includes('otto'))
  assert.ok(words('word').includes('spare'))
})

test('one language leaves its words, and no empty group', () => {
  assert.deepEqual(saidGroups(glossed(), 'Finnish').map(g => [g.of, g.words.map(w => w.word)]), [['name', ['Aino']], ['word', ['Spare']]])
  assert.deepEqual(saidGroups(glossed(), 'Latin'), [])
})

test('an origin is listed under the surnames borne in the tree, the commonest first', () => {
  const origins = surnameOrigins(glossed())

  assert.deepEqual(origins.map(o => o.id), ['example', 'son'], 'in order of surname; one nobody bears is left out')
  assert.deepEqual(origins[0].surnames, ['Example'])
  assert.equal(origins[0].people, 3)
  assert.equal(origins[0].more, 0)
  assert.deepEqual(origins[0].say.map(w => w.id), ['example'], 'the word to say that is spelt as the surname')
  // Four people of four surnames, two of them Sample: that one first, then by the alphabet.
  assert.deepEqual(origins[1].surnames, ['Sample', 'Pattern', 'Specimen'])
  assert.equal(origins[1].more, 0)
  assert.equal(origins[1].people, 4)
  assert.deepEqual(origins[1].say, [])
})

test('an origin of a great many surnames names a few and counts the rest', () => {
  const family = glossed()
  for (const [i, id] of ['A-1', 'A-2', 'A-3', 'A-4', 'A-5', 'A-6', 'A-7'].entries()) {
    family.people[id].origin = 'son'
    family.people[id].surname = `Name${i}son`
  }
  const [only] = surnameOrigins(family)

  assert.deepEqual(only.surnames, ['Name0son', 'Name1son', 'Name2son'])
  assert.equal(only.more, 4)
})

test('data from before there were notes, words to say or origins has none, and nothing breaks', () => {
  const family = exampleFamily()
  delete family.notes
  delete family.say
  delete family.origins

  assert.deepEqual(noteKinds(family), [{ label: 'All', value: 'all', count: 0 }])
  assert.deepEqual(notesShown(family), [])
  assert.deepEqual(sayLanguages(family), [{ label: 'All', value: 'all', count: 0 }])
  assert.deepEqual(saidGroups(family), [])
  assert.deepEqual(surnameOrigins(family), [])
})
