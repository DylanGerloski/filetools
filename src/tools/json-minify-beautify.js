'use strict';

module.exports = {
  slug: 'json-minify-beautify',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-23',
  navLabel: 'JSON Formatter / Minifier',
  h1: 'JSON Formatter and Minifier',
  title: 'JSON Formatter: Beautify, Minify and Validate JSON',
  metaDescription: 'Paste JSON to pretty-print it or shrink it, side by side. If it is not valid, the error says what is wrong with it. Nothing you paste is uploaded.',
  deck: 'Paste any JSON, or drop a .json file, and see it laid out for reading and squeezed for shipping, side by side.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Pretty-print it, shrink it, find the error',
  rank: 1,
  clientEntry: 'jsonMinifyBeautify',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'json',
  folder: 'data-formats',
  mark: { verb: 'convert', ink: 'json' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.json', type: 'application/json' },
  mode: 'json-minify-beautify',
  fileTypeLabel: 'JSON file',
  accepts: '.json,application/json,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste JSON',
    placeholder: '{\n  "name": "Ada",\n  "roles": ["admin", "editor"]\n}',
    buttonLabel: 'Minify and beautify pasted JSON',
    // Craft-audit fix (item 6): the deck copy above already promised
    // "updated instantly" and this tool's own architecture supports it
    // (dropzone.client.js's PROCESSORS pipeline runs the same
    // jsonMinifyBeautify.client.js module either way) -- only the paste
    // path was actually gated behind a click. `live: true` opts this
    // tool's paste box into dropzone.client.js's debounced auto-run, so
    // the copy is now true rather than watered down. The button stays as
    // a manual "run now" fallback; running it again after typing is a
    // harmless no-op re-render of the same input.
    live: true,
  },
  howSteps: [
    'Paste your JSON, or drop a .json file.',
    'You get both versions at once: one laid out for reading, one squeezed onto a single line.',
    'Pick 2 spaces, 4 spaces or tabs, then copy or download.',
  ],
  faqs: [
    {
      q: 'Why does it say my JSON isn’t valid?',
      answerHtml: 'JSON is stricter than JavaScript. Keys and text need double quotes, there can’t be a comma after the last item, and comments aren’t allowed. The message gives the line and the column, and says what is wrong there.',
    },
    {
      q: 'Does formatting change my data?',
      answerHtml: 'No, only the spaces and line breaks. Keys stay in their order, and numbers stay exactly as you wrote them. <code>1.50</code> doesn’t become 1.5, and a 20-digit id keeps all 20 digits.',
    },
    {
      q: 'When would I minify JSON?',
      answerHtml: 'When a program will read it and no one else has to. It makes the file smaller, so it loads faster.',
    },
    {
      q: 'Can it fix broken JSON?',
      answerHtml: 'No. It shows you the problem, but it won’t guess what you meant.',
    },
    {
      q: 'How big can the file be?',
      answerHtml: 'Up to 20 MB. For a long result the page shows only the beginning. Copy and download always give you all of it.',
    },
  ],
  relatedSlugs: ['json-to-csv', 'flatten-json', 'sql-formatter'],
};
