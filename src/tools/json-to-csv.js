'use strict';

module.exports = {
  slug: 'json-to-csv',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-15',
  navLabel: 'JSON to CSV',
  h1: 'Convert JSON to CSV',
  title: 'JSON to CSV Converter: Nested Objects Become Columns',
  metaDescription: 'Turn a JSON array into a CSV you can open in Excel. Nested objects become columns like address.city, and missing fields stay blank. Nothing is uploaded.',
  deck: 'Paste a JSON array, or drop a .json file, and download it as a CSV. Nested objects become columns like address.city.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'A JSON array, as a spreadsheet',
  rank: 3,
  clientEntry: 'jsonToCsv',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'json',
  folder: 'data-formats',
  mark: { verb: 'convert', ink: 'csv' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.json', type: 'application/json' },
  mode: 'json-to-csv',
  fileTypeLabel: 'JSON file',
  accepts: '.json,application/json,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste JSON',
    placeholder: '[\n  {"name": "Coffee", "price": 4.50},\n  {"name": "Tea", "price": 3.25}\n]',
    buttonLabel: 'Convert pasted JSON',
  },
  howSteps: [
    'Paste your JSON, or drop a .json file.',
    'Check the preview. Each object is a row, each field a column.',
    'Download the CSV.',
  ],
  faqs: [
    {
      q: 'What should my JSON look like?',
      answerHtml: 'A list of objects works best, like <code>[{"name":"Tea","price":3.25},{"name":"Coffee","price":4.5}]</code>. If it’s inside an object that holds just that one list, like <code>{"data":[...]}</code>, it’s found for you, and the page tells you which list it used. If there are several, or it’s deeper than that, use <code>pick</code> in <a href="/pipes/">Pipes</a>.',
    },
    {
      q: 'What happens to nested objects?',
      answerHtml: 'They become columns with a dot in the name. <code>{"address":{"city":"Reno"}}</code> turns into a column called <code>address.city</code>.',
    },
    {
      q: 'What happens to a list inside a row?',
      answerHtml: 'It stays in one cell, written as JSON. To give each item its own column, use <a href="/data/flatten-json/">Flatten JSON</a>.',
    },
    {
      q: 'What if some objects have fields that others don’t?',
      answerHtml: 'Every field gets a column. Where an object doesn’t have it, the cell is empty.',
    },
    {
      q: 'Are long id numbers kept?',
      answerHtml: 'Yes, every digit. Be careful when you open the CSV in Excel, though, because Excel keeps only 15 digits. <a href="/data/csv-to-xlsx/">CSV to Excel</a> avoids that.',
    },
    {
      q: 'Is the CSV safe to open in Excel?',
      answerHtml: 'Yes. A cell that starts with <code>=</code>, <code>+</code>, <code>-</code> or <code>@</code> and could run as a formula gets an apostrophe in front. Excel then shows it as text, apostrophe included.',
    },
  ],
  relatedSlugs: ['csv-to-json', 'xml-to-json', 'csv-to-sql-insert', 'yaml-to-json'],
};
