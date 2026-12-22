'use strict';

module.exports = {
  slug: 'remove-duplicate-lines',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-14',
  navLabel: 'Remove Duplicate Lines/Rows',
  h1: 'Remove Duplicate Lines or CSV Rows',
  title: 'Remove Duplicate Lines or CSV Rows Online',
  metaDescription: 'Paste a list or drop a CSV and get it back without duplicates, in the same order, with a count of what was removed. Ignore case or spaces if you like.',
  deck: 'Paste a list, or drop a .txt or .csv file, and get it back with every repeated line removed and the order kept.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Repeated lines or rows gone, order kept',
  rank: 3,
  clientEntry: 'dedupeLines',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'text',
  folder: 'text',
  mark: { verb: 'dedupe', ink: 'text' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-list.txt', type: 'text/plain' },
  mode: 'dedupe-lines',
  fileTypeLabel: 'text or CSV file',
  accepts: '.txt,.csv,text/plain,text/csv',
  multiple: false,
  pasteInput: {
    label: 'Or paste a list',
    placeholder: 'apple\nbanana\napple\ncherry',
    buttonLabel: 'Remove duplicates',
  },
  howSteps: [
    'Choose or drop a .txt or .csv file, or paste your list.',
    'Turn on the options you need: ignore capitals, ignore spaces around a line, skip blank lines.',
    'Check how many were removed, then download the result.',
  ],
  faqs: [
    {
      q: 'How do I remove duplicate rows from a CSV?',
      answerHtml: 'Drop the file here. A row goes only if every cell in it matches an earlier row.',
    },
    {
      q: 'Can I remove duplicates by one column, like email?',
      answerHtml: 'Yes, in <a href="/pipes/">Pipes</a>. Drop the file there and use the step <code>dedupe --by email</code>, with your own column’s name.',
    },
    {
      q: 'How do I see the duplicates instead of removing them?',
      answerHtml: 'In <a href="/pipes/">Pipes</a>, <code>count --by email | filter --in count --above 1</code> lists every value that turns up more than once, and how often.',
    },
    {
      q: 'Which copy is kept?',
      answerHtml: 'The first one. Everything else stays in its original order.',
    },
    {
      q: 'Two lines look the same, but both were kept.',
      answerHtml: 'There is probably a space at the end of one, or a difference in capitals. Turn on “Ignore surrounding whitespace” and “Ignore case”.',
    },
    {
      q: 'What about blank lines?',
      answerHtml: 'They count as copies of each other, so one is kept. Turn on “Skip blank lines” to drop them all.',
    },
  ],
  relatedSlugs: ['html-table-to-csv', 'pdf-to-csv', 'bank-statement-to-csv', 'url-encode-decode'],
};
