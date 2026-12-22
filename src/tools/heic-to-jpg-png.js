'use strict';

module.exports = {
  slug: 'heic-to-jpg-png',
  category: 'data',
  launchDate: '2026-08-28',
  navLabel: 'HEIC to JPG/PNG',
  h1: 'Convert HEIC to JPG or PNG',
  title: 'HEIC to JPG or PNG: Convert iPhone Photos Privately',
  metaDescription: 'Convert iPhone HEIC photos to JPG or PNG, several at a time. The photos never leave your computer, there is no daily limit and no account.',
  deck: 'Drop one or more HEIC photos from your iPhone and save them as JPG or PNG. Nothing is uploaded, so there is no daily limit and no account.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'iPhone photos that open anywhere',
  rank: 2,
  clientEntry: 'heicToImages',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  // 'image' (craft-audit fix, 2026-08-29 reference-library audit):
  // originally filed under 'dev' as the same encoding/format-conversion
  // shape as base64/url-encode/html-entity, but this tool's own real
  // audience is an iPhone photo owner, not a developer, and its own deck
  // already says so ("Drop one or more HEIC photos from your iPhone...") -
  // a visitor scanning folders for an image tool was never going to open
  // Developer to find it. Moved alongside image-resize-compress.js, this
  // site's other genuine image-manipulation tool. Display/breadcrumb only -
  // the page's own URL (/data/heic-to-jpg-png/) is unchanged, no redirect
  // risk.
  family: 'image',
  folder: 'image',
  mark: { verb: 'convert' },
  // HEIC's whole point is efficient compression, so a real iPhone photo is
  // usually well under this -- same generous single-image ceiling
  // jpg-png-to-pdf.js already uses for JPG/PNG input.
  maxBytes: 20 * 1024 * 1024,
  mode: 'heic-to-images',
  fileTypeLabel: 'HEIC image',
  // MIME type is unreliable for HEIC across browser/OS combinations (many
  // report an empty file.type for it) -- extensions are the real backstop,
  // same reasoning as dropzone.client.js's own fileMatchesAccept() header
  // comment. .heif covers the same container format under its other common
  // extension.
  accepts: 'image/heic,image/heif,.heic,.heif',
  multiple: true,
  // sampleInput: see src/tools/pdf-merge.js's comment above its own
  // `family` field. The bundled fixture is a copy of test/fixtures/
  // testsrc.heic (see that directory's own README for its real,
  // already-vetted provenance/license) -- there's no practical way to
  // generate a fresh HEIC file from Node or a browser.
  sampleInput: {
    label: 'sample photo',
    files: [{ filename: 'sample-photo.heic', mimeType: 'image/heic' }],
  },
  howSteps: [
    'Choose or drop one or more .heic photos.',
    'Pick JPG or PNG.',
    'Click “Convert”. One photo downloads by itself, several arrive in a zip.',
  ],
  faqs: [
    {
      q: 'What is a HEIC file?',
      answerHtml: 'It’s how iPhones have saved photos since 2017. It takes about half the space of a JPG at the same quality, but a lot of Windows programs and websites can’t open it.',
    },
    {
      q: 'Should I choose JPG or PNG?',
      answerHtml: 'JPG for photos. PNG makes a much bigger file and only helps with screenshots or images with sharp text.',
    },
    {
      q: 'Are my photos uploaded?',
      answerHtml: 'No, they’re converted on your own device. That is also why there’s no daily limit and no account.',
    },
    {
      q: 'Does it keep the date and location?',
      answerHtml: 'No. The new file has the picture and nothing else. That’s handy when you share it, but keep the original if you need those details.',
    },
    {
      q: 'What about Live Photos and bursts?',
      answerHtml: 'You get the still image. The moving part of a Live Photo is a separate video, and it isn’t converted.',
    },
  ],
  relatedSlugs: ['jpg-png-to-pdf', 'pdf-to-jpg-png', 'image-resize-compress', 'file-type-identifier'],
};
