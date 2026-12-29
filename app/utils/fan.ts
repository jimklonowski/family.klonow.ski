// The fan chart's geometry: the person at the centre, each generation of ancestors a ring further
// out, the father's side on the left. Pure arithmetic over the family's data, in the chart's own
// units, so the page (FanChart) and the PDF (app/pdf) draw the same picture.
//
// Positions follow the Ahnentafel numbers: ring k holds numbers root*2^k .. root*2^k + 2^k - 1,
// left to right, so a missing ancestor leaves the right gap.
import { clip, fanSurname, lifespan, personN } from './familyText.ts'

/**
 * How many generations the fan can draw above its centre. Past the sixth a wedge is a sliver: it
 * is drawn all the same, so the whole of a long line shows, with a name only while one still
 * fits. Set well past the longest line the family has, so the whole tree is on the chart when it
 * opens and nothing is left behind a "+n" cap: raise it, and add a ring to FAN_RINGS for each
 * step, before a line reaches it.
 */
export const FAN_DEPTH = 14
/** The same on a phone, to start with: sixteen great-great-grandparents across the last ring. */
export const FAN_PHONE_DEPTH = 4

/** The sweep: 220 degrees, opening upward. Angles in degrees, 0 = east, clockwise positive (svg). */
const A0 = -200
const A1 = 20
/** The same, for whoever draws a fan of their own (scripts/make-og.mjs). */
export const FAN_SWEEP = [A0, A1] as const
/**
 * Ring radii: ring k spans FAN_RINGS[k]..FAN_RINGS[k+1]. Rings 4 to 6 are deeper, for radial names;
 * the rings past them are shallower again, as their wedges hold a short name or none.
 */
export const FAN_RINGS = [0, 66, 144, 226, 314, 462, 616, 762, 872, 952, 1002, 1042, 1082, 1122, 1162, 1202] as const

/** A stub or a name needs this much room across the wedge's narrow end, in the chart's units. */
const STUB_ROOM = 12
const SMALLEST_NAME = 7
/**
 * The same in screen pixels, for a chart the reader has zoomed into: a sliver gets its name once
 * the name would be `SHOWN_PX` tall on the screen, and a name too long for its wedge is set
 * smaller, down to `READ_PX` on the screen, before it is cut short.
 */
const SHOWN_PX = 7
const READ_PX = 9
/**
 * The closest zoom worth having, in the chart's units per screen pixel, for a fan of up to ten
 * rings: there the name in a wedge of the tenth is 10 pixels tall. A deeper fan lets the reader
 * closer, by the same rule for its own last ring (`finest` in what fanLayout returns).
 */
export const FAN_FINEST = 0.22

/**
 * The size to set a name of `chars` letters at, along `room`: `size` if it fits (`em` is a
 * letter's width at size 1); otherwise as much smaller as fits it, and never below `least`.
 */
function sizeToFit(size: number, chars: number, room: number, em: number, least: number): number {
  // Rounded down, or the tenth it gained would push the last letter out again.
  const fits = Math.floor((room / (Math.max(1, chars) * em)) * 10) / 10
  return +(fits >= size ? size : Math.max(fits, Math.min(size, least))).toFixed(1)
}

const rad = (deg: number) => (deg * Math.PI) / 180
const polar = (r: number, a: number): [number, number] => [+(r * Math.cos(rad(a))).toFixed(2), +(r * Math.sin(rad(a))).toFixed(2)]

/** The path of a wedge: from radius `r0` to `r1`, between the angles `a0` and `a1` (degrees). */
export function fanSector(r0: number, r1: number, a0: number, a1: number): string {
  const big = a1 - a0 > 180 ? 1 : 0
  const [x0, y0] = polar(r1, a0)
  const [x1, y1] = polar(r1, a1)
  const [x2, y2] = polar(r0, a1)
  const [x3, y3] = polar(r0, a0)
  return `M${x0},${y0}A${r1},${r1} 0 ${big} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${big} 0 ${x3},${y3}Z`
}

function arc(r: number, a0: number, a1: number): string {
  const big = a1 - a0 > 180 ? 1 : 0
  const [x0, y0] = polar(r, a0)
  const [x1, y1] = polar(r, a1)
  return `M${x0},${y0}A${r},${r} 0 ${big} 1 ${x1},${y1}`
}

/** A name set along an arc: `href` is the id of its path in `arcs`. */
export interface FanCurved { href: string, text: string, cls: string, size: number }
/** A name set along the radius, a line per row. */
export interface FanRadial { transform: string, size: number, lines: { text: string, cls: string, dy: number, size?: number }[] }
/** Where a wedge sits: from radius `r0` to `r1`, between the angles `a0` and `a1` (degrees). */
export interface FanSpan { r0: number, r1: number, a0: number, a1: number }
export interface FanWedge {
  p: Person
  d: string
  span: FanSpan
  edge?: string
  curved?: FanCurved[]
  radial?: FanRadial
  /** A sliver: drawn with a hairline between it and its neighbours, or the gaps would eat it. */
  thin?: boolean
  label: string
  title: string
}
/** The "?" where a parent is not yet known. */
export interface FanStub { n: number, child: Person, who: 'father' | 'mother', d: string, span: FanSpan, x: number, y: number }
/** The cap on an outermost wedge whose line is known further back than the fan draws: `generations` more. */
export interface FanMore { p: Person, generations: number, d: string, span: FanSpan, x: number, y: number, title: string }

