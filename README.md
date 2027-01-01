# family.klonow.ski

The family tree: a fan chart you can walk, with the documents behind it, a timeline, a map of
places, a written summary and the list of research tasks still to do. A Nuxt app on Cloudflare
Workers, built on the suite's shared layer,
[`@klonowski/base`](https://github.com/jimklonowski/base.klonow.ski), in its `rose` accent.

It is for the family only. The whole site sits behind a PIN, and nothing about the family is in
this repository: the code is here, the content is not.

## How it is put together

| Part | Where | Notes |
| --- | --- | --- |
| The gate | `server/middleware/gate.ts` | Every request passes it. Without the family cookie a visitor can read only the unlock page and the app's own code (`shared/utils/access.ts`). |
| The PIN | `server/api/unlock.post.ts`, `app/pages/unlock.vue` | A right PIN earns a signed cookie good for 180 days (`server/utils/session.ts`). Tries are limited to 5 a minute per address and 10 a minute overall (`server/utils/rateLimit.ts`), and each wrong PIN is logged. |
| The headers | `server/utils/headers.ts`, `server/plugins/pageHeaders.ts` | Every answer from the Worker forbids frames, type guessing and referrers to other sites. A page also carries a content policy: it may run, show and talk to nothing but this site, and an inline script runs only with that page's nonce. |
| The content | R2 bucket `family-klonow-ski-content` | `family.json` and `evidence/**`. Read only through the gated routes `GET /api/family` and `GET /evidence/**`. |
| The pages | `app/` | The layout fetches `/api/family` once, in the browser (`useFamilyLoad`); every component reads that one copy (`useFamily`) and none fetches for itself. Nothing about the family is server-rendered. |
| Link previews | `shared/utils/pages.ts`, `app/app.vue`, `public/og/` | The title, description and picture a messaging app shows for a shared link. Public, and made from page names alone (see below). |
| Whose tree | `app/utils/siblings.ts`, `useSibling` | The same ancestors read as starting from one brother or sister or another. The data carries a small patch per sibling; the choice is kept on the device. |
| The lives | `app/utils/lifelines.ts`, `LifeLines`, `DecadeBars` | On the Timeline page: every dated life as a line on one axis of years, and a bar for each decade's events. Worked out in the browser from the years in the data; living people are never drawn. |
| How sure a line is | `app/utils/descent.ts`, `DescentLine` | On a person's Family tab: each parent between them and the start of the tree, and the weakest link. A person's `confidence` is the grade of the step that reaches them, by the research folder's own rule. |
| The map's years | `app/utils/mapYears.ts`, `MapYears` | The slider and play button under the map. Places come from the dates of births, deaths and events; the crossings from `years` on each journey in the research folder's `site/facts.mjs`, the year by which each leg had been made. |
| The search | `app/utils/search.ts`, `SiteSearch`, `app/pages/search.vue` | The header's field and the Search page: every word the pages show (a person's story, a document's caption, what to look for in it and its transcription, the timeline, the places, the notes, the summary, the updates, the tasks), searched in the browser from the data the page already holds. A word finds the words that start with it, without accents; words in quotes stand together. A result opens the thing itself, or the page it is on, scrolled to it (`?at=<element id>`, `useArriveAt`). Something new in the data is found only once `searchIndex` lists it. |
| The PDF | `app/pdf/`, `usePdf` | The summary, or the whole site as a book, made in the reader's browser with `pdfmake`. Nothing is sent to a server. |

Why the content is in a bucket and not in `public/`: Cloudflare serves the files in
`.output/public` before the Worker runs, so the PIN could not guard them. A test fails if anything
that looks like the family's data turns up there.

### About the PIN

A PIN of four digits keeps out strangers and search engines. It is not strong: there are only ten
thousand of them. Two limits slow a guesser, 5 tries a minute from one address and 10 a minute
from everyone together, and they do not stop one: ten a minute is every PIN in about 17 hours, and
sooner for tries sent through several of Cloudflare's locations, which each count their own. If
that ever matters, use a longer PIN (up to 8 digits) and change `NUXT_SESSION_SECRET`, which
signs everyone out.

A guessing run does not go unseen. Each wrong PIN, each refused try and each unlock is a line in
the Worker's log (Cloudflare dashboard, the Worker, Logs; search for `[gate]`), with the address
and country it came from and never with what was typed. Many `wrong PIN` lines followed by
`unlocked a device` from a place no relative lives is the sign to change the PIN and the secret.

The overall limit has a cost: while somebody is guessing from two or more addresses, a relative
unlocking a new device may be told to wait a minute. Devices already unlocked are not affected.

### Link previews

A link sent in a message shows a card: a title, a line of description and a picture. The app
that draws the card fetches the link with no family cookie, so the gate answers it as it answers
any stranger, with a redirect to `/unlock?next=<the page>`. The unlock page therefore carries the
card of the page the link was to: `app/app.vue` looks `next` up in the page list
(`shared/utils/pages.ts`) and writes that entry's tags. `next` only ever picks an entry; nothing
of it is written out.

Everything in a card is public, so a card holds page names and the surname and nothing else:
never a person, a date, a place or a document, whatever the link points at. The page list is not
read from the family's data, and a test holds it to the pages that exist.

The pictures are `public/og/<page>.png`, 1200 by 630, drawn by `pnpm og` (`scripts/make-og.mjs`)
and committed. Each is the page's name beside a fan chart that is nobody's: every wedge filled,
in the four line colors. Run `pnpm og` after a change to the page list; the tests fail while a
page has no picture. The frame, the theme's colors and the type are the base layer's
(`@klonowski/base/card`, which is why `fontkit` and `sharp` are dev dependencies here), and so
are the tags (`useSuiteCard`). Run `pnpm og` after a layer release that changes the rose theme
as well: the pictures do not follow it by themselves.

`robots.txt` and the `noindex` tags stay as they are: a card is not a listing. A preview fetched
by a crawler that obeys `robots.txt` shows no card.

Messaging apps keep the card they first fetched for a link. To see a changed card, share the link
with something added, such as `/timeline?v=2`.

## Where the content comes from

The research is done by a team of AI agents that works backward one generation at a time, each
ancestor a ticket with its sources, its confidence and what is still to find. The method and the
tools come from Steve Ruiz's genealogy research skill:
<https://gist.github.com/steveruizok/9741dbc3726334adbc037f7316aa1914>. Records behind a sign-in,
which the agents cannot reach, are found by hand and added to the same folder.

The research folder (outside this repository, by default `../klonowski-genealogy`) holds the
people, the stories and the document images. Its own build writes `site/out/family.json`:

```sh
cd ../klonowski-genealogy && node site/build.mjs
```

The same build puts the research tasks in that file (`research`, from `site/research-tasks.mjs`
there) for the Tasks page, and writes them as `research-tasks.md` for whoever keeps the folder. A
task leaves both once its file is saved under `evidence/`.

It also carries the log of what has changed (`updates`, from `site/updates.mjs` there), shown on
the Updates page. A PDF is made in the reader's browser, so each device remembers the newest
update its copy holds (`usePdfMark`, in the browser's own storage) and the download button says
when the site has moved on since. Add an entry to that log whenever the content changes.

Each document carries where it came from (`artifacts[].source`, from `site/sources.mjs` there): the
kind of record, how far to trust it, who holds it, how to find it again with links, and the size of
the file. The panel beside the picture shows it (`ArtifactOrigin`), with
how to get a better picture where this one is a screenshot or a small copy (`BETTER` there; the
Artifacts page can list those alone). A new document needs a line in
that file's `LINKS` for its address; the rest follows from its name and its credit. The research build
lists the documents that no rule covers and those with no link.

The words of a document (`artifacts[].transcript`, from `site/transcripts/` there: one text file per
record, the format in the README beside them) are folded under its caption in the viewer
(`ArtifactTranscript`), with a translation where the record is not in English, and the search reads
them. `node site/transcripts.mjs` there checks them and lists the documents that have none.

### The file's version

The file and the site are made and sent apart, so one can be ahead of the other: a file of a new
shape under a site not yet deployed, or the other way round. So the file says which shape it is
(`version`, from `DATA_VERSION` in the research build) and the site says which it reads
(`DATA_VERSION` in `shared/utils/dataVersion.ts`). The layout checks the file when it arrives
(`useFamilyLoad`), before any page reads it:

| The file is | The reader sees | To put it right |
| --- | --- | --- |
| the version the site reads | the site | |
| a later version | "The site is being updated" | deploy the site |
| an earlier version | "The site is being updated" | build the data again, push the content |
| not whole (a part missing, or not data at all) | "The family tree did not arrive whole" | build the data again, push the content |

The message gives the two numbers, and the browser's console says which half is behind. A file
from before there was a number is read as version 1. `pnpm content:push:*` makes the same
check first and uploads nothing from a file this checkout could not read.

Raise the number, in both places in the one change, when one side could no longer read the
other's file: a field renamed, taken away, or changed in kind. A new field the site can do without
(most of them so far) needs no new number. After raising it, push the content and deploy one after
the other; in between, the site says it is being updated.

### Cards over the prose

A word in a story, an event or a document's caption can have a card behind it: rest the mouse on
it, or tap it, and the card opens over the page (`NotePop`). A click keeps it open; a card can hold
words with cards of their own. Any text that may carry these links has to be shown with
`FamilyRich` (or `plainText`), never printed as it is stored.
There are four kinds, and the research folder writes all of them:

| Card | Written in the research folder as | Shows |
|---|---|---|
| A note | an entry in `site/notes.mjs` | what an old word, trade, company or kind of record was |
| A place | `then`, `now` and `match` on a place in `site/facts.mjs` | a small map, what the place was called and was like then, and what is there today (also on the Places page) |
| Money | `[[$@1925|$12 a week]]` or `[[$40@1910|forty dollars]]` in the prose | the amount in today's dollars |
| A person | nothing: every `[[A-4|name]]` link has one | dates, the other names the records use (`names` in the facts) and how the story opens; a click still opens the panel |

A note or a place lists the words that stand for it (`match`). The site dots the first mention
of each in every text, so most prose needs no markup; `[[note:id|words]]` and
`[[place:id|words]]` mark a mention by hand. The research build stops on a link that points at
nothing, and the site shows any link it does not know as plain words.

Today's dollars come from the price table in `app/utils/money.ts` (US consumer prices from 1800,
from the Federal Reserve Bank of Minneapolis). It needs one line a year: the comment there says
how, and a test fails when the year named in it and the table disagree.

Markup the deployed site does not know yet is printed as written. When prose starts using a new
kind of link, deploy the app first and push the content second.

Then, from here, upload the data and the images it names:

```sh
pnpm content:push:local     # into the local emulation under .wrangler/, for `pnpm dev`
pnpm content:push:remote    # into the real bucket; the live site shows it on the next load
```

A content change needs no deploy, and a deploy carries no content.

Only what has changed since the last push is uploaded. The bucket holds a record of that push
(`push-manifest.json`: each key and a hash of its file; no route serves it), so the first push into
a bucket uploads everything and later ones take seconds. Add `--all` to upload everything whatever
the record says, for instance after deleting objects from the bucket by hand:
`pnpm content:push:remote --all`.

The research build also makes a small copy of each image (it needs ImageMagick's `magick` on the
path). The push uploads them as `evidence/thumbs/<name>`; the grids show those. The document
viewer (`ArtifactPicture`) shows the small copy at once and puts the full scan over it: straight
away on a wide screen, and on a phone only when the reader zooms in, since a scan can be several
megabytes. Without the small copies both fall back to the full images.

### On a phone

Most relatives open the site on a phone, and a few things are different there:

- The header slides away while a page is scrolled down and comes back on a scroll up
  (`useTuckedHeader`); the section the reader is on is kept in view in the strip of sections.
- The fan shows every generation, as on a wide screen. "First 4 generations" under it
  (`useFanDepth`) draws only those, large enough to read and tap, with the "+n" caps to follow a
  line further.
- The document viewer takes a pinch, a drag and a tap to zoom (the fan's own `usePanZoom`), and
  a sideways swipe for the next document.
- Updates and the research tasks are lists of titles, opened one at a time or all at once.

### Links to things

What a reader has open is in the address, so the browser's Back closes it, a reload keeps it, and a
link to it can be sent to a relative:

| In the address | What it opens                                  | Where          |
| -------------- | ---------------------------------------------- | -------------- |
| `?p=A-12`      | a person's panel                               | any page       |
| `?doc=…`       | a document in the viewer                       | any page       |
| `?root=12`     | the fan drawn around that ancestor             | the tree       |
| `?place=…`     | a place picked on the map                      | the Places page |

- An address is seen by more than the family: it is in the message that carries the link, and in
  `next=` on the unlock page. So a person is their number in the tree, and a document and a place
  go by a short hash of their own name (`addressId` in `app/utils/address.ts`), which stays the
  same from one build of the data to the next and says nothing about them. A file's name or a
  place's would say a good deal.
- What is open stays in memory (`useOpened`), because it outlives a move between pages. The
  functions of `useFamilyUi` that open and close things write the address (`useAddress`); a move
  to another page takes what is open along; Back, Forward and an arrival by link read the
  address instead (`useAddressSync`, called once by the layout).
- Opening a person or a document is a step in the browser's history. Leafing through documents
  rewrites that one step. Closing goes back a step when the step before is the same page without
  the thing, and rewrites otherwise (the reader arrived by a link to it).
- The link button beside Close in a person's panel and in the document viewer, and "Copy link"
  on a place, copy the short form: the thing's own page with only it open (`addressLink`).
- A relative without the PIN is sent to the unlock page with the link in `next=`, sees that
  page's card in a preview (never the thing's), and lands on the thing after the PIN. The unlock
  page takes its own place in the history, so Back from there leaves the site.

### The glossary

The cards over the prose are met one at a time, where a story happens to mention their word. The
Glossary page (`/glossary`, a section of the header) holds them all, in three tabs:

- **Words**: every note of the research folder's `site/notes.mjs`, in alphabetical order, shut to
  its title, with a strip to keep to one kind (trades, records, companies; the kinds are whatever
  the notes have). A note's card over the prose has "In the glossary", which leads to it here,
  open (`/glossary?at=word-…`, the note's id hashed like everything else an address holds).
- **Say it** (`?tab=say`): every word of `site/say.mjs`, as names, places and old words, with a
  strip for the language. The list is long, so a word's clips are fetched when it scrolls into
  sight (`SayRow`), not all at once.
- **Surnames** (`?tab=surnames`): the origins of `site/origins.mjs`, each under the surnames in
  the tree that have it. One origin can cover a great many (every patronymic): three are named
  and the rest counted.

The lists are worked out in `app/utils/glossary.ts`. The page adds no words of its own about the
family: a tab the data has nothing for is left out.

### How to say a name, and where it comes from

The research folder's `site/say.mjs` lists the hard names, places and old words, each with a guide
for an English reader. `site/make-say.py` there makes a clip of each in a woman's and a man's voice
(one voice where the language has only one), on that computer and with no online service. `SayIt`
shows them on the cards and in a person's panel. The push uploads the clips as
`evidence/say/<word>-<voice>.mp3`, and names each with a piece of its hash, so a clip that is made
again is heard at once. `site/origins.mjs` there says where the surnames come from; the panel shows
it under "The name".

### Brothers and sisters

The tree starts at one person, and the same ancestors are every sibling's. The research folder's
`site/facts.mjs` lists the `siblings`, and its prose names the starting person only through marks
(`{who}`, `{who.name}`, `{he}`, `{his}`, and `{this|that}` for words that differ between the first
sibling and the others). The research build compiles the data once per sibling and writes the
first one whole, then for each of the others only what differs, as `siblings[].patch` in
`family.json`. The app lays the chosen patch over the data (`familyAs`) and knows nothing else
about who they are: the names are in the bucket, not here. Data with no `siblings` in it shows no
switch.

## The PDF

The download button in the header, and the buttons on the Summary page, make a PDF with the name
of whoever the tree is read as:

- **Summary PDF**: a cover, the written summary and the fan chart.
- **Whole book PDF**: the same, then every person, the timeline, the places with their map, and
  the documents with their pictures.

It is laid out in the browser (`app/pdf/make.ts`), from the data the page already holds and the
thumbnails behind the gate, so no route serves it and nothing of it is in this repository.
`app/pdf/book.ts` and `figures.ts` are plain functions of the data: `tests/pdf.test.mjs` runs them
in Node on a made-up family. The library and the four font files (Crimson Pro, from
`@expo-google-fonts/crimson-pro`) are separate chunks that load only when a button is pressed.
The colors are the paper theme's, read from the page at the time, so the PDF follows the theme.
The list of records still to collect is left out of both.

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
| `pnpm content:push:local` / `:remote` | Uploads `family.json`, the document images and the clips |
| `pnpm og` | Draws the link-preview pictures into `public/og/` |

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
