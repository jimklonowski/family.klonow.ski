// The way from the person the tree starts from up to one ancestor, a parent at a time, and which
// of those steps is the least sure. No state: tests/descent.test.mjs runs it in Node.
import { personN } from './familyText.ts'

/**
 * How sure one step is. The research folder grades each person by the weakest link their place in
 * the tree depends on, being the parent of the person one step down among them, so a person's
 * `confidence` is the grade of the step that reaches them.
 */
export type Grade = 'low' | 'medium' | 'high'

export const GRADES: Record<Grade, { label: string, text: string }> = {
  low: { label: 'Unproven', text: 'The records found so far do not settle it.' },
  medium: { label: 'Probable', text: 'The evidence is good, but another record is still wanted.' },
  high: { label: 'Well supported', text: '' }
}

export interface DescentStep {
  /** The parent this step reaches. */
  p: Person
  /** Whose parent they are. */
  child: Person
  role: 'father' | 'mother'
  /** Null for a living person: they are names only, and not graded. */
  grade: Grade | null
}

/** Every step from the start of the tree to this person, the nearest first. Empty at the start. */
export function descentTo(family: Family, n: number): DescentStep[] {
  const steps: DescentStep[] = []
  for (let at = n; at > 1; at >>= 1) {
    const p = personN(family, at)
    const child = personN(family, at >> 1)
    if (!p || !child) return []
    const grade = !p.living && Object.hasOwn(GRADES, p.confidence) ? p.confidence as Grade : null
    steps.unshift({ p, child, role: at % 2 ? 'mother' : 'father', grade })
  }
  return steps
}

/**
 * The step the whole line depends on: the lowest grade, and of equals the nearest, since every
 * step after it rests on it too. `others` counts the rest of that grade. Null with nothing graded.
 */
export function weakestStep(steps: readonly DescentStep[]): { step: DescentStep, index: number, grade: Grade, others: number } | null {
  for (const grade of ['low', 'medium', 'high'] as const) {
    const index = steps.findIndex(s => s.grade === grade)
    if (index >= 0) return { step: steps[index]!, index, grade, others: steps.filter(s => s.grade === grade).length - 1 }
  }
  return null
}
