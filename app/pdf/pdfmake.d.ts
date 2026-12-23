// The PDF library's browser build has no types of its own. This is the little of it that
// app/pdf/make.ts uses.
declare module 'pdfmake/build/pdfmake.min.js' {
  interface PdfFontFiles { normal: string, bold: string, italics: string, bolditalics: string }
  interface PdfMake {
    createPdf: (definition: object) => { getBlob: () => Promise<Blob> }
    setFonts: (fonts: Record<string, PdfFontFiles>) => void
    setUrlAccessPolicy: (allow: (url: string) => boolean) => void
  }
  const pdfMake: PdfMake
  export default pdfMake
}
