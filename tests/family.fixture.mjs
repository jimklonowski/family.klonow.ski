// A made-up family for the tests: seven invented people, two invented siblings. Nothing here is
// anyone real; the real family's data never enters this repository (see CLAUDE.md).

const person = (n, gen, line, given, surname, more = {}) => ({
  id: `A-${n}`, n, gen, line, relation: more.relation ?? 'Ancestor', status: 'partial', statusLabel: 'Documented, with gaps', confidence: 'medium',
  name: `${given} ${surname}`, short: `${given} ${surname}`, given, surname, sex: n % 2 ? 'F' : 'M', living: false, aka: '',
  b: '', bp: '', bpNote: '', d: '', dp: '', bur: '', lived: [], by: null, dy: null, years: '',
  story: '', note: '', family: '', record: '', need: '', ...more
})

export function exampleFamily() {
  const people = Object.fromEntries([
    person(1, 1, 'root', 'Pat', 'Example', { relation: 'Subject', status: 'living', living: true, sex: 'M', bp: 'here', story: 'Everything here runs backward from Pat.' }),
    person(2, 2, 'root', 'Sam', 'Example', { relation: 'Father', status: 'living', living: true }),
    person(3, 2, 'root', 'Kim', 'Sample', { relation: 'Mother', status: 'living', living: true }),
    person(4, 3, 'klonowski', 'Otto', 'Example', {
      relation: 'Paternal grandfather', status: 'complete', statusLabel: 'Well documented', b: '1 Jan 1900', bp: 'there', d: '2 Feb 1980', bur: 'here', lived: ['here'],
      by: 1900, dy: 1980, years: '1900–1980', story: 'A **baker**, married to [[A-5|Ida]].\n\nHe crossed the sea *once*.', note: 'His birthplace rests on one letter.',
      family: 'Two brothers.', record: 'A census page and a stone.', need: 'His baptism.'
    }),
    person(5, 3, 'ott', 'Ida', 'Specimen', { relation: 'Paternal grandmother', status: 'low_confidence', statusLabel: 'Unproven', years: 'b. 1902', by: 1902 }),
    person(6, 3, 'anderson', 'Lars', 'Sample', { relation: 'Maternal grandfather', status: 'cold', statusLabel: 'Trail ends here' }),
    person(7, 3, 'perkio', 'Aino', 'Pattern', { relation: 'Maternal grandmother' })
  ].map(p => [p.id, p]))

  const family = {
    title: 'The Example family',
    subtitle: 'The ancestors of Pat Example',
    updated: '1 January 2000',
    lines: {
      klonowski: { name: 'Example', from: 'there', head: 'A-4' },
      ott: { name: 'Specimen', from: 'elsewhere', head: 'A-5' },
      anderson: { name: 'Sample', from: 'not yet traced', head: 'A-6' },
      perkio: { name: 'Pattern', from: 'the north', head: 'A-7' }
    },
    stats: { people: 7, generations: 3, documents: 1, earliest: 1900, wanted: 0, counts: { living: 3, complete: 1, partial: 1, low_confidence: 1, cold: 1 } },
    people,
    places: {
      here: { id: 'here', name: 'Here, Somewhere', note: 'A town.', approx: false, px: 92, py: 120, born: ['A-1'], died: [], buried: ['A-4'], lived: ['A-4'], events: [1], count: 2 },
      there: { id: 'there', name: 'There, Elsewhere', note: '', approx: true, px: 200, py: 105, born: ['A-4'], died: [], buried: [], lived: [], events: [0], count: 1 }
    },
    events: [
      { i: 0, date: '1 Jan 1900', title: 'Otto Example is born', text: '', people: ['A-4'], place: 'there', kind: 'birth', y: 1900, sort: '1900-01-01', line: 'klonowski' },
      { i: 1, date: '1925', title: 'The crossing', text: '[[A-4|Otto]] sails for Pat\'s country.\n\nHe never goes back.', people: ['A-4'], place: 'here', kind: 'arrival', story: true, y: 1925, sort: '1925-00-00', line: 'klonowski' }
    ],
    journeys: [{ line: 'klonowski', label: 'Otto', path: ['there', 'here'], pts: [[200, 105], [92, 120]], unsure: true }],
    artifacts: [{ i: 0, file: 'A4-1925-list.jpg', src: 'evidence/papers/A4-1925-list.jpg', thumb: '', folder: 'papers', kind: 'Papers', year: 1925, title: 'A passenger list', caption: 'One line of it.', look: 'Line 12.', credit: 'An archive', people: ['A-4'], line: 'klonowski' }],
    wanted: [],
    dna: {
      updated: 'A test, as updated last year',
      groups: { a: { name: 'One', color: 'klonowski' }, b: { name: 'Other', color: 'grey' } },
      rows: [{ label: 'What the family said', parts: [['a', 50], ['b', 50]] }, { label: 'What the test says', parts: [['a', 96], ['b', 4]] }]
    },
    summary: [
      { id: 'short', title: 'The short version', text: 'Pat Example\'s family comes down four lines. [[A-4|Otto]] is the **first**.', after: '' },
      { id: 'dna', title: 'The test', text: 'Two accounts.', after: 'They differ.', dna: true },
      { id: 'next', title: 'Next', text: 'In order:', after: '', line: 'klonowski', list: ['**A baptism.** It names the parents.'] }
    ],
    statusLabels: { living: 'Living', complete: 'Well documented', partial: 'Documented, with gaps', low_confidence: 'Unproven', open: 'Not yet researched', cold: 'Trail ends here' },
    research: {
      intro: 'In order of what each opens.',
      howTo: ['Use the link.', 'Save it as **JPG**, named as under `Save as`.'],
      tips: ['`*` stands for any letters, so `Exampl*` finds Example.'],
      lines: [{ name: 'Example (Elsewhere)', back: 'Otto, born 1900', record: 'His baptism', reach: 'The 1700s.', line: 'klonowski' }],
      groups: [{ id: 'start', title: 'Start here', note: '', numbered: true }, { id: 'more', title: 'The rest', note: 'These fill in detail.', numbered: false }],
      tasks: [
        {
          id: 'a4-1900-baptism', group: 'start', title: 'Otto\'s baptism, 1900', opens: 'His parents.', line: 'klonowski', people: ['A-4'],
          go: [{ label: 'An archive', url: 'https://archive.example/search?q=Otto', type: 'First name `Otto`, Last name `Exampl*`', note: '' }],
          look: 'Both parents\' names.', files: [{ folder: 'papers', file: 'A4-1900-baptism.jpg', have: false }]
        },
        {
          id: 'a4-a5-1924-marriage', group: 'start', title: 'Otto and Ida\'s marriage', opens: 'Her parents.', line: 'klonowski', people: ['A-4', 'A-5'],
          go: [{ label: 'An index', url: 'https://index.example/', type: '', note: 'Indexed under another spelling.' }],
          look: 'The date.', files: [{ folder: 'papers', file: 'A4-A5-1924-marriage.jpg', have: true }, { folder: 'papers', file: 'A4-A5-1924-marriage-p2.jpg', have: false }]
        },
        {
          id: 'a-list-of-graves', group: 'more', title: 'A list of graves', opens: '', line: null, people: [],
          go: [{ label: 'A cemetery', url: 'https://graves.example/', type: 'Last name `Sample`', note: '' }], look: 'Who shares the lot.', files: []
        },
        {
          id: 'a7-1930-census', group: 'more', title: 'Aino in a census', opens: '', line: 'perkio', people: ['A-7'],
          go: [{ label: 'A census', url: 'https://census.example/', type: '', note: '' }], look: 'Her age.', files: [{ folder: 'census', file: 'A7-1930-census.jpg', have: false }]
        }
      ],
      found: 2,
      sections: [{ id: 'letters', title: 'By letter', intro: '', items: [{ text: '**A clerk.** One certificate. Save as `evidence/papers/A6-death.jpg`.', steps: [] }, { text: '**A test.** Three things:', steps: ['The list.', 'The file.'] }] }],
      asking: ['Let people wander.'],
      questions: [{ title: 'Questions for one side', who: 'The oldest of them.', groups: [{ about: 'Otto and Ida', ask: [{ text: 'Where was Otto from?', key: true }, { text: 'Was there a brother?', key: false }] }] }],
      keepsakes: { title: 'Photographs and papers', items: ['**Photographs.** Front and back.'] }
    },
    // Newest first, as the research build writes them.
    updates: [
      { id: '2000-03-01-a-new-page', date: '2000-03-01', kind: 'site', kindLabel: 'The site', title: 'A new page', text: 'Something new the site can do.', people: [], files: [], book: false },
      { id: '2000-02-01-a-passenger-list', date: '2000-02-01', kind: 'document', kindLabel: 'Document', title: 'A passenger list', text: '[[A-4|Otto]] is on **line 12**.', people: ['A-4'], files: ['A4-1925-list.jpg'], book: true },
      { id: '2000-02-01-a-date-corrected', date: '2000-02-01', kind: 'correction', kindLabel: 'Correction', title: 'A date corrected', text: 'Ida was born in 1902.', people: ['A-5'], files: [], book: true },
      { id: '2000-01-01-the-history-opens', date: '2000-01-01', kind: 'site', kindLabel: 'The site', title: 'The history opens', text: 'Seven people.', people: [], files: [], book: true }
    ],
    map: { paths: ['M80,100L120,100L120,140L80,140Z', 'M190,95L215,95L215,118L190,118Z', 'M300,10L310,10L310,20Z'] }
  }

  // As the research build writes them: the first sibling is the data itself, the second only
  // what differs.
  family.siblings = [
    { key: 'pat', name: 'Pat Example', given: 'Pat', patch: {} },
    {
      key: 'robin', name: 'Robin Example', given: 'Robin',
      patch: {
        subtitle: 'The ancestors of Robin Example',
        people: { 'A-1': { name: 'Robin Example', short: 'Robin Example', given: 'Robin', sex: 'F', bp: '', story: 'Everything here runs backward from Robin.' } },
        places: { here: { born: [], count: 1 } },
        events: { 1: { text: '[[A-4|Otto]] sails for Robin\'s country.\n\nHe never goes back.' } },
        summary: { 0: { text: 'Robin Example\'s family comes down four lines. [[A-4|Otto]] is the **first**.' } }
      }
    }
  ]
  return family
}
