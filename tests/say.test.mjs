// How to say a name: which words a card lists, and which voices it offers. A slip here is a button
// that plays nothing, or a clip asked for outside the gated route.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sayWords } from '../app/utils/say.ts'
import { isDataPath, isOpenPath } from '../shared/utils/access.ts'

const from = {
  say: {
    exemple: { word: 'Exemple', lang: 'French', say: 'eg-ZOM-pluh', clips: { man: 'evidence/say/exemple-man.mp3?v=1', woman: 'evidence/say/exemple-woman.mp3?v=2' } },
    muster: { word: 'Muster', lang: 'German', say: 'MOOS-ter', clips: { man: 'evidence/say/muster-man.mp3?v=3' } },
    silent: { word: 'Silent', lang: 'German', say: 'SEE-lent', clips: {} }
  }
}

test('each word is listed with the voices it has, the woman first', () => {
  assert.deepEqual(sayWords(['muster', 'exemple'], from), [
    { word: 'Muster', lang: 'German', say: 'MOOS-ter', voices: [{ who: 'man', src: '/evidence/say/muster-man.mp3?v=3' }] },
    { word: 'Exemple', lang: 'French', say: 'eg-ZOM-pluh', voices: [{ who: 'woman', src: '/evidence/say/exemple-woman.mp3?v=2' }, { who: 'man', src: '/evidence/say/exemple-man.mp3?v=1' }] }
  ])
  assert.deepEqual(sayWords(['silent'], from)[0].voices, [], 'the guide stands without a clip')
})

test('a word nobody knows, or data from before there were any, shows nothing', () => {
  assert.deepEqual(sayWords(['gone', 'constructor', '__proto__'], from), [])
  assert.deepEqual(sayWords(undefined, from), [])
  assert.deepEqual(sayWords(['muster'], {}), [])
})

test('a clip is behind the PIN', () => {
  for (const { voices } of sayWords(['muster', 'exemple'], from)) for (const { src } of voices) assert.ok(!isOpenPath(src) && isDataPath(src), src)
})
