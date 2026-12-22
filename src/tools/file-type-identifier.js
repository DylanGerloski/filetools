'use strict';

module.exports = {
  slug: 'file-type-identifier',
  category: 'data',
  launchDate: '2026-12-22',
  navLabel: 'File Type Identifier',
  h1: 'What Is This File?',
  title: 'What Is This File? Identify Any File Type by Its Bytes',
  metaDescription: 'No extension, or the wrong one? Drop the file and see what it really is, from its first bytes. Works for pasted strings too. Nothing is uploaded.',
  deck: 'Drop a file with no extension, the wrong one, or one you’ve never heard of. The first few bytes say what it really is, and you’ll see which ones gave it away.',
  blurb: 'Tell what a file really is from its bytes',
  rank: 0.5,
  // The panel is the bench from the home page, see src/pages/bench.js. It
  // takes files as well as text, so it also picks up what other pages send.
  clientEntry: 'bench',
  collectsItself: true,
  customPanelMode: true,
  family: 'dev',
  folder: 'developer',
  mark: { verb: 'find' },
  maxBytes: 1024 * 1024 * 1024,
  mode: 'file-type-identifier',
  fileTypeLabel: '',
  accepts: '',
  multiple: false,
  howSteps: [
    'Drop a file anywhere on the page, choose one, or paste some text.',
    'Read what it is. The bytes that gave it away are marked.',
    'Pick one of the suggestions, and the file goes along with you.',
  ],
  faqs: [
    {
      q: 'How do I open a file with no extension?',
      answerHtml: 'First find out what it is. Drop it here, and if it’s a PDF, add <code>.pdf</code> to the end of its name. Your computer picks a program by the name, so that’s often all it needs.',
    },
    {
      q: 'Can I turn a file into another type by renaming it?',
      answerHtml: 'No. The name is only a label, and the contents stay what they were. A PNG renamed to <code>.jpg</code> is still a PNG. That is why programs complain, and why this page looks inside.',
    },
    {
      q: 'Why does Excel say the format and extension don’t match?',
      answerHtml: 'Because they don’t. The usual case is a web page or a CSV that some system saved with <code>.xls</code> at the end. Drop it here to see which one you have, and then use <a href="/data/html-table-to-csv/">HTML Table to CSV</a> or <a href="/data/csv-to-xlsx/">CSV to Excel</a>.',
    },
    {
      q: 'What is a .dat or .bin file?',
      answerHtml: 'It could be anything. The names only mean “data” and “binary”, and programs use them for whatever they like. The first bytes say more than the name does.',
    },
    {
      q: 'Can it tell me if a file is safe?',
      answerHtml: 'No, it isn’t a virus scanner. It does warn you when a program is dressed up as something else, such as an invoice that turns out to be an <code>.exe</code>. A real PDF or Word file can still be harmful.',
    },
    {
      q: 'What if it doesn’t know the file?',
      answerHtml: 'Then the file is encrypted, compressed in an unusual way, or in a format that isn’t on the list below. You still see the first 128 bytes, and any readable words in there are a good clue to search for.',
    },
    {
      q: 'How much of my file does it read?',
      answerHtml: 'Up to 5 MB, all of it. For bigger files, only the first and last 64 KB, so a 4 GB video takes no longer than a photo. None of it leaves your computer.',
    },
  ],
  relatedSlugs: ['hash-generator', 'base64-encode-decode', 'heic-to-jpg-png', 'html-table-to-csv'],
};
