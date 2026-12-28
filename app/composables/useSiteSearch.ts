// The search, for the two places that offer it: the header's field and the Search page. What it
// finds, and what opening a result does.

/** The page a result of each kind leads into, and how the element it scrolls to is named there. */
const LEADS: Partial<Record<SearchKind, { path: string, id: (id: string) => string }>> = {
  event: { path: '/timeline', id: id => `event-${id}` },
  chapter: { path: '/summary', id: id => `chapter-${id}` },
  update: { path: '/updates', id: id => id },
  task: { path: '/tasks', id: id => `task-${id}` }
}

export function useSiteSearch() {
  const family = useLoadedFamily()
  const ui = useFamilyUi()
  const route = useRoute()

  const index = computed(() => searchIndex(family.value))

  function find(query: string, options?: { snippet?: number }): SearchHit[] {
    return searchFamily(index.value, query, options)
  }

  /** A person's panel; on the tree, with them in view. */
  function openPerson(id: PersonId, tab?: PersonTab) {
    const p = family.value.people[id]
    // Back to the whole tree if they are outside the branch it is showing.
    if (p && route.path === '/' && !ui.inFan(p)) ui.setRoot(1)
    ui.openPerson(id, tab)
  }

  /**
   * Open what a result found: a person's panel on the tab that holds the words, a document in the
   * viewer (Previous and Next stay among the documents of `among`; its transcription unfolded when
   * that is where the words are), a note's card, or the page the thing is on, scrolled to it.
   */
  async function open(hit: SearchHit, among: readonly SearchHit[] = []) {
    const { kind, id } = hit.entry
    if (kind === 'person') openPerson(id as PersonId, hit.tab)
    else if (kind === 'document') {
      if (hit.transcript) ui.transcriptOpen.value = true
      ui.openArtifact(Number(id), among.filter(h => h.entry.kind === 'document').map(h => Number(h.entry.id)))
    }
    else if (kind === 'place') await ui.goPlace(id)
    else if (kind === 'note') ui.openNote(id)
    else {
      const lead = LEADS[kind]
      if (lead) await navigateTo({ path: lead.path, query: { at: lead.id(id) } })
    }
  }

  return { find, open, openPerson }
}
