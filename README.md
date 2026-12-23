# family.klonow.ski

The family tree: a fan chart you can walk, with the documents behind it, a timeline, a map of
places and a written summary. A Nuxt app on Cloudflare Workers, built on the suite's shared layer,
[`@klonowski/base`](https://github.com/jimklonowski/base.klonow.ski), in its `rose` accent.

It is for the family only. The whole site sits behind a PIN, and nothing about the family is in
this repository: the code is here, the content is not.

## How it is put together

| Part | Where | Notes |
| --- | --- | --- |
| The gate | `server/middleware/gate.ts` | Every request passes it. Without the family cookie a visitor can read only the unlock page and the app's own code (`shared/utils/access.ts`). |
| The PIN | `server/api/unlock.post.ts`, `app/pages/unlock.vue` | A right PIN earns a signed cookie good for 180 days (`server/utils/session.ts`). Tries are limited to 5 a minute per address (`server/utils/rateLimit.ts`). |
| The content | R2 bucket `family-klonow-ski-content` | `family.json` and `evidence/**`. Read only through the gated routes `GET /api/family` and `GET /evidence/**`. |
| The pages | `app/` | Fetch `/api/family` in the browser (`useFamily`). Nothing about the family is server-rendered. |

Why the content is in a bucket and not in `public/`: Cloudflare serves the files in
`.output/public` before the Worker runs, so the PIN could not guard them. A test fails if anything
that looks like the family's data turns up there.

### About the PIN

A PIN of four digits keeps out strangers and search engines. It is not strong: there are only ten
thousand of them, and the limit of 5 tries a minute per address slows a guesser, it does not stop
one. If that ever matters, use a longer PIN (up to 8 digits) and change `NUXT_SESSION_SECRET`,
which signs everyone out.

## Where the content comes from

The research folder (outside this repository, by default `../klonowski-genealogy`) holds the
people, the stories and the document images. Its own build writes `site/out/family.json`:

```sh
cd ../klonowski-genealogy && node site/build.mjs
```

Then, from here, upload the data and the images it names:

```sh
pnpm content:push:local     # into the local emulation under .wrangler/, for `pnpm dev`
pnpm content:push:remote    # into the real bucket; the live site shows it on the next load
```

A content change needs no deploy, and a deploy carries no content.

The research build also makes a small copy of each image (it needs ImageMagick's `magick` on the
path). The push uploads them as `evidence/thumbs/<name>`; the grids show those and the lightbox the
full scan. Without them the grids fall back to the full images.

## Requirements

- Node 24 (`.nvmrc`; 22.22+ also works)
- pnpm through corepack: `corepack enable`, and the version in `package.json` is used automatically

## Commands

| Command | Does |
| --- | --- |
| `pnpm install` | Installs dependencies, the base layer included, then runs `nuxt prepare` |
| `pnpm dev` | Dev server (host and TLS from `.env`, see `.env.example`) |
| `pnpm check` | Lint, typecheck and tests |
| `pnpm build` | Builds for Cloudflare Workers |
| `pnpm preview` | Builds, then runs the Worker locally with wrangler |
| `pnpm deploy` | Checks, builds and deploys |
| `pnpm content:push:local` / `:remote` | Uploads `family.json` and the document images |

## First-time setup

Local:

1. Copy `.env.example` to `.env`; set `NUXT_FAMILY_PIN` and `NUXT_SESSION_SECRET`.
2. `pnpm install`, then `pnpm content:push:local`, then `pnpm dev`.

Production, once:

```sh
wrangler r2 bucket create family-klonow-ski-content
wrangler secret put NUXT_FAMILY_PIN
wrangler secret put NUXT_SESSION_SECRET      # e.g. the output of: openssl rand -hex 32
pnpm content:push:remote
pnpm deploy
```

Then attach the custom domain `family.klonow.ski` to the Worker `family-klonow-ski` in the
Cloudflare dashboard. `compatibilityDate` in `nuxt.config.ts` and `compatibility_date` in
`wrangler.jsonc` must be equal.

## The base layer

The theme, fonts, Nuxt UI setup, Workers preset, lint rules and the shell components come from
`@klonowski/base`, installed from GitHub at the tag in `package.json`. To take a new release,
change the tag and run `pnpm install`.

This app differs from the rest of the suite in one thing: names, headings and prose are set in a
serif (`font-serif`, declared in `app/assets/css/main.css`), so the pages read as a family history.
The chrome (header, labels, dates, badges, buttons) stays in the suite's mono, and colors still
come only from the theme's tokens, in both modes.

## Branches

Git flow: features from `develop`, releases named by date.
