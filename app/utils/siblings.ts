// The same tree read as another brother or sister: the family's data with that sibling's patch
// laid over it. The research folder's build writes the patches (`diff` in its site/build.mjs);
// the names and the wording are all there, none here.

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/**
 * `base` with `patch` laid over it, as a new value: `base` is not changed, and whatever the patch
 * does not reach is shared with it. A patch is shaped like the data. An object in it holds only
 * the keys that differ; over a list it is keyed by position; anything else replaces what is there.
 */
export function overlaid<T>(base: T, patch: unknown): T {
  if (patch === undefined) return base
  if (!isPlainObject(patch) || typeof base !== 'object' || base === null) return patch as T
  const out = (Array.isArray(base) ? [...base] : { ...base }) as Record<string, unknown>
  for (const [key, value] of Object.entries(patch)) {
    // A patch comes from the family's own bucket, but a key is still only ever a key.
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue
    out[key] = overlaid(out[key], value)
  }
  return out as T
}

// One copy per sibling for as long as the fetched data lives: every component that reads the
// family gets the same object.
const copies = new WeakMap<Family, Map<string, Family>>()

/** The family's data as the sibling with this key reads it; as written when there is none. */
export function familyAs(family: Family, key: string): Family {
  const sibling = family.siblings?.find(s => s.key === key)
  if (!sibling || !isPlainObject(sibling.patch) || !Object.keys(sibling.patch).length) return family
  let made = copies.get(family)
  if (!made) copies.set(family, made = new Map())
  let copy = made.get(key)
  if (!copy) made.set(key, copy = overlaid(family, sibling.patch))
  return copy
}
