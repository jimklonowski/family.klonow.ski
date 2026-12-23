<template>
  <article
    class="kin-border border-l-3 pl-3.5 sm:pl-4"
    :class="kinClass(task.line)"
  >
    <h3 class="font-serif text-head leading-snug font-semibold text-hi">
      <span
        v-if="n"
        class="num-display mr-1.5 text-stat text-muted"
      >{{ n }}.</span>{{ task.title }}
    </h3>
    <FamilyTags
      :people="task.people"
      class="mt-2"
    />

    <div
      v-if="task.opens"
      class="read read-sm mt-2.5"
    >
      <FamilyRich :text="task.opens" />
    </div>

    <h4 class="tui-label mt-4">
      Go to
    </h4>
    <ul class="mt-1.5 space-y-3">
      <li
        v-for="g in task.go"
        :key="g.url + g.label"
      >
        <!-- `noreferrer`: the other site is not told which page sent the reader. -->
        <a
          :href="g.url"
          target="_blank"
          rel="noopener noreferrer"
          class="font-serif text-read-sm font-semibold text-accent underline decoration-1 underline-offset-3 hover:text-accent-hover"
        >{{ g.label }}<UIcon
          name="i-lucide-external-link"
          class="ml-1 size-3 align-baseline"
        /></a>
        <p
          v-if="g.type"
          class="read read-sm mt-1.5 leading-[1.9] text-dim"
        >
          If it opens empty, type:
          <FamilyRich
            :text="g.type"
            inline
            copy
          />
        </p>
        <p
          v-if="g.note"
          class="read read-sm mt-1 leading-[1.9] text-dim"
        >
          <FamilyRich
            :text="g.note"
            inline
            copy
          />
        </p>
      </li>
    </ul>

    <h4 class="tui-label mt-4">
      Read on the page
    </h4>
    <div class="read read-sm mt-1.5">
      <FamilyRich :text="task.look" />
    </div>

    <template v-if="task.files.length">
      <h4 class="tui-label mt-4">
        Save as
      </h4>
      <ul class="mt-1.5 space-y-1.5">
        <li
          v-for="f in task.files"
          :key="f.file"
          class="flex flex-wrap items-baseline gap-x-1.5 gap-y-1 text-small"
        >
          <span class="text-muted">evidence/{{ f.folder }}/</span>
          <span
            v-if="f.have"
            class="text-muted line-through"
          >{{ f.file }}</span>
          <CopyCode
            v-else
            :text="f.file"
          />
          <span
            v-if="f.have"
            class="tui-label border border-line px-1.5 py-px"
          >saved</span>
        </li>
      </ul>
    </template>
  </article>
</template>

<script setup lang="ts">
// One research task: who it is about, what finding it would open, where to search and what to
// type there, what to read on the page, and the name to save the file under.
defineProps<{
  task: ResearchTask
  /** Its number, in a list that is in order of importance. */
  n?: number
}>()
</script>
