<template>
  <div>
    <section
      v-for="s in sections"
      :key="s.id"
      class="mt-7"
    >
      <h2 class="border-t-2 border-hi pt-2 font-serif text-hero leading-tight font-semibold text-hi">
        {{ s.title }}
      </h2>
      <p
        v-if="s.intro"
        class="read mt-2.5"
      >
        <FamilyRich
          :text="s.intro"
          inline
        />
      </p>
      <ul class="mt-3 space-y-4">
        <li
          v-for="(item, i) in s.items"
          :key="i"
          class="read read-sm leading-[1.75]"
        >
          <FamilyRich
            :text="item.text"
            inline
            copy
          />
          <ol
            v-if="item.steps.length"
            class="mt-2 list-decimal space-y-2 pl-5"
          >
            <li
              v-for="(step, j) in item.steps"
              :key="j"
            >
              <FamilyRich
                :text="step"
                inline
                copy
              />
            </li>
          </ol>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
// The Tasks page's "Other ways": the ways forward that are not a search (a letter, a membership,
// a DNA test), each with its steps.
defineProps<{ sections: ResearchSection[] }>()
</script>
