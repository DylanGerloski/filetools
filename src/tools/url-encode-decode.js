'use strict';

module.exports = {
  slug: 'url-encode-decode',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-22',
  navLabel: 'URL Encode / Decode',
  h1: 'URL Encode and Decode',
  title: 'URL Decoder and Encoder: Turn %20 Back Into Spaces',
  metaDescription: 'Paste a link full of %20 and %3D to read it, or encode text so it survives inside a URL. Both versions appear side by side. Nothing is uploaded.',
  deck: 'Paste any text, query string or URL and see the percent-encoded and decoded versions side by side.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Turn %20 back into spaces',
  rank: 6,
  clientEntry: 'urlEncode',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  // Craft-audit fix (item 7): was 'text' -- see regex-tester.js's own
  // comment on this same field for the full rationale.
  family: 'dev',
  folder: 'developer',
  mark: { verb: 'convert' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.txt', type: 'text/plain' },
  mode: 'url-encode-decode',
  fileTypeLabel: 'text file',
  accepts: '.txt,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste text or a URL',
    placeholder: 'search?q=café & code',
    buttonLabel: 'Encode and decode',
  },
  howSteps: [
    'Paste text, a link or a query string.',
    'The encoded and decoded versions appear side by side.',
    'Copy the one you need. Turn on “spaces as +” if you’re working with form data.',
  ],
  faqs: [
    {
      q: 'What is %20?',
      answerHtml: 'A space. A web address can’t contain one, so it’s written as a percent sign and a code. <code>%3A</code> is a colon and <code>%2F</code> is a slash.',
    },
    {
      q: 'Should I encode the whole link?',
      answerHtml: 'No, only the part you’re putting in. If you encode a whole link, its slashes and colons change too and it stops working. Encode the search term and leave the rest alone.',
    },
    {
      q: 'When is a space a plus sign?',
      answerHtml: 'In data sent by a web form. Everywhere else a space is <code>%20</code>. If you see <code>new+york</code> in a link, it’s the form kind, so turn on “spaces as +”.',
    },
    {
      q: 'Why do I see %25 everywhere?',
      answerHtml: 'The text went through an encoder two times. <code>%25</code> is the percent sign itself, so <code>%2520</code> is a space that was encoded twice. Decode it twice.',
    },
    {
      q: 'Does it work for accents and emoji?',
      answerHtml: 'Yes. <code>café</code> becomes <code>caf%C3%A9</code> and comes back the same.',
    },
    {
      q: 'Which characters stay as they are?',
      answerHtml: `Letters, digits and <code>- _ . ! ~ * ' ( )</code>. JavaScript’s <code>encodeURIComponent</code> does the same. Python also encodes the <code>! * ' ( )</code>.`,
    },
  ],
  relatedSlugs: ['remove-duplicate-lines', 'sort-lines', 'regex-tester'],
};
