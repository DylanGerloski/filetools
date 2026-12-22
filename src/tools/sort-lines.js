'use strict';

module.exports = {
  slug: 'sort-lines',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-14',
  navLabel: 'Sort CSV or Lines',
  h1: 'Sort a CSV by Column, or a List',
  title: 'Sort a CSV by Column, or Sort Lines of Text',
  metaDescription: 'Sort a CSV by any column, as numbers or A to Z, up or down, with the header kept on top. Or paste a plain list and sort its lines. Nothing is uploaded.',
  deck: 'Drop a .csv or .txt file, or paste a list, and sort it by any column, as numbers or as text, up or down.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'By any column, as numbers or A to Z',
  rank: 3,
  clientEntry: 'sortLines',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'text',
  folder: 'text',
  mark: { verb: 'sort', ink: 'text' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-list.txt', type: 'text/plain' },
  mode: 'sort-lines',
  fileTypeLabel: 'text or CSV file',
  accepts: '.txt,.csv,text/plain,text/csv',
  multiple: false,
  pasteInput: {
    label: 'Or paste a list',
    placeholder: 'banana\napple\ncherry',
    buttonLabel: 'Sort',
  },
  howSteps: [
    'Choose or drop a CSV or text file, or paste a list.',
    'Pick the column to sort by, and up or down.',
    'Download the result.',
  ],
  faqs: [
    {
      q: 'How do I sort a CSV by column?',
      answerHtml: 'Drop it here and choose the column by its name. The header row stays on top.',
    },
    {
      q: 'Can it sort by date?',
      answerHtml: 'Yes, with or without a time after them. Dates like <code>2026-03-15</code> or <code>March 15, 2026</code> always sort correctly. For <code>3/15/2026</code> it works out from your data whether the month or the day comes first. If nothing in the column settles that, it reads the month first, and you can change it under “Sort as”.',
    },
    {
      q: 'Why do sorted lists so often put 10 before 9?',
      answerHtml: 'Because they are compared letter by letter, and 1 comes before 9. Here a column of numbers is sorted as numbers, prices like <code>$1,200.50</code> included, and in ordinary text “item 9” comes before “item 10”.',
    },
    {
      q: 'Can I sort by two columns?',
      answerHtml: 'Yes, in <a href="/pipes/">Pipes</a>. Sort by the less important column first: <code>sort --by amount | sort --by city</code> gives you cities in order, with amounts in order inside each city.',
    },
    {
      q: 'Where do empty cells go?',
      answerHtml: 'To the end, whichever way you sort.',
    },
    {
      q: 'Does it change my rows?',
      answerHtml: 'No. Rows are moved, not rewritten. Each comes out with the quotes and separators it went in with.',
    },
  ],
  relatedSlugs: ['remove-duplicate-lines', 'html-table-to-csv', 'word-frequency-counter', 'base64-encode-decode', 'html-entity-encode-decode'],
};
