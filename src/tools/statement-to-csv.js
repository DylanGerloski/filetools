'use strict';

module.exports = {
  slug: 'bank-statement-to-csv',
  category: 'pdf',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-13',
  navLabel: 'Bank Statement to CSV',
  h1: 'Convert a Bank Statement PDF to CSV',
  title: 'Bank Statement PDF to CSV Converter, Nothing Uploaded',
  metaDescription: 'Turn a bank or card statement PDF into a CSV of transactions for Excel or your budget app. It is read on your own computer and never uploaded.',
  deck: 'Reads the transactions out of a bank or card statement PDF, even across several pages, and puts them in one CSV. It never leaves your computer.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Transactions into a spreadsheet',
  rank: 6,
  clientEntry: 'statementToCsv',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'pdf',
  folder: 'pdf',
  mark: { verb: 'convert', ink: 'csv', motif: 'bank' },
  maxBytes: 100 * 1024 * 1024,
  mode: 'statement',
  accepts: 'application/pdf',
  multiple: false,
  // sampleInput: see pdf-merge.js's comment above its own `family` field.
  sampleInput: {
    label: 'sample statement',
    files: [{ filename: 'sample-statement.pdf', mimeType: 'application/pdf' }],
  },
  howSteps: [
    'Choose or drop one statement PDF.',
    'The transactions from every page are joined into one table, without the header row that statements repeat on each page.',
    'Delete any row that isn’t a transaction, then download the CSV.',
  ],
  faqs: [
    {
      q: 'Is it safe to put my bank statement in here?',
      answerHtml: 'The statement stays on your computer. The page reads it in your browser, and the browser blocks the page’s requests to every other site except the visit counter, which is never told anything about your files. <a href="/how-this-works/">How this works</a> has the detail. If you want to be certain, turn off your Wi-Fi after the page loads and convert it then. It works the same.',
    },
    {
      q: 'Which banks does it work with?',
      answerHtml: 'Any bank whose PDF has real text laid out in columns, which covers most statements you can download from online banking. An unusual layout may leave a row or two to fix in the CSV. If a whole column is cut wrong, <a href="/pdf/pdf-to-csv/">PDF Tables to CSV</a> lets you move its edges.',
    },
    {
      q: 'Does it work on a scanned or photographed statement?',
      answerHtml: 'No. A scan is a picture, and this tool can’t read words out of a picture. Most banks let you download the original PDF, and that one will work.',
    },
    {
      q: 'How do I get it into Excel or Google Sheets?',
      answerHtml: 'Both open a CSV directly. If you’d rather have an .xlsx file, send the result on to <a href="/data/csv-to-xlsx/">CSV to Excel</a>.',
    },
    {
      q: 'Something other than transactions turned up.',
      answerHtml: 'Click the × beside the row. Boxes that clearly aren’t transactions, such as an account summary, are kept apart from the start.',
    },
  ],
  relatedSlugs: ['pdf-to-csv', 'merge-pdf', 'split-pdf'],
};
