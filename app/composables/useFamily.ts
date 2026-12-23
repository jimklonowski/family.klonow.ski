// The family's data, from GET /api/family. Fetched once, in the browser only (`server: false`):
// it never enters server-rendered HTML or the page's payload. Every page shares the one copy
// under the `family` key.
//
// What a page reads is that data as the chosen brother or sister reads it (useSibling): the same
// tree with their name at its start.
export function useFamily() {
  const { data: fetched, error, refresh } = useFetch<Family>('/api/family', {
    key: 'family',
    server: false,
    lazy: true,
    // One fetch per visit: a route change must not ask again.
    getCachedData: (key, nuxtApp) => nuxtApp.payload.data[key] ?? nuxtApp.static.data[key]
  })
  const sibling = useSiblingKey()
  const data = computed(() => (fetched.value ? familyAs(fetched.value, sibling.value) : undefined))
  return { data, error, refresh }
}
