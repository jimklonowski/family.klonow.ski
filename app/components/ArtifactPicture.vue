<template>
  <div
    ref="box"
    class="relative min-h-0 touch-none overflow-hidden bg-pupil select-none"
  >
    <!-- The picture is drawn inside an svg so the fan chart's own drag, wheel and pinch
         (usePanZoom) move it. Two copies, one over the other: the small one from the grid, on
         screen at once, and the full scan over it when it has arrived. -->
    <svg
      v-if="size"
      ref="svg"
      class="panzoom block size-full"
      :class="pz.away.value ? 'cursor-grab' : 'cursor-zoom-in'"
      role="img"
      :aria-label="artifact.title"
      @click="onClick"
    >
      <image
        v-if="small"
        :href="small"
        :width="size.w"
        :height="size.h"
      />
      <image
        v-if="fullShown"
        :href="fullShown"
        :width="size.w"
        :height="size.h"
      />
    </svg>

    <!-- What is being fetched, or what a zoom will fetch: a full scan can be several megabytes. -->
    <p
      v-if="note"
      class="pointer-events-none absolute bottom-2.5 left-3 border border-line bg-bg/85 px-2 py-1 text-label text-muted"
      role="status"
    >
      {{ note }}
    </p>

    <div class="absolute top-3 right-3 flex flex-col gap-1.5">
      <UButton
        icon="i-lucide-plus"
        color="neutral"
        variant="outline"
        aria-label="Zoom in"
        @click="pz.zoom(0.6)"
      />
      <UButton
        icon="i-lucide-minus"
        color="neutral"
        variant="outline"
        aria-label="Zoom out"
        @click="pz.zoom(1.6)"
      />
      <UButton
        icon="i-lucide-maximize"
        color="neutral"
        variant="outline"
        aria-label="Fit to window"
        @click="pz.reset()"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
// One document's picture, to look at closely: pinch, wheel or the buttons to zoom, drag to move
// around it, a click or tap to go in and back out. While it fits its box a sideways swipe steps
// to the next document.
//
// What is fetched: the small copy first (the grid already has it, so it is on screen at once).
// The full scan follows straight away on a wide screen, where the small copy would be blurred;
// on a phone, where the small copy is as sharp as the screen, only when the reader zooms in. A
// full scan can be several megabytes, and a relative paging through on a phone's data plan
// should not pay for each one.
const props = defineProps<{ artifact: Artifact }>()
const emit = defineEmits<{ step: [by: 1 | -1] }>()

const box = useTemplateRef<HTMLElement>('box')
const svg = useTemplateRef<SVGSVGElement>('svg')
const wide = useMediaQuery('(min-width: 768px)')

const full = artifactSrc(props.artifact)
const small = props.artifact.thumb ? artifactThumb(props.artifact) : ''

/** The picture's size in its own pixels: the units the svg is drawn in. */
const size = shallowRef<{ w: number, h: number } | null>(null)
const fullShown = ref('')
const fetching = ref(false)
const failed = ref(false)
const loaders: HTMLImageElement[] = []

function load(src: string): Promise<HTMLImageElement> {
  const img = new Image()
  loaders.push(img)
  img.src = src
  return img.decode().then(() => img)
}

const pz = usePanZoom(svg, {
  home: () => ({ x: 0, y: 0, w: size.value?.w ?? 100, h: size.value?.h ?? 100 }),
  maxZoom: 4,
  // As far in as two screen pixels to one of the scan's.
  finest: 0.5,
  homeStill: true
})

/** The full scan's size when the data has it, turned to stand the way the picture does. */
function sizeFrom(seen: HTMLImageElement): { w: number, h: number } {
  const { width, height } = props.artifact.source ?? {}
  if (!width || !height) return { w: seen.naturalWidth, h: seen.naturalHeight }
  const upright = (seen.naturalWidth >= seen.naturalHeight) === (width >= height)
  return upright ? { w: width, h: height } : { w: height, h: width }
}

async function fetchFull() {
  if (fullShown.value || fetching.value) return
  fetching.value = true
  failed.value = false
  try {
    const img = await load(full)
    size.value ??= sizeFrom(img)
    fullShown.value = full
  }
  catch {
    failed.value = true
  }
  fetching.value = false
}

onMounted(async () => {
  if (small) {
    try {
      size.value = sizeFrom(await load(small))
    }
    catch {
      // No small copy after all: the full scan is the only picture.
    }
  }
  if (wide.value || !size.value) fetchFull()
})
// The reader has gone in: now the small copy is not enough.
watch(() => pz.away.value, away => away && fetchFull())
onBeforeUnmount(() => loaders.forEach(img => (img.src = '')))

const megabytes = computed(() => {
  const bytes = props.artifact.source?.bytes
  return bytes ? ` · ${bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`}` : ''
})
const note = computed(() => {
  if (failed.value) return 'The full picture did not load'
  if (fetching.value) return `Loading the full picture${megabytes.value}`
  if (!fullShown.value && size.value) return `Zoom in for the full picture${megabytes.value}`
  return ''
})

/** A click or tap goes in where it landed, and back out to the whole picture. */
function onClick(e: MouseEvent) {
  if (pz.away.value) pz.reset()
  else pz.zoom(0.35, e)
}

// A sideways swipe over the whole picture steps to the next or the last document. Once the
// reader has gone in, a finger moves the picture instead.
const swipe = useSwipe(box, {
  threshold: 50,
  onSwipeEnd(_event, direction) {
    if (pz.away.value || Math.abs(swipe.lengthX.value) < Math.abs(swipe.lengthY.value) * 1.5) return
    if (direction === 'left') emit('step', 1)
    else if (direction === 'right') emit('step', -1)
  }
})
</script>
