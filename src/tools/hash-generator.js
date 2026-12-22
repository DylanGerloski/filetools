'use strict';

module.exports = {
  slug: 'hash-generator',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-23',
  navLabel: 'Hash Generator',
  h1: 'Hash Generator for Files and Text',
  title: 'SHA-256, MD5, SHA-1, SHA-512 Hash Generator for Files',
  metaDescription: 'Get the MD5, SHA-1, SHA-256, SHA-384 and SHA-512 hash of any file or text. Check a download against its published hash without sending it anywhere.',
  deck: 'Paste text, or drop one or more files, and get the MD5, SHA-1, SHA-256, SHA-384 and SHA-512 hash of each one.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'SHA-256, MD5 and more, for files or text',
  rank: 3,
  clientEntry: 'hashGenerator',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  // Craft-audit fix (item 7): was 'text' -- see regex-tester.js's own
  // comment on this same field for the full rationale.
  family: 'dev',
  folder: 'developer',
  mark: { verb: 'convert' },
  maxBytes: 200 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.txt', type: 'text/plain' },
  mode: 'hash-generator',
  fileTypeLabel: '',
  // Empty, not '*' -- src/browser/dropzone.client.js's fileMatchesAccept()
  // treats an empty accept list as "match anything" (`if (!accept.length)
  // return true`); there is no wildcard token it recognizes, so '*' would
  // fail to match every real file and reject everything.
  accepts: '',
  multiple: true,
  pasteInput: {
    label: 'Or paste text',
    placeholder: 'The quick brown fox jumps over the lazy dog',
    buttonLabel: 'Hash pasted text',
  },
  howSteps: [
    'Paste text, or drop one or more files of any kind.',
    'All five hashes appear for each one.',
    'Copy the one you need.',
  ],
  faqs: [
    {
      q: 'How do I check a download against its SHA-256?',
      answerHtml: 'Drop the file here, copy the SHA-256, and compare it with the one on the site you got it from. If they match, the file arrived whole and nobody changed it on the way. If even one byte is different, the whole hash is.',
    },
    {
      q: 'Which one should I use?',
      answerHtml: 'SHA-256, unless something asks for another. MD5 and SHA-1 are fine for spotting a damaged file, but people can make two different files with the same hash, so don’t trust them against tampering.',
    },
    {
      q: 'Can I turn a hash back into the text?',
      answerHtml: 'No. A hash only goes one way. Sites that claim to reverse one look it up in a long list of common words and passwords.',
    },
    {
      q: 'Why is my hash different from the one my terminal gives?',
      answerHtml: 'Usually it’s a line break. <code>echo hello | sha256sum</code> hashes “hello” and the line break after it. Use <code>printf hello</code> and the two will match.',
    },
    {
      q: 'Should I store passwords as SHA-256?',
      answerHtml: 'No. It’s built to be fast, so guessing is fast too. Use bcrypt, scrypt or Argon2, which are slow on purpose.',
    },
    {
      q: 'Is my file uploaded?',
      answerHtml: 'No. It’s read and hashed on your computer, so even a 200 MB file starts right away.',
    },
  ],
  relatedSlugs: ['file-type-identifier', 'uuid-generator', 'base64-encode-decode', 'url-encode-decode'],
};
