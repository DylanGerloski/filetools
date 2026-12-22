'use strict';

module.exports = {
  slug: 'text-diff',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-29',
  navLabel: 'Compare Two Texts',
  h1: 'Compare Two Texts',
  title: 'Compare Two Text Files or Strings: Online Text Diff',
  metaDescription: 'Paste or drop two texts and see what changed, line by line and word by word. Works for strings, code, emails and whole files. Nothing is uploaded.',
  deck: 'Paste two texts, or open two files, and see what changed, line by line and word by word, as soon as you stop typing.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Every changed word between two texts',
  rank: 1,
  clientEntry: 'textDiff',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'text',
  folder: 'text',
  mark: { verb: 'compare' },
  // customPanelMode (src/pages/toolPage.js, see uuid-generator.js's own
  // comment on this flag): the whole differentiator here (see the FAQ
  // below) is paste-and-see with no upload step at all, so this tool has
  // no FILE input and builds its own entire live two-pane panel
  // client-side. maxBytes/accepts/multiple below are unused placeholders
  // for the same reason uuid-generator.js's are.
  customPanelMode: true,
  room: [1271, 673],
  maxBytes: 1024,
  mode: 'text-diff',
  fileTypeLabel: '',
  accepts: '',
  multiple: false,
  howSteps: [
    'Paste the original text on the left and the new version on the right, or open a file into each box.',
    'The comparison updates as you type. Changed lines are marked, with the exact words highlighted.',
    'Turn on “Ignore whitespace” or “Ignore case” if those differences don’t matter to you.',
  ],
  faqs: [
    {
      q: 'How do I compare two text files?',
      answerHtml: 'Use “Open a file” above each box, or drop both files onto one of the boxes. Any kind of text file works: notes, code, settings, logs. Each can be up to 10 MB.',
    },
    {
      q: 'Can I compare two Word documents or PDFs?',
      answerHtml: 'Not as files. Open them, copy the text with Ctrl+A and Ctrl+C (Cmd on a Mac), and paste it into the boxes. You’ll see every changed word, but not changes in the formatting.',
    },
    {
      q: 'How do I find the difference between two strings that look the same?',
      answerHtml: 'Paste one in each box. If something is marked that you can’t see, it’s usually a space at the end, a tab, or a curly quote in place of a straight one. If nothing is marked, they are identical. Only line endings and a line break at the very end are not compared.',
    },
    {
      q: 'Can I compare code?',
      answerHtml: 'Yes. Leave “Ignore whitespace” off for languages where indentation matters, such as Python. Turn it on to hide changes that are only formatting.',
    },
    {
      q: 'Why is a moved paragraph shown as removed and added?',
      answerHtml: 'The comparison goes from top to bottom, so something that moved is gone in one place and new in another. That is how code comparison works too.',
    },
    {
      q: 'Is there a size limit?',
      answerHtml: 'Each file can be up to 10 MB. Two long texts can have about 2,000 changed lines, so long documents with a few edits are no problem.',
    },
    {
      q: 'Is my text sent anywhere?',
      answerHtml: 'No. Both texts stay on this page and are gone when you close it.',
    },
  ],
  relatedSlugs: ['compare-csv', 'json-diff', 'remove-duplicate-lines', 'word-frequency-counter'],
};
