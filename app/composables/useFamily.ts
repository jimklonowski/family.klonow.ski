// The family's data, from GET /api/family. Asked for once a visit, in the browser only, by the
// layout (useFamilyLoad), and kept in one place that every component reads (useFamily). It never
// enters server-rendered HTML or the page's payload: nothing here runs on the server.
//
// What arrives is checked before anything reads it (shared/utils/dataVersion.ts): a file of
// another version than this build reads, or one that is not whole, is never handed to the pages.
// The layout says so instead.
//
// One asks and the rest read, on purpose. A component must never fetch the data itself: when each
// of them held a `useFetch` of its own, a page of a thousand components sent a thousand requests,
// each cancelling the one before.
//
// What a page reads is that data as the chosen brother or sister reads it (useSibling): the same
// tree with their name at its start.

/**
 * The data as it was fetched, written for the first sibling; null until it has arrived. A shallow
 * ref: the whole file is one value that is replaced, never changed in place, and Vue is not to
 * walk into it.
 */
function useFamilyFetched() {
  return useState<Family | null>('family', () => shallowRef(null))
}

/** The request that is out, so that two callers at once share it. Only ever set in the browser. */
let loading: Promise<void> | undefined

/**
 * Fetches the data when the caller is mounted, unless this visit already has it. For the layout,
 * which is the one place that asks: `error` is why the last try failed, `trouble` is a file
 * that came but cannot be read (another version, or not whole), `refresh` tries again.
 */
export function useFamilyLoad() {
  const fetched = useFamilyFetched()
  const error = useState<unknown>('family-error', () => shallowRef(null))
  const trouble = useState<DataTrouble | null>('family-trouble', () => shallowRef(null))

  function load(): Promise<void> {
    if (!import.meta.client) return Promise.resolve()
    error.value = null
    trouble.value = null
    loading ??= $fetch<unknown>('/api/family')
      .then((raw) => {
        trouble.value = dataTrouble(raw)
        if (trouble.value) console.warn(trouble.value.hint)
        else fetched.value = raw as Family
      })
      .catch((reason: unknown) => {
        error.value = reason
      })
      .finally(() => {
        loading = undefined
      })
    return loading
  }

  // On mount, so never on the server, and one move between pages does not ask again.
  onMounted(() => {
    if (!fetched.value) load()
  })

  return { error, trouble, refresh: load }
}

/** The family's data as the chosen sibling reads it; undefined until it has loaded. Reads only. */
export function useFamily() {
  const fetched = useFamilyFetched()
  const sibling = useSiblingKey()
  const data = computed(() => (fetched.value ? familyAs(fetched.value, sibling.value) : undefined))
  return { data }
}
