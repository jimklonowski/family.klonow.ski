// The gate's own rules, the parts that are plain functions: which paths a stranger may read,
// where a right PIN may send them, and the cookie's signature. A hole in any of these is the
// family's data in public, so each has its refusals spelled out.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { mintToken, sameSecret, verifyToken } from '../server/utils/session.ts'
import { isDataPath, isOpenPath } from '../shared/utils/access.ts'
import { isPinShaped, isUnlockPath, safeNext } from '../shared/utils/pin.ts'

test('a stranger can read the unlock page and the app\'s own code, and nothing about the family', () => {
  for (const open of ['/unlock', '/unlock?next=%2Fpeople', '/api/unlock', '/_nuxt/entry.abc.js', '/_fonts/x.woff2', '/favicon.svg', '/robots.txt', '/og/tree.png', '/og/timeline.png?v=2']) {
    assert.ok(isOpenPath(open), open)
  }
  // Under /og only the pictures of the page list are open: not the folder, not another file.
  for (const shut of ['/', '/api/family', '/api/family?x=/unlock', '/evidence/census/a.jpg', '/unlockx', '/api/unlock/extra', '/people/A-14', '/_nuxt', '/family.json', '/og', '/og/', '/og/family.json', '/og/census.png', '/og/tree.png/x', '/og/../api/family']) {
    assert.ok(!isOpenPath(shut), shut)
  }
})

test('data and image requests are refused, not redirected', () => {
  assert.ok(isDataPath('/api/family') && isDataPath('/evidence/census/a.jpg'))
  assert.ok(!isDataPath('/') && !isDataPath('/timeline'))
})

test('after the PIN a visitor is only ever sent to a page of this site', () => {
  assert.equal(safeNext('/timeline'), '/timeline')
  assert.equal(safeNext('/people/A-14?tab=sources'), '/people/A-14?tab=sources')
  for (const bad of [undefined, null, 7, '', 'https://example.com', '//example.com', '/\\example.com', 'timeline', '/unlock', '/unlock?next=/', '/unlock/', '/unlock/?next=/', '/unlock#pin', '/api/family', ['/a']]) {
    assert.equal(safeNext(bad), '/', String(bad))
  }
})

// The gate sends someone who is already in away from the unlock page, and a right PIN never
// sends anyone back to it: both go by this.
test('the unlock page is known however its path is written', () => {
  for (const unlock of ['/unlock', '/unlock/', '/unlock?next=%2Ftimeline', '/unlock/?next=/', '/unlock#pin']) assert.ok(isUnlockPath(unlock), unlock)
  for (const other of ['/', '/unlockx', '/unlock/more', '/api/unlock', '/timeline?next=/unlock', '']) assert.ok(!isUnlockPath(other), other)
})

test('a PIN is 4 to 8 digits', () => {
  for (const ok of ['0000', '12345678']) assert.ok(isPinShaped(ok), ok)
  for (const bad of ['', '123', '123456789', '12a4', ' 1234', 1234, null, undefined]) assert.ok(!isPinShaped(bad), String(bad))
})

test('the cookie holds only for the secret that signed it, and only until it expires', () => {
  const secret = 'a-long-test-secret-0123456789'
  const now = 1_800_000_000
  const token = mintToken(secret, now + 60)
  assert.ok(verifyToken(secret, token, now))
  assert.ok(!verifyToken(secret, token, now + 61), 'expired')
  assert.ok(!verifyToken('another-secret-0123456789', token, now), 'another secret')
  assert.ok(!verifyToken('', token, now), 'no secret configured')
  assert.ok(!verifyToken(secret, undefined, now), 'no cookie')

  // A longer life cannot be claimed by editing the expiry: the signature covers it.
  const [version, , signature] = token.split('.')
  assert.ok(!verifyToken(secret, `${version}.${now + 999999}.${signature}`, now), 'edited expiry')
  for (const junk of ['', 'v1', 'v1.1', `v2.${now + 60}.${signature}`, `${token}.extra`, `v1.abc.${signature}`]) {
    assert.ok(!verifyToken(secret, junk, now), junk)
  }
})

test('secrets compare by value', () => {
  assert.ok(sameSecret('4321', '4321'))
  assert.ok(!sameSecret('4321', '43210') && !sameSecret('', '4321'))
})

// The PIN is a secret in the environment. Nothing that could be it belongs in a tracked file.
test('no file of the app sets the PIN or the session secret', () => {
  const files = ['nuxt.config.ts', 'wrangler.jsonc', '.env.example', ...['app', 'server', 'shared', 'scripts']
    .flatMap(dir => readdirSync(new URL(`../${dir}`, import.meta.url), { recursive: true, withFileTypes: true })
      .filter(e => e.isFile())
      .map(e => `${e.parentPath.slice(e.parentPath.replaceAll('\\', '/').lastIndexOf(`/${dir}`) + 1).replaceAll('\\', '/')}/${e.name}`))]
  for (const file of files) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    assert.doesNotMatch(text, /NUXT_FAMILY_PIN[ \t]*=[ \t]*\S/, `${file}: a PIN value`)
    assert.doesNotMatch(text, /NUXT_SESSION_SECRET[ \t]*=[ \t]*\S/, `${file}: a secret value`)
    assert.doesNotMatch(text, /familyPin:\s*['"`][^'"`]/, `${file}: a PIN default`)
    assert.doesNotMatch(text, /sessionSecret:\s*['"`][^'"`]/, `${file}: a secret default`)
  }
})

// Cloudflare serves .output/public before the Worker runs, so the PIN cannot guard it. The
// link-preview pictures in public/og are drawn from page names (tests/pages.test.mjs holds that
// folder to the page list); a scan or a photograph is a JPEG and has no place here.
test('nothing about the family is in public/', () => {
  const names = readdirSync(new URL('../public', import.meta.url), { recursive: true }).map(String)
  for (const name of names) {
    assert.doesNotMatch(name, /family\.json|evidence|\.jpe?g$/i, `public/${name}`)
  }
})
