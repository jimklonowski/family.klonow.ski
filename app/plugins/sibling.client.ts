// Whose tree this device last chose (useSibling), put back before the family's data arrives.
export default defineNuxtPlugin(() => {
  useSiblingKey().value = storedSiblingKey()
})
