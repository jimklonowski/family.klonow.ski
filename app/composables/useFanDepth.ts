// How many generations the fan draws: all of them, on every screen. On a phone the whole fan has
// small names, so the reader can ask for the first four generations only, large enough to read
// and to tap, with the lines that go on followed from their "+n" caps. Shared, so "is this person
// on the chart" (useFamilyUi) and the chart agree.

/** One listener for the window's width, however many components ask. */
const usePhone = createSharedComposable(() => useMediaQuery('(max-width: 639px)'))

export function useFanDepth() {
  const phone = usePhone()
  /** The reader asked for the first generations only, on a small screen. Kept while the site is open. */
  const few = useState('fan-few', () => false)
  const depth = computed(() => (phone.value && few.value ? FAN_PHONE_DEPTH : FAN_DEPTH))
  return { phone, few, depth }
}
