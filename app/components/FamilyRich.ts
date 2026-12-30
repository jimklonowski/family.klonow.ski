// The research folder's prose: blank-line paragraphs with **bold**, *emphasis*, `code` and
// links. [[A-4|Leonard]] opens a person; a note, a place or an old amount of money
// ([[note:cooper|...]], [[place:there|...]], [[$12@1925|...]]) opens a card over the words
// (NotePop), and so does the first mention of a word a note lists as its own. Built as elements,
// never as an HTML string.
//
// A render function and not a template on purpose: a template would put whitespace between the
// pieces of a sentence (a name's link and the "'s" after it), and a formatter could add more.
import type { PropType, VNodeChild } from 'vue'
import CopyCode from './CopyCode.vue'
import MoneyCard from './MoneyCard.vue'
import NoteCard from './NoteCard.vue'
import NotePop from './NotePop.vue'
import PersonCard from './PersonCard.vue'
import PlaceCard from './PlaceCard.vue'

export default defineComponent({
  name: 'FamilyRich',
  props: {
    text: { type: String, default: '' },
    /** One run of text inside the caller's own element, instead of <p> paragraphs. */
    inline: { type: Boolean, default: false },
    /** `code` is something to type or a file name: each becomes a button that copies it. */
    copy: { type: Boolean, default: false },
    /** Cards not to open from this text, as `note:id` or `place:id`: the one it is the body of. */
    skip: { type: Array as PropType<string[]>, default: () => [] }
  },
  setup(props) {
    const family = useLoadedFamily()
    const ui = useFamilyUi()
    // Inside a card, how deep: the last card allowed is plain text all through.
    const depth = inject(NOTE_POP, null)?.depth ?? 0
    const cards = depth < NOTE_POP_DEPTH

    const paras = computed(() => {
      const split = (props.inline ? [props.text] : paragraphs(props.text)).map(p => richSegments(p, family.value))
      return cards ? withNotes(split, noteMatcher(family.value), props.skip) : split
    })

    function person(s: RichSegment, id: PersonId): VNodeChild {
      const open = (e: Event) => {
        e.preventDefault()
        ui.openPerson(id)
      }
      const link = {
        class: 'plink',
        onClick: open,
        onKeydown: (e: KeyboardEvent) => {
          if (e.key === 'Enter') open(e)
        }
      }
      const who = family.value.people[id]
      if (!cards || !who) return h('a', { ...link, role: 'button', tabindex: 0 }, s.text)
      // A mouse resting on the name shows who it is; the click still opens the panel.
      return h(NotePop, { ...link, peek: true }, { default: () => s.text, card: ({ close }: { close: () => void }) => h(PersonCard, { person: who, onOpened: close }) })
    }

    /** The words with their card, or the words alone where there is no card to show. */
    function card(s: RichSegment): VNodeChild {
      if (!cards) return s.text
      const words = () => s.text
      const note = s.kind === 'note' && s.ref ? family.value.notes?.[s.ref] : undefined
      if (note) return h(NotePop, { label: note.label }, { default: words, card: () => h(NoteCard, { note }) })
      const place = s.kind === 'place' && s.ref ? family.value.places[s.ref] : undefined
      if (place) return h(NotePop, { label: 'Place' }, { default: words, card: () => h(PlaceCard, { place }) })
      const money = s.money
      if (money) return h(NotePop, { label: 'Money' }, { default: words, card: () => h(MoneyCard, { money }) })
      return s.text
    }

    function segment(s: RichSegment): VNodeChild {
      if (s.kind === 'person' && s.person) return person(s, s.person)
      // A bold or emphasised run that holds links is drawn piece by piece, each link still a link.
      const inside = s.parts ? s.parts.map(segment) : s.text
      if (s.kind === 'bold') return h('strong', { class: 'font-semibold text-hi' }, inside)
      if (s.kind === 'em') return h('em', inside)
      if (s.kind === 'code') return props.copy ? h(CopyCode, { text: s.text }) : h('code', { class: 'font-mono text-small text-hi' }, s.text)
      if (s.kind === 'note' || s.kind === 'place' || s.kind === 'money') return card(s)
      return s.text
    }

    return () => {
      if (props.inline) return h('span', paras.value[0]?.map(segment))
      return paras.value.map((p, i) => h('p', { key: i }, p.map(segment)))
    }
  }
})
