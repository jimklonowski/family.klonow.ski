// The PDF's two drawings, as SVG text the PDF library turns into vectors: the fan chart and the
// map of places. Same geometry as the pages (app/utils/fan.ts, the build's map units), with the
// colors written into the shapes, since there is no stylesheet in a PDF.
import { fanBounds, fanLayout } from '../utils/fan.ts'
import { type Palette, PAGE, kinColor, tint } from './palette.ts'

/** The name the PDF's serif is registered under (app/pdf/make.ts). */
export const PDF_FONT = 'Serif'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export interface Figure {
  svg: string
  /** Width over height. */
  aspect: number
}

/** How full a wedge's color is: the better documented, the fuller (as FanChart's `--m`). */
const FULLNESS: Record<PersonStatus, number> = { complete: 60, partial: 46, living: 30, low_confidence: 16, cold: 9, open: 9 }

/**
 * The fan chart from the person the tree starts from. Without `names` it is the bare shape, for
 * the cover.
 */
export function fanFigure(family: Family, palette: Palette, names: boolean): Figure {
  const fan = fanLayout(family, 1)
  // Cropped to what is drawn, so the chart is as large as its page allows.
  const drawn = fanBounds([...fan.wedges, ...(names ? [...fan.stubs, ...fan.more] : [])].map(part => part.span))
  const [x, y, w, h] = [drawn.x - 6, drawn.y - 6, drawn.w + 12, drawn.h + 12]
  const out: string[] = []
  const text = (cls: string) => (cls === 'yr' ? `fill="${palette.dim}"` : `fill="${palette.ink}" font-weight="bold"`)

  // An unproven person's wedge is hatched in their line's color.
  out.push('<defs>')
  for (const line of ['klonowski', 'ott', 'anderson', 'perkio', 'root']) {
    const c = kinColor(palette, line)
    out.push(`<pattern id="hatch-${line}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">`
      + `<rect width="7" height="7" fill="${tint(c, FULLNESS.low_confidence)}"/><line x1="0" y1="0" x2="0" y2="7" stroke="${tint(c, 58)}" stroke-width="2.2"/></pattern>`)
  }
  if (names) for (const a of fan.arcs) out.push(`<path id="${a.id}" d="${a.d}"/>`)
  out.push('</defs>')

  if (names) {
    for (const s of fan.stubs) {
      out.push(`<path d="${s.d}" fill="none" stroke="${palette.muted}" stroke-width="1" stroke-dasharray="3 4"/>`
        + `<text x="${s.x}" y="${s.y + 4.5}" font-size="13" text-anchor="middle" fill="${palette.muted}">?</text>`)
    }
  }

  // Where the fan stops and the line does not: how many generations further it goes.
  if (names) {
    for (const m of fan.more) {
      const c = kinColor(palette, m.p.line)
      out.push(`<path d="${m.d}" fill="${tint(c, 22)}" stroke="${c}" stroke-width="1"/>`
        + `<text x="${m.x}" y="${m.y + 4}" font-size="12" text-anchor="middle" fill="${palette.ink}" font-weight="bold">+${m.generations}</text>`)
    }
  }

  for (const wedge of fan.wedges) {
    const p = wedge.p
    const c = kinColor(palette, p.line)
    const fill = p.status === 'low_confidence' ? `url(#hatch-${p.line || 'root'})` : tint(c, FULLNESS[p.status] ?? 44)
    out.push(`<path d="${wedge.d}" fill="${fill}" stroke="${PAGE}" stroke-width="${wedge.thin ? 0.8 : 2.5}"/>`)
    if (wedge.edge) out.push(`<path d="${wedge.edge}" fill="none" stroke="${c}" stroke-width="1.2" stroke-dasharray="3 4" opacity="0.8"/>`)
    if (!names) continue
    for (const row of wedge.curved ?? []) {
      out.push(`<text font-size="${row.size}" ${text(row.cls)}><textPath href="${row.href}" startOffset="50%" text-anchor="middle">${esc(row.text)}</textPath></text>`)
    }
    if (wedge.radial) {
      const r = wedge.radial
      out.push(`<text font-size="${r.size}" text-anchor="middle" transform="${r.transform}">${
        r.lines.map(l => `<tspan x="0" dy="${l.dy}em" font-size="${l.size ?? r.size}" ${text(l.cls)}>${esc(l.text)}</tspan>`).join('')
      }</text>`)
    }
  }

  out.push(`<circle r="66" fill="${palette.ink}" stroke="${PAGE}" stroke-width="2.5"/>`)
  if (names) {
    for (const row of fan.centre) {
      out.push(`<text y="${row.y}" font-size="${row.size}" text-anchor="middle" fill="${row.cls === 'yr' ? tint(palette.ink, 30) : PAGE}"${row.cls === 'yr' ? '' : ' font-weight="bold"'}>${esc(row.text)}</text>`)
    }
  }

  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" font-family="${PDF_FONT}">${out.join('')}</svg>`,
    aspect: w / h
  }
}

