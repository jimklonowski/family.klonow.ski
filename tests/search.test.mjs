// The site's search (app/utils/search.ts): which of the family's words a query finds, in what
// order, and what a result quotes. A slip here hides a document from someone looking for it, or
// shows words the pages themselves do not.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { foldSame, markTerms, searchFamily, searchGroups, searchIndex, searchTerms } from '../app/utils/search.ts'
import { exampleFamily } from './family.fixture.mjs'

/** The fixture, with a second document whose reading holds words its title does not. */
function library() {
  const family = exampleFamily()
  family.artifacts.push({
    ...family.artifacts[0], i: 1, file: 'A5-1903-death.jpg', src: 'evidence/papers/A5-1903-death.jpg', kind: 'Papers', year: 1903,
    title: 'A death certificate', caption: 'Filed in the town.', look: 'Line 2: the child. Cause: “premature”, kicked by horses. [[A-5|Ida]] signed it.', credit: 'An archive: Łódź registers',
    people: ['A-5'], line: 'ott',
    source: { type: 'Death certificate', form: 'A picture of the original', where: 'An archive', find: 'Image 14 of 90.', links: [], bytes: 1000 }
  })
  family.people['A-5'].aka = 'Ihda Spesimen'
  family.people['A-5'].story = 'She kept a bakery with Otto Example.'
  family.notes = { baker: { id: 'baker', kind: 'trade', label: 'Trade', title: 'Baker', also: 'Bäcker', text: 'Someone who bakes bread.', match: ['baker'] } }
  return family
}

const find = (family, query, options) => searchFamily(searchIndex(family), query, options)
const found = hits => hits.map(h => `${h.entry.kind}:${h.entry.title}`)
const quoted = hit => hit.snippet.map(s => (s.hit ? `[${s.text}]` : s.text)).join('')

test('a word in what to look for finds the document, and the result quotes it', () => {
  const hits = find(library(), 'premature')
  assert.deepEqual(found(hits), ['document:A death certificate'])
  assert.equal(hits[0].entry.id, '1', 'the index the viewer opens')
  assert.equal(hits[0].where, 'What to look for')
  assert.match(quoted(hits[0]), /Cause: “\[premature\]”/)
  assert.equal(hits[0].entry.meta, 'Papers · 1903')
})

test('a word finds the start of a word, in any case, with or without its accents', () => {
  const family = library()
  assert.deepEqual(found(find(family, 'HORSE')), ['document:A death certificate'], 'horses')
  assert.match(quoted(find(family, 'horse')[0]), /\[horses\]/, 'the whole word is marked')
  assert.deepEqual(found(find(family, 'orse')), [], 'not the middle of a word')
  assert.deepEqual(found(find(family, 'lodz')), ['document:A death certificate'], 'Łódź')
  assert.deepEqual(found(find(family, 'backer')), ['note:Baker'], 'the word as the records write it')
  assert.deepEqual(found(find(family, 'spesimen')), ['person:Ida Specimen'], 'another spelling of a name')
})

test('every word has to be there, in any order; quotes keep words together', () => {
  const family = library()
  assert.deepEqual(found(find(family, 'horses premature')), ['document:A death certificate'])
  assert.deepEqual(found(find(family, 'premature baker')), [])
  assert.deepEqual(found(find(family, '"kicked by horses"')), ['document:A death certificate'])
  assert.deepEqual(found(find(family, '"horses kicked"')), [])
  assert.deepEqual(found(find(family, '"kicked by')), ['document:A death certificate'], 'a phrase still being typed')
  assert.deepEqual(searchTerms('  Ott\'s  “the Crossing”, 1925! '), ['ott\'s', 'the crossing', '1925'])
  assert.deepEqual(searchTerms('a'), [], 'one letter means nothing')
  assert.deepEqual(find(family, ''), [])
})

test('a number is the whole number', () => {
  const family = library()
  assert.deepEqual(found(find(family, 'line 2')), ['document:A death certificate'])
  assert.deepEqual(found(find(family, 'line 12')), ['document:A passenger list', 'update:A passenger list'])
  assert.ok(found(find(family, '1925')).includes('document:A passenger list'), 'its year')
})

