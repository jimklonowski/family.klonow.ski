<template>
  <div>
    <p
      v-for="(text, i) in asking"
      :key="i"
      class="read mt-2.5"
    >
      {{ text }}
    </p>

    <section
      v-for="branch in questions"
      :key="branch.title"
      class="mt-9"
    >
      <h2 class="border-t-2 border-hi pt-2 font-serif text-hero leading-tight font-semibold text-hi">
        {{ branch.title }}
      </h2>
      <p class="read read-sm mt-2.5 text-dim">
        <b class="font-semibold text-hi">Who to ask.</b> {{ branch.who }}
      </p>
      <section
        v-for="g in branch.groups"
        :key="g.about"
        class="mt-6"
      >
        <h3 class="font-serif text-title leading-snug font-semibold text-hi">
          {{ g.about }}
        </h3>
        <ul class="mt-2 space-y-2">
          <li
            v-for="(q, i) in g.ask"
            :key="i"
            class="read read-sm flex gap-2"
          >
            <span
              class="w-4 shrink-0 text-accent"
              aria-hidden="true"
            >{{ q.key ? '★' : '' }}</span>
            <span :class="q.key ? 'text-hi' : ''"><span
              v-if="q.key"
              class="sr-only"
            >The tree is stuck on this: </span>{{ q.text }}</span>
          </li>
        </ul>
      </section>
    </section>

    <section class="mt-9">
      <h2 class="border-t-2 border-hi pt-2 font-serif text-hero leading-tight font-semibold text-hi">
        {{ keepsakes.title }}
      </h2>
      <ul class="mt-3 space-y-3">
        <li
          v-for="(item, i) in keepsakes.items"
          :key="i"
          class="read read-sm"
        >
          <FamilyRich
            :text="item"
            inline
          />
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
// The Tasks page's "Ask the family": what only the family can answer, by the side to ask and who
// each question is about, then the keepsakes worth looking for. A star marks a question the tree
// is stuck on.
defineProps<{
  /** How to ask. */
  asking: string[]
  questions: QuestionBranch[]
  keepsakes: Research['keepsakes']
}>()
</script>
