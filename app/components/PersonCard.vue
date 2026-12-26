<template>
  <div
    :class="kinClass(person.line)"
    data-note-kind="person"
  >
    <div class="flex items-center gap-3">
      <span class="kin-tint grid size-10 shrink-0 place-items-center font-serif text-read font-semibold text-hi">{{ initials(person) }}</span>
      <div class="min-w-0">
        <b class="block font-serif text-title leading-snug font-semibold text-hi">{{ person.name }}</b>
        <span class="block font-serif text-read-sm text-dim">{{ shortRelation(person) }}<template v-if="lifespan(person)"> · {{ lifespan(person) }}</template></span>
      </div>
    </div>
    <SayIt
      :ids="person.say"
      named
      class="mt-2"
    />
    <dl
      v-if="brief.length"
      class="mt-2 grid grid-cols-[2.75rem_1fr] gap-x-3 gap-y-0.5 font-serif text-read-sm"
    >
      <template
        v-for="[label, value] in brief"
        :key="label"
      >
        <dt class="text-muted">
          {{ label }}
        </dt>
        <dd class="text-body">
          {{ value }}
        </dd>
      </template>
    </dl>
    <p
      v-if="opening"
      class="read read-sm mt-2"
    >
      {{ opening }}
    </p>
    <p class="mt-2 text-meta text-muted">
      Click the name for the whole story.
    </p>
  </div>
</template>

<script setup lang="ts">
// A person at a glance, under a mouse resting on their name in the prose: who they are, when and
// where they were born and died, the other names the records give them, and how their story
// opens. Nothing the person's panel does not show.
const props = defineProps<{ person: Person }>()

const family = useLoadedFamily()

const brief = computed(() => personBrief(props.person, family.value, ['Born', 'Died', 'Also']))

/** The story's first paragraph, without its markup, cut to a few lines. */
const opening = computed(() => {
  const first = paragraphs(props.person.story)[0]
  return first ? clip(plainText(first, family.value), 230) : ''
})
</script>
