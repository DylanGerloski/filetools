'use strict';

module.exports = {
  slug: 'split-pdf',
  category: 'pdf',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-13',
  navLabel: 'Split PDF',
  h1: 'Split a PDF',
  title: 'Split a PDF: Extract Pages or Separate Every Page',
  metaDescription: 'Type the pages you want, like 1-3, 7, and get them as a new PDF, or split every page into its own file. Runs on your own computer, nothing uploaded.',
  deck: 'Pick the pages you want, or split every page into its own file.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Take pages out, or separate them all',
  rank: 2,
  clientEntry: 'pdfPages',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'pdf',
  folder: 'pdf',
  mark: { verb: 'split', ink: 'pdf' },
  maxBytes: 200 * 1024 * 1024,
  mode: 'split',
  accepts: 'application/pdf',
  multiple: false,
  // sampleInput: see src/tools/pdf-merge.js's comment above its own
  // `family` field. The bundled fixture has 4 pages so a typed range like
  // "1-2" is meaningful, not a 1-page file with nothing to split.
  sampleInput: {
    label: 'sample PDF',
    files: [{ filename: 'sample.pdf', mimeType: 'application/pdf' }],
  },
  howSteps: [
    'Choose or drop one PDF.',
    'Every page starts selected. Click pages to turn them on and off, or type the ones you want, like “1-3, 7, 9-12”.',
    'Choose one file or a file for each page, then click “Split PDF”.',
  ],
  faqs: [
    {
      q: 'How do I extract just a few pages from a PDF?',
      answerHtml: 'Type a range such as “1-3, 7”, or click pages in the grid to turn them on and off. The two stay in step, so you can start with one and finish with the other.',
    },
    {
      q: 'Can I turn every page into its own PDF?',
      answerHtml: 'Yes. Choose “Each page as its own file”. You get one zip with a PDF for every page, numbered so they sort in the right order.',
    },
    {
      q: 'Does it work on scanned PDFs?',
      answerHtml: 'Yes. Splitting never has to read the text, so a scan works like any other PDF.',
    },
    {
      q: 'Does splitting lower the quality?',
      answerHtml: 'No. The pages are copied as they are, not redrawn. Bookmarks and fillable form fields don’t carry over, but what’s typed in them still shows.',
    },
    {
      q: 'What about a password-protected PDF?',
      answerHtml: 'A locked PDF can’t be read without its password, so you’ll get a message instead of a broken file. If you know the password, open the PDF in your browser, print it to a new PDF, and split that one.',
    },
  ],
  relatedSlugs: ['merge-pdf', 'rotate-pdf', 'extract-images-from-pdf'],
};
