'use strict';

module.exports = {
  slug: 'json-diff',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-29',
  navLabel: 'JSON Compare / Diff',
  h1: 'Compare Two JSON Files',
  title: 'JSON Compare: Diff Two JSON Files or Objects Online',
  metaDescription: 'Paste or drop two JSON files and see every key that was added, removed or changed. Key order is ignored, so only real differences show up. No upload.',
  deck: 'Paste two pieces of JSON, or open two .json files, and see what was added, removed or changed. Key order is ignored, so only real differences show up.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'What changed, ignoring key order',
  rank: 2,
  clientEntry: 'jsonDiff',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'json',
  folder: 'data-formats',
  mark: { verb: 'compare' },
  // customPanelMode (src/pages/toolPage.js, see uuid-generator.js's own
  // comment on this flag): same paste-and-see reasoning as text-diff.js's
  // own comment on this field - no file input, no upload step, this tool
  // builds its own entire live two-textarea panel client-side.
  // maxBytes/accepts/multiple below are unused placeholders for the same
  // reason uuid-generator.js's are.
  customPanelMode: true,
  maxBytes: 1024,
  mode: 'json-diff',
  fileTypeLabel: '',
  accepts: '',
  multiple: false,
  howSteps: [
    'Paste the original JSON on the left and the changed version on the right, or open a file into each box.',
    'The comparison updates as you type. Added, removed and changed keys are marked.',
    'Copy the result as plain text if you want to share it.',
  ],
  faqs: [
    {
      q: 'Does the order of the keys matter?',
      answerHtml: 'No. <code>{"a":1,"b":2}</code> and <code>{"b":2,"a":1}</code> count as the same. A plain text comparison would mark every line that moved.',
    },
    {
      q: 'Does the order of a list matter?',
      answerHtml: 'Yes, because in JSON it carries meaning. If an item was added or removed in the middle, only that item is marked, and the ones after it still match.',
    },
    {
      q: 'Can I compare two JSON files?',
      answerHtml: 'Yes. Use “Open a file” above each box, or drop both files onto one of the boxes. Each can be up to 10 MB.',
    },
    {
      q: 'Is 1 the same as "1"?',
      answerHtml: 'No. One is a number and the other is text, so it’s marked as changed. <code>1</code> and <code>1.0</code> are the same number and count as equal.',
    },
    {
      q: 'It says my JSON isn’t valid.',
      answerHtml: 'The message tells you which side has the problem and what the browser tripped over. The usual causes are a comma after the last item, single quotes, or a comment. <a href="/data/json-minify-beautify/">JSON Formatter</a> can help you find the spot.',
    },
    {
      q: 'Are long numbers compared exactly?',
      answerHtml: 'Yes. Many tools round a number with more than 16 digits, so two different ids can look equal. Here every digit counts.',
    },
  ],
  relatedSlugs: ['json-minify-beautify', 'text-diff', 'compare-csv'],
};
