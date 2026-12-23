// family.klonow.ski: the family tree, its documents, timeline and places. Everything shared with
// the rest of the suite (modules, theme, fonts, icons, the Cloudflare preset, the dev server's host
// and TLS, lint style) comes from the base layer, the @klonowski/base package
// (github.com/jimklonowski/base.klonow.ski); this file holds only what is this app's own.
export default defineNuxtConfig({
  extends: ['@klonowski/base'],

  devtools: { enabled: true },

  app: {
    head: {
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
      // The whole site is behind the family PIN and names living people: no crawler should list
      // even the page that asks for the PIN. server/middleware/gate.ts sends the header as well.
      // (A link shared in a message still gets a card: its tags are set in app/app.vue, from
      // page names alone.)
      meta: [{ name: 'robots', content: 'noindex, nofollow' }]
    }
  },

  // Tailwind, Nuxt UI, then the layer's theme (see the file).
  css: ['~/assets/css/main.css'],

  // Server-only. Both are secrets, set with `wrangler secret put` in production and in .env for
  // `pnpm dev` (see .env.example). With either unset nobody gets in: the gate fails closed.
  runtimeConfig: {
    /** NUXT_FAMILY_PIN: the PIN the family types once per device. */
    familyPin: '',
    /** NUXT_SESSION_SECRET: the key that signs the cookie a right PIN earns. */
    sessionSecret: ''
  },

  // Kept equal to wrangler.jsonc compatibility_date.
  compatibilityDate: '2026-10-01'
})
