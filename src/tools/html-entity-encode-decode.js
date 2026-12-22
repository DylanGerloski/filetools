'use strict';

module.exports = {
  slug: 'html-entity-encode-decode',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-22',
  navLabel: 'HTML Entity Encode/Decode',
  h1: 'HTML Entity Encoder and Decoder',
  title: 'HTML Entity Decoder and Encoder Online',
  metaDescription: 'Turn &amp; and &#39; back into the characters they stand for, or escape text so a web page shows it as written. Named and numeric entities, both ways.',
  deck: 'Paste text or entity-encoded markup and convert it either direction: escape the characters HTML treats as special, or turn entities back into plain text.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Turn &amp; back into &, or escape it',
  rank: 9,
  clientEntry: 'htmlEntity',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  // Craft-audit fix (item 7): was 'text' -- see regex-tester.js's own
  // comment on this same field for the full rationale.
  family: 'dev',
  folder: 'developer',
  mark: { verb: 'convert' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.txt', type: 'text/plain' },
  mode: 'html-entity',
  fileTypeLabel: 'text or HTML file',
  accepts: '.txt,.html,.htm,text/plain,text/html',
  multiple: false,
  pasteInput: {
    label: 'Or paste text or markup',
    placeholder: 'Tom & Jerry\'s "favorite" <b>café</b>',
    buttonLabel: 'Convert',
  },
  howSteps: [
    'Paste text, or drop a .txt or .html file.',
    'Choose Encode or Decode.',
    'Copy the result or download it.',
  ],
  faqs: [
    {
      q: 'When do I need this?',
      answerHtml: 'When you want to show code on a web page. The browser takes <code>&lt;b&gt;</code> as an instruction, so to show it as text you write <code>&amp;lt;b&amp;gt;</code>.',
    },
    {
      q: 'Which characters are encoded?',
      answerHtml: 'The five that mean something in HTML: <code>&amp;</code>, <code>&lt;</code>, <code>&gt;</code> and both kinds of quote. Turn on “Also encode accented letters, symbols, and emoji” to do the rest too.',
    },
    {
      q: 'Should I pick names or numbers?',
      answerHtml: 'Names such as <code>&amp;copy;</code> are easier to read. Numbers such as <code>&amp;#169;</code> also work in XML, which knows only five names.',
    },
    {
      q: 'Why does my page show &amp;amp;?',
      answerHtml: 'It was encoded twice. Decode it until it looks right, and then encode it once.',
    },
    {
      q: 'Is decoded HTML run on this page?',
      answerHtml: 'No. It’s always shown as plain text, even if it contains a script.',
    },
  ],
  relatedSlugs: ['remove-duplicate-lines', 'sort-lines', 'html-table-to-csv'],
};
