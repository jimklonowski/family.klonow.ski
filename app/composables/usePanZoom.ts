// Drag, wheel and pinch for an svg, by moving its viewBox. The fan chart and the map both use it.
// The viewBox is written straight to the element (not through a reactive binding): it changes on
// every pointer move. What a caller may need to know about it (`scale`, `seen`) is published once
// a frame.

export interface ViewBox {
  x: number
  y: number
  w: number
  h: number
}

interface PanZoomOptions {
  /** The box that shows everything: what "fit" goes back to. Read each time, so it can change. */
  home: () => ViewBox
  /** How far in the reader can go, as a multiple of the home view. */
  maxZoom?: number
  /**
   * The reader can also go in until a screen pixel is this many of the picture's units, whatever
   * `maxZoom` says: for detail a small screen would otherwise never reach.
   */
  finest?: number
  /**
   * While the picture is at its home view, one finger (or the mouse) does not drag it: there is
   * nothing outside the box to bring in, and the caller may read the movement as a swipe.
   */
  homeStill?: boolean
}

/** `box` grown on one axis so it has the element's proportions (and so stays centred in it). */
function fitTo(box: ViewBox, el: Element): ViewBox {
  const r = el.getBoundingClientRect()
  const aspect = (r.width || 1) / (r.height || 1)
  let { x, y, w, h } = box
  if (w / h < aspect) {
    const nw = h * aspect
    x -= (nw - w) / 2
    w = nw
  }
  else {
    const nh = w / aspect
    y -= (nh - h) / 2
    h = nh
  }
  return { x, y, w, h }
}

export function usePanZoom(svg: Readonly<Ref<SVGSVGElement | null>>, options: PanZoomOptions) {
  let view: ViewBox = { x: 0, y: 0, w: 100, h: 100 }
  let home = view
  // While the reader has not moved or zoomed it, the picture keeps fitting its box (a panel
  // opens beside it, the window is resized, a phone is turned).
  let atHome = true
  let moved = false
  let last: [number, number] = [0, 0]
  let pinch = 0
  let frame = 0
  const pointers = new Map<number, [number, number]>()

  /** User units per screen pixel: what a mark must be scaled by to keep a constant size on screen. */
  const scale = ref(1)
  /** What is on screen: the picture's point at the middle of the element, and the element's size in pixels. */
  const seen = shallowRef({ cx: 0, cy: 0, width: 0, height: 0 })

  /** Whether the reader has moved or zoomed the picture away from its home view. */
  const away = ref(false)

  function publish() {
    scale.value = measure()
    away.value = !atHome
    const r = svg.value?.getBoundingClientRect()
    seen.value = { cx: view.x + view.w / 2, cy: view.y + view.h / 2, width: r?.width ?? 0, height: r?.height ?? 0 }
  }

  function measure(): number {
    const r = svg.value?.getBoundingClientRect()
    return r ? Math.max(view.w / (r.width || 1), view.h / (r.height || 1)) : 1
  }

  function apply() {
    const el = svg.value
    if (!el) return
    el.setAttribute('viewBox', [view.x, view.y, view.w, view.h].map(n => +n.toFixed(3)).join(' '))
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0
        publish()
      })
    }
  }

  /** The point in the picture under a point on the screen. */
  function at(clientX: number, clientY: number): [number, number] {
    const r = svg.value!.getBoundingClientRect()
    const s = measure()
    return [view.x + view.w / 2 + (clientX - r.left - r.width / 2) * s, view.y + view.h / 2 + (clientY - r.top - r.height / 2) * s]
  }

  function zoomAt(wx: number, wy: number, factor: number) {
    let closest = home.w / (options.maxZoom ?? 10)
    if (options.finest) closest = Math.min(closest, options.finest * (svg.value?.getBoundingClientRect().width || Infinity))
    const width = Math.min(home.w * 1.5, Math.max(closest, view.w * factor))
    const f = width / view.w
    view = { x: wx - (wx - view.x) * f, y: wy - (wy - view.y) * f, w: width, h: view.h * f }
    atHome = false
    apply()
  }

  function reset() {
    if (!svg.value) return
    home = fitTo(options.home(), svg.value)
    view = { ...home }
    atHome = true
    apply()
  }

  /** Zoom about the centre, or about a point on the screen: under 1 goes in, over 1 goes out. */
  function zoom(factor: number, about?: { clientX: number, clientY: number }) {
    if (about && svg.value) zoomAt(...at(about.clientX, about.clientY), factor)
    else zoomAt(view.x + view.w / 2, view.y + view.h / 2, factor)
  }

  /** Show this box. */
  function to(box: ViewBox) {
    if (!svg.value) return
    view = fitTo(box, svg.value)
    atHome = false
    apply()
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault()
    const [wx, wy] = at(e.clientX, e.clientY)
    zoomAt(wx, wy, Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004))
  }

  function onDown(e: PointerEvent) {
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    moved = false
    last = [e.clientX, e.clientY]
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()] as [[number, number], [number, number]]
      pinch = Math.hypot(a[0] - b[0], a[1] - b[1])
    }
  }

  function onMove(e: PointerEvent) {
    const el = svg.value
    if (!el || !pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    if (pointers.size === 1) {
      if (options.homeStill && atHome) return
      const dx = e.clientX - last[0]
      const dy = e.clientY - last[1]
      // A click with a slightly unsteady hand is still a click.
      if (!moved && Math.hypot(dx, dy) < 5) return
      if (!moved) {
        moved = true
        try {
          el.setPointerCapture(e.pointerId)
        }
        catch {
          // The pointer is already gone: nothing to capture.
        }
        el.classList.add('dragging')
      }
      const s = measure()
      view = { ...view, x: view.x - dx * s, y: view.y - dy * s }
      last = [e.clientX, e.clientY]
      atHome = false
      apply()
    }
    else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()] as [[number, number], [number, number]]
      const distance = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (pinch && distance) {
        const [wx, wy] = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        zoomAt(wx, wy, pinch / distance)
      }
      pinch = distance
      moved = true
    }
  }

  function onUp(e: PointerEvent) {
    pointers.delete(e.pointerId)
    svg.value?.classList.remove('dragging')
    const rest = [...pointers.values()][0]
    if (rest) last = rest
    // The click that ends a drag arrives after this: let onClick see `moved` first.
    if (moved) setTimeout(() => (moved = false), 0)
  }

  /** In the capture phase: the end of a drag must not open whatever was under the pointer. */
  function onClick(e: MouseEvent) {
    if (moved) {
      e.stopPropagation()
      e.preventDefault()
    }
  }

  useEventListener(svg, 'wheel', onWheel, { passive: false })
  useEventListener(svg, 'pointerdown', onDown)
  useEventListener(svg, 'pointermove', onMove)
  useEventListener(svg, 'pointerup', onUp)
  useEventListener(svg, 'pointercancel', onUp)
  useEventListener(svg, 'click', onClick, { capture: true })
  useResizeObserver(svg, () => {
    if (atHome && svg.value?.getBoundingClientRect().width) reset()
    else publish()
  })
  onMounted(reset)
  onBeforeUnmount(() => cancelAnimationFrame(frame))

  return { scale: readonly(scale), seen: readonly(seen), away: readonly(away), reset, zoom, to }
}
