// The PDF's colors. A PDF cannot read the page's CSS, so whoever makes one resolves the theme's
// paper tokens to plain `#rrggbb` first (app/pdf/make.ts does, in the browser) and hands them in.
// The page itself is white: a printed copy is ink on the reader's own paper.

export type KinKey = LineId | 'plum' | 'grey' | 'root'

export interface Palette {
  /** Names and headings. */
  ink: string
  /** Running text. */
  body: string
  /** Secondary text: dates, captions. */
  dim: string
  /** The faintest text that still carries words. */
  muted: string
  /** Hairlines. */
  line: string
  accent: string
  /** The four family lines, the two extra DNA groups, and `root` for no line at all. */
  kin: Record<KinKey, string>
}

export const PAGE = '#ffffff'

const channels = (hex: string): [number, number, number] => [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]

/** `share` percent of `color` over the page: a tint. */
export function tint(color: string, share: number, over: string = PAGE): string {
  const a = channels(color)
  const b = channels(over)
  return `#${a.map((v, i) => Math.round(v * share / 100 + b[i]! * (1 - share / 100)).toString(16).padStart(2, '0')).join('')}`
}

/** The color of a person's (or a document's) family line. */
export function kinColor(palette: Palette, line: string | null | undefined): string {
  return palette.kin[(line || 'root') as KinKey] ?? palette.kin.root
}
