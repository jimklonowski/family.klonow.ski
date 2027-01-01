<template>
  <!-- How to do a search beside the lists (above them on a phone), then the lists. -->
  <div class="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
    <aside class="lg:sticky lg:top-4 lg:order-2 lg:self-start">
      <details
        :open="howToOpen"
        class="border border-line bg-raised px-3.5 py-3"
        @toggle="howToOpen = ($event.target as HTMLDetailsElement).open"
      >
        <summary class="tui-label cursor-pointer select-none">
          How to do one
        </summary>
        <ol class="read read-sm mt-3 list-decimal space-y-2 pl-5">
          <li
            v-for="(step, i) in research.howTo"
            :key="i"
          >
            <FamilyRich
              :text="step"
              inline
            />
          </li>
        </ol>
        <p
          v-for="(tip, i) in research.tips"
          :key="i"
          class="read read-sm mt-3 text-dim"
        >
          <FamilyRich
            :text="tip"
            inline
          />
        </p>
      </details>
    </aside>

    <div class="min-w-0">
      <p
        v-if="about"
        class="flex flex-wrap items-baseline gap-x-3 gap-y-1 border border-line bg-raised px-3 py-2"
      >
        <span class="font-serif text-read-sm text-hi">Only the tasks about <b class="font-semibold">{{ about.short }}</b></span>
        <NuxtLink
          to="/tasks"
          class="tap text-small text-accent underline underline-offset-2"
        >Show all</NuxtLink>
      </p>
      <TuiTabs
        v-else
        v-model="line"
        :items="lines"
        cols="grid-cols-3 sm:grid-cols-5"
      />

      <p class="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-small text-dim">
        <span>Open a task for its steps.</span>
        <button
          type="button"
          class="tap cursor-pointer text-accent underline underline-offset-2"
          @click="openAll(!allOpen)"
        >
          {{ allOpen ? 'Close them all' : 'Open them all' }}
        </button>
      </p>

      <section
        v-for="group in groups"
        :key="group.id"
        class="mt-7"
      >
        <h2 class="border-t-2 border-hi pt-2 font-serif text-hero leading-tight font-semibold text-hi">
          {{ group.title }}
        </h2>
        <p
          v-if="group.note"
          class="read read-sm mt-2 text-dim"
        >
          {{ group.note }}
        </p>
        <div class="mt-5 space-y-6">
          <TaskCard
            v-for="task in group.tasks"
            :id="`task-${task.id}`"
            :key="task.id"
            :task="task"
            :n="numbers[task.id]"
            :open="opened.has(task.id)"
            @update:open="setOpen(task.id, $event)"
          />
        </div>
      </section>
      <p
        v-if="!groups.length"
        class="read mt-6 text-dim"
      >
        Nothing is open here.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
// The Tasks page's first view: the records still to find by hand, in their lists, kept to one
// family line or (`/tasks?for=A-16`) to one person. It holds what the reader has chosen there
// (the line, the tasks that are open), so the page keeps it in being while another view is
// showing (v-show) and the choice is still there on the way back.
const props = defineProps<{ research: Research }>()

/** A link has asked for something in this view (one task, one person's tasks): the page shows it. */
const emit = defineEmits<{ show: [] }>()

const family = useLoadedFamily()
const route = useRoute()

const line = ref<LineId | 'all'>('all')
/**
 * Whether "How to do one" is open. It starts open where it sits beside the tasks and shut on a
 * phone, where it would stand above them; the reader's own choice is then kept on this device.
 */
const howToOpen = useLocalStorage('family:tasks-how-to', import.meta.client && window.matchMedia('(min-width: 64rem)').matches, { writeDefaults: false })

/** The person the address asks about, if they are in the tree. */
const about = computed(() => {
  const id = route.query.for
  return typeof id === 'string' ? family.value.people[id as PersonId] : undefined
})

const lines = computed<{ label: string, value: LineId | 'all', count: number }[]>(() => [
  { label: 'All', value: 'all', count: tasksShown(family.value, {}).length },
  ...LINE_IDS.map(id => ({ label: family.value.lines[id].name, value: id, count: tasksShown(family.value, { line: id }).length }))
])

const shown = computed(() => tasksShown(family.value, { line: line.value, person: about.value?.id }))
const groups = computed(() => props.research.groups
  .map(g => ({ ...g, tasks: shown.value.filter(t => t.group === g.id) }))
  .filter(g => g.tasks.length))
const numbers = computed(() => taskNumbers(props.research))

/** The tasks whose steps are showing. A new set each time, so what reads it is told. */
const opened = ref(new Set<string>())
function setOpen(id: string, open: boolean) {
  if (opened.value.has(id) === open) return
  const next = new Set(opened.value)
  if (open) next.add(id)
  else next.delete(id)
  opened.value = next
}
const allOpen = computed(() => shown.value.length > 0 && shown.value.every(t => opened.value.has(t.id)))
function openAll(open: boolean) {
  opened.value = new Set(open ? shown.value.map(t => t.id) : [])
}

// One person's tasks are few, and the reader asked for them: they start open.
watch(about, (p) => {
  if (!p) return
  emit('show')
  openAll(true)
}, { immediate: true })

// A search result leads to one task (`?at=task-<id>`): in the list, on every line, and open.
useArriveAt((id) => {
  emit('show')
  line.value = 'all'
  setOpen(id.replace(/^task-/, ''), true)
})
</script>
