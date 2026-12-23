// The family's data, from GET /api/family. Fetched once, in the browser only (`server: false`):
// it never enters server-rendered HTML or the page's payload. Every page shares the one copy
// under the `family` key.
export function useFamily() {
  return useFetch<Family>('/api/family', {
    key: 'family',
    server: false,
    lazy: true,
    // One fetch per visit: a route change must not ask again.
    getCachedData: (key, nuxtApp) => nuxtApp.payload.data[key] ?? nuxtApp.static.data[key]
  })
}
