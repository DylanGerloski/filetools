'use strict';

module.exports = {
  slug: 'text-case-converter',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-23',
  navLabel: 'Text Case Converter',
  h1: 'Text Case Converter',
  title: 'Case Converter: camelCase, snake_case, Title Case, UPPER',
  metaDescription: 'Paste text and get UPPERCASE, lowercase, Title Case, camelCase, snake_case and kebab-case all at once. Copy the one you need. Nothing is uploaded.',
  deck: 'Paste any text, or drop a .txt file, and get all six at once: UPPERCASE, lowercase, Title Case, camelCase, snake_case and kebab-case.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Six cases at once, copy the one you want',
  rank: 5,
  clientEntry: 'textCaseConverter',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'text',
  folder: 'text',
  mark: { verb: 'convert' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.txt', type: 'text/plain' },
  mode: 'text-case-converter',
  fileTypeLabel: 'text file',
  accepts: '.txt,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste text',
    placeholder: 'hello world\nsecond line here',
    buttonLabel: 'Convert pasted text',
  },
  howSteps: [
    'Paste your text, or drop a .txt file.',
    'All six versions appear at once.',
    'Copy or download the one you need.',
  ],
  faqs: [
    {
      q: 'When do I use which case?',
      answerHtml: '<code>camelCase</code> is for names in JavaScript and Java. <code>snake_case</code> is for Python and database columns. <code>kebab-case</code> is for web addresses and CSS. Title Case is for headings.',
    },
    {
      q: 'Can it convert between them?',
      answerHtml: 'Yes. Paste <code>helloWorld</code>, <code>hello_world</code> or <code>hello-world</code> and you get all six forms of it.',
    },
    {
      q: 'Can I convert a whole list?',
      answerHtml: 'Yes. Each line is converted by itself and keeps its place, so a list of 50 column names stays a list of 50.',
    },
    {
      q: 'What happens to punctuation?',
      answerHtml: 'UPPERCASE, lowercase and Title Case keep it. The three for code drop it, because a name in code can’t have a comma in it.',
    },
    {
      q: 'Does Title Case leave small words like “of” alone?',
      answerHtml: 'No, it capitalizes every word. Style guides disagree on which words stay small, so that last step is yours.',
    },
  ],
  relatedSlugs: ['remove-duplicate-lines', 'sort-lines', 'word-frequency-counter'],
};
