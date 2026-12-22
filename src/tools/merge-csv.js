'use strict';

module.exports = {
  slug: 'merge-csv',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-15',
  navLabel: 'Merge CSV Files',
  h1: 'Merge CSV Files',
  title: 'Merge CSV Files Into One: Columns Line Up by Name',
  metaDescription: 'Combine two or more CSV files into one. Columns are matched by header name, so files with different layouts still line up. No upload, no account.',
  deck: 'Drop two or more CSV files and download them as one. Columns are matched by name and gaps are left blank, so nothing slides into the wrong column.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Stack files, columns matched by name',
  rank: 1,
  clientEntry: 'csvMerge',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'csv',
  folder: 'spreadsheets',
  mark: { verb: 'merge', ink: 'csv' },
  maxBytes: 20 * 1024 * 1024,
  mode: 'merge-csv',
  fileTypeLabel: 'CSV',
  accepts: '.csv,text/csv',
  multiple: true,
  gathers: Infinity, // files added later join the ones already there
  // sampleInput: see src/tools/pdf-merge.js's comment above its own
  // `family` field. The two files have deliberately mismatched columns
  // (Email vs Phone) so clicking the sample shows this tool's real
  // union-by-header-name merge, not just two identical-shape files stacked.
  sampleInput: {
    label: 'sample CSVs',
    files: [
      { filename: 'sample-a.csv', mimeType: 'text/csv' },
      { filename: 'sample-b.csv', mimeType: 'text/csv' },
    ],
  },
  howSteps: [
    'Choose or drop two or more CSV files. They can come from different folders: every file you add joins the ones already there.',
    'Check the preview. It lists how many rows came from each file and any column that one file has and another doesn’t.',
    'Download the merged CSV.',
  ],
  faqs: [
    {
      q: 'What if my files don’t have the same columns?',
      answerHtml: 'Columns are matched by name, not by position. If a file doesn’t have a column, its rows are left blank there, and the summary above the table tells you which file was missing what.',
    },
    {
      q: 'Can I see which file each row came from?',
      answerHtml: 'Yes. Turn on “Add a ‘Source file’ column” above the table and every row carries the name of its file.',
    },
    {
      q: 'How do I remove duplicates after merging?',
      answerHtml: 'Click “Remove duplicate rows” under the result and the merged file goes straight there. To merge, remove duplicates by email and sort in one go, use <a href="/pipes/">Pipes</a>.',
    },
    {
      q: 'My files have no header row.',
      answerHtml: 'Turn off “Each file has a header row”. The first column then goes under the first column, the second under the second, and so on.',
    },
    {
      q: 'Do “Email” and “email” count as the same column?',
      answerHtml: 'No, the names have to match exactly, capitals included. Rename one of them if they mean the same thing.',
    },
    {
      q: 'How many files can I merge?',
      answerHtml: 'There is no set number. Each file can be up to 20 MB, and the rest depends on your computer’s memory.',
    },
    {
      q: 'My file uses semicolons or tabs. Does that work?',
      answerHtml: 'Yes. Excel writes semicolons in countries where the comma is the decimal point, and cells copied from a spreadsheet arrive with tabs. The separator is worked out from the file. If it came with semicolons it goes back with semicolons, so your Excel still opens it properly.',
    },
  ],
  relatedSlugs: ['sort-lines', 'remove-duplicate-lines', 'compare-csv'],
};
