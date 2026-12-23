// The Tasks page's arithmetic: which family lines a task touches, which tasks a choice leaves,
// and the number a task is known by. Pure, so node can test it.
import { LINE_IDS } from './familyText.ts'

/** The family lines a task touches: its own and those of everyone it is about, in the usual order. */
export function taskLines(task: ResearchTask, people: Record<string, Person>): LineId[] {
  const lines = new Set<string | null>([task.line, ...task.people.map(id => people[id]?.line ?? null)])
  return LINE_IDS.filter(line => lines.has(line))
}

/** The open tasks about one person, or (without one) on one family line; all of them for 'all'. */
export function tasksShown(family: Family, choice: { line?: LineId | 'all', person?: string }): ResearchTask[] {
  const tasks = family.research?.tasks ?? []
  if (choice.person) return tasks.filter(t => (t.people as string[]).includes(choice.person!))
  const line = choice.line
  if (!line || line === 'all') return tasks
  return tasks.filter(t => taskLines(t, family.people).includes(line))
}

/**
 * The number each task of a numbered list is known by: its place in that list as written, so a
 * task keeps its number when the page shows only some of them.
 */
export function taskNumbers(research: Research): Record<string, number> {
  const out: Record<string, number> = {}
  for (const group of research.groups) {
    if (!group.numbered) continue
    research.tasks.filter(t => t.group === group.id).forEach((t, i) => (out[t.id] = i + 1))
  }
  return out
}
