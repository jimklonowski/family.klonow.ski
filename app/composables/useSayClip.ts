// Plays the clips of SayIt, one at a time. A clip is fetched whole and played from memory: Safari
// plays a sound from an address only if the server can send it in parts, which ours does not.
const clips = new Map<string, Promise<string>>()
let player: HTMLAudioElement | undefined

/** The clip as an address in this browser's memory. */
function load(src: string): Promise<string> {
  let url = clips.get(src)
  if (!url) {
    url = $fetch<Blob>(src, { responseType: 'blob' }).then(blob => URL.createObjectURL(blob))
    clips.set(src, url)
    // A failed fetch is not kept: the next tap tries again.
    url.catch(() => clips.delete(src))
  }
  return url
}

export function useSayClip() {
  /** The clip being played, or ''. */
  const playing = useState<string>('ui-say-playing', () => '')
  /** The last clip that would not play, or ''. */
  const failed = useState<string>('ui-say-failed', () => '')

  function ready(all: string[]) {
    if (import.meta.client) for (const src of all) load(src).catch(() => {})
  }

  async function play(src: string) {
    player ??= new Audio()
    const audio = player
    audio.pause()
    playing.value = src
    failed.value = ''
    const done = () => {
      if (playing.value === src) playing.value = ''
    }
    try {
      const url = await load(src)
      // Another button was pressed while this one was loading.
      if (playing.value !== src) return
      audio.src = url
      audio.onended = done
      await audio.play()
    }
    catch {
      // Stopped by the next clip, or really refused: only the second is worth showing.
      if (playing.value === src) failed.value = src
      done()
    }
  }

  return { playing, failed, ready, play }
}
