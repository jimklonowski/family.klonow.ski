// What the cards over the prose (NotePop) share: how deep one is nested, and how many are open.
import type { InjectionKey } from 'vue'

/** What a card gives the cards opened from inside it. */
export interface NotePopParent {
  /** 1 for a card opened from the page, 2 for one opened from inside that card. */
  depth: number
  /** A card inside this one has opened (+1) or shut (-1): while one is open, this one stays. */
  hold: (change: 1 | -1) => void
}

export const NOTE_POP: InjectionKey<NotePopParent> = Symbol('note-pop')

/** A card can open a card, and that one another; no further. */
export const NOTE_POP_DEPTH = 3

// Where the mouse pointer last was. When the page scrolls or reflows under a pointer that is not
// moving, the browser still says the pointer "entered" whatever slid beneath it; a card should
// open only when the reader moved onto the words. The window hears each move before the words do.
let pointerAt: [number, number] | null = null
if (import.meta.client) {
  window.addEventListener('pointermove', (e) => {
    pointerAt = [e.clientX, e.clientY]
  }, { capture: true, passive: true })
}

/** Whether this pointer event is somewhere other than where the pointer last was. */
export function pointerMoved(e: PointerEvent): boolean {
  return !pointerAt || pointerAt[0] !== e.clientX || pointerAt[1] !== e.clientY
}

/** How many cards are open. The layout reads it: Escape shuts a card before the person panel. */
export function useOpenNotes() {
  return useState<number>('ui-notes-open', () => 0)
}
