// What the reader has open, shared by every page: the person panel, the fan's centre, the
// document viewer, the place picked on the map, a note opened from the search. Kept in useState so it survives moving between
// pages (open a person on the timeline, press "Show in the tree", and the panel is still there).

export type PersonTab = 'story' | 'family' | 'sources' | 'find'

export function useFamilyUi() {
  const { data: family } = useFamily()

  /** The person whose panel is open, or ''. */
  const personId = useState<PersonId | ''>('ui-person', () => '')
  const personTab = useState<PersonTab>('ui-person-tab', () => 'story')
  /** The Ahnentafel number at the centre of the fan. */
  const fanRoot = useState<number>('ui-fan-root', () => 1)
  const { depth: fanDepth } = useFanDepth()
  /** Index into family.artifacts of the open document, or -1. */
  const artifactIndex = useState<number>('ui-artifact', () => -1)
  /** The documents Previous and Next step through, as indexes like `artifactIndex`; all of them when empty. */
  const artifactAmong = useState<number[]>('ui-artifact-among', () => [])
  /** Whether a document's transcription is unfolded: kept from one document to the next. */
  const transcriptOpen = useState<boolean>('ui-transcript', () => false)
  /** The place picked on the map, or ''. */
  const placeId = useState<string>('ui-place', () => '')
  /** Bumped to ask the map to fly to `placeId`. */
  const placeFly = useState<number>('ui-place-fly', () => 0)
  /** The note shown by itself (NoteModal), or '': one the search found, with no prose around it. */
  const noteId = useState<string>('ui-note', () => '')

  const person = computed(() => (personId.value ? family.value?.people[personId.value] : undefined))

  function openPerson(id: string, tab?: PersonTab) {
    const p = family.value?.people[id as PersonId]
    if (!p) return
    let next = tab ?? personTab.value
    // A living person has a story and a family, and nothing else is shown.
    if (p.living && next !== 'family') next = 'story'
    if (!tab && next === 'find' && !p.need) next = 'story'
    personTab.value = next
    personId.value = p.id
    artifactIndex.value = -1
  }

  function closePerson() {
    personId.value = ''
  }

  /** Whether the fan, as it is centred now, shows this person. */
  function inFan(p: Person): boolean {
    const root = family.value?.people[`A-${fanRoot.value}`]
    if (!root) return false
    const k = p.gen - root.gen
    return k >= 0 && k <= fanDepth.value && p.n >> k === fanRoot.value
  }

  function setRoot(n: number) {
    if (family.value?.people[`A-${n}`]) fanRoot.value = n
  }

  /** Go to the tree with this person in view. */
  async function showInTree(p: Person) {
    if (!inFan(p)) fanRoot.value = 1
    await navigateTo('/')
  }

  async function centreOn(n: number) {
    setRoot(n)
    await navigateTo('/')
  }

  /** Open a document. `among`: the ones Previous and Next stay within, such as a filtered grid's. */
  function openArtifact(i: number, among: number[] = []) {
    const count = family.value?.artifacts.length ?? 0
    if (!count) return
    artifactIndex.value = ((i % count) + count) % count
    artifactAmong.value = among
  }

  /** From the open document to the next one, or with -1 to the one before. */
  function stepArtifact(by: 1 | -1) {
    const count = family.value?.artifacts.length ?? 0
    if (count && artifactIndex.value >= 0) artifactIndex.value = artifactStep(artifactIndex.value, by, artifactAmong.value, count)
  }

  function closeArtifact() {
    artifactIndex.value = -1
  }

  /** Where the open document stands among those Previous and Next step through: "3 of 58". */
  const artifactPlace = computed(() => artifactPlaceAmong(artifactIndex.value, artifactAmong.value, family.value?.artifacts.length ?? 0))

  /** Pick a place and go to the map; '' goes back to the list of places. */
  async function goPlace(id: string) {
    placeId.value = id
    if (id) placeFly.value++
    await navigateTo('/places')
  }

  /** Show a note's card by itself. */
  function openNote(id: string) {
    if (family.value?.notes?.[id]) noteId.value = id
  }

  return { personId, personTab, person, fanRoot, artifactIndex, artifactPlace, transcriptOpen, placeId, placeFly, noteId, openNote, openPerson, closePerson, inFan, setRoot, showInTree, centreOn, openArtifact, stepArtifact, closeArtifact, goPlace }
}

/** The family's data on a page the layout only renders once it has loaded. */
export function useLoadedFamily(): ComputedRef<Family> {
  const { data } = useFamily()
  return computed(() => data.value as Family)
}
