'use strict';

module.exports = {
  slug: 'extract-images-from-pdf',
  category: 'pdf',
  launchDate: '2026-08-25',
  navLabel: 'Extract Images from PDF',
  h1: 'Extract Images from PDF',
  title: 'Extract Images from a PDF as PNG Files',
  metaDescription: 'Pull the embedded pictures out of a PDF, see them as thumbnails, pick the ones you want and download them as PNGs. Your PDF never leaves your computer.',
  deck: 'Drop a PDF and the pictures inside it come back as thumbnails. Pick the ones you want and download them as PNG files in one zip.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Pull the pictures out as PNGs',
  rank: 8,
  clientEntry: 'pdfImageExtract',
  family: 'pdf',
  folder: 'pdf',
  // Pulling multiple images out of one PDF is the same real shape as
  // pdf-split's own one-input-many-outputs operation, just extracting
  // embedded images instead of page ranges - reusing that verb glyph
  // reads correctly. Tolerated collision with pdf-split (same
  // plate/verb/ink), matching the existing precedent this codebase
  // already has for json-minify-beautify/yaml-to-json.
  mark: { verb: 'split' },
  maxBytes: 200 * 1024 * 1024,
  mode: 'extract-images',
  fileTypeLabel: 'PDF',
  accepts: 'application/pdf',
  multiple: false,
  // sampleInput: see src/tools/pdf-merge.js's comment above its own
  // `family` field.
  sampleInput: {
    label: 'sample PDF',
    files: [{ filename: 'sample-with-images.pdf', mimeType: 'application/pdf' }],
  },
  howSteps: [
    'Choose or drop a PDF.',
    'Every picture found on its pages appears as a thumbnail, already selected.',
    'Turn off the ones you don’t want and download the rest as PNG files, in a zip if there are several.',
  ],
  faqs: [
    {
      q: 'Why are they PNG when the originals were JPG?',
      answerHtml: 'The browser hands this tool the finished pixels, not the original file. PNG saves those pixels exactly. Saving them as JPG again would lose a little more each time.',
    },
    {
      q: 'It says there are no images, but I can see some.',
      answerHtml: 'What you see may be drawn rather than embedded. Charts and logos are often made of lines and shapes, and there is no picture file inside to take out. Turn the page into an image with <a href="/pdf/pdf-to-jpg-png/">PDF to JPG or PNG</a> and crop it.',
    },
    {
      q: 'Does it find every image?',
      answerHtml: 'It finds the ordinary kind: photos, scans and logos placed on a page. Repeating background patterns and tiny images written straight into the page’s drawing code are not picked up.',
    },
    {
      q: 'Can I download only some of them?',
      answerHtml: 'Yes. Turn off the ones you don’t need, or choose “Select none” and pick a few.',
    },
  ],
  relatedSlugs: ['split-pdf', 'jpg-png-to-pdf', 'pdf-to-jpg-png'],
};
