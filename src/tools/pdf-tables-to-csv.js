'use strict';

module.exports = {
  slug: 'pdf-to-csv',
  category: 'pdf',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-13',
  navLabel: 'PDF Tables to CSV',
  h1: 'Extract Tables from PDF to CSV',
  title: 'PDF to CSV: Extract Tables and Fix the Columns',
  metaDescription: 'Find the tables inside a PDF, check them on screen, move a column edge if one is off, then download CSV for Excel. Nothing is uploaded.',
  deck: 'Finds the tables in a PDF, shows you exactly what it found, and lets you fix a column before you save it as CSV.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Tables out of a PDF, columns fixable',
  rank: 5,
  clientEntry: 'pdfTables',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'pdf',
  folder: 'pdf',
  mark: { verb: 'convert', ink: 'csv' },
  maxBytes: 100 * 1024 * 1024,
  mode: 'tables',
  accepts: 'application/pdf',
  multiple: false,
  // sampleInput: see src/tools/pdf-merge.js's comment above its own
  // `family` field.
  sampleInput: {
    label: 'sample PDF',
    files: [{ filename: 'sample-table.pdf', mimeType: 'application/pdf' }],
  },
  howSteps: [
    'Choose or drop one PDF.',
    'Check the tables it found. If a column is cut in the wrong place, move its edge. If a row doesn’t belong, delete it.',
    'Download one table as CSV, or all of them.',
  ],
  faqs: [
    {
      q: 'How accurate is it?',
      answerHtml: 'It depends on the PDF. A PDF has no real tables in it, only words at positions on a page, so the columns are worked out from how the words line up. Most reports come out right the first time. You see the result before you download anything, and you can fix it.',
    },
    {
      q: 'Does it work on scanned PDFs?',
      answerHtml: 'No. A scan is a picture of a table, and this tool can’t read words out of a picture. If your PDF is a scan, it tells you so.',
    },
    {
      q: 'How do I get the table into Excel?',
      answerHtml: 'The CSV opens in Excel, Google Sheets and Numbers. For a real .xlsx file, send the result on to <a href="/data/csv-to-xlsx/">CSV to Excel</a>.',
    },
    {
      q: 'What if it finds the wrong number of columns?',
      answerHtml: 'Use the controls under the table to add, remove or move a column edge. The table changes as you do it.',
    },
    {
      q: 'It’s a bank statement. Is this the right tool?',
      answerHtml: 'Use <a href="/pdf/bank-statement-to-csv/">Bank Statement to CSV</a>. It joins the transactions from every page and leaves out the repeated headers.',
    },
  ],
  relatedSlugs: ['merge-pdf', 'split-pdf', 'bank-statement-to-csv'],
};
