// The family history as a document to keep: what goes on each page of the PDF. Plain data in
// (the family as the reader sees it, colors, pictures), a pdfmake document definition out; no
// browser needed, so the layout can be run and looked at from node.
//
// Two editions. `summary`: the cover, the written summary and the tree. `book`: those, and then
// everything else the site shows: every person, the timeline, the places and the documents.
// The list of records still to collect is left out of both: it is a to-do list, not a history.
import { EVENT_KINDS, LINE_IDS, paragraphs, personN, richSegments } from '../utils/familyText.ts'
import type { RichSegment } from '../utils/familyText.ts'
import { PDF_FONT, fanFigure, mapFigure } from './figures.ts'
import { type Palette, PAGE, kinColor, tint } from './palette.ts'

export type Edition = 'summary' | 'book'

/** A document's picture, ready to embed: a JPEG or PNG data URL and its size in pixels. */
export interface BookImage { data: string, w: number, h: number }

export interface BookInput {
  family: Family
  edition: Edition
  palette: Palette
  /** By `Artifact.i`. A document with no picture here is listed without one. */
  images?: Map<number, BookImage>
}

/** A pdfmake content node. The library has no types of its own; this is all the builder needs. */
type Node = string | { [key: string]: unknown }

// US Letter, in points.
const PAGE_W = 612
const SIDE = 78
const TOP = 70
const BOTTOM = 76
/** The width of the text column. */
const COLUMN = PAGE_W - SIDE * 2
/** The tree's page is turned on its side with narrow margins: the chart needs all of it. */
const WIDE = { w: 792, h: 612, margin: 34 }

const GENERATIONS = ['', 'The starting point', 'Parents', 'Grandparents', 'Great-grandparents']
const generationName = (gen: number) => GENERATIONS[gen] ?? `${gen - 3}× great-grandparents`

