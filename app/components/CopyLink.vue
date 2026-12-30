<template>
  <!-- Beside a Close button: the same size and face, an icon only. -->
  <UButton
    v-if="bare"
    v-bind="$attrs"
    :icon="copied ? 'i-lucide-check' : 'i-lucide-link'"
    color="neutral"
    variant="ghost"
    :class="copied && 'text-accent'"
    :aria-label="label"
    :title="hint"
    @click="copy(href())"
  />
  <button
    v-else
    v-bind="$attrs"
    type="button"
    class="tui-btn"
    :aria-label="label"
    :title="hint"
    @click="copy(href())"
  >
    <UIcon
      :name="copied ? 'i-lucide-check' : 'i-lucide-link'"
      class="size-3.5 shrink-0"
    />
    {{ copied ? 'Copied' : 'Copy link' }}
  </button>
  <!-- Said aloud to a screen reader, which does not see the icon change. -->
  <span
    class="sr-only"
    role="status"
  >{{ copied ? 'Link copied' : '' }}</span>
</template>

<script setup lang="ts">
// A link to one thing (a person, a document, a place), copied with one tap to paste into a
// message. Whoever opens it is asked for the PIN first, like any page, and then lands on it.
const props = defineProps<{
  /** The path and query on this site: `addressLink()` makes it. */
  to: string
  /** What it leads to, in the button's own words: "this document". */
  what: string
  /** An icon with no words, for a place with no room for them. */
  bare?: boolean
}>()

// Fallthrough attributes (a class that places it) are the button's, not the status line's.
defineOptions({ inheritAttrs: false })

const { copy, copied } = useClipboard({ copiedDuring: 1500, legacy: true })

const label = computed(() => (copied.value ? 'Link copied' : `Copy a link to ${props.what}`))
const hint = computed(() => `Copy a link to ${props.what}, to send to someone in the family`)
const href = () => new URL(props.to, window.location.origin).href
</script>
