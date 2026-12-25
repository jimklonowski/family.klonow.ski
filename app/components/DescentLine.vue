<template>
  <section
    v-if="start && steps.length"
    :aria-label="`How ${start.given} is related to ${person.short}`"
  >
    <h3 class="tui-label mb-1.5">
      How {{ start.given }} is related
    </h3>
    <p class="read read-sm">
      {{ shortRelation(person) }}, {{ steps.length }} {{ steps.length === 1 ? 'generation' : 'generations' }} back.
      <template v-if="weakest?.grade === 'high'">
        No weak link: each step is well supported.
      </template>
    </p>

    <div
      v-if="weakest && weakest.grade !== 'high'"
      class="mt-3 border border-line-accent bg-bg px-3 py-2.5"
    >
      <p class="tui-label">
        Weakest link · step {{ weakest.index + 1 }} of {{ steps.length }}
      </p>
      <p class="mt-1 font-serif text-read leading-snug font-semibold text-hi">
        {{ weakest.step.p.short }} <span class="font-normal text-dim">as the {{ weakest.step.role }} of</span> {{ weakest.step.child.short }}
      </p>
      <p class="read read-sm mt-1 text-dim">
        {{ GRADES[weakest.grade].label }}. {{ GRADES[weakest.grade].text }}
        <template v-if="weakest.index < steps.length - 1">
          Everyone further back on this line depends on it.
        </template>
        <template v-if="weakest.others">
          {{ weakest.others }} more {{ weakest.others === 1 ? 'step is' : 'steps are' }} no surer.
        </template>
      </p>
      <button
        v-if="weakest.step.p.need"
        type="button"
        class="tui-btn mt-2"
        @click="ui.openPerson(weakest.step.p.id, 'find')"
      >
        What would settle it
      </button>
    </div>

    <ol class="mt-3">
      <li class="step kin-root">
        <i
          class="dot"
          aria-hidden="true"
        />
        <button
          type="button"
          class="row"
          @click="ui.openPerson(start.id)"
        >
          <span class="min-w-0 flex-1">
            <b class="block truncate font-serif text-read-sm font-semibold text-hi">{{ start.short }}</b>
            <span class="block truncate text-meta text-muted">Where the tree starts</span>
          </span>
        </button>
      </li>
      <li
        v-for="s in steps"
        :key="s.p.id"
        class="step"
        :class="kinClass(s.p.line)"
      >
        <i
          class="link"
          :class="s.grade ?? 'high'"
          aria-hidden="true"
        />
        <i
          class="dot"
          aria-hidden="true"
        />
        <button
          type="button"
          class="row"
          :aria-current="s.p.id === person.id ? 'true' : undefined"
          @click="ui.openPerson(s.p.id)"
        >
          <span class="min-w-0 flex-1">
            <b
              class="block truncate font-serif text-read-sm font-semibold"
              :class="s.p.id === person.id ? 'text-accent' : 'text-hi'"
            >{{ s.p.short }}</b>
            <span class="block truncate text-meta text-muted">{{ [`${firstName(s.child)}’s ${s.role}`, lifespan(s.p)].filter(Boolean).join(' · ') }}</span>
          </span>
          <span
            v-if="s.grade"
            class="shrink-0 text-meta"
            :class="s.grade === 'high' ? 'text-muted' : 'text-hi'"
          >{{ GRADES[s.grade].label }}</span>
        </button>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
// How the person the tree starts from comes down from this one: each parent in between, how sure
// each step is, and the one step the whole line depends on. The rule between two people is solid,
// dashed or dotted by how sure it is, and the word beside it says the same.
const props = defineProps<{ person: Person }>()

const family = useLoadedFamily()
const ui = useFamilyUi()

const start = computed(() => family.value.people['A-1'])
const steps = computed(() => descentTo(family.value, props.person.n))
const weakest = computed(() => weakestStep(steps.value))

/** The given name without a middle initial, which reads badly before an apostrophe. */
const firstName = (p: Person) => p.given.replace(/(\s+\p{Lu}\.)+$/u, '')
</script>

<style scoped>
/* Every step is the same height, so the rule from one dot reaches exactly to the one before. */
.step { --h: 3rem; position: relative; height: var(--h); padding-left: 1.5rem; }
.row { display: flex; width: 100%; height: 100%; align-items: center; gap: 0.75rem; padding-inline: 0.5rem; text-align: left; cursor: pointer; }
.row:hover { background: var(--color-row-hover); }
.dot { position: absolute; left: 0.25rem; top: calc(var(--h) / 2 - 5px); width: 10px; height: 10px; background: var(--c, var(--color-muted)); }
.link { position: absolute; left: calc(0.25rem + 4px); top: calc(var(--h) / -2 + 7px); height: calc(var(--h) - 14px); border-left: 2px solid var(--c, var(--color-muted)); }
.link.medium { border-left-style: dashed; }
.link.low { border-left-style: dotted; }
</style>
