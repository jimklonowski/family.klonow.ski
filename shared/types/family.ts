// The shape of family.json, as the research folder's build (site/build.mjs there) writes it. The
// app only reads it: names, dates, stories and captions are written in that folder, never here.

export type LineId = 'klonowski' | 'ott' | 'anderson' | 'perkio'
export type PersonStatus = 'living' | 'complete' | 'partial' | 'low_confidence' | 'open' | 'cold'
/** Ahnentafel id: `A-1` is the person the tree starts from, `A-2n` the father of `A-n`, `A-2n+1` the mother. */
export type PersonId = `A-${number}`

export interface FamilyLine {
  name: string
  from: string
  head: PersonId
}

export interface Person {
  id: PersonId
  /** The Ahnentafel number. */
  n: number
  /** Generation, 1 for the person the tree starts from. */
  gen: number
  line: LineId | null
  relation: string
  status: PersonStatus
  statusLabel: string
  confidence: string
  name: string
  short: string
  given: string
  surname: string
  sex: 'M' | 'F' | ''
  living: boolean
  /** Other spellings, for the search box only: a bag of words, not a list to show. */
  aka: string
  /** Other names and spellings the records use, each fit to show: "Otho", "O. Exemple". */
  names?: string[]
  /** The hard words of their name: ids in `Family.say`. */
  say?: string[]
  /** Where their surname comes from: an id in `Family.origins`. */
  origin?: string
  b: string
  /** Place id of the birth. */
  bp: string
  bpNote: string
  d: string
  dp: string
  bur: string
  lived: string[]
  by: number | null
  dy: number | null
  years: string
  /**
   * Prose with `**bold**`, `*em*` and links: `[[A-4|Leonard]]` to a person, `[[note:cooper|a
   * cooper]]` to a note, `[[place:there|There]]` to a place, and `[[$12@1925|$12]]` for an amount
   * of US dollars in a year (`[[$@1925|$12 a week]]` reads the amount from the words).
   */
  story: string
  note: string
  family: string
  record: string
  need: string
}

/** A place at one time: what it was called and what it was like. */
export interface PlaceTime {
  /** When "then" is, where it helps: "In the 1880s". */
  when?: string
  name: string
  text: string
}

export interface Place {
  id: string
  name: string
  note: string
  /** The place in the family's time, and today: its card in prose and on the Places page. */
  then?: PlaceTime
  now?: PlaceTime
  /** Names that open the place's card where prose mentions them (see `Note.match`). */
  match?: string[]
  /** How to say its name: ids in `Family.say`. */
  say?: string[]
  approx: boolean
  /** Map coordinates, in the map's own units (see FamilyMap). */
  px: number
  py: number
  born: PersonId[]
  died: PersonId[]
  buried: PersonId[]
  lived: PersonId[]
  /** Indexes into `events`. */
  events: number[]
  count: number
}

/**
 * Something the prose mentions and a reader may not know: an old word, a trade, a company, a kind
 * of record. The research folder's site/notes.mjs writes them; the site shows one as a card over
 * the word (NotePop).
 */
export interface Note {
  id: string
  /** What sort of thing it is, in the research folder's own terms: `word`, `trade`, `company`. */
  kind: string
  /** The same as the card's label: "Word", "Trade", "Company". */
  label: string
  title: string
  /** The word as the records write it: in the record's own language, for a translated title. */
  also: string
  /** Prose, marked up like a story. */
  text: string
  /**
   * Words that open this note where prose mentions them, without being marked: the first mention
   * in each text. Prose can also name a note outright, as `[[note:id|the words]]`.
   */
  match: string[]
  /** How to say its old words: ids in `Family.say`. */
  say?: string[]
  /** Somewhere to read more. */
  more?: { label: string, url: string }
}

/** How to say a hard name, place or word: a guide for an English reader, and a clip or two. */
export interface SayWord {
  word: string
  /** "Polish", "German". */
  lang: string
  /** The guide, the stressed part in capitals: "kloh-NOFF-skee". */
  say: string
  /** The clips by voice: paths the gated /evidence route serves. A language may have one only. */
  clips: { woman?: string, man?: string }
}

