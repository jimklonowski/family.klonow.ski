// A page that a search result can lead into: `/timeline?at=event-12` scrolls to the element with
// that id and rings it for a moment. The page scrolls inside its own box (the layout's <main>),
// so that box is what moves; the browser's own jump to a #fragment would move the frame instead.

/**
 * `prepare` puts the thing on the page first (the tab it is under, the filter that hides it).
 * `clear`: room to leave above it, for a page with a heading that sticks to the top.
 */
export function useArriveAt(prepare?: (id: string) => void, clear = 16) {
  const route = useRoute()
  let ringed: HTMLElement | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  async function arrive() {
    const id = route.query.at
    if (typeof id !== 'string' || !id) return
    prepare?.(id)
    await nextTick()
    const el = document.getElementById(id)
    const page = el?.closest('main')
    if (!el || !page) return
    page.scrollBy(0, el.getBoundingClientRect().top - page.getBoundingClientRect().top - clear)
    ringed?.classList.remove('arrived')
    clearTimeout(timer)
    ringed = el
    el.classList.add('arrived')
    timer = setTimeout(() => el.classList.remove('arrived'), 2600)
  }

  onMounted(arrive)
  watch(() => route.query.at, arrive)
  onBeforeUnmount(() => clearTimeout(timer))
}
