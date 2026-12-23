// How far this device's PDF reaches. The PDF is made here, from the data as it is that day, so
// the device notes the newest update the file holds (`stamp`, called by usePdf) and can say later
// what has changed since. Kept on the device only: nothing about who downloaded what leaves it.

const STORE = 'family:pdf-made'

export function usePdfMark() {
  const { data: family } = useFamily()
  // Kept as text and read back through `readMark`, which refuses anything that is not a mark.
  const stored = useLocalStorage(STORE, '', { writeDefaults: false })

  /** The last PDF made on this device, if there was one. */
  const mark = computed(() => readMark(stored.value))
  /** The changes that PDF does not have, newest first; those the PDFs do not show left out. */
  const missing = computed(() => updatesSince(family.value?.updates, mark.value).filter(u => u.book))

  /** A PDF has just been made from the data as it is now. */
  function stamp() {
    stored.value = JSON.stringify(markFor(family.value?.updates, new Date()))
  }

  return { mark, missing, stamp }
}