export interface FamilyEvent {
  i: number
  date: string
  title: string
  text: string
  people: PersonId[]
  place: string
  kind: string
  story?: boolean
  approx?: boolean
  y: number
  sort: string
  line: LineId | null
}

export interface Journey {
  line: LineId
  label: string
  path: string[]
  pts: [number, number][]
  /**
   * The year by which each leg had been made, so one fewer than `path`: "between 1900 and 1914" is
   * 1914. The map's year slider draws a leg from then on. Absent from data built before the slider.
   */
  years?: number[]
  /** The route is a guess, drawn dashed. */
  unsure?: boolean
}

/**
 * Where a document came from: the research folder's words (site/sources.mjs there). The rating is
 * the document's, not the person's; `doubt` is for one not yet shown to be about this family.
 */
export interface ArtifactSource {
  /** The kind of record: "Census page", "Baptism register: an index entry". */
  type: string
  /** What the picture is of: the original, a cutting from it, a typed copy. */
  form: string
  /** Who holds it. */
  where: string
  /** The way back to it, in words. */
  find: string
  links: { label: string, url: string }[]
  trust?: { level: 1 | 2 | 3, label: string, text: string }
  doubt?: { label: string, text: string }
  /**
   * A better picture than this one: how to get it and the name to save it under (`save`), or the
   * `Artifact.file` of the one already collected (`here`).
   */
  better?: { label: string, text: string, save?: string, here?: string }
  /** The `Artifact.file` of the whole page this was cut from. */
  cutFrom?: string
  width?: number
  height?: number
  bytes: number
  /** The day it was added, YYYY-MM-DD. */
  added?: string
}

/**
 * The words of a document (site/transcripts/ there). Plain text, line for line, with no markup:
 * [square brackets] are the transcriber's, and [?] a doubtful reading.
 */
export interface Transcript {
  /** Which part of the document this is: "The whole certificate", "The family's entry, no. 13". */
  covers: string
  language: string
  text: string
  /** A translation, when the record is not in English. */
  english?: string
  /** Readings that could be otherwise, each with why. */
  doubts?: string[]
}

export interface Artifact {
  i: number
  file: string
  /** `evidence/<folder>/<file>`: served by the gated /evidence route. */
  src: string
  thumb: string
  folder: string
  kind: string
  year: number | null
  title: string
  caption: string
  look: string
  credit: string
  people: PersonId[]
  line: LineId | null
  /** Absent from data built before the research folder wrote it. */
  source?: ArtifactSource
  /** Absent for a photograph with no words, and from data built before there were any. */
  transcript?: Transcript
}

export interface WantedDocument {
  line: LineId
  people: PersonId[]
  by: 'you' | 'claude' | 'mail' | 'family'
  byLabel: string
  folder: string
  file: string
  what: string
  where: string
}

export interface DnaComparison {
  updated: string
  groups: Record<string, { name: string, color: string }>
  rows: { label: string, parts: [string, number][] }[]
}

export interface SummaryChapter {
  id: string
  title: string
  text: string
  after: string
  /** The family line the chapter is about. */
  line?: LineId
  /** Show the DNA comparison after the text. */
  dna?: boolean
  /** A numbered list after the text. */
  list?: string[]
}

/** One place to look for a task's record: a link, and the same search in words. */
export interface TaskSearch {
  label: string
  url: string
  /** What to type if the link opens an empty form. `code` marks each value. */
  type: string
  note: string
}

/** A file a task asks for, under `evidence/<folder>/` in the research folder. */
export interface TaskFile {
  folder: string
  file: string
  /** Already saved: the task stays open for its other files. */
  have: boolean
}

/** One record to find by hand: where to search, what to read on the page, what to save. */
export interface ResearchTask {
  id: string
  /** The id of one of `Research.groups`. */
  group: string
  title: string
  /** What finding it would open; empty for a task that only fills in detail. */
  opens: string
  line: LineId | null
  people: PersonId[]
  go: TaskSearch[]
  look: string
  files: TaskFile[]
}

