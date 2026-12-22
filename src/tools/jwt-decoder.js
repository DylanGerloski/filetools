'use strict';

module.exports = {
  slug: 'jwt-decoder',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-29',
  navLabel: 'JWT Decoder',
  h1: 'JWT Decoder',
  title: 'JWT Decoder: Read a Token Without Sending It Anywhere',
  metaDescription: 'Paste a JSON Web Token to read its header, its claims and when it expires. It is decoded on your own computer, which matters when the token is live.',
  deck: 'Paste a JWT and read its header, payload and expiry. This tool reads a token. It does not check the signature, and it says so.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Read a token’s claims and expiry',
  rank: 4,
  clientEntry: 'jwtDecode',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'dev',
  folder: 'developer',
  // No dedicated verb glyph exists for "decode" - reusing 'convert', the
  // same generic transformation pip base64-encode-decode.js (this tool's
  // own closest sibling) already uses for the same reason: a JWT's encoded
  // form becomes its decoded form, which is what 'convert' already reads as.
  mark: { verb: 'convert' },
  // customPanelMode (src/pages/toolPage.js, see uuid-generator.js's own
  // comment on this flag): paste-and-see, no file input, no upload step -
  // this tool builds its own live single-textarea panel client-side.
  // maxBytes/accepts/multiple below are unused placeholders for the same
  // reason uuid-generator.js's are.
  customPanelMode: true,
  room: [1038, 1062],
  maxBytes: 1024,
  mode: 'jwt-decoder',
  fileTypeLabel: '',
  accepts: '',
  multiple: false,
  howSteps: [
    'Paste a token.',
    'Read the header and the payload. Times such as the expiry are written out as dates.',
    'The signature is shown, but not checked.',
  ],
  faqs: [
    {
      q: 'Is it safe to paste a real token?',
      answerHtml: 'The token stays on this page and is never sent. Still, a token is a key: until it expires, whoever has it can use it. Make it a habit to paste live tokens only where you have to.',
    },
    {
      q: 'Does this check the signature?',
      answerHtml: 'No. That takes the secret or public key of whoever made the token. What you see here is what the token says, not proof that it’s genuine. Your server has to check that.',
    },
    {
      q: 'How can you read it without a password?',
      answerHtml: 'A JWT isn’t encrypted. The first two parts are only Base64, which anyone can read. That’s why you should never put a secret in one.',
    },
    {
      q: 'How do I see when my token expires?',
      answerHtml: 'Look for <code>exp</code>. The page turns it into a date and says whether it has passed, going by your computer’s clock.',
    },
    {
      q: 'It says it isn’t a valid JWT.',
      answerHtml: 'A token has three parts with dots between them. Check that you copied all of it, and leave out the word “Bearer”.',
    },
  ],
  relatedSlugs: ['base64-encode-decode', 'json-diff', 'url-encode-decode'],
};
