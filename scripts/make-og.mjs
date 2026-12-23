// Draws the link-preview pictures, one per page: public/og/<image>.png. They are what a
// messaging app shows beside a shared link, and they are PUBLIC files: whoever fetches them has
// no family cookie.
//
// So nothing here reads the family's data. A picture is a page's name (shared/utils/pages.ts),
// the surname, and a fan chart that is nobody's: every wedge filled, five generations deep, in
// the four line colors. The real tree's shape, with its gaps, is not drawn.
//
//   pnpm og          after a change to the page list, to these scripts or to the theme
//
// The frame, the colors and the type come from scripts/suite-card.mjs, which knows nothing of
// this app. What is this app's own is here: the fan, the serif (the PDF's Crimson Pro), and the
// family lines' colors from app/assets/css/main.css.
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { FAN_RINGS, FAN_SWEEP, fanSector } from '../app/utils/fan.ts'
import { CARD_HEIGHT, CARD_WIDTH, SITE_NAME, SITE_PAGES } from '../shared/utils/pages.ts'
import { CARD_LEFT, cssColors, fitSize, mix, openFont, setText, suiteCard, suiteColors, writeCard } from './suite-card.mjs'

const here = path => new URL(`../${path}`, import.meta.url)
const read = path => readFileSync(here(path), 'utf8')

const accent = read('app/app.config.ts').match(/accent:\s*'(\w+)'/)?.[1]
const color = suiteColors(accent)
const kin = cssColors(read('app/assets/css/main.css'))
/** One per grandparent, in the order the fan sets them. */
const LINES = ['kin-klonowski', 'kin-ott', 'kin-anderson', 'kin-perkio'].map(k => kin[k])

const crimson = name => openFont(here(`node_modules/@expo-google-fonts/crimson-pro/${name}/CrimsonPro_${name}.ttf`))
const SERIF = crimson('600SemiBold')
const ITALIC = crimson('400Regular_Italic')

// ---- the fan ------------------------------------------------------------------------------

/** How many generations it draws above the centre. */
const RINGS = 5
/** How much of its line's color a wedge holds, by ring. The chart's is 44%; a picture seen at
 *  the size of a thumb wants more, thinning outward. */
const TINT = [0, 0.4, 0.74, 0.64, 0.55, 0.46]

function fan(cx, cy, radius) {
  const k = radius / FAN_RINGS[RINGS + 1]
  const [a0, a1] = FAN_SWEEP
  const bg = color('bg')
  const wedges = []
  for (let ring = 1; ring <= RINGS; ring++) {
    const slots = 2 ** ring
    const step = (a1 - a0) / slots
    for (let j = 0; j < slots; j++) {
      // The parents have no line of their own; from the grandparents out, a quarter of the fan each.
      const line = ring === 1 ? color('muted') : LINES[Math.floor((j * 4) / slots)]
      const d = fanSector(FAN_RINGS[ring], FAN_RINGS[ring + 1], a0 + j * step, a0 + (j + 1) * step)
      wedges.push(`<path d="${d}" fill="${mix(line, bg, TINT[ring])}"/>`)
    }
  }
  return `<g transform="translate(${cx} ${cy}) scale(${+k.toFixed(5)})" stroke="${bg}" stroke-width="${+(2.6 / k).toFixed(2)}">`
    + wedges.join('')
    + `<circle r="${FAN_RINGS[1]}" fill="${color('hi')}"/></g>`
}

// ---- the card -----------------------------------------------------------------------------

/** The fan's centre and reach, and the column left of it that the words may fill. */
const FAN = { cx: 872, cy: 432, r: 276 }
const COLUMN = FAN.cx - FAN.r - CARD_LEFT - 36

function card(page) {
  const body = fan(FAN.cx, FAN.cy, FAN.r)
    + `<rect x="${CARD_LEFT}" y="238" width="56" height="5" fill="${color('accent')}"/>`
    // The serif's capitals start a little inside their box: pulled left to stand on the edge.
    + setText(SERIF, page.label, { x: CARD_LEFT - 3, y: 350, size: fitSize(SERIF, page.label, 104, COLUMN), fill: color('hi') })
    + setText(ITALIC, SITE_NAME, { x: CARD_LEFT, y: 412, size: 42, fill: color('dim') })
  return suiteCard({ width: CARD_WIDTH, height: CARD_HEIGHT, name: 'family', color, foot: 'Family only \u00B7 opens with the PIN', body })
}

const out = here('public/og/')
mkdirSync(out, { recursive: true })
const wanted = new Set(SITE_PAGES.map(p => `${p.image}.png`))
// A page that is gone leaves no picture behind.
for (const name of readdirSync(out)) {
  if (!wanted.has(name)) rmSync(new URL(name, out))
}
for (const page of SITE_PAGES) {
  const size = await writeCard(card(page), new URL(`${page.image}.png`, out))
  console.log(`public/og/${page.image}.png  ${Math.round(size / 1024)} KB  ${page.label}`)
}