/** The box that just holds these wedges and the circle at the centre, in the chart's units. */
export function fanBounds(spans: readonly FanSpan[]) {
  let x0 = -FAN_RINGS[1]
  let y0 = -FAN_RINGS[1]
  let x1: number = FAN_RINGS[1]
  let y1: number = FAN_RINGS[1]
  for (const { r1, a0, a1 } of spans) {
    // The corners of the outer edge, and its leftmost, topmost and rightmost points if it has them.
    for (const a of [a0, a1, ...[-180, -90, 0].filter(c => c > a0 && c < a1)]) {
      const [px, py] = polar(r1, a)
      x0 = Math.min(x0, px)
      x1 = Math.max(x1, px)
      y0 = Math.min(y0, py)
      y1 = Math.max(y1, py)
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

/** How many generations of this person's ancestors are known. */
function generationsAbove(family: Family, p: Person): number {
  let above = 0
  for (const q of Object.values(family.people)) {
    const k = q.gen - p.gen
    if (k > above && q.n >> k === p.n) above = k
  }
  return above
}

/**
 * Everything the fan centred on the person with this Ahnentafel number draws.
 *
 * `scale` is how far the reader has zoomed in: the chart's units per screen pixel. The wedges do
 * not move with it; the names do. Closer in, a long name is set smaller so all of it shows, and a
 * sliver that had no name gets one. Without it (print, a picture) the names are set for the whole
 * chart on a page.
 */
export function fanLayout(family: Family, centre: number, scale = Infinity, maxRings = FAN_DEPTH) {
  const root = personN(family, centre) ?? personN(family, 1)!
  const rootN = root.n
  /** The smallest a name is drawn, and the smallest one is set to make it fit, in the chart's units. */
  const shown = Math.min(SMALLEST_NAME, SHOWN_PX * scale)
  const readable = READ_PX * scale

  // How many rings: as deep as this person's known ancestors go, plus one for the "?" stubs.
  let deepest = 0
  for (const p of Object.values(family.people)) {
    const k = p.gen - root.gen
    if (k >= 0 && p.n >> k === rootN) deepest = Math.max(deepest, k)
  }
  const rings = Math.min(maxRings, Math.max(2, deepest + 1))

  /** The narrow end of a wedge in the outermost ring that has anyone in it. */
  let outerWidth = Infinity
  const wedges: FanWedge[] = []
  const stubs: FanStub[] = []
  const more: FanMore[] = []
  const arcs: { id: string, d: string }[] = []

  for (let k = 1; k <= rings; k++) {
    const slots = 2 ** k
    const step = (A1 - A0) / slots
    const r0 = FAN_RINGS[k]!
    /** How wide a wedge of this ring is at its narrow end. */
    const width = rad(step) * r0
    for (let j = 0; j < slots; j++) {
      const n = rootN * slots + j
      const p = personN(family, n)
      const child = personN(family, n >> 1)
      // Nothing is drawn above a gap, and no "?" above a living person.
      if (!p && (!child || child.living)) continue
      const a0 = A0 + j * step
      const a1 = a0 + step
      const mid = (a0 + a1) / 2

      if (!p) {
        // Far out there is no room for a "?": a sliver with nothing above it says the same.
        if (width < STUB_ROOM) continue
        const r1 = r0 + 30
        const [x, y] = polar(r0 + 16, mid)
        stubs.push({ n, child: child!, who: j % 2 ? 'mother' : 'father', d: fanSector(r0 + 3, r1, a0, a1), span: { r0, r1, a0, a1 }, x, y })
        continue
      }

      outerWidth = width
      const r1 = FAN_RINGS[k + 1]!
      const depth = r1 - r0
      const wedge: FanWedge = {
        p,
        d: fanSector(r0, r1, a0, a1),
        span: { r0, r1, a0, a1 },
        label: p.years ? `${p.name}, ${p.years}` : p.name,
        title: [p.name, p.years, p.statusLabel].filter(Boolean).join(' · ')
      }
      if (width < 16) wedge.thin = true
      else if (p.status === 'cold' || p.status === 'open') wedge.edge = fanSector(r0 + 3, r1 - 3, a0 + 0.35, a1 - 0.35)

      if (k <= 3) {
        // The inner rings are wide enough to set the name along the arc.
        const full = [0, 16, 15, 13.5][k]!
        const length = rad(step) * (r0 + depth * 0.4) - 14
        const size = sizeToFit(full, Math.max(p.given.length, fanSurname(p).length), length, 0.56, readable)
        const max = Math.floor(length / (size * 0.56))
        const rows: [string, number, string, number][] = [[p.given, 0.62, 'nm', size], [fanSurname(p), 0.38, 'nm', size], [lifespan(p), 0.15, 'yr', +(size * (1 - 3 / full)).toFixed(1)]]
        wedge.curved = []
        rows.forEach(([text, at, cls, fontSize], i) => {
          if (!text) return
          const id = `fan-t${n}-${i}`
          arcs.push({ id, d: arc(+(r0 + depth * at).toFixed(1), a0, a1) })
          wedge.curved!.push({ href: `#${id}`, text: clip(text, max), cls, size: fontSize })
        })
      }
      else {
        // The outer rings are narrow: the name runs along the radius, turned to read from outside,
        // as large as the wedge allows. A sliver too thin for a name the reader could make out
        // has none: the page names it when the pointer is on it, and it gets one zoomed in.
        const lead = 1.14
        const name = `${p.given} ${fanSurname(p)}`.trim()
        /** How large one row can be across a sliver, and each of two (the name over the years). */
        const one = Math.min(11.5, width * 0.6)
        const two = Math.min(11.5, width / (2 * lead))
        const rows: [string, string][] = k <= 5
          ? [[p.given, 'nm'], [fanSurname(p), 'nm'], [p.years, 'yr']]
          : two >= one || two >= readable ? [[name, 'nm'], [p.years, 'yr']] : [[name, 'nm']]
        const used = rows.filter(([text]) => text)
        const across = k === 4 ? 15 : k === 5 ? 13.5 : used.length > 1 ? two : one
        const size = sizeToFit(across, Math.max(...used.map(([text, cls]) => (cls === 'nm' ? text.length : 0))), depth - 16, 0.54, readable)
        if (size >= shown) {
          const flip = Math.cos(rad(mid)) < 0
          const [x, y] = polar(r0 + depth / 2, mid)
          const max = Math.floor((depth - 16) / (size * 0.54))
          wedge.radial = {
            transform: `translate(${x},${y}) rotate(${(flip ? mid + 180 : mid).toFixed(2)})`,
            size,
            lines: used.map(([text, cls], i) => ({
              text: clip(text, max),
              cls,
              dy: i ? lead : (-(used.length - 1) / 2) * lead + 0.33,
              size: cls === 'yr' ? +Math.max(size - 1.5, size * 0.85).toFixed(1) : undefined
            }))
          }
        }
      }
      wedges.push(wedge)

      // The fan stops here, and this line does not: say how much further it goes.
      const generations = k === maxRings ? generationsAbove(family, p) : 0
      if (generations) {
        const [x, y] = polar(r1 + 16, mid)
        more.push({
          p,
          generations,
          d: fanSector(r1 + 2, r1 + 30, a0 + 0.2, a1 - 0.2),
          span: { r0: r1, r1: r1 + 30, a0, a1 },
          x,
          y,
          title: `${generations} more ${generations === 1 ? 'generation' : 'generations'} behind ${`${p.given} ${fanSurname(p)}`.trim()}`
        })
      }
    }
  }

  const years = lifespan(root)
  const centreText = ([[root.given, -9, 'nm', 16], [fanSurname(root), 10, 'nm', 16], [root.years, 28, 'yr', 12]] as [string, number, string, number][])
    .filter(([text]) => text)
    .map(([text, y, cls, size]) => ({ text: clip(text, 13), y: years && root.years ? y : y + 6, cls, size }))

  // Chips under the centre: each step back down toward the person the tree starts from.
  const downs: { n: number, short: string, text: string, y: number }[] = []
  let y = FAN_RINGS[1] + 22
  for (let n = rootN >> 1; n >= 1; n >>= 1) {
    const p = personN(family, n)
    if (!p) break
    downs.push({ n, short: p.short, text: clip(`↓ ${p.given} ${fanSurname(p)}`, 24), y })
    y += 32
  }
  // The box is cut to what is drawn: one long line must not shrink the rest of the chart.
  const drawn = fanBounds([...wedges, ...stubs, ...more].map(part => part.span))
  const bottom = Math.max(drawn.y + drawn.h + 16, y)

  const crumbs: { n: number, given: string }[] = []
  for (let n = rootN; n >= 1; n >>= 1) crumbs.unshift({ n, given: personN(family, n)?.given ?? '?' })

  return {
    root,
    wedges,
    stubs,
    more,
    arcs,
    centre: centreText,
    downs,
    crumbs,
    /** How close the reader may zoom, in units per screen pixel: to a 10-pixel name in the outermost ring. */
    finest: Math.min(FAN_FINEST, (outerWidth * 0.6) / 10),
    /** The box that holds the whole chart, in the chart's units. */
    box: { x: drawn.x - 26, y: drawn.y - 26, w: drawn.w + 52, h: bottom - drawn.y + 26 }
  }
}
