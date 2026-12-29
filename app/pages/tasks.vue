<template>
  <UContainer class="py-6">
    <header class="max-w-3xl">
      <h1 class="font-serif text-big leading-tight font-semibold text-hi">
        Research tasks
      </h1>
      <p
        v-if="research"
        class="read mt-1.5 text-dim"
      >
        {{ research.tasks.length }} records still to find by hand. Each says where to search, what to type, what to read on the page and what to call the file.
        <template v-if="research.found">
          {{ research.found }} found so far.
        </template>
        {{ research.intro }}
      </p>
      <p
        v-else
        class="read mt-1.5 text-dim"
      >
        The task list has not been published yet.
      </p>
    </header>

    <template v-if="research">
      <TuiTabs
        v-model="view"
        :items="views"
        cols="grid-cols-2 lg:grid-cols-4"
        class="mt-5"
      />

      <!-- The searches: how to do one beside them (above them on a phone), then the lists. -->
      <div
        v-if="view === 'search'"
        class="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem]"
      >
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

      <!-- Where each branch stands: how far back, and the one record that would take it further. -->
      <div
        v-else-if="view === 'lines'"
        class="mt-6 grid gap-x-8 gap-y-7 lg:grid-cols-2"
      >
        <section
          v-for="l in research.lines"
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

      <!-- The ways forward that are not a search. -->
      <div
        v-else-if="view === 'ways'"
        class="mt-2 max-w-3xl"
      >
        <section
          v-for="s in research.sections"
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

      <!-- What only the family can answer. -->
      <div
        v-else
        class="mt-6 max-w-3xl"
      >
        <p
          v-for="(text, i) in research.asking"
          :key="i"
          class="read mt-2.5"
        >
          {{ text }}
        </p>

        <section
          v-for="branch in research.questions"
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
            {{ research.keepsakes.title }}
          </h2>
          <ul class="mt-3 space-y-3">
            <li
              v-for="(item, i) in research.keepsakes.items"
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
  </UContainer>
</template>

<script setup lang="ts">
// The research tasks: the records still to find by hand, in the order that grows the tree
// fastest, with the other ways forward (letters, memberships, DNA) and the questions only the
// family can answer. Written in the research folder; `/tasks?for=A-16` shows one person's.
type View = 'search' | 'lines' | 'ways' | 'ask'

const family = useLoadedFamily()
const route = useRoute()

const research = computed(() => family.value.research)
const view = ref<View>('search')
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
watch(about, (p) => {
  if (p) view.value = 'search'
}, { immediate: true })

const views = computed<{ label: string, value: View, count?: number }[]>(() => [
  { label: 'Search', value: 'search', count: research.value?.tasks.length },
  { label: 'The lines', value: 'lines' },
  { label: 'Other ways', value: 'ways' },
  { label: 'Ask the family', value: 'ask' }
])

const lines = computed<{ label: string, value: LineId | 'all', count: number }[]>(() => [
  { label: 'All', value: 'all', count: tasksShown(family.value, {}).length },
  ...LINE_IDS.map(id => ({ label: family.value.lines[id].name, value: id, count: tasksShown(family.value, { line: id }).length }))
])

const shown = computed(() => tasksShown(family.value, { line: line.value, person: about.value?.id }))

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
  if (p) openAll(true)
}, { immediate: true })

// A search result leads to one task (`?at=task-<id>`): in the list, on every line, and open.
useArriveAt((id) => {
  view.value = 'search'
  line.value = 'all'
  setOpen(id.replace(/^task-/, ''), true)
})
const groups = computed(() => (research.value?.groups ?? [])
  .map(g => ({ ...g, tasks: shown.value.filter(t => t.group === g.id) }))
  .filter(g => g.tasks.length))
const numbers = computed(() => (research.value ? taskNumbers(research.value) : {}))
</script>
