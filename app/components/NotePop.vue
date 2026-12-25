<template>
  <!-- Words in the prose with a card behind them: a definition, a place, an amount in today's
       money, a person at a glance. With a mouse the card opens when the pointer rests on the
       words and shuts when it leaves; a click keeps it open. On a touch screen a tap opens it and
       a tap elsewhere shuts it. A card can hold words with cards of their own.

       The words are the popover's anchor, not its trigger: opening and shutting are decided here,
       so that resting, clicking and tapping can each mean something. -->
  <UPopover
    :open="open"
    :content="content"
    :ui="{ content: 'z-50 w-[min(23rem,calc(100vw-1.25rem))] max-h-[min(34rem,var(--reka-popover-content-available-height))] overflow-y-auto p-0 shadow-(--panel-shadow)' }"
    @update:open="(value: boolean) => { if (!value) hide() }"
  >
    <template #anchor>
      <a
        ref="anchor"
        v-bind="$attrs"
        role="button"
        tabindex="0"
        :class="{ nlink: !peek }"
        :aria-expanded="peek ? undefined : open"
        :aria-haspopup="peek ? undefined : 'dialog'"
        data-note-pop
        @pointerenter="enter"
        @pointermove="move"
        @pointerleave="leave"
        @click="click"
        @keydown="key"
      ><slot /></a>
    </template>
    <template #content>
      <div
        class="px-3.5 pt-2.5 pb-3.5 text-left whitespace-normal normal-case tracking-normal"
        data-note-card
        @pointerenter="enter"
        @pointerleave="leave"
      >
        <header
          v-if="label || pinned"
          class="mb-1 flex min-h-5 items-center justify-between gap-3"
        >
          <span class="tui-label">{{ label }}</span>
          <button
            v-if="pinned"
            type="button"
            class="tap -mr-1 grid size-5 place-items-center text-muted transition-colors hover:text-accent"
            aria-label="Close"
            @click="hide()"
          >
            <UIcon
              name="i-lucide-x"
              class="size-3.5"
            />
          </button>
        </header>
        <slot
          name="card"
          :close="hide"
        />
      </div>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  /** What sort of card it is, over its first line: "Word", "Place", "Money". */
  label?: string
  /**
   * A glance and no more: the card opens under a resting mouse pointer only, and a click or a
   * tap on the words is the caller's to handle (a person's name opens their panel).
   */
  peek?: boolean
}>()

// Long enough that a pointer crossing a paragraph opens nothing; short enough to feel answered.
const OPEN_MS = 320
// Long enough to move the pointer from the words onto the card.
const CLOSE_MS = 260

const anchor = useTemplateRef<HTMLElement>('anchor')
const open = ref(false)
/** Opened by a click, a tap or a key: it stays until it is shut. */
const pinned = ref(false)
/** The pointer is over the words or the card. */
let inside = false
/** Cards open inside this one. */
let held = 0
/** Opened from the keyboard: the card takes the focus, and gives it back. */
let byKey = false
/** The words slid under a still pointer (a scroll, a reflow): where it was, until it moves. */
let slidUnder: [number, number] | null = null
let timer: ReturnType<typeof setTimeout> | undefined

const parent = inject(NOTE_POP, null)
const openNotes = useOpenNotes()

function wait(ms: number, then: () => void) {
  clearTimeout(timer)
  timer = setTimeout(then, ms)
}

function show(pin: boolean) {
  clearTimeout(timer)
  if (pin) pinned.value = true
  open.value = true
}

function hide() {
  clearTimeout(timer)
  open.value = false
  pinned.value = false
}

/** Shut once the pointer has left and stayed away, unless the card was pinned or holds another. */
function settle() {
  if (pinned.value) return
  wait(CLOSE_MS, () => {
    if (!inside && !held) hide()
  })
}

// A finger has no resting state: only a mouse opens a card by pointing.
function enter(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  inside = true
  if (open.value) clearTimeout(timer)
  // The page moved, not the pointer: wait for the reader to move it.
  else if (!pointerMoved(e)) slidUnder = [e.clientX, e.clientY]
  else wait(OPEN_MS, () => show(false))
}

function move(e: PointerEvent) {
  if (!slidUnder || e.pointerType !== 'mouse' || (e.clientX === slidUnder[0] && e.clientY === slidUnder[1])) return
  slidUnder = null
  if (!open.value) wait(OPEN_MS, () => show(false))
}

function leave(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  inside = false
  slidUnder = null
  settle()
}

function click(e: MouseEvent) {
  if (props.peek) return hide()
  e.preventDefault()
  if (open.value && pinned.value) hide()
  else show(true)
}

function key(e: KeyboardEvent) {
  if (props.peek || (e.key !== 'Enter' && e.key !== ' ')) return
  e.preventDefault()
  if (open.value && pinned.value) return hide()
  byKey = true
  show(true)
}

provide(NOTE_POP, {
  depth: (parent?.depth ?? 0) + 1,
  hold(change) {
    held = Math.max(0, held + change)
    if (!held && !inside) settle()
  }
})

watch(open, (now) => {
  parent?.hold(now ? 1 : -1)
  openNotes.value = Math.max(0, openNotes.value + (now ? 1 : -1))
})

// Going somewhere shuts the card: a name in it opened the person, a button took the reader on.
const ui = useFamilyUi()
const route = useRoute()
watch([ui.personId, ui.artifactIndex, () => route.fullPath], () => hide())

onBeforeUnmount(() => {
  clearTimeout(timer)
  if (!open.value) return
  parent?.hold(-1)
  openNotes.value = Math.max(0, openNotes.value - 1)
})

const content = {
  side: 'bottom',
  align: 'start',
  sideOffset: 6,
  collisionPadding: 10,
  // A press on the words is theirs to answer (click, above), not a press outside the card.
  onInteractOutside: (e: Event) => {
    if (anchor.value?.contains(e.target as Node)) e.preventDefault()
  },
  // A card that opened under the pointer leaves the focus where it was.
  onOpenAutoFocus: (e: Event) => {
    if (!byKey) e.preventDefault()
  },
  onCloseAutoFocus: (e: Event) => {
    e.preventDefault()
    if (byKey) anchor.value?.focus()
    byKey = false
  }
} as const
</script>
