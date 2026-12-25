// The Tasks page's arithmetic and its prose: which tasks a choice of line or person leaves, the
// numbers they keep, and the `code` markup a search term is written in. A slip here would hide a
// task from the person it is about, or turn the asterisk in a search term into emphasis.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { richSegments } from '../app/utils/familyText.ts'
import { taskLines, taskNumbers, tasksShown } from '../app/utils/tasks.ts'
import { exampleFamily } from './family.fixture.mjs'

const ids = tasks => tasks.map(t => t.id)

test('a task is on the line of everyone it is about', () => {
  const family = exampleFamily()
  const [baptism, marriage, graves] = family.research.tasks

  assert.deepEqual(taskLines(baptism, family.people), ['klonowski'])
  assert.deepEqual(taskLines(marriage, family.people), ['klonowski', 'ott'], 'its own line and the other spouse\'s')
  assert.deepEqual(taskLines(graves, family.people), [], 'a task about nobody is on no line')
})

test('a choice of line or of person leaves the right tasks, in their order', () => {
  const family = exampleFamily()

  assert.equal(tasksShown(family, {}).length, 4)
  assert.equal(tasksShown(family, { line: 'all' }).length, 4)
  assert.deepEqual(ids(tasksShown(family, { line: 'klonowski' })), ['a4-1900-baptism', 'a4-a5-1924-marriage'])
  assert.deepEqual(ids(tasksShown(family, { line: 'ott' })), ['a4-a5-1924-marriage'])
  assert.deepEqual(ids(tasksShown(family, { line: 'anderson' })), [])
  assert.deepEqual(ids(tasksShown(family, { person: 'A-5' })), ['a4-a5-1924-marriage'])
  assert.deepEqual(ids(tasksShown(family, { person: 'A-7', line: 'ott' })), ['a7-1930-census'], 'a person outweighs a line')
  assert.deepEqual(ids(tasksShown(family, { person: 'A-99' })), [])
})

test('data from before the tasks were written has none, and nothing breaks', () => {
  const family = exampleFamily()
  delete family.research
  assert.deepEqual(tasksShown(family, {}), [])
  assert.deepEqual(tasksShown(family, { person: 'A-4' }), [])
})

test('only a numbered list numbers its tasks, by their place in it', () => {
  const { research } = exampleFamily()
  assert.deepEqual(taskNumbers(research), { 'a4-1900-baptism': 1, 'a4-a5-1924-marriage': 2 })
})

test('`code` is kept whole: an asterisk in a search term is not emphasis', () => {
  const { people } = exampleFamily()
  assert.deepEqual(richSegments('Last name `Exampl*`, then `*ample`.', { people }), [
    { kind: 'text', text: 'Last name ' },
    { kind: 'code', text: 'Exampl*' },
    { kind: 'text', text: ', then ' },
    { kind: 'code', text: '*ample' },
    { kind: 'text', text: '.' }
  ])
  assert.deepEqual(richSegments('**Bold**, *em*, [[A-4|Otto]] and `a file.jpg`', { people }).map(s => s.kind), ['bold', 'text', 'em', 'text', 'person', 'text', 'code'])
})
