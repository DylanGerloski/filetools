'use strict';

module.exports = {
  slug: 'csv-to-xlsx',
  category: 'data',
  launchDate: '2026-08-25',
  navLabel: 'CSV to Excel (XLSX)',
  h1: 'Convert CSV to Excel (XLSX)',
  title: 'CSV to Excel Converter: Get a Real .xlsx File',
  metaDescription: 'Convert CSV to a real Excel .xlsx workbook. Number columns become real numbers, and it opens straight in Excel or Google Sheets. No upload, no account.',
  deck: 'Paste CSV or drop a .csv file and download a real .xlsx workbook that opens straight in Excel or Google Sheets.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'A real .xlsx, with numbers as numbers',
  rank: 5,
  clientEntry: 'csvToXlsx',
  family: 'csv',
  folder: 'spreadsheets',
  // xlsx-to-csv's own reverse direction is plate:'sheet', ink:'csv'; this
  // tool is the mirror (plate:'csv', ink:'sheet') - a combo no other
  // csv-family tool currently uses.
  mark: { verb: 'convert', ink: 'sheet' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.csv', type: 'text/csv' },
  mode: 'csv-to-xlsx',
  fileTypeLabel: 'CSV file',
  accepts: '.csv,text/csv,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste CSV',
    placeholder: 'name,price\nCoffee,4.50\nTea,3.25',
    buttonLabel: 'Convert pasted CSV',
  },
  howSteps: [
    'Choose or drop a CSV, or paste one.',
    'Check the preview.',
    'Download the .xlsx file.',
  ],
  faqs: [
    {
      q: 'Will it keep my leading zeros?',
      answerHtml: 'Yes. A column with a value like <code>0042</code> is saved as text, so the zeros stay. Opening the CSV in Excel yourself is what usually loses them.',
    },
    {
      q: 'What about long numbers, like card or order numbers?',
      answerHtml: 'Excel only keeps 15 digits of a number and turns the rest into zeros. Any column with a longer number is saved as text, so every digit survives.',
    },
    {
      q: 'Which columns become real numbers?',
      answerHtml: 'The ones where every value is a plain number. You can add those up in Excel right away. If one cell says “n/a”, the whole column stays text.',
    },
    {
      q: 'Can’t I just rename .csv to .xlsx?',
      answerHtml: 'No. An .xlsx file is a zip with XML files inside, and Excel refuses a text file with that name. This tool builds a real one.',
    },
    {
      q: 'Why do accents look wrong when I open a CSV in Excel?',
      answerHtml: 'A CSV doesn’t say which text encoding it uses. Excel often guesses wrong, and é turns into Ã©. An .xlsx file always uses the same one, so converting it here fixes that.',
    },
    {
      q: 'My file uses semicolons or tabs. Does that work?',
      answerHtml: 'Yes, the separator is worked out from the file. You can also copy cells in Excel or Google Sheets and paste them straight into the box.',
    },
  ],
  relatedSlugs: ['csv-to-json', 'xlsx-to-csv', 'csv-to-sql-insert', 'xlsx-to-json'],
};
