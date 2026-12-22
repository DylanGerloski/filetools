'use strict';

module.exports = {
  slug: 'pdf-to-jpg-png',
  category: 'pdf',
  launchDate: '2026-08-25',
  navLabel: 'PDF to JPG/PNG',
  h1: 'Convert PDF to JPG or PNG',
  title: 'PDF to JPG or PNG: Every Page as an Image',
  metaDescription: 'Turn each page of a PDF into a JPG or PNG, look them over, and download them all in one zip. Your PDF never leaves your computer.',
  deck: 'Drop a PDF and every page becomes a JPG or PNG. Look them over, then download them all in one zip.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Every page as a picture',
  rank: 7,
  clientEntry: 'pdfToImages',
  family: 'pdf',
  folder: 'pdf',
  // Same family/plate as merge-pdf/split-pdf/rotate-pdf (PDF has its own
  // family; the OUTPUT image formats don't, so ink stays the default
  // plate color rather than pointing at a family that doesn't exist).
  // 'convert' is a combo no other pdf-family tool currently uses (merge/
  // split/rotate are their own verbs; pdf-tables-to-csv and
  // bank-statement-to-csv both set ink:'csv'), so this doesn't collide
  // with an existing mark.
  mark: { verb: 'convert' },
  maxBytes: 200 * 1024 * 1024,
  mode: 'pdf-to-images',
  fileTypeLabel: 'PDF',
  accepts: 'application/pdf',
  multiple: false,
  // sampleInput: see src/tools/pdf-merge.js's comment above its own
  // `family` field. The bundled fixture's 2 pages are different solid
  // colors, so the resulting images are obviously not one page repeated.
  sampleInput: {
    label: 'sample PDF',
    files: [{ filename: 'sample.pdf', mimeType: 'application/pdf' }],
  },
  howSteps: [
    'Choose or drop a PDF.',
    'Look over the pages, then pick JPG or PNG.',
    'Click “Convert to images”. You get one image for each page, in a zip if there is more than one.',
  ],
  faqs: [
    {
      q: 'Should I choose JPG or PNG?',
      answerHtml: 'JPG for photos and scans, because the files are smaller. PNG for text, tables and drawings, because the edges stay sharp.',
    },
    {
      q: 'What resolution are the images?',
      answerHtml: 'About 144 pixels to the inch, twice the size of the page on screen. That is sharp on a monitor but a little soft in print. There is no setting to change it yet, so for print use the command further down with <code>-r 300</code>.',
    },
    {
      q: 'I only want the pictures inside the PDF, not whole pages.',
      answerHtml: 'Use <a href="/pdf/extract-images-from-pdf/">Extract Images from PDF</a>. It takes the photos and logos out one by one.',
    },
    {
      q: 'Why do I get a zip?',
      answerHtml: 'Browsers block a page that tries to start a lot of downloads at once. One zip always arrives. If the PDF has a single page, you get the image itself.',
    },
    {
      q: 'What about a password-protected PDF?',
      answerHtml: 'A locked PDF can’t be read without its password, so you’ll get a message instead of a broken file. If you know the password, open the PDF in your browser, print it to a new PDF, and convert that one.',
    },
  ],
  relatedSlugs: ['jpg-png-to-pdf', 'split-pdf', 'extract-images-from-pdf'],
};
