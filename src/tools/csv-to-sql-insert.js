'use strict';

module.exports = {
  slug: 'csv-to-sql-insert',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-23',
  navLabel: 'CSV to SQL INSERT',
  h1: 'Convert CSV to SQL INSERT Statements',
  title: 'CSV to SQL INSERT: MySQL, PostgreSQL, SQL Server, Oracle',
  metaDescription: 'Generate SQL INSERT statements from a CSV file. Text is escaped, empty cells become NULL, and names are quoted for your database. Nothing is uploaded.',
  deck: 'Paste CSV or drop a .csv file and get INSERT statements you can run as they are, quoted the way your database expects.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'INSERT statements your database will accept',
  rank: 8,
  clientEntry: 'csvToSqlInsert',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'csv',
  folder: 'spreadsheets',
  mark: { verb: 'convert' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.csv', type: 'text/csv' },
  mode: 'csv-to-sql-insert',
  fileTypeLabel: 'CSV file',
  accepts: '.csv,text/csv',
  multiple: false,
  pasteInput: {
    label: 'Or paste CSV',
    placeholder: 'id,name,price\n1,Widget,9.99\n2,Gadget,14.50',
    buttonLabel: 'Convert pasted CSV',
  },
  howSteps: [
    'Choose or drop a CSV, or paste one. The first row gives the column names.',
    'Type your table’s name and pick your database.',
    'Copy the SQL or download it.',
  ],
  faqs: [
    {
      q: 'How does it know which values need quotes?',
      answerHtml: 'It looks at the whole column. If every value is a plain number, the column goes in without quotes. If even one isn’t, or one starts with a zero like <code>0042</code>, the whole column is treated as text.',
    },
    {
      q: 'What happens to empty cells?',
      answerHtml: 'They become <code>NULL</code>.',
    },
    {
      q: 'Are quotes and apostrophes handled?',
      answerHtml: `Yes. A name like <code>O'Brien</code> becomes <code>'O''Brien'</code>. For MySQL, backslashes are doubled as well, because MySQL reads them as a special character.`,
    },
    {
      q: 'One big INSERT, or one for each row?',
      answerHtml: 'One big statement runs much faster. One for each row is easier to read, and if a row fails you can see which.',
    },
    {
      q: 'Does it create the table too?',
      answerHtml: 'No, it writes the INSERT statements only. The table has to exist, with column names that match your header row. Spaces and symbols in a name become underscores, so “order date” is written as <code>order_date</code>.',
    },
    {
      q: 'My file uses semicolons or tabs. Does that work?',
      answerHtml: 'Yes, the separator is worked out from the file. You can also copy cells in Excel or Google Sheets and paste them straight into the box.',
    },
  ],
  relatedSlugs: ['json-to-csv', 'merge-csv', 'sql-formatter'],
};
