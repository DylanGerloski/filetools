'use strict';

module.exports = {
  slug: 'regex-tester',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-24',
  navLabel: 'Regex Tester',
  h1: 'Regex Tester',
  title: 'Regex Tester: See Matches and Groups as You Type',
  metaDescription: 'Test a JavaScript regular expression against your own text. Matches light up as you type, every capture group is listed, and your text stays on the page.',
  deck: 'Type a pattern and some text, and see every match light up as you type, with each capture group listed.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Matches and capture groups, live',
  rank: 5,
  clientEntry: 'regexTester',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  // Craft-audit fix (item 7): was 'text', which made this genuine
  // developer-utility tool indistinguishable (identical icon + "Text" Kind
  // chip) from an actual plain-text tool like sort-lines.js in the
  // file-browser listing -- 'dev' is its own family now (src/icons.js's
  // devMotif(), folders.js's pre-existing 'dev' folder-color axis).
  family: 'dev',
  folder: 'developer',
  mark: { verb: 'convert' },
  // customPanelMode (src/pages/toolPage.js, see uuid-generator.js's own
  // comment on this flag): this tool's pattern + test string should
  // update on every keystroke, not wait for a "Convert" click, so it has
  // no FILE input and builds its own entire live panel client-side.
  // maxBytes/accepts/multiple below are unused placeholders for the same
  // reason uuid-generator.js's are.
  customPanelMode: true,
  room: [741, 765],
  maxBytes: 1024,
  mode: 'regex-tester',
  fileTypeLabel: '',
  accepts: '',
  multiple: false,
  howSteps: [
    'Type a pattern and check the flags you need.',
    'Paste some text. The matches light up as you type.',
    'If your pattern has groups, a table shows what each one caught.',
  ],
  faqs: [
    {
      q: 'Which kind of regex is this?',
      answerHtml: 'JavaScript’s, run by your own browser. Most patterns work the same in Python, Java and PHP. Lookbehind, named groups and flags are where they differ.',
    },
    {
      q: 'What do the flags do?',
      answerHtml: '<code>g</code> finds every match and not only the first. <code>i</code> ignores capitals. <code>m</code> lets <code>^</code> and <code>$</code> match at each line. <code>s</code> lets the dot match a line break. <code>u</code> handles emoji and other special characters properly.',
    },
    {
      q: 'Why does it say my pattern takes too long?',
      answerHtml: 'Some patterns can be tried in millions of ways before they fail. <code>(a+)+b</code> on a long row of a’s is the classic one. In a real program that freezes the server. Here it’s stopped after a few seconds, and you know to rewrite it.',
    },
    {
      q: 'How do I match an actual period?',
      answerHtml: 'Write <code>\\.</code> with a backslash. A plain dot matches almost any character, a period included.',
    },
    {
      q: 'How do I match as little as possible?',
      answerHtml: 'Put a question mark after the star or plus. <code>".*?"</code> stops at the next quote, while <code>".*"</code> runs on to the last one in the line.',
    },
  ],
  relatedSlugs: ['unix-timestamp-converter', 'text-case-converter', 'word-frequency-counter', 'url-encode-decode'],
};