test('a name in a title comes before a mention in a story, and the kind with the best find is first', () => {
  const hits = find(library(), 'otto')
  assert.deepEqual(found(hits).slice(0, 2), ['person:Otto Example', 'person:Ida Specimen'])
  assert.equal(hits[0].title.find(t => t.hit)?.text, 'Otto')
  const groups = searchGroups(hits)
  // His name: then the event and the task that have it in their titles, then the mentions.
  assert.deepEqual(groups.map(g => g.kind), ['person', 'event', 'task', 'document', 'chapter', 'update'])
  assert.deepEqual(groups.map(g => g.label).slice(0, 2), ['People', 'Timeline'])
  assert.equal(groups[0].hits.length, 2)
  assert.equal(groups.reduce((n, g) => n + g.hits.length, 0), hits.length)
  assert.ok(found(hits).includes('document:A passenger list'), 'a document about him, though it does not name him')

  // The document that has the words comes before a person whose story merely has them somewhere,
  // though people come first when nothing else decides.
  const family = library()
  family.people['A-6'].story = 'Lars was kicked. The horses were premature.'
  assert.deepEqual(found(find(family, 'premature kicked horses')), ['document:A death certificate', 'person:Lars Sample'])
})

test('a result quotes prose as the page shows it, and says which tab of a person holds it', () => {
  const family = library()
  const story = find(family, 'baker married')[0]
  assert.equal(quoted(story), 'A [baker], [married] to Ida.\n\nHe crossed the sea once.', 'no markup')
  assert.equal(story.tab, 'story')
  assert.equal(find(family, 'baptism').find(h => h.entry.kind === 'person')?.tab, 'find')
  assert.equal(find(family, 'stone')[0].tab, 'sources')
  assert.equal(find(family, 'brothers')[0].where, 'The rest of the family')
  // Only the title matched: the start of the main text, nothing marked.
  const list = find(family, 'passenger').find(h => h.entry.kind === 'document')
  assert.equal(quoted(list), 'One line of it.')
  assert.equal(list.where, '')
})

test('the words of a document are searched, and a find there says so', () => {
  const family = library()
  family.artifacts[0].transcript = { covers: 'The whole page.', language: 'Swedish', text: 'Hu Ida\n* torpare [struck out: dräng] [?]', english: 'Wife Ida\n* crofter [struck out: farmhand]' }
  const [english] = find(family, 'crofter')
  assert.equal(english.entry.title, 'A passenger list')
  assert.equal(english.where, 'Transcription')
  assert.equal(english.transcript, true)
  assert.equal(quoted(english), 'Wife Ida\n* [crofter] [struck out: farmhand]', 'plain text: nothing in it is markup')
  assert.equal(find(family, 'drang')[0].where, 'As written')
  assert.equal(find(family, 'one line')[0].transcript, undefined)
  // A record in English has the one text.
  family.artifacts[1].transcript = { covers: 'All of it.', language: 'English', text: 'Undertaker: J. Mould' }
  assert.equal(searchFamily(searchIndex({ ...family }), 'undertaker')[0].where, 'Transcription')
})

test('a long text is quoted around the word, cut at spaces', () => {
  const family = library()
  family.people['A-4'].story = `${'One two three four five six seven eight nine ten. '.repeat(20)}Then the zeppelin came. ${'More words follow after it. '.repeat(20)}`
  const hit = find(family, 'zeppelin', { snippet: 80 })[0]
  const text = quoted(hit)
  assert.match(text, /^… \S.* the \[zeppelin\] came\. .*\S …$/)
  assert.ok(text.length <= 90, text)
})

test('of a living person, only what their panel shows', () => {
  const family = library()
  Object.assign(family.people['A-2'], { story: 'A gardener.', family: 'One sister.', record: 'A sealed adoption file.', need: 'The sealed file.' })
  assert.deepEqual(found(find(family, 'gardener')), ['person:Sam Example'])
  assert.deepEqual(found(find(family, 'sister')), ['person:Sam Example'])
  assert.deepEqual(found(find(family, 'sealed')), [])
})

test('the index is made once for each copy of the data, and reads data built before notes', () => {
  const family = exampleFamily()
  assert.equal(searchIndex(family), searchIndex(family))
  delete family.updates
  delete family.research
  assert.ok(searchIndex({ ...family }).length > 0)
})

test('folding keeps every character in its place', () => {
  for (const text of ['Łódź, Jyväskylä', 'Straße “Æ” İstanbul', 'a\u00A0b\nc\td', 'Ångström’s']) {
    assert.equal(foldSame(text.normalize('NFC')).length, text.normalize('NFC').length, text)
  }
  assert.equal(foldSame('Łódź, Jyväskylä'), 'lodz, jyvaskyla')
  assert.deepEqual(markTerms('In Łódź once', foldSame('In Łódź once'), ['lod']), [{ text: 'In ', hit: false }, { text: 'Łódź', hit: true }, { text: ' once', hit: false }])
})
