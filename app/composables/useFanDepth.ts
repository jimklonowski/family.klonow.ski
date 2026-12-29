// How many generations the fan draws. On a phone the whole of it, ten rings in the width of a
// hand, has names three pixels tall: there it starts with the first four generations, large
// enough to read and to tap, and the lines that go on are followed from their "+n" caps, or all
// drawn at once if the reader asks. Shared, so "is this person on the chart" (useFamilyUi) and
// the chart agree.

/** One listener for the window's width, however many components ask. */
const usePhone = createSharedComposable(() => useMediaQuery('(max-width: 639px)'))

export function useFanDepth() {
  const phone = usePhone()
  /** The reader asked for every generation on a small screen. Kept while the site is open. */
  const all = useState('fan-all', () => false)
  const depth = computed(() => (phone.value && !all.value ? FAN_PHONE_DEPTH : FAN_DEPTH))
  return { phone, all, depth }
}
