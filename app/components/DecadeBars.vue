<template>
  <nav aria-label="Events by decade">
    <div class="flex h-14 gap-px border-b border-line">
      <template
        v-for="b in bars"
        :key="b.decade"
      >
        <button
          v-if="b.count"
          type="button"
          class="group flex h-full min-w-0 flex-1 cursor-pointer items-end"
          :title="`${b.decade}s: ${events(b.count)}`"
          :aria-label="`${b.decade}s: ${events(b.count)}`"
          @click="emit('pick', b.decade)"
        >
          <span
            class="kin-bg block w-full transition-colors group-hover:bg-accent group-focus-visible:bg-accent"
            :style="{ height: `${Math.max(6, b.count / most * 100)}%` }"
          />
        </button>
        <span
          v-else
          class="flex-1"
        />
      </template>
    </div>
    <div
      class="flex gap-px pt-1 text-label text-muted tabular-nums"
      aria-hidden="true"
    >
      <span
        v-for="b in bars"
        :key="b.decade"
        class="flex h-4 w-0 flex-1 justify-center whitespace-nowrap"
      >{{ b.decade % 50 ? '' : b.decade }}</span>
    </div>
  </nav>
</template>

<script setup lang="ts">
// How many events each decade holds, as a strip of bars: where the records are thick and where
// they thin out, and a way to jump to a decade.
const props = defineProps<{ bars: { decade: number, count: number }[] }>()
const emit = defineEmits<{ pick: [decade: number] }>()

const most = computed(() => Math.max(1, ...props.bars.map(b => b.count)))
const events = (n: number) => `${n} ${n === 1 ? 'event' : 'events'}`
</script>
