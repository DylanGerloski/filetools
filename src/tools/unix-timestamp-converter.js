'use strict';

module.exports = {
  slug: 'unix-timestamp-converter',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-29',
  navLabel: 'Unix Timestamp Converter',
  h1: 'Unix Timestamp Converter',
  title: 'Unix Timestamp Converter: Epoch to Date and Back',
  metaDescription: 'Paste a Unix timestamp like 1735689600 and see the date in UTC and in your own time zone. Tells seconds from milliseconds, and works both ways.',
  deck: 'Turn a Unix timestamp into a date you can read, or a date back into a timestamp. You see it in UTC and in your own time zone.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Epoch to a real date, and back',
  rank: 1,
  clientEntry: 'unixTimestampConverter',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  // 'dev' -- genuine developer-utility tool with no file-format input or
  // output of its own, same rationale as regex-tester.js/uuid-generator.js's
  // own comment on this field.
  family: 'dev',
  folder: 'developer',
  mark: { verb: 'convert' },
  // customPanelMode (src/pages/toolPage.js, see uuid-generator.js's own
  // comment on this flag): both conversion directions update live as you
  // type, so there is no FILE input and this builds its own entire panel
  // client-side. maxBytes/accepts/multiple below are unused placeholders
  // for the same reason regex-tester.js's are.
  customPanelMode: true,
  room: [1038, 756],
  maxBytes: 1024,
  mode: 'unix-timestamp-converter',
  fileTypeLabel: '',
  accepts: '',
  multiple: false,
  howSteps: [
    'Paste a timestamp. Seconds, milliseconds, microseconds and nanoseconds are told apart by their length.',
    'Read the date in UTC and in your own time zone.',
    'Going the other way, pick a date and time, say whether it’s UTC or local, and copy the timestamp.',
  ],
  faqs: [
    {
      q: 'What is a Unix timestamp?',
      answerHtml: 'The number of seconds since midnight on January 1, 1970, in UTC. Computers like it because it’s one number, it sorts, and it means the same moment everywhere. It’s also called epoch time.',
    },
    {
      q: 'How do I know if it’s seconds or milliseconds?',
      answerHtml: 'Count the digits. For any date near today, 10 digits are seconds, 13 are milliseconds, 16 are microseconds and 19 are nanoseconds. The converter does that for you, and you can overrule it.',
    },
    {
      q: 'Why is the date in 1970?',
      answerHtml: 'If it’s exactly January 1, the value was probably zero or missing. If it’s a few weeks into January, a timestamp in seconds was read as milliseconds, so multiply it by 1,000. If the date is tens of thousands of years away, it’s the other way around, and you divide by 1,000.',
    },
    {
      q: 'Why is my time a few hours off?',
      answerHtml: 'A timestamp has no time zone, but a date you read does. One program is showing UTC and the other your local time. This page shows both, so you can tell which is which.',
    },
    {
      q: 'What happens in 2038?',
      answerHtml: 'One second after 03:14:07 UTC on January 19, 2038, the count passes the largest number a signed 32-bit integer can hold. Old systems that store it that way will jump back to 1901. Anything that uses 64 bits, which is nearly everything now, carries on.',
    },
    {
      q: 'Do timestamps count leap seconds?',
      answerHtml: 'No. Every day is counted as exactly 86,400 seconds, which is why the arithmetic is so easy.',
    },
  ],
  relatedSlugs: ['uuid-generator', 'hash-generator', 'regex-tester'],
};
