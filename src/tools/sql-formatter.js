'use strict';

module.exports = {
  slug: 'sql-formatter',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-23',
  navLabel: 'SQL Formatter',
  h1: 'SQL Formatter',
  title: 'SQL Formatter: Beautify or Minify a Query',
  metaDescription: 'Paste a one-line SQL query and get it back indented and readable, or squeeze it onto one line for your code. Your query never leaves your computer.',
  deck: 'Paste a SQL query, or drop a .sql file, and see it laid out for reading and squeezed onto one line, side by side.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Make a query readable again',
  rank: 8,
  clientEntry: 'sqlFormatter',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  // Craft-audit fix (item 7): was 'text' -- see regex-tester.js's own
  // comment on this same field for the full rationale.
  family: 'dev',
  folder: 'developer',
  mark: { verb: 'convert' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.sql', type: 'text/plain' },
  mode: 'sql-formatter',
  fileTypeLabel: 'SQL file',
  accepts: '.sql,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste SQL',
    placeholder: 'select id, name, email from users where active = true order by name',
    buttonLabel: 'Format pasted SQL',
  },
  howSteps: [
    'Paste a query, or drop a .sql file.',
    'You get a readable version and a one-line version.',
    'Pick your database if the names use backticks or square brackets.',
  ],
  faqs: [
    {
      q: 'Does formatting change what the query does?',
      answerHtml: 'No. It changes line breaks and spaces, and writes keywords in capitals. Names, values and text in quotes aren’t touched.',
    },
    {
      q: 'Does it check my SQL for mistakes?',
      answerHtml: 'No. It doesn’t know if a table exists or a comma is missing. It will tidy a broken query as neatly as a good one.',
    },
    {
      q: 'Which databases does it work for?',
      answerHtml: 'The common parts of SQL are the same everywhere. The setting tells it how names are quoted: backticks for MySQL and BigQuery, square brackets for SQL Server, double quotes for the rest.',
    },
    {
      q: 'What happens to comments?',
      answerHtml: 'The readable version keeps them. The one-line version leaves them out, because a <code>--</code> comment would swallow everything after it.',
    },
    {
      q: 'Is it safe to paste a query from work?',
      answerHtml: 'It stays on your computer. Do check your own company’s rules, since they may not care how a tool works.',
    },
  ],
  relatedSlugs: ['json-minify-beautify', 'csv-to-sql-insert', 'text-case-converter'],
};
