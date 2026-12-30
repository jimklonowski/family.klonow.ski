// What the reader has open, shared by every page: the person panel, the fan's centre, the
// document viewer, the place picked on the map, a note opened from the search. Kept in useState so it survives moving between
// pages (open a person on the timeline, press "Show in the tree", and the panel is still there).
//
// The person, the document, the fan's centre and the place are also in the address (useAddress):
// each function here that opens or closes one says so, and the browser's Back undoes it.

export type PersonTab = 'story' | 'family' | 'sources' | 'find'

/** The tab a person's panel can be on: a living person has a story and a family, and nothing else is shown. */
export function personTabFor(p: Pick<Person, 'living'>, tab: PersonTab): PersonTab {
  return p.living && tab !== 'family' ? 'story' : tab
}

/** What is open, as it is kept: read through useFamilyUi; useAddress writes the address from it. */
export function useOpened() {
  return {
    /** The person whose panel is open, or ''. */
    personId: useState<PersonId | ''>('ui-person', () => ''),
    personTab: useState<PersonTab>('ui-person-tab', () => 'story'),
    /** The Ahnentafel number at the centre of the fan. */
    fanRoot: useState<number>('ui-fan-root', () => 1),
    /** Index into family.artifacts of the open document, or -1. */
    artifactIndex: useState<number>('ui-artifact', () => -1),
    /** The documents Previous and Next step through, as indexes like `artifactIndex`; all of them when empty. */
    artifactAmong: useState<number[]>('ui-artifact-among', () => []),
    /** Whether a document's transcription is unfolded: kept from one document to the next. */
    transcriptOpen: useState<boolean>('ui-transcript', () => false),
    /** The place picked on the map, or ''. */
    placeId: useState<string>('ui-place', () => ''),
    /** Bumped to ask the map to fly to `placeId`. */
    placeFly: useState<number>('ui-place-fly', () => 0),
    /** The note shown by itself (NoteModal), or '': one the search found, with no prose around it. */
    noteId: useState<string>('ui-note', () => '')
  }
}

export function useFamilyUi() {
  const { data: family } = useFamily()
  const { personId, personTab, fanRoot, artifactIndex, artifactAmong, transcriptOpen, placeId, placeFly, noteId } = useOpened()
  const { depth: fanDepth } = useFanDepth()
  const address = useAddress()

  const person = computed(() => (personId.value ? family.value?.people[personId.value] : undefined))

  /** Open a person's panel. Back returns to whoever, or whatever, was open before. */
  function openPerson(id: string, tab?: PersonTab) {
    const p = family.value?.people[id as PersonId]
    if (!p) return
    let next = personTabFor(p, tab ?? personTab.value)
    if (!tab && next === 'find' && !p.need) next = 'story'
    personTab.value = next
    personId.value = p.id
    artifactIndex.value = -1
    address.tell('push')
  }

  function closePerson() {
    personId.value = ''
    address.tell('close')
  }

  /**
   * Close the panel, the viewer and a note shown by itself, and go to another page, as one step:
   * they would cover that page.
   */
  async function leaveTo(to: Parameters<typeof navigateTo>[0]) {
    personId.value = ''
    artifactIndex.value = -1
    noteId.value = ''
    await navigateTo(to)
  }

  /** Whether the fan, as it is centred now, shows this person. */
  function inFan(p: Person): boolean {
    const root = family.value?.people[`A-${fanRoot.value}`]
    if (!root) return false
    const k = p.gen - root.gen
    return k >= 0 && k <= fanDepth.value && p.n >> k === fanRoot.value
  }

  /** Put an ancestor at the centre of the fan. Back returns to the centre before. */
  function setRoot(n: number) {
    if (!family.value?.people[`A-${n}`]) return
    fanRoot.value = n
    address.tell('push')
  }

  // Going to another page: the address is written on the way there, from what is open (useAddressSync).

  /** Go to the tree with this person in view. */
  async function showInTree(p: Person) {
    if (!inFan(p)) fanRoot.value = 1
    await navigateTo('/')
  }

  async function centreOn(n: number) {
    if (family.value?.people[`A-${n}`]) fanRoot.value = n
    await navigateTo('/')
  }

  /**
   * Open a document. `among`: the ones Previous and Next stay within, such as a filtered grid's.
   * The viewer is one step in the browser's history however many documents are leafed through,
   * so Back closes it.
   */
  function openArtifact(i: number, among: number[] = []) {
    const count = family.value?.artifacts.length ?? 0
    if (!count) return
    const wasOpen = artifactIndex.value >= 0
    artifactIndex.value = ((i % count) + count) % count
    artifactAmong.value = among
    address.tell(wasOpen ? 'replace' : 'push')
  }

  /** From the open document to another it points to (the page it was cut from), stepping through the same ones as before. */
  function turnToArtifact(i: number) {
    if (artifactIndex.value >= 0) openArtifact(i, artifactAmong.value)
  }

  /** From the open document to the next one, or with -1 to the one before. */
  function stepArtifact(by: 1 | -1) {
    const count = family.value?.artifacts.length ?? 0
    if (!count || artifactIndex.value < 0) return
    artifactIndex.value = artifactStep(artifactIndex.value, by, artifactAmong.value, count)
    address.tell('replace')
  }

  function closeArtifact() {
    artifactIndex.value = -1
    address.tell('close')
  }

  /** Where the open document stands among those Previous and Next step through: "3 of 58". */
  const artifactPlace = computed(() => artifactPlaceAmong(artifactIndex.value, artifactAmong.value, family.value?.artifacts.length ?? 0))

  /** Pick a place and go to the map; '' goes back to the list of places. */
  async function goPlace(id: string) {
    placeId.value = id
    if (id) placeFly.value++
    await navigateTo('/places')
  }

  /** On the map: pick a place, or '' for the list of them. Back from a place is the list. */
  function pickPlace(id: string) {
    const wasPicked = !!placeId.value
    placeId.value = id
    address.tell(!id ? 'close' : wasPicked ? 'replace' : 'push')
  }

  /** Show a note's card by itself. */
  function openNote(id: string) {
    if (family.value?.notes?.[id]) noteId.value = id
  }

  return { personId, personTab, person, fanRoot, artifactIndex, artifactPlace, transcriptOpen, placeId, placeFly, noteId, openNote, openPerson, closePerson, leaveTo, inFan, setRoot, showInTree, centreOn, openArtifact, turnToArtifact, stepArtifact, closeArtifact, goPlace, pickPlace }
}

/** The family's data on a page the layout only renders once it has loaded. */
export function useLoadedFamily(): ComputedRef<Family> {
  const { data } = useFamily()
  return computed(() => data.value as Family)
}
