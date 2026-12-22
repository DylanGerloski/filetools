'use strict';

module.exports = {
  slug: 'word-frequency-counter',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-22',
  navLabel: 'Word Frequency Counter',
  h1: 'Word Frequency Counter',
  title: 'Word Frequency Counter: Find the Words You Repeat',
  metaDescription: 'Paste text or drop a .txt file and see every word ranked by how often it appears. Useful for survey answers and overused words. Nothing is uploaded.',
  deck: 'Paste any text, or drop a .txt file, and see every word ranked by how often it appears.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Which words turn up the most',
  rank: 6,
  clientEntry: 'wordFrequency',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'text',
  folder: 'text',
  mark: { verb: 'count' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-text.txt', type: 'text/plain' },
  mode: 'word-frequency',
  fileTypeLabel: 'text file',
  accepts: '.txt,.md,text/plain,text/markdown',
  multiple: false,
  pasteInput: {
    label: 'Or paste text',
    placeholder: 'The quick brown fox jumps over the lazy dog. The dog barks, but the fox is already gone. Every day the fox returns, and every day the dog barks again.',
    buttonLabel: 'Count words',
  },
  howSteps: [
    'Paste your text, or drop a .txt file.',
    'Leave out common words or numbers if they’re in the way, or set a shortest word length.',
    'Read the table, or download it as a CSV.',
  ],
  faqs: [
    {
      q: 'What can I use this for?',
      answerHtml: 'Finding words you lean on too much, seeing what a text is really about, or checking how often a term appears in an article or a set of survey answers.',
    },
    {
      q: 'Can I leave out words like “the” and “and”?',
      answerHtml: 'Yes, turn on “exclude common words”. It covers the most common English words.',
    },
    {
      q: 'Do “The” and “the” count as one word?',
      answerHtml: 'Yes, unless you turn off “ignore case”.',
    },
    {
      q: 'How are “don’t” and “well-known” counted?',
      answerHtml: 'As one word each. Other punctuation ends a word.',
    },
    {
      q: 'Can it count phrases?',
      answerHtml: 'Not yet, only single words.',
    },
  ],
  relatedSlugs: ['word-character-counter', 'sort-lines', 'remove-duplicate-lines', 'text-case-converter'],
};
