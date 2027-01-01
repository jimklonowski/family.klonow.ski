<template>
  <div class="grid gap-x-8 gap-y-7 lg:grid-cols-2">
    <section
      v-for="l in lines"
      :key="l.name"
      class="kin-border border-l-3 pl-3.5"
      :class="kinClass(l.line)"
    >
      <h2 class="font-serif text-head leading-snug font-semibold text-hi">
        {{ l.name }}
      </h2>
      <dl class="mt-2 space-y-2.5">
        <div
          v-for="[label, text] in [['Furthest back today', l.back], ['The record that opens it', l.record], ['How far it could go', l.reach]]"
          :key="label"
        >
          <dt class="tui-label">
            {{ label }}
          </dt>
          <dd class="read read-sm mt-0.5">
            {{ text }}
          </dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<script setup lang="ts">
// The Tasks page's "The lines": where each branch stands, how far back it goes today and the one
// record that would take it further.
defineProps<{ lines: ResearchLine[] }>()
</script>
