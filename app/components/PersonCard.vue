<template>
  <div
    :class="kinClass(person.line)"
    data-note-kind="person"
  >
    <!-- The name here opens the person too: a reader told to click the name tries this one first. -->
    <button
      type="button"
      class="group flex w-full cursor-pointer items-center gap-3 text-left"
      @click="open()"
    >
      <span class="kin-tint grid size-10 shrink-0 place-items-center font-serif text-read font-semibold text-hi">{{ initials(person) }}</span>
      <span class="min-w-0">
        <b class="block font-serif text-title leading-snug font-semibold text-hi transition-colors group-hover:text-accent group-focus-visible:text-accent">{{ person.name }}</b>
        <span class="block font-serif text-read-sm text-dim">{{ shortRelation(person) }}<template v-if="lifespan(person)"> · {{ lifespan(person) }}</template></span>
      </span>
    </button>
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
    <button
      type="button"
      class="tap mt-2 cursor-pointer text-meta text-accent underline underline-offset-2"
      @click="open()"
    >
      Read the whole story
    </button>
  </div>
</template>

<script setup lang="ts">
// A person at a glance, under a mouse resting on their name in the prose: who they are, when and
// where they were born and died, the other names the records give them, and how their story
// opens. Nothing the person's panel does not show. The name in the card and the line under it open
// that panel, as the name in the prose does.
const props = defineProps<{ person: Person }>()
/** The panel was asked for: the card has done its work and can shut. */
const emit = defineEmits<{ opened: [] }>()

const family = useLoadedFamily()
const ui = useFamilyUi()

function open() {
  ui.openPerson(props.person.id)
  emit('opened')
}

const brief = computed(() => personBrief(props.person, family.value, ['Born', 'Died', 'Also']))

/** The story's first paragraph, without its markup, cut to a few lines. */
const opening = computed(() => {
  const first = paragraphs(props.person.story)[0]
  return first ? clip(plainText(first, family.value), 230) : ''
})
</script>
