// A link-preview picture in the suite's look: the page color, a hairline frame, the app's name
// as the header sets it, a line at the foot, and whatever the app draws between. Nothing in
// this file is about the family or this app: it is the half of scripts/make-og.mjs that any
// klonow.ski app would use, kept apart so it can move to the base layer as it is.
//
// The colors are the theme's own, read from the layer's generated stylesheet. Text is set as
// outlines, so a picture does not depend on the fonts of the machine that draws it.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import * as fontkit from 'fontkit'
import sharp from 'sharp'

const LAYER = new URL('../node_modules/@klonowski/base/', import.meta.url)

/** Where the frame sits, and the left edge the words share. */
export const CARD_FRAME = 26
export const CARD_LEFT = 84

// ---- colors -------------------------------------------------------------------------------

/** The `--color-*` declarations of a piece of CSS, by name: `{ bg: '#0a0908', ... }`. */
export function cssColors(css) {
  return Object.fromEntries([...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(m => [m[1], m[2]]))
}

/** The theme's tokens for an accent in dark mode, as a lookup that refuses a name it lacks. */
export function suiteColors(accent) {
  const themes = readFileSync(new URL('app/assets/css/themes.css', LAYER), 'utf8')
  // The accent's dark preset is the block with no mode after the accent.
  const block = themes.match(new RegExp(`\\[data-accent="${accent}"\\]\\s*\\{([^}]*)\\}`))?.[1]
  if (!block) throw new Error(`No dark preset for the accent "${accent}" in the layer's themes.css`)
  const colors = cssColors(block)
  return (name) => {
    if (!colors[name]) throw new Error(`The theme has no --color-${name}`)
    return colors[name]
  }
}

const toLinear = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const toGamma = v => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)

function toOklab(hex) {
  const [r, g, b] = [1, 3, 5].map(i => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ]
}

function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ]
  return `#${rgb.map(v => Math.round(255 * Math.min(1, Math.max(0, toGamma(v)))).toString(16).padStart(2, '0')).join('')}`
}

/** CSS's `color-mix(in oklab, a share, b)`, for two hex colors and a share from 0 to 1. */
export function mix(a, b, share) {
  const [x, y] = [toOklab(a), toOklab(b)]
  return fromOklab(x.map((v, i) => v * share + y[i] * (1 - share)))
}

// ---- text ---------------------------------------------------------------------------------

/** A font file (ttf, otf, woff2), by URL. */
export function openFont(url) {
  return fontkit.openSync(fileURLToPath(url))
}

/** The suite's display mono, the one the header sets the app's name in. */
export function suiteMono() {
  return openFont(new URL('public/DepartureMono-Regular.woff2', LAYER))
}

const round = (v, places = 2) => +v.toFixed(places)

/** How wide `text` sets at `size`, with `tracking` px between its letters. */
export function measure(font, text, size, tracking = 0) {
  const run = font.layout(text)
  return run.positions.reduce((w, p) => w + (p.xAdvance * size) / font.unitsPerEm, 0) + tracking * (run.glyphs.length - 1)
}

/** The largest size, up to `max`, at which `text` is no wider than `width`. */
export function fitSize(font, text, max, width) {
  return Math.min(max, Math.floor((max * width) / measure(font, text, max)))
}

/** `text` as outlines, its baseline starting at (x, y). */
export function setText(font, text, { x, y, size, fill, tracking = 0 }) {
  const run = font.layout(text)
  const k = size / font.unitsPerEm
  let pen = x
  const paths = run.glyphs.map((glyph, i) => {
    if (!glyph.id) throw new Error(`The font ${font.familyName} has no glyph for a letter of "${text}"`)
    const p = run.positions[i]
    const d = glyph.path.toSVG()
    const at = `translate(${round(pen + p.xOffset * k)} ${round(y - p.yOffset * k)}) scale(${round(k, 5)} ${round(-k, 5)})`
    pen += p.xAdvance * k + tracking
    return d ? `<path transform="${at}" d="${d}"/>` : ''
  })
  return `<g fill="${fill}">${paths.join('')}</g>`
}

// ---- the card -----------------------------------------------------------------------------

/**
 * The picture, as svg. `name` is the app's (`family` of family.klonow.ski), `color` is
 * suiteColors(accent), `foot` the line at the bottom left, and `body` the app's own svg, drawn
 * over the page color and under the name and the foot.
 */
export function suiteCard({ width, height, name, domain = 'klonow.ski', color, foot, body }) {
  const mono = suiteMono()
  const host = { y: 112, size: 26 }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
    + `<rect width="${width}" height="${height}" fill="${color('bg')}"/>`
    + `<rect x="${CARD_FRAME}" y="${CARD_FRAME}" width="${width - 2 * CARD_FRAME}" height="${height - 2 * CARD_FRAME}" fill="none" stroke="${color('line-field')}" stroke-width="2"/>`
    + body
    + setText(mono, name, { ...host, x: CARD_LEFT, fill: color('accent') })
    + setText(mono, `.${domain}`, { ...host, x: CARD_LEFT + measure(mono, name, host.size), fill: color('dim') })
    + (foot ? setText(mono, foot.toUpperCase(), { x: CARD_LEFT, y: height - 90, size: 19, fill: color('muted'), tracking: 1.5 }) : '')
    + '</svg>'
}

/** Writes the svg as a PNG to the file at `url`; answers its size in bytes. */
export async function writeCard(svg, url) {
  const { size } = await sharp(Buffer.from(svg)).png({ compressionLevel: 9, effort: 10 }).toFile(fileURLToPath(url))
  return size
}
