'use strict';

module.exports = {
  slug: 'transpose-csv',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-16',
  navLabel: 'Transpose CSV',
  h1: 'Transpose a CSV: Swap Rows and Columns',
  title: 'Transpose CSV Online: Swap Rows and Columns',
  metaDescription: 'Flip a CSV so its rows become columns and its columns become rows. Paste it or drop a file, check the preview, download the result. Nothing is uploaded.',
  deck: 'Paste CSV, or drop a .csv file, and get it back with every row turned into a column and every column into a row.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Swap the rows and the columns',
  rank: 7,
  clientEntry: 'transposeCsv',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'csv',
  folder: 'spreadsheets',
  mark: { verb: 'transpose', ink: 'csv' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.csv', type: 'text/csv' },
  mode: 'transpose-csv',
  fileTypeLabel: 'CSV file',
  accepts: '.csv,text/csv,.txt,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste CSV text',
    placeholder: 'Name,Age,City\nAda,30,London\nGrace,34,New York',
    buttonLabel: 'Transpose',
  },
  howSteps: [
    'Choose or drop a CSV, or paste one.',
    'Check the preview. Every row is now a column, and every column a row.',
    'Download the CSV.',
  ],
  faqs: [
    {
      q: 'What does transpose mean?',
      answerHtml: 'It turns the table on its side. The first row becomes the first column, the second row becomes the second column. A table with 3 rows and 5 columns comes back with 5 rows and 3 columns.',
    },
    {
      q: 'Can I paste cells straight from Excel?',
      answerHtml: 'Yes. Copy them, paste them into the box, and you get a CSV back.',
    },
    {
      q: 'What if some rows are shorter than others?',
      answerHtml: 'They are filled up with empty cells first, so nothing slides out of place.',
    },
    {
      q: 'What about blank lines?',
      answerHtml: 'They are skipped, because each one would become an empty column. Turn off “Skip blank rows” if you want to keep them.',
    },
    {
      q: 'Is the CSV safe to open in Excel?',
      answerHtml: 'Yes. A cell that starts with <code>=</code>, <code>+</code>, <code>-</code> or <code>@</code> and could run as a formula gets an apostrophe in front. Excel then shows it as text, apostrophe included. Negative numbers, phone numbers and @handles are left alone.',
    },
    {
      q: 'My file uses semicolons or tabs. Does that work?',
      answerHtml: 'Yes. Excel writes semicolons in countries where the comma is the decimal point, and cells copied from a spreadsheet arrive with tabs. The separator is worked out from the file. If it came with semicolons it goes back with semicolons, so your Excel still opens it properly.',
    },
  ],
  relatedSlugs: ['merge-csv', 'split-csv', 'sort-lines'],
};
