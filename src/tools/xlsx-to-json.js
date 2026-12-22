'use strict';

module.exports = {
  slug: 'xlsx-to-json',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-15',
  navLabel: 'Excel to JSON',
  h1: 'Convert Excel (XLSX) to JSON',
  title: 'Excel to JSON Converter: XLSX Sheets to JSON Arrays',
  metaDescription: 'Turn an Excel .xlsx file into JSON. Each sheet becomes its own array of records. No Excel needed, no account, and nothing is uploaded.',
  deck: 'Drop an Excel .xlsx file and download it as JSON. Every sheet becomes its own array of records.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Every sheet as an array of records',
  rank: 6.5,
  clientEntry: 'xlsxToJson',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'sheet',
  folder: 'spreadsheets',
  mark: { verb: 'convert', ink: 'json' },
  maxBytes: 20 * 1024 * 1024,
  mode: 'xlsx-to-json',
  fileTypeLabel: 'Excel file',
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
    'Check each sheet, and switch the header row off if the first row isn’t one.',
    'Download one sheet as JSON, or all of them in one file.',
  ],
  faqs: [
    {
      q: 'What does the JSON look like?',
      answerHtml: 'Each row becomes an object, with the header row as its keys. If a sheet has no header, turn the switch off and the keys become <code>column_1</code>, <code>column_2</code> and so on. A heading that is a whole number, such as 2024, comes first in each object. JSON gives the order no meaning, so programs don’t mind.',
    },
    {
      q: 'Are numbers and dates kept as they are?',
      answerHtml: 'Numbers become JSON numbers, and TRUE and FALSE become <code>true</code> and <code>false</code>. Dates become text such as <code>2026-08-15</code>, because JSON has no date type.',
    },
    {
      q: 'How do several sheets fit in one file?',
      answerHtml: 'Each sheet is a list under its own name. You can also download them one by one. Hidden sheets are left out.',
    },
    {
      q: 'What about formulas and merged cells?',
      answerHtml: 'A formula gives its last result. A merged cell’s value is repeated in every cell it covered.',
    },
    {
      q: 'How big can the file be?',
      answerHtml: 'Up to 20 MB. A workbook is compressed, so it takes far more memory once it’s open.',
    },
  ],
  relatedSlugs: ['json-to-csv', 'html-table-to-csv', 'xlsx-to-csv'],
};
