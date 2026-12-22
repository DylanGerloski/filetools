'use strict';

module.exports = {
  slug: 'jpg-png-to-pdf',
  category: 'pdf',
  launchDate: '2026-08-25',
  navLabel: 'JPG/PNG to PDF',
  h1: 'Convert JPG or PNG to PDF',
  title: 'JPG to PDF and PNG to PDF: Combine Images in Order',
  metaDescription: 'Put JPG and PNG images into one PDF, one page each, in the order you choose. Handy for scans and receipts. Your files never leave your computer.',
  deck: 'Drop one or more JPG or PNG images, put them in order, and download a single PDF with one page per image.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Scans and photos into one PDF',
  rank: 4,
  clientEntry: 'imagesToPdf',
  // Registration fragment -- see src/tools/pdf-merge.js's comment above
  // its own `family` field for what these mean.
  family: 'pdf',
  folder: 'pdf',
  // 'merge' (not 'convert'): combining multiple source files into one
  // output is the same real shape as merge-pdf's own operation, just with
  // image sources instead of PDF sources -- reusing that verb glyph reads
  // correctly rather than reaching for a new one.
  mark: { verb: 'merge' },
  maxBytes: 20 * 1024 * 1024,
  mode: 'images-to-pdf',
  fileTypeLabel: 'JPG or PNG image',
  accepts: 'image/jpeg,image/png,.jpg,.jpeg,.png',
  multiple: true,
  gathers: Infinity, // files added later join the ones already there
  // sampleInput: see src/tools/pdf-merge.js's comment above its own
  // `family` field. One of each format on purpose, per this tool's own
  // "can I mix JPG and PNG" FAQ.
  sampleInput: {
    label: 'sample images',
    files: [
      { filename: 'sample-a.jpg', mimeType: 'image/jpeg' },
      { filename: 'sample-b.png', mimeType: 'image/png' },
    ],
  },
  howSteps: [
    'Choose or drop your JPG and PNG images. You can keep adding more, a few at a time.',
    'Use the up and down arrows to set the page order.',
    'Click “Convert to PDF”.',
  ],
  faqs: [
    {
      q: 'Can I mix JPG and PNG in one PDF?',
      answerHtml: 'Yes. Each image becomes a page, in the order you set.',
    },
    {
      q: 'What size are the pages?',
      answerHtml: 'Each page takes the shape of its own image, at 144 pixels to the inch. Nothing is cropped, stretched or given white borders, and a portrait photo gets a portrait page.',
    },
    {
      q: 'Will my phone photos come out sideways?',
      answerHtml: 'They shouldn’t. Phones often save a photo lying down with a note saying which way is up. This tool reads that note and turns the page.',
    },
    {
      q: 'Does it lower the image quality?',
      answerHtml: 'No. The image goes into the PDF as it is, without being compressed again.',
    },
    {
      q: 'How many images can I add?',
      answerHtml: 'As many as your computer’s memory allows. Each one can be up to 20 MB.',
    },
    {
      q: 'My iPhone photos are HEIC files. What now?',
      answerHtml: 'Convert them with <a href="/data/heic-to-jpg-png/">HEIC to JPG or PNG</a> first. It has a button that sends the result here.',
    },
  ],
  relatedSlugs: ['pdf-to-jpg-png', 'heic-to-jpg-png', 'merge-pdf', 'split-pdf'],
};
