'use strict';

module.exports = {
  slug: 'html-table-to-csv',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-14',
  navLabel: 'HTML Table to CSV/JSON',
  h1: 'Convert an HTML Table to CSV or JSON',
  title: 'HTML Table to CSV or JSON: Paste the Markup',
  metaDescription: 'Paste HTML or drop a saved web page, and every table in it comes out as CSV or JSON. Good for tables that will not copy cleanly. Nothing is uploaded.',
  deck: 'Paste HTML or drop a saved .html page and get every table in it as a CSV or JSON download.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Tables from a web page, as CSV',
  rank: 9,
  clientEntry: 'htmlTableToCsv',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'csv',
  folder: 'spreadsheets',
  mark: { verb: 'convert', ink: 'csv', motif: 'html' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-table.html', type: 'text/html' },
  mode: 'html-table',
  fileTypeLabel: 'HTML file',
  accepts: 'text/html,.html,.htm',
  multiple: false,
  pasteInput: {
    label: 'Or paste HTML markup',
    placeholder: '<table>\n  <tr><th>Name</th><th>Amount</th></tr>\n  <tr><td>Coffee</td><td>4.50</td></tr>\n</table>',
    buttonLabel: 'Convert pasted markup',
  },
  howSteps: [
    'Save the web page and drop the .html file here, or paste the HTML.',
    'Check each table it found. Turn the header row on or off, and use × to drop a row.',
    'Download a table as CSV or JSON, or all of them.',
  ],
  faqs: [
    {
      q: 'How do I get a table off a web page?',
      answerHtml: 'Press Ctrl+S (Cmd+S on a Mac) to save the page, then drop that file here. In Safari, choose Page Source as the format. Or right-click the table, choose Inspect, find the <code>&lt;table&gt;</code> line, and choose Copy, then Copy outerHTML.',
    },
    {
      q: 'The page has a table, but nothing was found.',
      answerHtml: 'Some sites draw tables without using a real <code>&lt;table&gt;</code>, or load the rows after the page opens. In that case the saved file may have no table in it. Copying from Inspect gets the rows that loaded, but only a real <code>&lt;table&gt;</code> can be read.',
    },
    {
      q: 'Does it handle merged cells?',
      answerHtml: 'Yes. The value is repeated in every cell it covered, so all rows have the same number of columns.',
    },
    {
      q: 'What if there are several tables?',
      answerHtml: 'Each one is shown on its own, including a table inside a table, and “Download all” gets every one.',
    },
    {
      q: 'Is it safe to paste HTML from a site I don’t know?',
      answerHtml: 'Yes. It is only read as data. Scripts in it never run, and nothing from it is added to this page.',
    },
  ],
  relatedSlugs: ['pdf-to-csv', 'bank-statement-to-csv', 'merge-pdf'],
};
