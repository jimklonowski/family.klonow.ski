// Makes the PDF in the reader's own browser: the family's data is already here, so nothing about
// it goes to a server to be printed. This module is only ever loaded on a click (usePdf): it
// brings the PDF library and the serif with it, and neither is part of the pages' own code.
import regular from '@expo-google-fonts/crimson-pro/400Regular/CrimsonPro_400Regular.ttf?url'
import italic from '@expo-google-fonts/crimson-pro/400Regular_Italic/CrimsonPro_400Regular_Italic.ttf?url'
import semibold from '@expo-google-fonts/crimson-pro/600SemiBold/CrimsonPro_600SemiBold.ttf?url'
import semiboldItalic from '@expo-google-fonts/crimson-pro/600SemiBold_Italic/CrimsonPro_600SemiBold_Italic.ttf?url'
import { artifactThumb } from '../utils/artifacts.ts'
import { type BookImage, type Edition, bookDefinition } from './book.ts'
import { PDF_FONT } from './figures.ts'
import type { KinKey, Palette } from './palette.ts'

/**
 * The theme's paper colors as plain `#rrggbb`, whatever mode the reader is in: a PDF is paper.
 * Read from the tokens themselves, on an element that wears the paper mode, and resolved by a
 * canvas, so any way of writing a color in the theme comes out right.
 */
function paperPalette(): Palette {
  const probe = document.createElement('div')
  probe.hidden = true
  probe.dataset.mode = 'paper'
  probe.dataset.accent = document.documentElement.dataset.accent ?? ''
  document.body.append(probe)
  const tokens = getComputedStyle(probe)
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  const hex = (token: string) => {
    ctx.fillStyle = '#000000'
    ctx.fillStyle = tokens.getPropertyValue(token).trim()
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return `#${[r, g, b].map(v => (v ?? 0).toString(16).padStart(2, '0')).join('')}`
  }
  const kin = (key: string) => hex(`--color-kin-${key}`)
  const palette: Palette = {
    ink: hex('--color-hi'),
    body: hex('--color-body'),
    dim: hex('--color-dim'),
    muted: hex('--color-muted'),
    line: hex('--color-line'),
    accent: hex('--color-accent'),
    kin: {
      ...Object.fromEntries(['klonowski', 'ott', 'anderson', 'perkio', 'plum', 'grey'].map(k => [k, kin(k)])) as Record<Exclude<KinKey, 'root'>, string>,
      root: hex('--color-muted')
    }
  }
  probe.remove()
  return palette
}

/** A fetched picture as a data URL, if it is a kind a PDF can hold (JPEG or PNG). */
async function picture(url: string): Promise<BookImage | null> {
  try {
    const response = await fetch(url)
    if (!response.ok) return null
    const blob = await response.blob()
    if (!/^image\/(jpeg|png)$/.test(blob.type)) return null
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
    return { data, w: 0, h: 0 }
  }
  catch {
    // One picture that will not load is left out; the document is still listed.
    return null
  }
}

/** The documents' small copies, a few at a time. */
async function pictures(family: Family, step: (done: number, of: number) => void): Promise<Map<number, BookImage>> {
  const out = new Map<number, BookImage>()
  const queue = [...family.artifacts]
  let done = 0
  step(0, queue.length)
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let a = queue.shift(); a; a = queue.shift()) {
      const image = await picture(artifactThumb(a))
      if (image) out.set(a.i, image)
      step(++done, family.artifacts.length)
    }
  }))
  return out
}

export interface PdfProgress {
  /** What is happening now, in words for the reader. */
  (message: string): void
}

/** The family's history as a PDF file. `family` is the data as the reader sees it. */
export async function makePdf(family: Family, edition: Edition, progress: PdfProgress = () => {}): Promise<Blob> {
  progress('Getting ready…')
  const { default: pdfMake } = await import('pdfmake/build/pdfmake.min.js')

  // The library may fetch its fonts from this site's own code and nothing else.
  const own = (path: string) => new URL(path, location.origin).href
  pdfMake.setUrlAccessPolicy((url: string) => new URL(url).origin === location.origin)
  pdfMake.setFonts({ [PDF_FONT]: { normal: own(regular), italics: own(italic), bold: own(semibold), bolditalics: own(semiboldItalic) } })

  const images = edition === 'book'
    ? await pictures(family, (done, of) => progress(`Collecting the documents: ${done} of ${of}…`))
    : undefined

  progress('Setting the pages…')
  // Let the message be drawn before the layout takes the thread.
  await new Promise(resolve => setTimeout(resolve, 30))
  return pdfMake.createPdf(bookDefinition({ family, edition, palette: paperPalette(), images })).getBlob()
}
