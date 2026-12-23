<template>
  <UInputMenu
    v-model="picked"
    :items="items"
    :filter-fields="['label', 'also']"
    placeholder="Find a person"
    icon="i-lucide-search"
    size="lg"
    :ui="{ base: 'h-10' }"
    aria-label="Find a person"
    autocomplete="off"
    @update:model-value="open"
  >
    <template #empty>
      No one by that name yet
    </template>
  </UInputMenu>
</template>

<script setup lang="ts">
// The header's field: type a name, pick a person, their panel opens. Matches other spellings too
// (a Finnish surname without its dots, a maiden name).
interface Hit {
  label: string
  description: string
  id: PersonId
  also: string
}

const family = useLoadedFamily()
const ui = useFamilyUi()
const route = useRoute()

const picked = ref<Hit>()

const items = computed<Hit[]>(() => Object.values(family.value.people)
  .sort((a, b) => a.n - b.n)
  .map(p => ({
    label: p.name,
    description: [shortRelation(p), p.years].filter(Boolean).join(' · '),
    id: p.id,
    also: fold(`${p.aka} ${p.given} ${p.surname}`)
  })))

async function open(hit: Hit | undefined) {
  if (!hit) return
  const p = family.value.people[hit.id]
  // On the tree, bring them into view: back to the whole tree if they are outside this branch.
  if (p && route.path === '/' && !ui.inFan(p)) ui.setRoot(1)
  ui.openPerson(hit.id)
  // The field is for finding, not for showing who is open: empty it for the next search.
  await nextTick()
  picked.value = undefined
}
</script>