/** The outline of one piece of land: does any of it fall inside the box? */
function touches(path: string, x0: number, y0: number, x1: number, y1: number): boolean {
  let lowX = Infinity
  let lowY = Infinity
  let highX = -Infinity
  let highY = -Infinity
  for (const m of path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) {
    const px = +m[1]!
    const py = +m[2]!
    if (px < lowX) lowX = px
    if (px > highX) highX = px
    if (py < lowY) lowY = py
    if (py > highY) highY = py
  }
  return lowX < x1 && highX > x0 && lowY < y1 && highY > y0
}

/**
 * The map: the land between the family's places, the crossings, and a circle for each place (or
 * for a few too close together to tell apart at this size) with how many people are tied to it.
 * `width` is how wide it will be printed, in points: circles and labels are sized for that.
 */
export function mapFigure(family: Family, palette: Palette, width: number): Figure | null {
  const places = Object.values(family.places).filter(p => p.count)
  if (!places.length) return null
  const xs = places.map(p => p.px)
  const ys = places.map(p => p.py)
  const x = Math.min(...xs) - 9
  const y = Math.min(...ys) - 7
  const w = Math.max(...xs) + 9 - x
  const h = Math.max(...ys) + 9 - y
  /** Map units per printed point. */
  const s = w / width
  const out: string[] = []

  const land = family.map.paths.filter(d => touches(d, x, y, x + w, y + h))
  out.push(`<g fill="${tint(palette.ink, 7)}" stroke="${tint(palette.ink, 24)}" stroke-width="${(0.5 * s).toFixed(4)}">${land.map(d => `<path d="${d}"/>`).join('')}</g>`)

  // Each leg of a journey as a gentle arc, so two routes between the same places do not hide each other.
  for (const j of family.journeys) {
    j.pts.slice(1).forEach((b, i) => {
      const a = j.pts[i]!
      const distance = Math.hypot(b[0] - a[0], b[1] - a[1])
      const d = `M${a[0]},${a[1]}Q${((a[0] + b[0]) / 2).toFixed(2)},${((a[1] + b[1]) / 2 - distance * 0.16).toFixed(2)} ${b[0]},${b[1]}`
      out.push(`<path d="${d}" fill="none" stroke="${kinColor(palette, j.line)}" stroke-width="${(1.3 * s).toFixed(4)}"${j.unsure ? ` stroke-dasharray="${(4 * s).toFixed(3)} ${(3 * s).toFixed(3)}" opacity="0.7"` : ''}/>`)
    })
  }

  // Greedy clustering, biggest place first: anything within 16 printed points joins it.
  const clusters: { x: number, y: number, members: Place[] }[] = []
  for (const p of [...places].sort((a, b) => b.count - a.count)) {
    const near = clusters.find(c => Math.hypot(c.x - p.px, c.y - p.py) < 16 * s)
    if (near) near.members.push(p)
    else clusters.push({ x: p.px, y: p.py, members: [p] })
  }

  // Labels: under the circle, else over it, else left out (the list beside the map names them all).
  type Box = [number, number, number, number]
  const hit = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
  const r = 5.6
  const size = 6.4
  const taken: Box[] = clusters.map(c => [c.x / s - r - 1, c.y / s - r - 1, c.x / s + r + 1, c.y / s + r + 1])
  for (const c of clusters) {
    const first = c.members[0]!
    const one = c.members.length === 1
    const town = first.name.split(',')[0]!.replace(/\s*\(.*\)/, '')
    const label = one ? town : `${town} + ${c.members.length - 1} nearby`
    const labelWidth = label.length * size * 0.47 + 4
    const cx = c.x / s
    const cy = c.y / s
    // A circle near the edge keeps its whole label: the label slides inward.
    const lx = Math.min(Math.max(cx, x / s + labelWidth / 2 + 2), (x + w) / s - labelWidth / 2 - 2)
    let ly: number | null = null
    for (const dy of [r + size + 1.5, -r - 3]) {
      const box: Box = [lx - labelWidth / 2, cy + dy - size, lx + labelWidth / 2, cy + dy + 2]
      if (!taken.some(t => hit(t, box))) {
        taken.push(box)
        ly = cy + dy
        break
      }
    }
    const approx = one && first.approx
    const mark = [
      `<circle r="${r}" fill="${approx ? PAGE : palette.ink}" stroke="${approx ? palette.ink : PAGE}" stroke-width="${approx ? 0.7 : 1}"${approx ? ' stroke-dasharray="2 1.5"' : ''}/>`,
      `<text y="2.1" font-size="6.2" font-weight="bold" text-anchor="middle" fill="${approx ? palette.ink : PAGE}">${one ? first.count : c.members.length}</text>`
    ]
    if (ly !== null) {
      // Twice: a white edge first, so the name reads over a coast or a route, then the name.
      const at = `x="${(lx - cx).toFixed(2)}" y="${(ly - cy).toFixed(2)}" font-size="${size}" text-anchor="middle" fill="${palette.ink}"`
      mark.push(`<text ${at} stroke="${PAGE}" stroke-width="2" stroke-linejoin="round">${esc(label)}</text>`, `<text ${at}>${esc(label)}</text>`)
    }
    out.push(`<g transform="translate(${c.x},${c.y}) scale(${s.toFixed(5)})">${mark.join('')}</g>`)
  }

  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" font-family="${PDF_FONT}">${out.join('')}</svg>`,
    aspect: w / h
  }
}
