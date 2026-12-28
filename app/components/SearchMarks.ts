// A search result's words, with the ones searched for marked. A render function and not a
// template for the reason FamilyRich is one: a template would put a space between the pieces.
import type { PropType } from 'vue'

export default defineComponent({
  name: 'SearchMarks',
  props: {
    parts: { type: Array as PropType<readonly Marked[]>, required: true }
  },
  setup(props) {
    return () => props.parts.map((part, i) => (part.hit
      ? h('mark', { key: i, class: 'bg-transparent font-semibold text-accent' }, part.text)
      : part.text))
  }
})
