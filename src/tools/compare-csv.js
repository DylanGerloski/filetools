'use strict';

module.exports = {
  slug: 'compare-csv',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-15',
  navLabel: 'Compare CSV Files',
  h1: 'Compare Two CSV Files',
  title: 'Compare Two CSV Files Online and See Every Difference',
  metaDescription: 'Drop two CSV files and see what was added, removed or changed, cell by cell. Match on an ID column and reordered rows still line up. No upload.',
  deck: 'Drop two CSV files and see exactly what changed, cell by cell. Pick an ID column and rows still match up even when the order is different.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'What changed between two files, cell by cell',
  rank: 2,
  clientEntry: 'csvDiff',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'csv',
  folder: 'spreadsheets',
  mark: { verb: 'compare', ink: 'csv' },
  maxBytes: 20 * 1024 * 1024,
  mode: 'compare-csv',
  fileTypeLabel: 'CSV',
  accepts: '.csv,text/csv',
  multiple: true,
  gathers: 2, // files added later join the ones already there
  // sampleInput: see src/tools/pdf-merge.js's comment above its own
  // `family` field. The two files differ on purpose (1 unchanged, 1
  // changed, 1 removed, 1 added row, matched by the unique ID column) so
  // clicking the sample shows this tool's real diff highlighting, not an
  // all-unchanged table.
  sampleInput: {
    label: 'sample CSVs',
    files: [
      { filename: 'sample-a.csv', mimeType: 'text/csv' },
      { filename: 'sample-b.csv', mimeType: 'text/csv' },
    ],
  },
  howSteps: [
    'Choose or drop two CSV files, together or one after the other. The first is the original, the second is the changed one. “Swap A ↔ B” turns them around.',
    'Check “Match rows by”. If a column has a different value in every row, like an ID or an email, it’s picked for you.',
    'Read the table: added, removed and changed rows, with the old and new value in each changed cell. Download it if you want to keep it.',
  ],
  faqs: [
    {
      q: 'Can I compare two CSV files when the rows are in a different order?',
      answerHtml: 'Yes, if they share a column that identifies each row, such as an ID, an email or an order number. Rows are then matched by that value, wherever they are in the file.',
    },
    {
      q: 'What if there is no column like that?',
      answerHtml: 'Then rows are compared in order, the way a text comparison works. Added and removed rows are still found, but a file that was shuffled will look like everything changed.',
    },
    {
      q: 'What if the columns are in a different order?',
      answerHtml: 'That’s fine. When both files have the same column names, columns are matched by name.',
    },
    {
      q: 'Can it ignore capitals and extra spaces?',
      answerHtml: 'Yes. Above the table, turn on “Ignore surrounding whitespace” for spaces before or after a value, and turn off “Case-sensitive” for capitals. Until you do, “Rent” and “rent” count as different.',
    },
    {
      q: 'What is in the file I download?',
      answerHtml: 'Every row, with a Status column that says Unchanged, Changed, Added or Removed. Changed cells show both values, like “12 → 15”.',
    },
    {
      q: 'How big can the files be?',
      answerHtml: 'Up to 20 MB each. If rows are compared in order, two long files can have about 4,000 differences between them at most. Matching by a column has no such limit.',
    },
    {
      q: 'Can I compare two Excel files?',
      answerHtml: 'Turn each one into a CSV with <a href="/data/xlsx-to-csv/">Excel to CSV</a> first, then compare those.',
    },
    {
      q: 'What does Compare-CSV Pro add?',
      answerHtml: 'You pay $3 once, and it compares many pairs of files in one go and puts them all in one Excel report. Everything else on this page is free and stays free.',
    },
  ],
  relatedSlugs: ['merge-csv', 'sort-lines', 'remove-duplicate-lines', 'text-diff'],
  // Compare-CSV Pro: a one-time $3 unlock adding
  // batch multi-pair compare + a combined Excel diff report. See
  // src/pages/toolPage.js's proFeatureHtml and
  // src/browser/compareCsvPro.client.js for the full mechanism.
  // gumroadBuyUrl/gumroadProductPermalink are the two fields a human fills
  // in once the real Gumroad product exists - until then the client script
  // renders an honest "not listed for sale yet" state.
  proFeature: {
    clientEntry: 'compareCsvPro',
    gumroadBuyUrl: 'https://meridianops.gumroad.com/l/CSV-PRO',
    gumroadProductPermalink: 'CSV-PRO',
  },
};
