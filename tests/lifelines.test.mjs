// The Timeline page's lifelines and decade bars. Invented people only (see CLAUDE.md).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decadeCounts, lifelines } from '../app/utils/lifelines.ts'
import { exampleFamily } from './family.fixture.mjs'

/** The example family with a few more dates: A-6 has only a death, A-7 lived long before. */
function datedFamily() {
  const { people } = exampleFamily()
  people['A-6'].dy = 1950
  Object.assign(people['A-7'], { by: 1700, dy: 1760 })
  return people
}

test('each dated life is a line in its place, oldest first', () => {
  const { lives, undated } = lifelines(datedFamily())
  assert.deepEqual(lives.map(l => [l.p.id, l.known]), [['A-7', 'both'], ['A-6', 'death'], ['A-4', 'both'], ['A-5', 'birth']])
  assert.equal(undated, 0)
  const [first, death, last, birth] = lives
  assert.equal(first.start, 0)
  assert.equal(last.end, 100)
  assert.equal(death.start, death.end)
  assert.equal(birth.start, birth.end)
  assert.equal(first.side, 'right', 'an early life has its name after it')
  assert.equal(last.side, 'left', 'a late one before it')
})

test('a living person is never drawn or counted, whatever the data holds', () => {
  const people = datedFamily()
  people['A-2'].by = 1650
  const { lives, undated } = lifelines(people)
  assert.ok(!lives.some(l => l.p.living))
  assert.equal(undated, 0)
  assert.equal(lives[0].start, 0, 'nor does their year stretch the axis')
})

test('one line alone keeps the axis of the whole family', () => {
  const people = datedFamily()
  const all = lifelines(people)
  const one = lifelines(people, 'klonowski')
  assert.deepEqual(one.lives, all.lives.filter(l => l.p.line === 'klonowski'))
  assert.deepEqual(one.ticks, all.ticks)
})

test('people with no year are counted, and a line with none has no chart', () => {
  const { people } = exampleFamily()
  assert.equal(lifelines(people).undated, 2)
  assert.deepEqual(lifelines(people, 'perkio'), { lives: [], ticks: [], undated: 1 })
})

test('decades are counted from first to last, the empty ones kept', () => {
  assert.deepEqual(decadeCounts([{ y: 1899 }, { y: 1921 }, { y: 1920 }]), [
    { decade: 1890, count: 1 }, { decade: 1900, count: 0 }, { decade: 1910, count: 0 }, { decade: 1920, count: 2 }
  ])
  assert.deepEqual(decadeCounts([]), [])
})
