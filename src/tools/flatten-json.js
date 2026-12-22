'use strict';

module.exports = {
  slug: 'flatten-json',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-15',
  navLabel: 'Flatten Nested JSON',
  h1: 'Flatten Nested JSON',
  title: 'Flatten JSON Online: Nested JSON to CSV or Flat Keys',
  metaDescription: 'Paste nested JSON and get flat keys like user.address.city, as JSON or as a CSV you can open in Excel. Dots, underscores or slashes. Nothing is uploaded.',
  deck: 'Paste nested JSON, or drop a .json file, and get it back with flat keys like user.address.city, as JSON or as a CSV.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Nested JSON to flat keys or a CSV',
  rank: 4,
  clientEntry: 'flattenJson',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'json',
  folder: 'data-formats',
  mark: { verb: 'flatten', ink: 'json' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.json', type: 'application/json' },
  mode: 'flatten-json',
  fileTypeLabel: 'JSON file',
  accepts: '.json,application/json,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste JSON',
    placeholder: '{\n  "user": {\n    "name": "Ada",\n    "roles": ["admin", "editor"]\n  }\n}',
    buttonLabel: 'Flatten pasted JSON',
  },
  howSteps: [
    'Paste your JSON, or drop a .json file.',
    'Pick what goes between the key names: a dot, an underscore or a slash.',
    'Download the result as JSON or as a CSV.',
  ],
  faqs: [
    {
      q: 'What does flattening do?',
      answerHtml: 'It takes nested data and makes it one level deep. <code>{"user":{"name":"Ada"}}</code> becomes <code>{"user.name":"Ada"}</code>. A spreadsheet or a database table can hold that. It can’t hold the nested version.',
    },
    {
      q: 'How do I flatten JSON to CSV?',
      answerHtml: 'Paste a list of objects and choose “Download flattened.csv”. Each object becomes a row, and each path, like <code>customer.address.city</code>, becomes a column.',
    },
    {
      q: 'What happens to lists?',
      answerHtml: 'Each item gets a number: <code>roles.0</code>, <code>roles.1</code>. If you’d rather keep a list in one cell, turn off “Give array items their own numbered key”.',
    },
    {
      q: 'What if some records have fields that others don’t?',
      answerHtml: 'Every field gets a column, and the cell is empty where a record doesn’t have it.',
    },
    {
      q: 'Which separator should I use?',
      answerHtml: 'The dot is what most tools expect. Use an underscore for SQL column names, because a dot means something there.',
    },
  ],
  relatedSlugs: ['html-table-to-csv', 'json-minify-beautify', 'remove-duplicate-lines'],
};
