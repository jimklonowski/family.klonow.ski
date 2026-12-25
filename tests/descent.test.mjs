// The line from the start of the tree to an ancestor, and its weakest step. Invented people only
// (see CLAUDE.md).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { descentTo, weakestStep } from '../app/utils/descent.ts'
import { exampleFamily } from './family.fixture.mjs'

/** The example family with Otto's mother and her father, each step graded as asked. */
function gradedFamily(otto, mother, grandfather) {
  const family = exampleFamily()
  const add = (n, gen, confidence) => {
    family.people[`A-${n}`] = { ...family.people['A-4'], id: `A-${n}`, n, gen, confidence, name: `Invented ${n}`, short: `Invented ${n}` }
  }
  family.people['A-4'].confidence = otto
  add(9, 4, mother)
  add(18, 5, grandfather)
  return family
}

test('the line runs from the start of the tree to the ancestor, a parent at a time', () => {
  const steps = descentTo(gradedFamily('high', 'medium', 'low'), 18)
  assert.deepEqual(steps.map(s => [s.p.id, s.role, s.child.id, s.grade]), [
    ['A-2', 'father', 'A-1', null],
    ['A-4', 'father', 'A-2', 'high'],
    ['A-9', 'mother', 'A-4', 'medium'],
    ['A-18', 'father', 'A-9', 'low']
  ])
  assert.deepEqual(descentTo(exampleFamily(), 1), [], 'the start of the tree has no line to itself')
})

test('the weakest step is the lowest grade, and the nearest of equals', () => {
  const weakest = (...grades) => {
    const w = weakestStep(descentTo(gradedFamily(...grades), 18))
    return [w.step.p.id, w.index, w.grade, w.others]
  }
  assert.deepEqual(weakest('high', 'medium', 'low'), ['A-18', 3, 'low', 0])
  assert.deepEqual(weakest('medium', 'low', 'low'), ['A-9', 2, 'low', 1])
  assert.deepEqual(weakest('high', 'high', 'high'), ['A-4', 1, 'high', 2])
})

test('a living person is not graded, whatever the data holds', () => {
  const family = exampleFamily()
  family.people['A-2'].confidence = 'low'
  const steps = descentTo(family, 2)
  assert.equal(steps[0].grade, null)
  assert.equal(weakestStep(steps), null)
})

test('a line with someone missing from it is not drawn, and an unknown grade is no grade', () => {
  const family = gradedFamily('certain', 'high', 'high')
  assert.equal(descentTo(family, 4)[1].grade, null)
  delete family.people['A-9']
  assert.deepEqual(descentTo(family, 18), [])
})
