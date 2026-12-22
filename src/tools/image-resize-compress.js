'use strict';

module.exports = {
  slug: 'image-resize-compress',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-29',
  navLabel: 'Image Resize/Compress',
  h1: 'Resize or Compress an Image',
  title: 'Resize and Compress Images: JPG, PNG and WebP',
  metaDescription: 'Set a width or height, slide the quality, and watch the file size change before you save. Works on JPG, PNG and WebP, all on your own computer.',
  deck: 'Drop a JPG, PNG or WebP, set a new width or height, and slide the quality. The preview and the file size update as you go.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Smaller photos, with a live preview',
  rank: 1,
  clientEntry: 'imageResizeCompress',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  //
  // TAXONOMY DECISION (soak-backlog pass 1, item 5's own flag): 'image' is
  // a new family/folder, not folded into 'dev' the way heic-to-jpg-png is.
  // This is this repo's first image-*manipulation* tool (it reshapes an
  // image's dimensions and file size); heic-to-jpg-png/jpg-png-to-pdf/
  // pdf-to-jpg-png are all image-*conversion* (one container format to
  // another, pixels untouched), a genuinely different operation. 'dev'
  // folding is a real, working pattern for a tool with no format family of
  // its own to draw from (see hash-generator.js's comment) -- but an image
  // that gets reshaped, with real future siblings named in the backlog
  // (crop, rotate, watermark) that would want the same home, earns its own
  // family/folder rather than being a second workaround layered on the
  // first. See src/families.js/src/folders.js/src/tokens.js/src/icons.js
  // for the rest of what this new family touches.
  family: 'image',
  folder: 'image',
  mark: { verb: 'resize' },
  maxBytes: 20 * 1024 * 1024,
  mode: 'image-resize-compress',
  fileTypeLabel: 'image',
  accepts: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
  multiple: false,
  // sampleInput: see pdf-merge.js's comment above its own `family` field.
  sampleInput: {
    label: 'sample photo',
    files: [{ filename: 'sample-photo.jpg', mimeType: 'image/jpeg' }],
  },
  howSteps: [
    'Choose or drop a JPG, PNG or WebP image.',
    'Set a new width or height, pick a format and move the quality slider.',
    'Watch the preview and the file size change, and download when you like both.',
  ],
  faqs: [
    {
      q: 'How do I get an image under a certain file size?',
      answerHtml: 'Choose JPG or WebP and move the quality slider down while you watch the size. If it’s still too big around 60, make the width smaller. Halving the width makes the file roughly a quarter of the size.',
    },
    {
      q: 'Which format should I pick?',
      answerHtml: 'JPG for photos. PNG for screenshots, logos and anything with sharp edges or a see-through background. WebP is smaller than both and every current browser shows it, though some older programs don’t.',
    },
    {
      q: 'Does resizing lower the quality?',
      answerHtml: 'Making an image smaller keeps it sharp. What costs quality is the slider, because JPG and WebP throw away detail to save space.',
    },
    {
      q: 'Can it make an image bigger?',
      answerHtml: 'Yes, up to 8,000 pixels on a side, but it won’t look any sharper. Enlarging only stretches the pixels that are already there.',
    },
    {
      q: 'Why did the quality slider disappear?',
      answerHtml: 'The new file is a PNG, because you picked PNG or because your original is one. PNG never throws detail away, so there is nothing for the slider to change.',
    },
    {
      q: 'Is there a limit?',
      answerHtml: 'Up to 20 MB, and up to 8,000 pixels on a side.',
    },
  ],
  relatedSlugs: ['heic-to-jpg-png', 'jpg-png-to-pdf', 'pdf-to-jpg-png'],
};
