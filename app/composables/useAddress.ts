// The address and what is open, kept in step (app/utils/address.ts says what an address holds).
//
// What is open stays the truth (useOpened), because it outlives a move between pages. It reaches
// the address three ways:
//   - a function of useFamilyUi opens or closes something and calls `tell`;
//   - the reader goes to another page, and the address of that page is written from what is open
//     on the way there (the guard in useAddressSync);
//   - the reader presses Back or Forward, or arrives by a link: then the address is the truth, and
//     what is open is read from it.

/**
 * How a change is told: `push` is a new step in the browser's history, which Back undoes;
 * `replace` rewrites the step the reader is on; `close` goes back a step when that step is this
 * page without the thing closed, and rewrites otherwise (the reader arrived by a link to it).
 */
export type AddressTell = 'push' | 'replace' | 'close'

export function useAddress() {
  const router = useRouter()
  const { data: family } = useFamily()
  const opened = useOpened()
  /** Whether the address the reader arrived at has been read. Until then nothing is written over it. */
  const arrived = useState<boolean>('address-arrived', () => false)

  /** A page's query, with what is open now. */
  function queryFor(path: string, query: AddressQuery): AddressQuery {
    const artifact = family.value?.artifacts[opened.artifactIndex.value]
    return addressQuery(path, query, {
      person: opened.personId.value,
      doc: artifact ? artifactAddressId(artifact) : '',
      root: opened.fanRoot.value,
      place: opened.placeId.value ? placeAddressId(opened.placeId.value) : ''
    })
  }

  /** Whether the step before this one in the browser's history is this address. */
  function isStepBefore(to: { path: string, query: AddressQuery, hash: string }): boolean {
    const back = router.options.history.state.back
    if (typeof back !== 'string') return false
    const before = router.resolve(back)
    return before.path === to.path && before.hash === to.hash && sameQuery(before.query, to.query)
  }

  /** Put what is open in the address of the page the reader is on. */
  function tell(how: AddressTell) {
    if (!import.meta.client || !arrived.value) return
    const now = router.currentRoute.value
    const query = queryFor(now.path, now.query)
    if (sameQuery(query, now.query)) return
    const to = { path: now.path, query, hash: now.hash }
    if (how === 'close' && isStepBefore(to)) router.back()
    else if (how === 'push') router.push(to)
    else router.replace(to)
  }

  /** Open what an address says, and close what it does not. An id it gets wrong opens nothing. */
  function readFrom(to: { path: string, query: AddressQuery }) {
    const f = family.value
    if (!f) return
    const said = addressSays(to.path, to.query)
    const book = addressBook(f)

    const person = f.people[said.person as PersonId]
    if (person) opened.personTab.value = personTabFor(person, opened.personTab.value)
    opened.personId.value = person?.id ?? ''
    opened.artifactIndex.value = book.docs.get(said.doc) ?? -1
    if (said.root !== undefined) opened.fanRoot.value = f.people[`A-${said.root}`] ? said.root : 1
    if (said.place !== undefined) {
      const place = book.places.get(said.place) ?? ''
      const moved = place !== opened.placeId.value
      opened.placeId.value = place
      // The map flies to a place it was not already showing.
      if (place && moved) opened.placeFly.value++
    }
  }

  return { arrived, queryFor, readFrom, tell }
}

/** For the layout, once: reads the address the reader arrives at, and follows Back and Forward. */
export function useAddressSync() {
  if (!import.meta.client) return

  const router = useRouter()
  const { data: family } = useFamily()
  const { arrived, queryFor, readFrom, tell } = useAddress()

  // Back and Forward are the browser's own. The router's history says so in the same breath as
  // it starts the move, so the guard below already knows. (A listener of our own on the window
  // would hear of it too late: the guard runs between one listener and the next.)
  let stepped = false

  const stops = [
    router.options.history.listen(() => {
      stepped = true
    }),
    // Any other move (a section of the header, "Show in the tree", a search result) takes what is
    // open along: the address it goes to is that page's, with what is open written in.
    router.beforeEach((to) => {
      if (!arrived.value || stepped) return
      const query = queryFor(to.path, to.query)
      if (!sameQuery(query, to.query)) return { path: to.path, query, hash: to.hash }
    }),
    router.afterEach((to, _from, failure) => {
      if (!stepped) return
      stepped = false
      if (arrived.value && !failure) readFrom(to)
    })
  ]
  onScopeDispose(() => stops.forEach(stop => stop()))

  // The data comes after the page (useFamilyLoad), so that is when a link can be opened. An
  // address that names something the data does not have is then put right.
  watch(family, (f) => {
    if (!f || arrived.value) return
    readFrom(router.currentRoute.value)
    arrived.value = true
    tell('replace')
  }, { immediate: true })
}
