<template>
  <section
    class="border-t border-line pt-4"
    aria-label="Where this document came from"
  >
    <template v-if="s">
      <template v-if="s.trust">
        <h3 class="tui-label">
          How far to trust it
        </h3>
        <p class="mt-1.5 flex items-center gap-2 text-small text-hi">
          <span
            class="flex gap-0.5"
            aria-hidden="true"
          >
            <span
              v-for="n in 3"
              :key="n"
              class="size-2.5 border"
              :class="n <= s.trust.level ? 'border-accent bg-accent' : 'border-line-field'"
            />
          </span>
          {{ s.trust.label }}
        </p>
        <p class="read read-sm mt-1">
          {{ s.trust.text }}
        </p>
      </template>
      <div
        v-if="s.doubt"
        class="mt-2.5 border-l-3 border-warn bg-bg px-3 py-2"
      >
        <p class="text-small text-hi">
          {{ s.doubt.label }}
        </p>
        <p class="read read-sm mt-0.5">
          {{ s.doubt.text }}
        </p>
      </div>

      <template v-if="s.better">
        <h3 class="tui-label mt-4">
          A better picture
        </h3>
        <p class="mt-1.5 text-small text-hi">
          {{ s.better.label }}
        </p>
        <p class="read read-sm mt-0.5">
          {{ s.better.text }}
        </p>
        <button
          v-if="here"
          type="button"
          class="tui-btn mt-2"
          @click="ui.artifactIndex.value = here.i"
        >
          Open it
        </button>
        <p
          v-if="s.better.save"
          class="mt-2 text-meta text-muted"
        >
          Save it as <CopyCode :text="s.better.save.split('/').pop()!" /> in {{ s.better.save.split('/').slice(0, -1).join('/') }}/
        </p>
      </template>

      <h3 class="tui-label mt-4">
        What it is
      </h3>
      <p class="read read-sm mt-1">
        {{ s.type }}. {{ s.form }}.
      </p>
      <button
        v-if="whole"
        type="button"
        class="tui-btn mt-2"
        @click="ui.artifactIndex.value = whole.i"
      >
        See the whole page
      </button>

      <h3 class="tui-label mt-4">
        Where it was found
      </h3>
      <p
        v-if="s.where"
        class="read read-sm mt-1"
      >
        {{ s.where }}
      </p>
      <p
        v-if="a.credit && a.credit !== s.where"
        class="mt-1 text-meta text-muted"
      >
        {{ a.credit }}
      </p>

      <template v-if="s.find || s.links.length">
        <h3 class="tui-label mt-4">
          To find it again
        </h3>
        <p
          v-if="s.find"
          class="read read-sm mt-1"
        >
          {{ s.find }}
        </p>
        <ul
          v-if="s.links.length"
          class="mt-1.5 space-y-1.5"
        >
          <li
            v-for="l in s.links"
            :key="l.url"
          >
            <!-- `noreferrer`: the other site is not told which page sent the reader. -->
            <a
              :href="l.url"
              target="_blank"
              rel="noopener noreferrer"
              class="font-serif text-read-sm font-semibold text-accent underline decoration-1 underline-offset-3 hover:text-accent-hover"
            >{{ l.label }}<UIcon
              name="i-lucide-external-link"
              class="ml-1 size-3 align-baseline"
            /></a>
          </li>
        </ul>
      </template>
    </template>
    <p
      v-else-if="a.credit"
      class="text-meta text-muted"
    >
      Source: {{ a.credit }}
    </p>

    <h3 class="tui-label mt-4">
      The file
    </h3>
    <p class="mt-1 text-meta break-all text-muted">
      {{ a.file }}
    </p>
    <p class="mt-0.5 text-meta text-muted">
      {{ artifactFileFacts(a) }}<template v-if="s?.added">
        · added {{ formatDay(s.added) }}
      </template>
    </p>
    <a
      :href="artifactSrc(a)"
      :download="a.file"
      class="tui-btn mt-2 inline-flex items-center gap-1.5"
    >
      Save a copy
      <UIcon
        name="i-lucide-download"
        class="size-3"
      />
    </a>
  </section>
</template>

<script setup lang="ts">
// Where a document came from: how far to trust it, what it is a picture of, who holds it, the way
// back to it, a better picture if there is one to get, and the file. The words are the research folder's (site/sources.mjs there).
const { artifact: a } = defineProps<{ artifact: Artifact }>()

const family = useLoadedFamily()
const ui = useFamilyUi()

const s = computed(() => a.source)
const named = (file?: string) => (file ? family.value.artifacts.find(x => x.file === file) : undefined)
const whole = computed(() => named(s.value?.cutFrom))
const here = computed(() => named(s.value?.better?.here))
</script>
