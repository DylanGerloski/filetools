'use strict';

module.exports = {
  slug: 'word-character-counter',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-29',
  navLabel: 'Word & Character Counter',
  h1: 'Word and Character Counter',
  title: 'Word Counter: Words, Characters, Sentences, Reading Time',
  metaDescription: 'Type or paste and watch words, characters, sentences and reading time count up as you go. Your draft stays in your browser and is never uploaded.',
  deck: 'Paste or type any text and watch the words, characters, sentences and reading time count up on every keystroke.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Words, characters and reading time',
  rank: 2,
  clientEntry: 'wordCharacterCounter',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'text',
  folder: 'text',
  mark: { verb: 'count' },
  // customPanelMode (src/pages/toolPage.js, see uuid-generator.js's own
  // comment on this flag): this tool's stats should update on every
  // keystroke, not wait for a "Convert" click or a file, so it has no
  // FILE input and builds its own entire live panel client-side, the same
  // shape regex-tester.js uses for its own live pattern/text pair.
  // maxBytes/accepts/multiple below are unused placeholders for the same
  // reason regex-tester.js's are.
  customPanelMode: true,
  room: [477, 421],
  maxBytes: 1024,
  mode: 'word-character-counter',
  fileTypeLabel: '',
  accepts: '',
  multiple: false,
  howSteps: [
    'Type or paste your text, or open a file.',
    'Words, characters, sentences and reading time count along.',
  ],
  faqs: [
    {
      q: 'Do spaces count as characters?',
      answerHtml: 'You see both numbers, with spaces and without. Most limits, like the one on a post or a form, count the spaces. A simple emoji counts as 1 here, but as 2 on X and in a text message.',
    },
    {
      q: 'How is the reading time worked out?',
      answerHtml: 'At 200 words a minute, rounded up. That’s an ordinary pace for reading silently.',
    },
    {
      q: 'What counts as a word?',
      answerHtml: 'Anything between two spaces. “Well-known” is one word and “well known” is two, the same as in Word.',
    },
    {
      q: 'How are sentences counted?',
      answerHtml: 'By periods, question marks and exclamation points. “Mr. Smith” is counted as an extra sentence, so take the number as an estimate.',
    },
    {
      q: 'Does it work for Chinese or Japanese?',
      answerHtml: 'Go by the character count. Those languages don’t put spaces between words, so the word count means little.',
    },
    {
      q: 'Is my text saved?',
      answerHtml: 'No. It’s never sent or stored, and it’s gone when you close the page. Keep a copy of anything you write here.',
    },
  ],
  relatedSlugs: ['word-frequency-counter', 'text-case-converter', 'remove-duplicate-lines'],
};
