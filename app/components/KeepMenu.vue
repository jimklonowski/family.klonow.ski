<template>
  <UPopover
    :content="{ side: 'bottom', align: 'end', sideOffset: 8, collisionPadding: 12 }"
    :ui="{ content: 'p-0' }"
  >
    <!-- The same 40px square as the text-size button beside it (SuiteSizePicker). -->
    <button
      type="button"
      class="flex size-10 shrink-0 cursor-pointer items-center justify-center border border-line-input text-muted transition-colors touch-manipulation hover:border-line-accent hover:text-accent"
      aria-label="Download as PDF, and whose tree this is"
      title="Download as PDF"
    >
      <UIcon
        name="i-lucide-download"
        class="size-4"
      />
    </button>

    <template #content>
      <div class="w-80 max-w-[calc(100vw-1.5rem)] px-3.5 py-3">
        <template v-if="siblings.length > 1">
          <TuiHeader
            label="Read as"
            fill
          />
          <SiblingToggle
            bare
            class="mt-2.5 mb-4"
          />
        </template>
        <TuiHeader
          label="Keep a copy"
          fill
        />
        <PdfDownload
          class="mt-2.5"
          hint="A PDF to save, print or send. It is made on this device."
        />
      </div>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
// The header's download button, on every page: whose tree this is, and the family history as a
// PDF with that name on it.
const { siblings } = useSibling()
</script>
