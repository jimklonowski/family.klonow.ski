// The family history as a file to keep: makes the PDF in the browser (app/pdf) and hands it to
// the reader. One at a time for the whole site, so the header's button and the Summary page's
// show the same progress and the same finished file.
import type { Edition } from '../pdf/book.ts'

export interface PdfFile {
  edition: Edition
  name: string
  /** An object URL for the file, good until the next one is made. */
  url: string
  file: File
}

const EDITIONS: Record<Edition, string> = { summary: 'summary', book: 'the whole book' }

export function usePdf() {
  const { data: family } = useFamily()
  const { current } = useSibling()
  const { stamp } = usePdfMark()

  /** The edition being made, or ''. */
  const making = useState<Edition | ''>('pdf-making', () => '')
  const progress = useState<string>('pdf-progress', () => '')
  const problem = useState<string>('pdf-problem', () => '')
  /** The last file made. Not for the server's payload: it only ever exists in the browser. */
  const made = useState<PdfFile | null>('pdf-made', () => shallowRef(null))

  /** Offer the finished file to the browser's downloads. */
  function save(pdf: PdfFile) {
    const link = document.createElement('a')
    link.href = pdf.url
    link.download = pdf.name
    document.body.append(link)
    link.click()
    link.remove()
  }

  /** Whether this device can pass the file to its share sheet (a phone's way to save or send it). */
  function canShare(pdf: PdfFile): boolean {
    return typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [pdf.file] })
  }

  async function share(pdf: PdfFile) {
    try {
      await navigator.share({ files: [pdf.file], title: pdf.name })
    }
    catch {
      // The reader closed the sheet: nothing to report.
    }
  }

  async function make(edition: Edition) {
    if (!import.meta.client || making.value || !family.value) return
    making.value = edition
    problem.value = ''
    progress.value = 'Getting ready…'
    try {
      const { makePdf } = await import('../pdf/make.ts')
      const blob = await makePdf(family.value, edition, message => (progress.value = message))
      // "The Klonowski family, summary (Lauren).pdf": a name a relative can find again.
      const whose = family.value.siblings?.length ? ` (${current.value?.given})` : ''
      const name = `${family.value.title}, ${EDITIONS[edition]}${whose}.pdf`.replace(/[\\/:*?"<>|]/g, ' ')
      if (made.value) URL.revokeObjectURL(made.value.url)
      const file = new File([blob], name, { type: 'application/pdf' })
      made.value = { edition, name, url: URL.createObjectURL(file), file }
      save(made.value)
      // This device's copy now holds everything up to today (the Updates page counts from here).
      stamp()
    }
    catch (error) {
      console.error(error)
      problem.value = 'The PDF could not be made. Check the connection and try again.'
    }
    finally {
      making.value = ''
      progress.value = ''
    }
  }

  return { making, progress, problem, made, make, save, share, canShare }
}
