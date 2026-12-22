'use strict';

module.exports = {
  slug: 'base64-encode-decode',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-22',
  navLabel: 'Base64 Encode/Decode',
  h1: 'Base64 Decode and Encode',
  title: 'Base64 Decode and Encode Online: Text and Files',
  metaDescription: 'Paste Base64 and read what is inside it, or turn text and whole files into Base64. Handles URL-safe Base64 and Unicode. Nothing is uploaded.',
  deck: 'Paste text or Base64, or drop a file, and switch between encode and decode instantly.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Decode a Base64 string, or encode a file',
  rank: 2,
  clientEntry: 'base64',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  // Craft-audit fix (item 7): was 'text' -- see regex-tester.js's own
  // comment on this same field for the full rationale.
  family: 'dev',
  folder: 'developer',
  mark: { verb: 'convert' },
  maxBytes: 15 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.txt', type: 'text/plain' },
  mode: 'base64',
  fileTypeLabel: 'file',
  accepts: '',
  multiple: false,
  pasteInput: {
    label: 'Or paste text or Base64',
    placeholder: 'Paste plain text to encode, or a Base64 string to decode',
    buttonLabel: 'Convert',
  },
  howSteps: [
    'Paste text or Base64, or drop any file.',
    'Choose Encode or Decode.',
    'Copy the result. If it turns out to be a file, download it.',
  ],
  faqs: [
    {
      q: 'What is Base64?',
      answerHtml: 'A way to write any file using only letters, digits and two symbols, so it can travel through places that only accept text, such as an email or a JSON file. It makes things about a third bigger.',
    },
    {
      q: 'Is Base64 encryption?',
      answerHtml: 'No. Anyone can turn it back, as this page shows. Never use it to hide a password.',
    },
    {
      q: 'Can I turn a Base64 string back into an image or a PDF?',
      answerHtml: 'Yes. Choose Decode and paste it. If the result isn’t text, you get a button to download the file.',
    },
    {
      q: 'How do I put an image in CSS or HTML?',
      answerHtml: 'Drop the image and choose Encode. Then write <code>data:image/png;base64,</code> in front of the result and use that as the address. It suits small icons. For anything bigger, a normal image file loads faster.',
    },
    {
      q: 'What is URL-safe Base64?',
      answerHtml: 'The same thing with <code>-</code> and <code>_</code> in place of <code>+</code> and <code>/</code>, which have a meaning in web addresses. Tokens and links often use it. To decode it here, turn on “URL-safe”.',
    },
    {
      q: 'It says my Base64 isn’t valid.',
      answerHtml: 'The message says what is wrong. Usually part of it is missing, or something was copied along with it. Spaces and line breaks don’t matter.',
    },
  ],
  relatedSlugs: ['remove-duplicate-lines', 'sort-lines', 'hash-generator', 'jwt-decoder'],
};
