// On a phone the header is three rows, near a fifth of the screen. While the reader scrolls down
// a page it is tucked away, and it comes back as soon as they scroll up a little, reach the top
// or move to another page. Wide screens keep it: there it is one row.
//
// `page` is the box that scrolls (the layout's <main>). A page that fills its box and does not
// scroll (the tree, the map) never tucks the header.

/** How far down, then how far back up, before the header moves: a thumb's wobble is neither. */
const DOWN = 64
const UP = 24
/** Near the top the header always shows. */
const TOP = 48
/**
 * Tucking the header makes the page's box taller, which can itself move the scroll position (at
 * the foot of a page). For this long after a change, scrolling is watched but not acted on.
 */
const SETTLE = 350

export function useTuckedHeader(page: Readonly<Ref<HTMLElement | null>>) {
  const phone = useMediaQuery('(max-width: 767px)')
  const route = useRoute()
  const tucked = ref(false)

  let last = 0
  /** Where the scrolling last turned round: distances are measured from here. */
  let turn = 0
  let heading = 0
  let quietUntil = 0

  function set(value: boolean, top: number) {
    if (tucked.value === value) return
    tucked.value = value
    turn = top
    quietUntil = performance.now() + SETTLE
  }

  useEventListener(page, 'scroll', () => {
    const top = page.value?.scrollTop ?? 0
    const way = Math.sign(top - last)
    if (way && way !== heading) {
      heading = way
      turn = last
    }
    last = top
    if (!phone.value || top < TOP) set(false, top)
    else if (performance.now() < quietUntil) turn = top
    else if (!tucked.value && top - turn > DOWN) set(true, top)
    else if (tucked.value && turn - top > UP) set(false, top)
  }, { passive: true })

  /** Bring it back: the keyboard reached something in it, or the page changed. */
  function show() {
    set(false, page.value?.scrollTop ?? 0)
  }
  watch(() => route.path, show)
  watch(phone, show)

  return { tucked: readonly(tucked), show }
}