export function bookDefinition({ family, edition, palette, images }: BookInput) {
  const people = family.people as Record<string, Person>
  const whole = edition === 'book'
  const start = personN(family, 1)

  const upper = (s: string) => s.toUpperCase()
  const label = (text: string, more: object = {}): Node => ({ text: upper(text), style: 'label', ...more })
  const rule = (color: string, weight = 0.6, width = COLUMN): Node => ({ canvas: [{ type: 'line', x1: 0, y1: 0, x2: width, y2: 0, lineWidth: weight, lineColor: color }] })

  /** The research folder's prose as runs of text. In the book a person's name goes to their entry. */
  function run(s: RichSegment): Node {
    // A bold run that holds names: each name keeps its link, and the run's style covers them all.
    const inside = s.parts ? s.parts.map(run) : s.text
    if (s.kind === 'bold') return { text: inside, bold: true, color: palette.ink }
    if (s.kind === 'em') return { text: inside, italics: true }
    if (s.kind === 'person' && whole) return { text: s.text, linkToDestination: `person-${s.person}` }
    return s.text
  }
  const runs = (text: string): Node[] => richSegments(text, family).map(run)
  const prose = (text: string, style = 'body'): Node[] => paragraphs(text).map(p => ({ text: runs(p), style }))

  const named = (ids: readonly string[]) => ids.map(id => people[id]).filter((p): p is Person => !!p)
  const placeName = (id: string) => family.places[id]?.name ?? ''

  // ---------- the cover ----------
  const fanBare = fanFigure(family, palette, false)
  const stats: [string | number, string][] = [
    [family.stats.people, 'people'],
    [family.stats.generations, 'generations'],
    [family.stats.earliest, 'earliest date'],
    [family.stats.documents, 'documents']
  ]
  const cover: Node[] = [
    label('A family history', { color: palette.accent, margin: [0, 34, 0, 10] }),
    { text: family.title, style: 'title' },
    { text: family.subtitle, style: 'subtitle', margin: [0, 8, 0, 0] },
    { svg: fanBare.svg, width: COLUMN, height: COLUMN / fanBare.aspect, margin: [0, 44, 0, 40] },
    {
      columns: stats.map(([figure, what]) => ({
        stack: [rule(palette.ink, 1.4, COLUMN / 4 - 12), { text: String(figure), style: 'figure', margin: [0, 7, 0, 0] }, { text: what, style: 'small' }]
      })),
      columnGap: 16
    },
    {
      text: [whole ? 'The whole book' : 'The summary', `  ·  as of ${family.updated}`],
      style: 'small',
      color: palette.muted,
      absolutePosition: { x: SIDE, y: 792 - BOTTOM - 16 }
    }
  ]

  // ---------- the summary ----------
  const summary: Node[] = [
    label('Summary', { color: palette.accent }),
    { text: 'The family, in brief', style: 'h1', tocItem: whole, tocStyle: 'tocMain', margin: [0, 4, 0, 4] }
  ]
  for (const c of family.summary) {
    summary.push({
      stack: [
        rule(c.line ? tint(kinColor(palette, c.line), 80) : palette.line, c.line ? 2.4 : 1.2),
        { text: c.title, style: 'h2', headlineLevel: 2, tocItem: whole, tocStyle: 'tocSub', tocMargin: [14, 0, 0, 0], margin: [0, 8, 0, 6] }
      ],
      margin: [0, 22, 0, 0]
    })
    summary.push(...prose(c.text))
    if (c.dna) summary.push(dnaBars())
    if (c.list?.length) summary.push({ ol: c.list.map(item => ({ text: runs(item), style: 'body' })), margin: [4, 2, 0, 0], markerColor: palette.dim })
    if (c.after) summary.push(...prose(c.after))
  }

  /** Three bars to compare, each share in the color of the family line it belongs to. */
  function dnaBars(): Node {
    const dna = family.dna
    const color = (key: string) => kinColor(palette, dna.groups[key]?.color)
    const rows: Node[] = dna.rows.flatMap((row): Node[] => {
      const total = row.parts.reduce((sum, [, share]) => sum + share, 0) || 100
      return [
        { text: row.label, style: 'small', margin: [0, 8, 0, 3] },
        {
          table: {
            widths: row.parts.map(([, share]) => (COLUMN - row.parts.length) * share / total),
            body: [row.parts.map(([key, share]) => ({ text: share >= 7 ? `${share}%` : ' ', fillColor: color(key), color: PAGE, bold: true, fontSize: 8.5, alignment: 'center', noWrap: true }))]
          },
          layout: {
            hLineWidth: () => 0,
            vLineWidth: (i: number) => (i > 0 && i < row.parts.length ? 1 : 0),
            vLineColor: () => PAGE,
            paddingLeft: () => 0,
            paddingRight: () => 0,
            paddingTop: () => 5,
            paddingBottom: () => 4
          }
        }
      ]
    })
    const used = [...new Set(dna.rows.flatMap(r => r.parts.map(([key]) => key)))]
    const swatch = (key: string): Node => ({
      columns: [{ canvas: [{ type: 'rect', x: 0, y: 2.5, w: 7, h: 7, color: color(key) }], width: 11 }, { text: dna.groups[key]?.name ?? key, style: 'small' }]
    })
    const legend: Node[][] = []
    for (let i = 0; i < used.length; i += 3) legend.push([0, 1, 2].map(j => (used[i + j] ? swatch(used[i + j]!) : '')))
    return {
      stack: [
        ...rows,
        { table: { widths: ['*', '*', '*'], body: legend }, layout: 'noBorders', margin: [0, 8, 0, 0] },
        { text: `${dna.updated}. The test's categories are grouped here to match the family's own words.`, style: 'caption', margin: [0, 4, 0, 0] }
      ],
      unbreakable: true,
      margin: [0, 2, 0, 12]
    }
  }

  // ---------- the tree ----------
  const fanFull = fanFigure(family, palette, true)
  const wideColumn = WIDE.w - WIDE.margin * 2
  const fanHeight = Math.min(wideColumn / fanFull.aspect, WIDE.h - WIDE.margin * 2 - 96)
  const key = (color: string, text: string, how: 'solid' | 'hatched' | 'dashed' = 'solid'): Node => ({
    columns: [
      {
        canvas: how === 'dashed'
          ? [{ type: 'rect', x: 0.4, y: 2.4, w: 11.2, h: 6.2, lineColor: color, lineWidth: 0.7, dash: { length: 1.6 } }]
          : how === 'hatched'
            ? [{ type: 'rect', x: 0, y: 2, w: 12, h: 7, color: tint(color, 16) }, ...[2, 5, 8, 11].map(x => ({ type: 'line', x1: x - 2, y1: 9, x2: x + 1, y2: 2, lineWidth: 0.9, lineColor: tint(color, 58) }))]
            : [{ type: 'rect', x: 0, y: 2, w: 12, h: 7, color }],
        width: 16
      },
      { text, style: 'caption', width: 'auto' }
    ],
    width: 'auto'
  })
  const tree: Node[] = [
    {
      columns: [
        { stack: [label('The tree', { color: palette.accent }), { text: 'The family tree', style: 'h2', tocItem: whole, tocStyle: 'tocMain', margin: [0, 2, 0, 0] }], width: '*' },
        { text: `${family.subtitle}. Father\u2019s side on the left, mother\u2019s on the right; each ring is a generation further back.`, style: 'caption', width: 270, alignment: 'right', margin: [0, 8, 0, 0] }
      ]
    },
    { svg: fanFull.svg, width: fanHeight * fanFull.aspect, height: fanHeight, alignment: 'center', margin: [0, 14, 0, 12] },
    {
      columns: [
        ...LINE_IDS.map(l => key(tint(kinColor(palette, l), 60), `${family.lines[l].name} · ${family.lines[l].from}`)),
        { text: '', width: '*' },
        key(tint(palette.muted, 50), 'read from a record'),
        key(palette.muted, 'unproven', 'hatched'),
        key(palette.muted, 'a name and nothing more', 'dashed')
      ],
      columnGap: 12
    }
  ]

  // ---------- the people ----------
  function personFacts(p: Person): [string, string][] {
    const out: [string, string][] = []
    if (p.b) out.push(['Born', `${p.b}${p.bp ? `, ${p.bpNote || placeName(p.bp)}` : ''}`])
    else if (p.bp && !p.living) out.push(['Born', p.bpNote || placeName(p.bp)])
    if (p.d) out.push(['Died', `${p.d}${p.dp ? `, ${placeName(p.dp)}` : ''}`])
    if (p.bur) out.push(['Buried', placeName(p.bur)])
    if (p.lived.length) out.push(['Lived', p.lived.map(placeName).join('; ')])
    return out
  }

  function personEntry(p: Person): Node[] {
    const color = kinColor(palette, p.line)
    const relation = p.n === 1 ? '' : p.relation
    const out: Node[] = []
    const story = p.story ? prose(p.story) : [{ text: relation ? `${relation}.` : '', style: 'body' } as Node]
    // The name stays with the first paragraph of the story.
    out.push({
      stack: [
        {
          table: {
            widths: [3, '*'],
            body: [[
              { text: '', fillColor: tint(color, 70) },
              {
                stack: [
                  { text: p.name, style: 'h3', id: `person-${p.id}` },
                  { text: [relation, p.years, p.living ? 'Living' : p.statusLabel].filter(Boolean).join('  ·  '), style: 'small' }
                ]
              }
            ]]
          },
          layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: (i: number) => (i ? 9 : 0), paddingRight: () => 0, paddingTop: () => 1, paddingBottom: () => 2 },
          margin: [0, 18, 0, 7]
        },
        story[0]!
      ],
      unbreakable: true
    })
    out.push(...story.slice(1))
    if (p.note) {
      out.push({
        table: { widths: ['*'], dontBreakRows: true, body: [[{ text: runs(p.note), style: 'note' }]] },
        layout: { hLineWidth: () => 0, vLineWidth: (i: number) => (i ? 0 : 2), vLineColor: () => tint(color, 60), paddingLeft: () => 9, paddingRight: () => 0, paddingTop: () => 1, paddingBottom: () => 1 },
        margin: [0, 2, 0, 7]
      })
    }
    const facts = personFacts(p)
    if (facts.length) {
      out.push({
        table: { widths: [44, '*'], body: facts.map(([k, v]) => [{ text: k, style: 'small', color: palette.muted }, { text: v, style: 'small', color: palette.body }]) },
        layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 0, paddingRight: () => 6, paddingTop: () => 0.5, paddingBottom: () => 0.5 },
        margin: [0, 2, 0, 6]
      })
    }
    const more: [string, string][] = [['The rest of the family', p.family], ['Research notes', p.record], ['What would take this further', p.need]]
    for (const [heading, text] of more) {
      if (!text) continue
      const parts = prose(text, 'fine')
      out.push({ stack: [label(heading, { margin: [0, 5, 0, 2] }), parts[0]!], unbreakable: true }, ...parts.slice(1))
    }
    return out
  }

  const everyone = Object.values(family.people).sort((a, b) => a.n - b.n)
  const peopleSection: Node[] = [
    label('The people', { color: palette.accent, pageBreak: 'before' }),
    { text: 'Everyone in the tree', style: 'h1', tocItem: true, tocStyle: 'tocMain', margin: [0, 4, 0, 6] },
    {
      text: `${everyone.length} people over ${family.stats.generations} generations, nearest first: on each generation the father\u2019s side comes before the mother\u2019s. Living people appear by name only.`,
      style: 'body',
      color: palette.dim
    }
  ]
  for (let gen = 1; gen <= family.stats.generations; gen++) {
    const row = everyone.filter(p => p.gen === gen)
    if (!row.length) continue
    const [first, ...rest] = row.map(personEntry)
    peopleSection.push({
      stack: [
        rule(palette.line, 1.2),
        { text: generationName(gen), style: 'h2', headlineLevel: 2, tocItem: true, tocStyle: 'tocSub', tocMargin: [14, 0, 0, 0], margin: [0, 8, 0, 0] },
        first![0]!
      ],
      unbreakable: true,
      margin: [0, 24, 0, 0]
    })
    peopleSection.push(...first!.slice(1), ...rest.flat())
  }

  // ---------- the timeline ----------
  const timeline: Node[] = [
    label('Timeline', { color: palette.accent, pageBreak: 'before' }),
    { text: 'Every dated event', style: 'h1', tocItem: true, tocStyle: 'tocMain', margin: [0, 4, 0, 0] }
  ]
  let decade = -1
  for (const e of family.events) {
    const d = Math.floor(e.y / 10) * 10
    const head: Node[] = []
    if (d !== decade) {
      decade = d
      head.push({ stack: [label(`${d}s`, { margin: [0, 18, 0, 4] }), rule(palette.line)], margin: [0, 0, 0, 8] })
    }
    const who = named(e.people).map(p => p.short)
    const where = e.place ? placeName(e.place) : ''
    const text = e.text ? prose(e.text, e.story ? 'body' : 'fine') : []
    const title: Node = { text: e.title, style: e.story ? 'storyTitle' : 'eventTitle', margin: [0, 0, 0, text.length ? 3 : 0] }
    const tags: Node[] = who.length || where ? [{ text: [who.join(', '), where].filter(Boolean).join('  ·  '), style: 'caption', margin: [0, 1, 0, 0] }] : []
    const cell = (stack: Node[]): Node => ({
      table: {
        widths: [78, '*'],
        body: [[
          { stack: [{ text: `${e.approx ? 'about ' : ''}${e.date}`, style: 'small', color: palette.body }, label(EVENT_KINDS[e.kind] ?? '', { fontSize: 6.5, margin: [0, 2, 0, 0] })] },
          { stack }
        ]]
      },
      layout: {
        hLineWidth: () => 0,
        vLineWidth: (i: number) => (i === 0 ? (e.story ? 3 : 1.6) : 0),
        vLineColor: () => tint(kinColor(palette, e.line), 70),
        paddingLeft: (i: number) => (i ? 4 : 9),
        paddingRight: () => 0,
        paddingTop: () => 1,
        paddingBottom: () => 2
      },
      margin: [0, 0, 0, 9]
    })
    // A short event keeps to one page; a story may run on.
    if (e.story) timeline.push(...head, cell([title, ...text, ...tags]))
    else timeline.push({ stack: [...head, cell([title, ...text, ...tags])], unbreakable: true })
  }

  // ---------- the places ----------
  const places = Object.values(family.places).filter(p => p.count).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  const map = mapFigure(family, palette, COLUMN)
  const placesSection: Node[] = [
    label('Places', { color: palette.accent, pageBreak: 'before' }),
    { text: 'Where the family lived', style: 'h1', tocItem: true, tocStyle: 'tocMain', margin: [0, 4, 0, 6] },
    { text: `${places.length} places on two continents. Each circle counts the people tied to a place; the lines are the crossings.`, style: 'body', color: palette.dim }
  ]
  if (map) {
    placesSection.push(
      { svg: map.svg, width: COLUMN, height: COLUMN / map.aspect, margin: [0, 8, 0, 6] },
      {
        columns: [
          ...LINE_IDS.map(l => ({ columns: [{ canvas: [{ type: 'line', x1: 0, y1: 6, x2: 12, y2: 6, lineWidth: 1.3, lineColor: kinColor(palette, l) }], width: 16 }, { text: `${family.lines[l].name} line`, style: 'caption', width: 'auto' }], width: 'auto' })),
          { columns: [{ canvas: [{ type: 'line', x1: 0, y1: 6, x2: 12, y2: 6, lineWidth: 1.3, lineColor: palette.muted, dash: { length: 3 } }], width: 16 }, { text: 'route not yet proven', style: 'caption', width: 'auto' }], width: 'auto' }
        ],
        columnGap: 12,
        margin: [0, 0, 0, 8]
      }
    )
  }
  for (const place of places) {
    const groups: [string, Person[]][] = [
      ['Born here', named(place.born)],
      ['Lived here', named(place.lived.filter(id => !place.born.includes(id)))],
      ['Died here', named(place.died)],
      ['Buried here', named(place.buried)]
    ]
    // Births and deaths are already in the lists above.
    const happened = place.events.map(i => family.events[i]).filter((e): e is FamilyEvent => !!e && e.kind !== 'birth' && e.kind !== 'death')
    placesSection.push({
      stack: [
        rule(palette.line),
        { text: place.name, style: 'eventTitle', margin: [0, 6, 0, 0] },
        ...(place.note ? [{ text: place.note, style: 'note', margin: [0, 1, 0, 0] }] : []),
        ...(place.approx ? [{ text: 'The place is approximate: the exact one is not yet known.', style: 'note', margin: [0, 1, 0, 0] }] : []),
        ...groups.filter(([, list]) => list.length).map(([heading, list]): Node => ({
          text: [{ text: `${heading}:  `, color: palette.muted }, ...list.flatMap((p, i): Node[] => [i ? ', ' : '', { text: p.short, linkToDestination: `person-${p.id}` }])],
          style: 'small',
          color: palette.body,
          margin: [0, 2, 0, 0]
        })),
        ...(happened.length
          ? [{ text: [{ text: 'What happened here:  ', color: palette.muted }, happened.map(e => `${e.title} (${e.date})`).join('; ')], style: 'small', color: palette.body, margin: [0, 2, 0, 0] } as Node]
          : [])
      ],
      unbreakable: true,
      margin: [0, 9, 0, 0]
    })
  }

  // ---------- the documents ----------
  const documents: Node[] = [
    label('Artifacts', { color: palette.accent, pageBreak: 'before' }),
    { text: 'The documents themselves', style: 'h1', tocItem: true, tocStyle: 'tocMain', margin: [0, 4, 0, 6] },
    {
      text: `${family.artifacts.length} census sheets, grave markers, cards and papers collected so far, oldest first. The pictures here are small copies; the site has each at full size.`,
      style: 'body',
      color: palette.dim
    }
  ]
  for (const a of family.artifacts) {
    const image = images?.get(a.i)
    const about = named(a.people)
    const words: Node[] = [
      { text: a.title, style: 'eventTitle' },
      { text: [a.kind, a.year].filter(Boolean).join('  ·  '), style: 'small', margin: [0, 1, 0, 5] },
      ...(a.caption ? [{ text: runs(a.caption), style: 'fine', color: palette.body } as Node] : []),
      ...(a.look ? [label('What to look for', { margin: [0, 4, 0, 2] }), { text: runs(a.look), style: 'fine' } as Node] : []),
      ...(about.length
        ? [{ text: about.flatMap((p, i): Node[] => [i ? ', ' : '', { text: p.short, linkToDestination: `person-${p.id}` }]), style: 'caption', margin: [0, 3, 0, 0] } as Node]
        : []),
      ...(a.credit ? [{ text: `Source: ${a.credit}`, style: 'caption', margin: [0, 2, 0, 0] } as Node] : [])
    ]
    documents.push({
      stack: [
        rule(tint(kinColor(palette, a.line), 70), 1.6),
        image
          ? { columns: [{ image: `artifact-${a.i}`, fit: [170, 215], width: 170 }, { stack: words, width: '*' }], columnGap: 16, margin: [0, 9, 0, 0] }
          : { stack: words, margin: [0, 9, 0, 0] }
      ],
      unbreakable: true,
      margin: [0, 16, 0, 0]
    })
  }

  // ---------- put together ----------
  const contents: Node[] = [
    label('Contents', { color: palette.accent, pageBreak: 'before' }),
    { toc: { title: { text: family.title, style: 'h1', margin: [0, 4, 0, 14] }, textStyle: 'tocSub', numberStyle: 'tocNumber' } }
  ]
  const margins = [SIDE, TOP, SIDE, BOTTOM]
  const upright = (section: Node[]): Node => ({ section, pageSize: 'LETTER', pageOrientation: 'portrait', pageMargins: margins })
  const sideways: Node = { section: tree, pageSize: 'LETTER', pageOrientation: 'landscape', pageMargins: WIDE.margin }

  const content: Node[] = whole
    ? [upright([...cover, ...contents, { text: '', pageBreak: 'before' }, ...summary]), sideways, upright([...peopleSection.map(dropFirstBreak()), ...timeline, ...placesSection, ...documents])]
    : [upright([...cover, { text: '', pageBreak: 'before' }, ...summary]), sideways]

  const imageData: Record<string, string> = {}
  if (whole) for (const [i, image] of images ?? []) imageData[`artifact-${i}`] = image.data

  return {
    info: {
      title: `${family.title}. ${family.subtitle}`,
      subject: whole ? 'A family history' : 'A family history: the summary',
      ...(start ? { keywords: start.name } : {})
    },
    language: 'en-US',
    pageSize: 'LETTER',
    pageMargins: margins,
    content,
    images: imageData,
    // Nothing on the cover; after it the family's name and the page number, inside the margins of
    // whichever way up the page is.
    footer: (page: number, _pages: number, size: { width: number, height: number }): Node => {
      if (page === 1) return ''
      const side = size.width > size.height ? WIDE.margin : SIDE
      return {
        columns: [{ text: `${family.title}  ·  ${family.subtitle}`, style: 'caption', width: '*' }, { text: String(page), style: 'caption', alignment: 'right', color: palette.dim, width: 40 }],
        margin: size.width > size.height ? [side, 6, side, 0] : [side, 34, side, 0]
      }
    },
    // A heading is never the last thing on a page.
    pageBreakBefore: (node: { headlineLevel?: number, startPosition?: { verticalRatio?: number } }) => !!node.headlineLevel && (node.startPosition?.verticalRatio ?? 0) > 0.86,
    // No fi and fl ligatures: a reader's search for "first" would not find a word set with one.
    defaultStyle: { font: PDF_FONT, fontSize: 11.5, lineHeight: 1.24, color: palette.body, fontFeatures: { liga: false } },
    styles: {
      title: { fontSize: 46, bold: true, color: palette.ink, lineHeight: 0.96 },
      subtitle: { fontSize: 17, italics: true, color: palette.dim, lineHeight: 1.15 },
      figure: { fontSize: 25, bold: true, color: palette.ink, lineHeight: 1 },
      h1: { fontSize: 27, bold: true, color: palette.ink, lineHeight: 1.05 },
      h2: { fontSize: 18.5, bold: true, color: palette.ink, lineHeight: 1.1 },
      h3: { fontSize: 14.5, bold: true, color: palette.ink, lineHeight: 1.1 },
      storyTitle: { fontSize: 13.5, bold: true, color: palette.ink, lineHeight: 1.12 },
      eventTitle: { fontSize: 11.5, bold: true, color: palette.ink, lineHeight: 1.15 },
      body: { margin: [0, 0, 0, 7] },
      fine: { fontSize: 9.8, lineHeight: 1.2, color: palette.dim, margin: [0, 0, 0, 4] },
      note: { fontSize: 10.3, italics: true, lineHeight: 1.2, color: palette.dim },
      small: { fontSize: 9.8, lineHeight: 1.15, color: palette.dim },
      caption: { fontSize: 8.6, lineHeight: 1.15, color: palette.muted },
      label: { fontSize: 7.4, bold: true, characterSpacing: 1.3, color: palette.muted, lineHeight: 1.1 },
      tocMain: { fontSize: 13, bold: true, color: palette.ink, margin: [0, 9, 0, 1] },
      tocSub: { fontSize: 11, color: palette.body },
      tocNumber: { fontSize: 11, color: palette.dim }
    }
  }
}

/** The first section of a part starts on a new page by being a new part: its own break would leave a blank one. */
function dropFirstBreak() {
  let first = true
  return (node: Node): Node => {
    if (!first || typeof node === 'string' || !('pageBreak' in node)) {
      first = false
      return node
    }
    first = false
    const { pageBreak: _dropped, ...rest } = node
    return rest
  }
}
