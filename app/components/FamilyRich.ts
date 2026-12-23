// The research folder's prose: blank-line paragraphs with **bold**, *emphasis*, `code` and
// [[A-4|Leonard]] links that open a person. Built as elements, never as an HTML string.
//
// A render function and not a template on purpose: a template would put whitespace between the
// pieces of a sentence (a name's link and the "'s" after it), and a formatter could add more.
import type { VNodeChild } from 'vue'
import CopyCode from './CopyCode.vue'

export default defineComponent({
  name: 'FamilyRich',
  props: {
    text: { type: String, default: '' },
    /** One run of text inside the caller's own element, instead of <p> paragraphs. */
    inline: { type: Boolean, default: false },
    /** `code` is something to type or a file name: each becomes a button that copies it. */
    copy: { type: Boolean, default: false }
  },
  setup(props) {
    const family = useLoadedFamily()
    const ui = useFamilyUi()

    function segment(s: RichSegment): VNodeChild {
      if (s.kind === 'person' && s.person) {
        const id = s.person
        const open = (e: Event) => {
          e.preventDefault()
          ui.openPerson(id)
        }
        return h('a', {
          class: 'plink',
          role: 'button',
          tabindex: 0,
          onClick: open,
          onKeydown: (e: KeyboardEvent) => {
            if (e.key === 'Enter') open(e)
          }
        }, s.text)
      }
      if (s.kind === 'bold') return h('strong', { class: 'font-semibold text-hi' }, s.text)
      if (s.kind === 'em') return h('em', s.text)
      if (s.kind === 'code') return props.copy ? h(CopyCode, { text: s.text }) : h('code', { class: 'font-mono text-small text-hi' }, s.text)
      return s.text
    }

    return () => {
      const people = family.value.people as Record<string, Person>
      if (props.inline) return h('span', richSegments(props.text, people).map(segment))
      return paragraphs(props.text).map((p, i) => h('p', { key: i }, richSegments(p, people).map(segment)))
    }
  }
})
