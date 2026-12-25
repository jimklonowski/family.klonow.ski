// The map in a given year. Invented people only (see CLAUDE.md).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { crossingsOf, latestOf, madeBy, mapSpan, movesOf, placeTies, tiedBy } from '../app/utils/mapYears.ts'
import { exampleFamily } from './family.fixture.mjs'

/** The example family, its one journey given a second leg, home again, and a year for each. */
function movingFamily(years) {
  const family = exampleFamily()
  family.journeys[0].pts.push([200, 105])
  family.journeys[0].years = years
  return family
}

test('a person counts at a place from the first dated thing that puts them there', () => {
  const ties = placeTies(exampleFamily())
  // Otto is born there in 1900; he comes here in 1925 and is buried here in 1980.
  assert.deepEqual(ties.there, { years: [1900], undated: 0 })
  assert.deepEqual(ties.here, { years: [1925], undated: 1 })
  assert.equal(tiedBy(ties.here, 1924), 0)
  assert.equal(tiedBy(ties.here, 1925), 1)
  assert.equal(tiedBy(ties.here, null), 2, 'all years has the undated too')
})

test('all years is the count the data gives', () => {
  const family = exampleFamily()
  const ties = placeTies(family)
  for (const p of Object.values(family.places)) assert.equal(tiedBy(ties[p.id], null), p.count)
})

test('a living person is never dated, whatever the data holds', () => {
  const family = exampleFamily()
  family.people['A-1'].by = 1950
  family.events[1].people.push('A-1')
  assert.deepEqual(placeTies(family).here, { years: [1925], undated: 1 })
})

test('each leg is made in its own year', () => {
  const crossings = crossingsOf(movingFamily([1925, 1930]))
  assert.deepEqual(madeBy(crossings, 1924), [])
  assert.deepEqual(madeBy(crossings, 1929).map(c => c.key), ['0-0'])
  assert.deepEqual(madeBy(crossings, 1930).map(c => c.key), ['0-0', '0-1'])
  assert.deepEqual(latestOf(crossings, 1950).map(c => c.key), ['0-1'])
  assert.deepEqual(latestOf(crossings, 1900), [])
})

test('a move is said with who and where to, not with the dates of the whole journey', () => {
  const family = movingFamily([1925, 1925])
  family.journeys[0].path.push('there')
  family.journeys[0].label = 'Otto, Ida\'s husband, 1925, then home'
  assert.deepEqual(movesOf(crossingsOf(family)), ['Otto, Ida\'s husband to There'])
  assert.deepEqual(movesOf(crossingsOf(exampleFamily())), ['Otto to Here'])
})

test('a journey with no years waits for all of them, as data from before the years does', () => {
  const crossings = crossingsOf(exampleFamily())
  assert.deepEqual(madeBy(crossings, 2000), [])
  assert.equal(madeBy(crossings, null).length, 1)
})

test('the years run from the first dated thing on the map to the last', () => {
  const family = movingFamily([1925, 1960])
  assert.deepEqual(mapSpan(placeTies(family), crossingsOf(family)), { from: 1900, to: 1960 })
  assert.equal(mapSpan({}, []), null)
})
