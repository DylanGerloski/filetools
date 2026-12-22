'use strict';

module.exports = {
  slug: 'split-csv',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-15',
  navLabel: 'Split CSV',
  h1: 'Split a CSV Into Multiple Files',
  title: 'Split CSV Into Multiple Files, Header Kept in Each',
  metaDescription: 'Cut a big CSV into smaller files of as many rows as you choose. Each one keeps the header row, and they download together in one zip. No upload.',
  deck: 'Drop a large CSV and get it back as smaller files of however many rows you choose. The header row is repeated in each one.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Smaller files, header kept in each',
  rank: 4,
  clientEntry: 'splitCsv',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'csv',
  folder: 'spreadsheets',
  mark: { verb: 'split', ink: 'csv' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.csv', type: 'text/csv' },
  mode: 'split-csv',
  fileTypeLabel: 'CSV file',
  accepts: '.csv,text/csv,.txt,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste CSV text',
    placeholder: 'Name,Amount\nRent,1200\nCoffee,4.50',
    buttonLabel: 'Split',
  },
  howSteps: [
    'Choose or drop a CSV, or paste one.',
    'Set “Rows per file”. The list shows every file you’ll get and how many rows it has.',
    'Download the zip.',
  ],
  faqs: [
    {
      q: 'Does every file get the header row?',
      answerHtml: 'Yes, as long as “First row is a header” is on. The header doesn’t count toward the number you set, so 250 rows split by 100 gives files with 100, 100 and 50 rows, each with the header on top.',
    },
    {
      q: 'Can I split by the value in a column instead, like one file per city?',
      answerHtml: 'Yes, in <a href="/pipes/">Pipes</a>. Drop your file there and add the step <code>split --by city</code>, with your own column’s name.',
    },
    {
      q: 'What are the files called?',
      answerHtml: 'They keep the original name with a number: <code>orders-part-01.csv</code>, <code>orders-part-02.csv</code> and so on, so they sort in the right order.',
    },
    {
      q: 'Will it cut a row in half?',
      answerHtml: 'No. A cell can have line breaks inside it, and that is where a simple splitter goes wrong. This one reads the cells first and only cuts between whole rows.',
    },
    {
      q: 'How big can the file be?',
      answerHtml: 'Up to 20 MB here, and up to 2,000 pieces. For something bigger, use the Mac or Linux command or the Python script further down this page. They read the file a piece at a time, so its size doesn’t matter.',
    },
    {
      q: 'My file uses semicolons or tabs. Does that work?',
      answerHtml: 'Yes. Excel writes semicolons in countries where the comma is the decimal point, and cells copied from a spreadsheet arrive with tabs. The separator is worked out from the file. If it came with semicolons it goes back with semicolons, so your Excel still opens it properly.',
    },
  ],
  relatedSlugs: ['sort-lines', 'remove-duplicate-lines', 'transpose-csv'],
};
