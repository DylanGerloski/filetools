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
    'Check that the menu above the result names the right database.',
  ],
  faqs: [
    {
      q: 'Does formatting change what the query does?',
      answerHtml: 'No. It changes spaces and line breaks, and writes keywords in capitals. Nothing else is touched: names, values, text in quotes, and placeholders such as <code>$1</code>, <code>:id</code> and <code>{{ name }}</code> come out letter for letter.',
    },
    {
      q: 'Does it check my SQL for mistakes?',
      answerHtml: 'No. It doesn’t know if a table exists or a comma is missing. It will tidy a broken query as neatly as a good one.',
    },
    {
      q: 'Which databases does it work for?',
      answerHtml: 'Any of them, since it only moves things around. The menu matters for two details. In MySQL and BigQuery, <code>#</code> starts a comment and a backslash inside quotes protects the next character. Elsewhere they usually mean something else. The page guesses from your query, and you can change it.',
    },
    {
      q: 'What happens to comments?',
      answerHtml: 'The readable version keeps them. The one-line version leaves them out, because a <code>--</code> comment would swallow everything after it. Optimizer hints such as <code>/*+ INDEX(t) */</code> stay in both.',
    },
    {
      q: 'Is it safe to paste a query from work?',
      answerHtml: 'It stays on your computer. Do check your own company’s rules, since they may not care how a tool works.',
    },
  ],
  relatedSlugs: ['json-minify-beautify', 'csv-to-sql-insert', 'text-case-converter'],
};
