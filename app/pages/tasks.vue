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

      <!-- Four views, one at a time. The searches hold the reader's choices (the line, the tasks
           that are open), so they stay in being behind the others and are only hidden. By a
           class and not v-show: the class is back on in the same pass that takes the other view
           away, where v-show waits a step, and for that step the page was short enough to lose
           its place. -->
      <TaskSearches
        :research="research"
        class="mt-5"
        :class="view === 'search' || 'hidden'"
        @show="view = 'search'"
      />
      <TaskBranches
        v-if="view === 'lines'"
        :lines="research.lines"
        class="mt-6"
      />
      <TaskWays
        v-else-if="view === 'ways'"
        :sections="research.sections"
        class="mt-2 max-w-3xl"
      />
      <TaskQuestions
        v-else-if="view === 'ask'"
        :asking="research.asking"
        :questions="research.questions"
        :keepsakes="research.keepsakes"
        class="mt-6 max-w-3xl"
      />
    </template>
  </UContainer>
</template>

<script setup lang="ts">
// The research tasks: the records still to find by hand, in the order that grows the tree
// fastest (TaskSearches), where each branch stands (TaskBranches), the other ways forward
// (letters, memberships, DNA: TaskWays) and the questions only the family can answer
// (TaskQuestions). Written in the research folder. The page is the heading and the choice of
// view; a link to one task or to one person's (`/tasks?for=A-16`) is the searches' to answer,
// and they ask to be shown.
type View = 'search' | 'lines' | 'ways' | 'ask'

const family = useLoadedFamily()
const research = computed(() => family.value.research)
const view = ref<View>('search')

const views = computed<{ label: string, value: View, count?: number }[]>(() => [
  { label: 'Search', value: 'search', count: research.value?.tasks.length },
  { label: 'The lines', value: 'lines' },
  { label: 'Other ways', value: 'ways' },
  { label: 'Ask the family', value: 'ask' }
])
</script>
