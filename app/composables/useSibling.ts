// Whose tree this is. A brother and his sisters have the same ancestors, so each can read the
// site (and download it) with their own name at the start. Who they are comes with the family's
// data (`family.siblings`); the choice is kept on the device, so it is made once.

const STORE = 'family:sibling'

/** The chosen sibling's key; '' is the first, the one the data is written for. */
export function useSiblingKey() {
  return useState<string>('sibling', () => '')
}

/** What this device chose last time (app/plugins/sibling.client.ts reads it once, at the start). */
export function storedSiblingKey(): string {
  try {
    return localStorage.getItem(STORE) ?? ''
  }
  catch {
    // Storage is off (a private window, a strict setting): the choice lasts for this visit.
    return ''
  }
}

export function useSibling() {
  const key = useSiblingKey()
  const { data: family } = useFamily()

  const siblings = computed(() => family.value?.siblings ?? [])
  const current = computed(() => siblings.value.find(s => s.key === key.value) ?? siblings.value[0])

  function choose(next: string) {
    key.value = next
    try {
      localStorage.setItem(STORE, next)
    }
    catch {
      // As above: without storage the choice still holds until the page is closed.
    }
  }

  return { siblings, current, choose }
}
