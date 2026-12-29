// The fan chart draws every generation it can: past the sixth ring the wedges are slivers, with a
// name while one fits and none after. A line known further back than the last ring says so on its
// outermost wedge. Either way the oldest ancestors can be found from the page a relative lands on.
// Invented people only (see CLAUDE.md).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FAN_DEPTH, FAN_FINEST, FAN_PHONE_DEPTH, fanBounds, fanLayout } from '../app/utils/fan.ts'
import { exampleFamily } from './family.fixture.mjs'

/** The example family with one invented line carried back: A-7's mother, her mother, and so on. */
function deepFamily(generations) {
  const family = exampleFamily()
  let n = 7
  for (let gen = 4; gen <= generations; gen++) {
    n = n * 2 + 1
    family.people[`A-${n}`] = { ...family.people['A-7'], id: `A-${n}`, n, gen, name: `Invented ${gen}`, short: `Invented ${gen}`, given: 'Invented', surname: `${gen}` }
  }
  return family
}

test('a family no deeper than the fan has no caps', () => {
  assert.deepEqual(fanLayout(exampleFamily(), 1).more, [])
  assert.deepEqual(fanLayout(deepFamily(FAN_DEPTH + 1), 1).more, [])
})

test('a line that goes on past the last ring is capped with how far', () => {
  const family = deepFamily(FAN_DEPTH + 4)
  const fan = fanLayout(family, 1)
  assert.equal(fan.more.length, 1)
  const [cap] = fan.more
  assert.equal(cap.p.gen, FAN_DEPTH + 1, 'the cap sits on the outermost person drawn')
  assert.equal(cap.generations, 3)
  assert.equal(cap.title, `3 more generations behind Invented ${FAN_DEPTH + 1}`)
  // The cap is outside its wedge and inside the box the page fits to.
  const wedge = fan.wedges.find(w => w.p.id === cap.p.id)
  assert.equal(cap.span.r0, wedge.span.r1)
  const held = fanBounds([cap.span])
  assert.ok(fan.box.x <= held.x && fan.box.x + fan.box.w >= held.x + held.w && fan.box.y <= held.y, 'the box holds the cap')
})

test('a long line is drawn to its end: named while a name fits, a bare sliver after', () => {
  const family = deepFamily(10)
  const fan = fanLayout(family, 1)
  const line = fan.wedges.filter(w => w.p.given === 'Invented')
  assert.deepEqual(line.map(w => w.p.gen), [4, 5, 6, 7, 8, 9, 10], 'every generation of the line has its wedge')
  assert.ok(line.slice(0, 5).every(w => w.curved || w.radial), 'the nearer ones carry a name')
  const last = line.at(-1)
  assert.ok(!last.curved && !last.radial && last.thin, 'the furthest is a sliver with no name')
  assert.ok(last.label.includes('Invented 10'), 'and is still named for a screen reader and the tooltip')
  // Names shrink with the wedge and never below what can be read zoomed in.
  for (const w of line) if (w.radial) assert.ok(w.radial.size >= 7 && w.radial.size <= 15, `${w.p.gen}: ${w.radial.size}`)
  // No "?" is squeezed in where it could not be read.
  for (const s of fan.stubs) assert.ok((s.span.a1 - s.span.a0) * Math.PI / 180 * s.span.r0 >= 12)
  // One long line does not push the box out on the side it is not on.
  const drawn = fanBounds([...fan.wedges, ...fan.stubs].map(part => part.span))
  assert.equal(fan.box.x, drawn.x - 26)
  assert.equal(fan.box.w, drawn.w + 52)
})

test('zoomed in, the slivers get their names, as large on the screen as can be read', () => {
  // To the fan's last ring: the person the tree starts from is generation 1, at the centre.
  const family = deepFamily(FAN_DEPTH + 1)
  const far = fanLayout(family, 1)
  // As close as this fan lets the reader go: closer than a fan of ten rings would.
  const finest = far.finest
  assert.ok(finest < FAN_FINEST)
  const near = fanLayout(family, 1, finest)
  const line = near.wedges.filter(w => w.p.given === 'Invented')

  assert.equal(line.length, FAN_DEPTH - 2)
  assert.ok(line.every(w => w.curved || w.radial), 'every generation of the line is named')
  assert.equal(line.at(-1).radial.lines[0].text, `Invented ${FAN_DEPTH + 1}`)
  for (const w of line) if (w.radial) assert.ok(w.radial.size / finest >= 10, `${w.p.gen}: ${w.radial.size / finest}px on the screen`)
  // Only the names change: the wedges, and the box the page fits to, are where they were.
  assert.deepEqual(near.wedges.map(w => w.d), far.wedges.map(w => w.d))
  assert.deepEqual(near.box, far.box)
  // Halfway in, the furthest is still too small to read and still has none.
  assert.ok(!fanLayout(family, 1, 1).wedges.find(w => w.p.gen === FAN_DEPTH + 1).radial)
})

test('a name too long for its wedge is cut short from afar, and set smaller to fit from close', () => {
  const family = deepFamily(8)
  const long = Object.values(family.people).find(p => p.gen === 7)
  long.surname = 'Extraordinarily-Long'
  const text = fan => fan.wedges.find(w => w.p.id === long.id).radial
  const whole = 'Invented Extraordinarily-Long'

  const far = text(fanLayout(family, 1))
  assert.ok(far.lines[0].text.endsWith('…') && far.lines[0].text.length < whole.length)

  const near = text(fanLayout(family, 1, 0.5))
  assert.equal(near.lines[0].text, whole)
  assert.ok(near.size < far.size, 'smaller in the chart\'s units')
  assert.ok(near.size / 0.5 > far.size, 'and still larger on the screen than it was')

  // A phone showing the whole chart is further out than print: nothing shrinks, nothing is added.
  assert.deepEqual(fanLayout(family, 1, 5), fanLayout(family, 1))
})

test('centred further up, the same line is drawn and the cap is gone', () => {
  const family = deepFamily(FAN_DEPTH + 4)
  const cap = fanLayout(family, 1).more[0]
  const fan = fanLayout(family, cap.p.n)
  assert.deepEqual(fan.more, [])
  assert.equal(fan.wedges.length, 3)
})

test('one generation more is singular', () => {
  const [cap] = fanLayout(deepFamily(FAN_DEPTH + 2), 1).more
  assert.equal(cap.title, `1 more generation behind Invented ${FAN_DEPTH + 1}`)
})

test('a phone\'s fan stops after a few generations and says how far each line goes on', () => {
  const family = deepFamily(FAN_PHONE_DEPTH + 4)
  const fan = fanLayout(family, 1, Infinity, FAN_PHONE_DEPTH)
  assert.equal(Math.max(...fan.wedges.map(w => w.p.gen)), FAN_PHONE_DEPTH + 1, 'nobody past the last ring is drawn')
  const [cap] = fan.more
  assert.equal(cap.p.gen, FAN_PHONE_DEPTH + 1, 'the cap sits on the outermost person drawn')
  assert.equal(cap.generations, 3)
  // The same family on a wide screen is drawn whole, with nothing left to say.
  assert.deepEqual(fanLayout(family, 1).more, [])
})
