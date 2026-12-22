'use strict';

module.exports = {
  slug: 'csv-to-json',
  category: 'data',
  launchDate: '2026-08-25',
  navLabel: 'CSV to JSON',
  h1: 'Convert CSV to JSON',
  title: 'CSV to JSON Converter: Paste or Drop a File',
  metaDescription: 'Turn a CSV into a JSON array, one object per row, keyed by the header row. Values stay as text, so leading zeros and long ids survive. No upload.',
  deck: 'Paste CSV or drop a .csv file and download a JSON array, one object per row. Values stay exactly as written, so leading zeros and long ids survive.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'One object per row, leading zeros kept',
  rank: 6,
  clientEntry: 'csvToJson',
  family: 'csv',
  folder: 'spreadsheets',
  // json-to-csv's own reverse direction is plate:'json', ink:'csv'; this
  // tool is the mirror (plate:'csv', ink:'json') - a combo no other
  // csv-family tool currently uses.
  mark: { verb: 'convert', ink: 'json' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.csv', type: 'text/csv' },
  mode: 'csv-to-json',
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
    'Check the preview. Each row becomes an object, with the header row as its keys.',
    'Download the JSON file.',
  ],
  faqs: [
    {
      q: 'Are numbers turned into real numbers?',
      answerHtml: 'No, every value stays text, exactly as it was in the file. A CSV doesn’t say what is a number, and guessing turns the ZIP code <code>00501</code> into 501. If you start from an Excel file, <a href="/data/xlsx-to-json/">Excel to JSON</a> keeps the real types.',
    },
    {
      q: 'What if two columns have the same name?',
      answerHtml: 'The second one becomes <code>name_2</code>, so neither replaces the other. A column with no name becomes <code>column_3</code>, after its position. A name that is a whole number, such as 2024, comes first in each object. JSON gives the order no meaning, so programs don’t mind.',
    },
    {
      q: 'What if a row is too short or too long?',
      answerHtml: 'Missing cells become empty text. Extra cells past the last header are kept, under names such as <code>column_5</code>.',
    },
    {
      q: 'Can I get one JSON object per line?',
      answerHtml: 'Yes, in <a href="/pipes/">Pipes</a>. Drop the CSV there and add the step <code>to-json --lines</code>.',
    },
    {
      q: 'My file uses semicolons or tabs. Does that work?',
      answerHtml: 'Yes, the separator is worked out from the file. You can also copy cells in Excel or Google Sheets and paste them straight into the box.',
    },
  ],
  relatedSlugs: ['csv-to-xlsx', 'json-to-csv', 'csv-to-sql-insert', 'flatten-json'],
};
