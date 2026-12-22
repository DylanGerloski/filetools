'use strict';

module.exports = {
  slug: 'xlsx-to-csv',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-15',
  navLabel: 'Excel (XLSX) to CSV',
  h1: 'Convert Excel (XLSX) to CSV',
  title: 'XLSX to CSV Converter: Every Sheet, No Excel Needed',
  metaDescription: 'Convert an Excel .xlsx workbook to CSV without opening Excel. Every sheet gets its own CSV, previewed before you save it. Nothing is uploaded.',
  deck: 'Drop an .xlsx workbook, look over every sheet in it, and download each one as a CSV.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Every sheet as its own CSV',
  rank: 4.5,
  clientEntry: 'xlsxToCsv',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'sheet',
  folder: 'spreadsheets',
  mark: { verb: 'convert', ink: 'csv' },
  maxBytes: 25 * 1024 * 1024,
  mode: 'xlsx',
  fileTypeLabel: '.xlsx file',
  accepts: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  multiple: false,
  // sampleInput: see src/tools/pdf-merge.js's comment above its own
  // `family` field.
  sampleInput: {
    label: 'sample workbook',
    files: [{ filename: 'sample.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }],
  },
  howSteps: [
    'Choose or drop an .xlsx file.',
    'Look through its sheets, and switch the header row on or off for each.',
    'Download one sheet as CSV, or every sheet.',
  ],
  faqs: [
    {
      q: 'Can I convert every sheet at once?',
      answerHtml: 'Yes. Excel saves one sheet at a time when you choose CSV. Here you get a file for each sheet in one click.',
    },
    {
      q: 'Does it work with old .xls files?',
      answerHtml: 'No, only .xlsx, which Excel has used since 2007. Open the .xls in Excel, LibreOffice or Google Sheets, save it as .xlsx, and convert that.',
    },
    {
      q: 'What happens to dates?',
      answerHtml: 'They come out as <code>2026-03-15</code>, or <code>2026-03-15T09:30:00</code> with a time. That form sorts correctly and reads the same in every country.',
    },
    {
      q: 'What happens to formulas?',
      answerHtml: 'You get the result, not the formula. It’s the number you last saw in Excel.',
    },
    {
      q: 'Are hidden sheets included?',
      answerHtml: 'No. If you need one, unhide it in Excel and save the file first.',
    },
    {
      q: 'Can it open a password-protected workbook?',
      answerHtml: 'No. Take the password off in Excel first.',
    },
  ],
  relatedSlugs: ['csv-to-xlsx', 'pdf-to-csv', 'html-table-to-csv', 'bank-statement-to-csv'],
};
