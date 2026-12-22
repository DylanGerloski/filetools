'use strict';

module.exports = {
  slug: 'qr-code-generator',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-29',
  navLabel: 'QR Code Generator',
  h1: 'QR Code Generator',
  title: 'QR Code Generator: Free PNG and SVG That Never Expire',
  metaDescription: 'Make a QR code for a link, some text or a Wi-Fi login and save it as PNG or SVG. The data is in the code itself, so it never expires. No sign-up.',
  deck: 'Type a link, some text or your Wi-Fi details and save the QR code as a PNG or SVG. The data sits in the code itself, so it never expires.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Links, text or Wi-Fi. Never expires',
  rank: 7,
  clientEntry: 'qrCodeGenerator',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  // 'dev' (not 'text'): a genuine utility tool with no file-format input or
  // output of its own, same reasoning as uuid-generator.js/hash-generator.js.
  family: 'dev',
  folder: 'developer',
  // 'convert' is the standing default verb for every 'dev'-family utility
  // tool with no literal format-to-format conversion of its own (regex
  // tester, UUID generator, hash generator, and the rest) -- see
  // regex-tester.js's own comment on this. A bespoke "generate a QR code"
  // verb glyph would need its own hand-drawn SVG path in icons.js's
  // VERB_PATHS table, a real design addition out of this single tool
  // page's own scope.
  mark: { verb: 'convert' },
  // customPanelMode (src/pages/toolPage.js, see uuid-generator.js's own
  // comment on this flag): no file input at all, live paste-and-see
  // encoding, so this tool builds its own entire panel client-side.
  // maxBytes/accepts/multiple below are unused placeholders for the same
  // reason uuid-generator.js's are.
  customPanelMode: true,
  room: [694, 670],
  maxBytes: 1024,
  mode: 'qr-code-generator',
  fileTypeLabel: '',
  accepts: '',
  multiple: false,
  howSteps: [
    'Choose “Text or URL” and paste your link, or choose “Wi-Fi network” and fill in the name and password.',
    'The code changes as you type.',
    'Download a PNG for screens or an SVG for print.',
  ],
  faqs: [
    {
      q: 'Do these QR codes expire?',
      answerHtml: 'No. Your link is written into the pattern itself. Nothing sits in between that could be switched off, and nobody counts the scans. The code works for as long as the link does.',
    },
    {
      q: 'How do I make a QR code for my Wi-Fi?',
      answerHtml: 'Choose “Wi-Fi network” and type the network name, the security type and the password. A phone that scans it offers to join. The password never leaves this page.',
    },
    {
      q: 'Should I download PNG or SVG?',
      answerHtml: 'SVG for anything printed, because it stays sharp at any size. PNG for a slide, a chat or a website.',
    },
    {
      q: 'How small can I print it?',
      answerHtml: 'For a short link, about an inch (2.5 cm) across is safe. The more text a code holds, the finer its squares, and the bigger it has to be. Always scan a test print with your own phone.',
    },
    {
      q: 'What does error correction do?',
      answerHtml: 'It stores spare information so a scratched or partly covered code still scans. Low survives about 7% damage, Medium 15%, Quartile 25% and High 30%. Medium suits most things. Use High if a logo will sit on top.',
    },
    {
      q: 'How much text fits?',
      answerHtml: 'Up to 1,500 plain letters and digits, or about 1,270 at High. Accented letters and emoji take more room. Shorter is better, because the code gets easier to scan.',
    },
  ],
  relatedSlugs: ['uuid-generator', 'hash-generator', 'url-encode-decode'],
};