/** How far back one branch goes today, and what would take it further. */
export interface ResearchLine {
  name: string
  back: string
  record: string
  reach: string
  line: LineId
}

/** A way forward that is not a search: a letter, a membership, a DNA test. */
export interface ResearchSection {
  id: string
  title: string
  intro: string
  items: { text: string, steps: string[] }[]
}

/** Questions for one side of the family, grouped by who they are about. */
export interface QuestionBranch {
  title: string
  who: string
  groups: {
    about: string
    /** `key`: a question the tree is stuck on. */
    ask: { text: string, key: boolean }[]
  }[]
}

/**
 * The research tasks, as the research folder's site/research-tasks.mjs writes them. Prose here
 * also uses `code` for something to type or a file name.
 */
export interface Research {
  intro: string
  howTo: string[]
  tips: string[]
  lines: ResearchLine[]
  /** The lists the tasks come in, in order. `numbered`: its tasks are in order of importance. */
  groups: { id: string, title: string, note: string, numbered: boolean }[]
  /** The tasks still open, in the order that grows the tree fastest. */
  tasks: ResearchTask[]
  /** How many tasks have been done and dropped from the list. */
  found: number
  sections: ResearchSection[]
  /** How to ask the family's questions. */
  asking: string[]
  questions: QuestionBranch[]
  keepsakes: { title: string, items: string[] }
}

export type UpdateKind = 'document' | 'person' | 'story' | 'correction' | 'site'

/** One change to the site, as the research folder's site/updates.mjs records it. */
export interface FamilyUpdate {
  /** Stays the same from one build to the next: a device remembers which one its PDF reached. */
  id: string
  /** The day, as YYYY-MM-DD. */
  date: string
  kind: UpdateKind
  kindLabel: string
  title: string
  /** Prose, marked up like a story. */
  text: string
  people: PersonId[]
  /** The documents it added, by `Artifact.file`. */
  files: string[]
  /** Whether the PDFs differ for it. False for something new on the site itself. */
  book: boolean
}

/**
 * Someone the tree can be read as starting from. A brother and his sisters have the same
 * ancestors, so the research folder's build writes the data once, for the first of them, and for
 * each of the others only what differs: another name at `A-1`, and the prose that names them.
 */
export interface Sibling {
  /** What the reader's choice is kept under. */
  key: string
  name: string
  given: string
  /** Laid over the data by `overlaid` (app/utils/siblings.ts). Empty for the first sibling. */
  patch: unknown
}

export interface Family {
  /**
   * Which shape of the file this is: checked on load against the one this build reads
   * (shared/utils/dataVersion.ts). Absent from data built before there was a number, which is 1.
   */
  version?: number
  title: string
  subtitle: string
  updated: string
  lines: Record<LineId, FamilyLine>
  stats: {
    people: number
    generations: number
    documents: number
    earliest: number
    wanted: number
    counts: Partial<Record<PersonStatus, number>>
  }
  people: Record<PersonId, Person>
  places: Record<string, Place>
  events: FamilyEvent[]
  journeys: Journey[]
  artifacts: Artifact[]
  wanted: WantedDocument[]
  dna: DnaComparison
  summary: SummaryChapter[]
  statusLabels: Record<PersonStatus, string>
  /** The Tasks page. Absent from data built before the research folder wrote it. */
  research?: Research
  /** What has changed, newest first: the Updates page. Absent from data built before the log. */
  updates?: FamilyUpdate[]
  /** The notes behind the dotted words, by id. Absent from data built before there were any. */
  notes?: Record<string, Note>
  /** How to say the hard words, by id. Absent from data built before there were any. */
  say?: Record<string, SayWord>
  /** Where the surnames come from, by id: prose like a story's. */
  origins?: Record<string, string>
  /** Who the tree can start from, when there is more than one; the first is the data as written. */
  siblings?: Sibling[]
  /** The world map's land outlines, as SVG path data in the same units as a place's px/py. */
  map: { paths: string[] }
}
