// What a device's PDF is missing: the count the download button and the Updates page show. A slip
// here tells a relative their copy is current when it is not, or nags them about changes they
// already have.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatDay, localDay, markFor, readMark, updateKinds, updatesByDay, updatesSince } from '../app/utils/updates.ts'
import { exampleFamily } from './family.fixture.mjs'

const ids = updates => updates.map(u => u.id)

test('a PDF is missing the updates above the one it reached', () => {
  const { updates } = exampleFamily()

  assert.deepEqual(ids(updatesSince(updates, { id: '2000-01-01-the-history-opens', date: '2000-01-01' })), ['2000-03-01-a-new-page', '2000-02-01-a-passenger-list', '2000-02-01-a-date-corrected'])
  assert.deepEqual(ids(updatesSince(updates, { id: '2000-02-01-a-date-corrected', date: '2000-02-01' })), ['2000-03-01-a-new-page', '2000-02-01-a-passenger-list'], 'a change later the same day counts')
  assert.deepEqual(updatesSince(updates, { id: '2000-03-01-a-new-page', date: '2000-03-01' }), [], 'a copy made today is missing nothing')
})

test('a device that has made no PDF is told nothing is missing', () => {
  const { updates } = exampleFamily()
  assert.deepEqual(updatesSince(updates, null), [])
  assert.deepEqual(updatesSince(updates, undefined), [])
  assert.deepEqual(updatesSince(undefined, { id: 'x', date: '2000-01-01' }), [], 'data from before the log')
})

test('when the entry a PDF reached is gone, only later days count', () => {
  const { updates } = exampleFamily()
  assert.deepEqual(ids(updatesSince(updates, { id: 'an-entry-since-retitled', date: '2000-02-01' })), ['2000-03-01-a-new-page'], 'the same day is left out, not called new')
  assert.deepEqual(ids(updatesSince(updates, { id: '', date: '1999-12-31' })), ids(updates), 'a PDF from before the log is missing all of it')
  assert.deepEqual(updatesSince(updates, { id: '', date: '2000-03-01' }), [])
})

test('a PDF made now reaches the newest update', () => {
  const { updates } = exampleFamily()
  const now = new Date(2000, 2, 5, 23, 30)

  assert.deepEqual(markFor(updates, now), { id: '2000-03-01-a-new-page', date: '2000-03-01', made: '2000-03-05' })
  assert.deepEqual(markFor(undefined, now), { id: '', date: '2000-03-05', made: '2000-03-05' }, 'with no log, the day it was made')
  assert.deepEqual(updatesSince(updates, markFor(updates, now)), [])
})

test('only a whole mark is read back from the device', () => {
  const mark = { id: 'a', date: '2000-01-01', made: '2000-01-02' }
  assert.deepEqual(readMark(JSON.stringify(mark)), mark)
  assert.deepEqual(readMark(JSON.stringify({ ...mark, extra: 1 })), mark, 'nothing but the three fields')
  for (const junk of ['', null, undefined, 'not json', '7', 'null', '[]', '{}', JSON.stringify({ id: 1, date: '2000-01-01', made: '2000-01-02' }), JSON.stringify({ id: 'a', date: 'yesterday', made: '2000-01-02' }), JSON.stringify({ id: 'a', date: '2000-01-01' })]) {
    assert.equal(readMark(junk), null, String(junk))
  }
})

test('a day is written as the site writes its dates, in the reader\'s own time zone', () => {
  assert.equal(formatDay('2026-12-22'), '22 December 2026')
  assert.equal(formatDay('2026-01-05', true), '5 Jan 2026')
  assert.equal(formatDay('22 December 2026'), '22 December 2026', 'anything else is left alone')
  assert.equal(formatDay('2026-13-01'), '2026-13-01')
  assert.equal(localDay(new Date(2026, 11, 22, 23, 59)), '2026-12-22', 'late evening is still that day')
  assert.equal(localDay(new Date(2026, 0, 5, 0, 1)), '2026-01-05')
})

test('the Updates page lists a day at a time, and can keep to one kind of change', () => {
  const log = [
    { id: 'c', date: '2000-03-02', kind: 'site', kindLabel: 'The site' },
    { id: 'b', date: '2000-03-02', kind: 'document', kindLabel: 'Document' },
    { id: 'a', date: '2000-03-01', kind: 'document', kindLabel: 'Document' }
  ]
  const ids = days => days.map(d => [d.date, d.entries.map(u => u.id)])
  assert.deepEqual(ids(updatesByDay(log)), [['2000-03-02', ['c', 'b']], ['2000-03-01', ['a']]])
  // A day with nothing of the kind is not listed at all.
  assert.deepEqual(ids(updatesByDay(log, 'site')), [['2000-03-02', ['c']]])
  assert.deepEqual(ids(updatesByDay(log, 'document')), [['2000-03-02', ['b']], ['2000-03-01', ['a']]])
  assert.deepEqual(updatesByDay([], 'site'), [])

  assert.deepEqual(updateKinds(log), [
    { label: 'All', value: 'all', count: 3 },
    { label: 'The site', value: 'site', count: 1 },
    { label: 'Document', value: 'document', count: 2 }
  ])
})
