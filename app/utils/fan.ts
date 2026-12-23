// The fan chart's geometry: the person at the centre, each generation of ancestors a ring further
// out, the father's side on the left. Pure arithmetic over the family's data, in the chart's own
// units, so the page (FanChart) and the PDF (app/pdf) draw the same picture.
//
// Positions follow the Ahnentafel numbers: ring k holds numbers root*2^k .. root*2^k + 2^k - 1,
// left to right, so a missing ancestor leaves the right gap.
import { clip, fanSurname, lifespan, personN } from './familyText.ts'

/** How many generations the fan draws above its centre. */
export const FAN_DEPTH = 6

/** The sweep: 220 degrees, opening upward. Angles in degrees, 0 = east, clockwise positive (svg). */
const A0 = -200
const A1 = 20
/** The same, for whoever draws a fan of their own (scripts/make-og.mjs). */
export const FAN_SWEEP = [A0, A1] as const
/** Ring radii: ring k spans FAN_RINGS[k]..FAN_RINGS[k+1]. The outer rings are deeper, for radial names. */
export const FAN_RINGS = [0, 66, 144, 226, 314, 462, 616, 762] as const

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
export interface FanWedge { p: Person, d: string, span: FanSpan, edge?: string, curved?: FanCurved[], radial?: FanRadial, label: string, title: string }
/** The "?" where a parent is not yet known. */
export interface FanStub { n: number, child: Person, who: 'father' | 'mother', d: string, span: FanSpan, x: number, y: number }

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

/** Everything the fan centred on the person with this Ahnentafel number draws. */
export function fanLayout(family: Family, centre: number) {
  const root = personN(family, centre) ?? personN(family, 1)!
  const rootN = root.n

  // How many rings: as deep as this person's known ancestors go, plus one for the "?" stubs.
  let deepest = 0
  for (const p of Object.values(family.people)) {
    const k = p.gen - root.gen
    if (k >= 0 && p.n >> k === rootN) deepest = Math.max(deepest, k)
  }
  const rings = Math.min(FAN_DEPTH, Math.max(2, deepest + 1))

  const wedges: FanWedge[] = []
  const stubs: FanStub[] = []
  const arcs: { id: string, d: string }[] = []
  let maxR: number = FAN_RINGS[1]

  for (let k = 1; k <= rings; k++) {
    const slots = 2 ** k
    const step = (A1 - A0) / slots
    const r0 = FAN_RINGS[k]!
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
        const r1 = r0 + 30
        const [x, y] = polar(r0 + 16, mid)
        stubs.push({ n, child: child!, who: j % 2 ? 'mother' : 'father', d: fanSector(r0 + 3, r1, a0, a1), span: { r0, r1, a0, a1 }, x, y })
        maxR = Math.max(maxR, r1)
        continue
      }

      const r1 = FAN_RINGS[k + 1]!
      const depth = r1 - r0
      maxR = Math.max(maxR, r1)
      const wedge: FanWedge = {
        p,
        d: fanSector(r0, r1, a0, a1),
        span: { r0, r1, a0, a1 },
        label: p.years ? `${p.name}, ${p.years}` : p.name,
        title: [p.name, p.years, p.statusLabel].filter(Boolean).join(' · ')
      }
      if (p.status === 'cold' || p.status === 'open') wedge.edge = fanSector(r0 + 3, r1 - 3, a0 + 0.35, a1 - 0.35)

      if (k <= 3) {
        // The inner rings are wide enough to set the name along the arc.
        const size = [0, 16, 15, 13.5][k]!
        const length = rad(step) * (r0 + depth * 0.4) - 14
        const max = Math.floor(length / (size * 0.56))
        const rows: [string, number, string, number][] = [[p.given, 0.62, 'nm', size], [fanSurname(p), 0.38, 'nm', size], [lifespan(p), 0.15, 'yr', size - 3]]
        wedge.curved = []
        rows.forEach(([text, at, cls, fontSize], i) => {
          if (!text) return
          const id = `fan-t${n}-${i}`
          arcs.push({ id, d: arc(+(r0 + depth * at).toFixed(1), a0, a1) })
          wedge.curved!.push({ href: `#${id}`, text: clip(text, max), cls, size: fontSize })
        })
      }
      else {
        // The outer rings are narrow: the name runs along the radius, turned to read from outside.
        const flip = Math.cos(rad(mid)) < 0
        const [x, y] = polar(r0 + depth / 2, mid)
        const size = k === 4 ? 15 : k === 5 ? 13.5 : 11.5
        const max = Math.floor((depth - 16) / (size * 0.54))
        const rows: [string, string][] = k >= 6
          ? [[`${p.given} ${fanSurname(p)}`.trim(), 'nm'], [p.years, 'yr']]
          : [[p.given, 'nm'], [fanSurname(p), 'nm'], [p.years, 'yr']]
        const used = rows.filter(([text]) => text)
        const lead = 1.14
        wedge.radial = {
          transform: `translate(${x},${y}) rotate(${(flip ? mid + 180 : mid).toFixed(2)})`,
          size,
          lines: used.map(([text, cls], i) => ({
            text: clip(text, max),
            cls,
            dy: i ? lead : (-(used.length - 1) / 2) * lead + 0.33,
            size: cls === 'yr' ? size - 1.5 : undefined
          }))
        }
      }
      wedges.push(wedge)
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
  const bottom = Math.max(FAN_RINGS[1] + 16, maxR * Math.sin(rad(A1)) + 16, y)

  const crumbs: { n: number, given: string }[] = []
  for (let n = rootN; n >= 1; n >>= 1) crumbs.unshift({ n, given: personN(family, n)?.given ?? '?' })

  return {
    root,
    wedges,
    stubs,
    arcs,
    centre: centreText,
    downs,
    crumbs,
    /** The box that holds the whole chart, in the chart's units. */
    box: { x: -maxR - 26, y: -maxR - 26, w: 2 * maxR + 52, h: maxR + 26 + bottom }
  }
}
