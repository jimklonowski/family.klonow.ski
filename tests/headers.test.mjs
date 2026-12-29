// The headers every answer leaves with, and the content policy of a page. A policy that lets in
// another site's script, or lets a page send what it holds somewhere else, would undo the gate
// from the inside.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HTTPS_ONLY_HEADER, RESPONSE_HEADERS, contentPolicy, newNonce, withNonce } from '../server/utils/headers.ts'

/** The policy as a map: directive name → its sources. */
function directives(policy) {
  return new Map(policy.split('; ').map((part) => {
    const [name, ...sources] = part.split(' ')
    return [name, sources]
  }))
}

test('every answer says: no guessing the type, no frames, no word of the site to others', () => {
  assert.equal(RESPONSE_HEADERS['X-Content-Type-Options'], 'nosniff')
  assert.equal(RESPONSE_HEADERS['X-Frame-Options'], 'DENY')
  // `no-referrer` would be wrong here: it also blanks the Origin of the PIN form's own request.
  assert.equal(RESPONSE_HEADERS['Referrer-Policy'], 'same-origin')
  assert.match(RESPONSE_HEADERS['Permissions-Policy'], /camera=\(\).*geolocation=\(\).*microphone=\(\)/)
  // This host only: the suite's other names are not this app's to speak for.
  assert.deepEqual([...HTTPS_ONLY_HEADER], ['Strict-Transport-Security', 'max-age=31536000'])
})

test('a page may run, show and talk to nothing but the site itself', () => {
  const policy = directives(contentPolicy('abc'))
  assert.deepEqual(policy.get('default-src'), ['\'self\''])
  assert.deepEqual(policy.get('script-src'), ['\'self\'', '\'nonce-abc\''])
  assert.deepEqual(policy.get('connect-src'), ['\'self\''])
  assert.deepEqual(policy.get('form-action'), ['\'self\''])
  assert.deepEqual(policy.get('base-uri'), ['\'self\''])
  assert.deepEqual(policy.get('object-src'), ['\'none\''])
  assert.deepEqual(policy.get('frame-ancestors'), ['\'none\''])
  // No other host, no wildcard, and no scheme that reaches the network, anywhere in it.
  for (const [name, sources] of policy) {
    for (const source of sources) {
      assert.match(source, /^('self'|'none'|'unsafe-inline'|'nonce-abc'|data:|blob:)$/, `${name} ${source}`)
    }
  }
  // Inline scripts and eval only ever by the nonce.
  assert.ok(!policy.get('script-src').includes('\'unsafe-inline\''))
  assert.doesNotMatch(contentPolicy('abc'), /unsafe-eval/)
})

test('a nonce is new each time and fit for a header', () => {
  const seen = new Set(Array.from({ length: 50 }, newNonce))
  assert.equal(seen.size, 50)
  for (const nonce of seen) assert.match(nonce, /^[A-Za-z0-9+/]{22}==$/)
})

test('every script Nuxt wrote gets the nonce, once', () => {
  const head = '<script>a()</script><script type="importmap">{}</script><script type="module" src="/_nuxt/x.js" crossorigin></script>'
  const marked = withNonce(head, 'n1')
  assert.equal(marked.match(/<script nonce="n1"/g).length, 3)
  assert.equal(withNonce(marked, 'n2'), marked)
  // Other tags are left as they are, even ones whose names begin the same way.
  assert.equal(withNonce('<scripted><style>.script{}</style><link rel="modulepreload" href="/_nuxt/x.js">', 'n1'), '<scripted><style>.script{}</style><link rel="modulepreload" href="/_nuxt/x.js">')
})
