// The hard words of a name, a place or a note, ready to show: see SayIt.

export interface SayLine extends Omit<SayWord, 'clips'> {
  voices: { who: 'woman' | 'man', src: string }[]
}

/** The words these ids name, each with the voices there are for it. An id nobody knows is left out. */
export function sayWords(ids: readonly string[] | undefined, from: Pick<Family, 'say'>): SayLine[] {
  const all = from.say
  if (!all) return []
  return (ids ?? []).filter(id => Object.hasOwn(all, id)).map((id) => {
    const { clips, ...word } = all[id]!
    const voices = (['woman', 'man'] as const).flatMap(who => (clips[who] ? [{ who, src: `/${clips[who]}` }] : []))
    return { ...word, voices }
  })
}
