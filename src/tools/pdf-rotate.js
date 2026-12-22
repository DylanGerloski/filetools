'use strict';

module.exports = {
  slug: 'rotate-pdf',
  category: 'pdf',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-13',
  navLabel: 'Rotate PDF',
  h1: 'Rotate a PDF',
  title: 'Rotate PDF Pages and Save: All or Just Some',
  metaDescription: 'Turn sideways or upside-down PDF pages the right way up and save the file that way. Rotate every page or only the ones that need it. No upload.',
  deck: 'Rotate every page, or just the ones that need it, and save the PDF that way.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Fix sideways scans for good',
  rank: 3,
  clientEntry: 'pdfPages',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'pdf',
  folder: 'pdf',
  mark: { verb: 'rotate', ink: 'pdf' },
  maxBytes: 200 * 1024 * 1024,
  mode: 'rotate',
  accepts: 'application/pdf',
  multiple: false,
  // sampleInput: see src/tools/pdf-merge.js's comment above its own
  // `family` field.
  sampleInput: {
    label: 'sample PDF',
    files: [{ filename: 'sample.pdf', mimeType: 'application/pdf' }],
  },
  howSteps: [
    'Choose or drop one PDF.',
    'Turn single pages left or right, or use “Rotate all left” or “Rotate all right”.',
    'Click “Save rotated PDF”.',
  ],
  faqs: [
    {
      q: 'Does the rotation stay when I open the PDF somewhere else?',
      answerHtml: 'Yes. It is saved in the file, so the page opens the right way up in any PDF reader. Turning the view in a PDF reader often isn’t saved, which is why the page is sideways again the next time.',
    },
    {
      q: 'Can I rotate just one page?',
      answerHtml: 'Yes. Every page has its own left and right buttons, so you can fix one sideways scan and leave the rest alone.',
    },
    {
      q: 'Does rotating lower the quality?',
      answerHtml: 'No. Only the page’s direction changes. The content is not touched.',
    },
    {
      q: 'What about a password-protected PDF?',
      answerHtml: 'A locked PDF can’t be read without its password, so you’ll get a message instead of a broken file. If you know the password, open the PDF in your browser, print it to a new PDF, and rotate that one.',
    },
  ],
  relatedSlugs: ['merge-pdf', 'split-pdf', 'pdf-to-jpg-png'],
};
