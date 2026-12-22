'use strict';

module.exports = {
  slug: 'xml-to-json',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-22',
  navLabel: 'XML to JSON',
  h1: 'Convert XML to JSON',
  title: 'XML to JSON Converter: Attributes and Lists Kept',
  metaDescription: 'Paste XML or drop an .xml file and get readable JSON. Attributes are kept and repeated tags become lists. Nothing is uploaded.',
  deck: 'Paste XML, or drop an .xml file, and download it as JSON. Attributes are kept and repeated tags become lists.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Attributes kept, repeats become lists',
  rank: 7,
  clientEntry: 'xmlToJson',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'json',
  folder: 'data-formats',
  mark: { verb: 'convert', ink: 'json', motif: 'xml' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.xml', type: 'application/xml' },
  mode: 'xml-to-json',
  fileTypeLabel: 'XML file',
  accepts: '.xml,application/xml,text/xml,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste XML',
    placeholder: '<order id="1">\n  <item>Coffee</item>\n  <price>4.50</price>\n</order>',
    buttonLabel: 'Convert pasted XML',
  },
  howSteps: [
    'Paste your XML, or drop an .xml file.',
    'Check the JSON.',
    'Download it as a .json file.',
  ],
  faqs: [
    {
      q: 'Where do the attributes go?',
      answerHtml: 'Each becomes a key with an <code>@</code> in front. <code>&lt;item id="5"&gt;</code> gives you <code>"@id": "5"</code>.',
    },
    {
      q: 'What happens to repeated tags?',
      answerHtml: 'They become a list, in order. One thing to watch: a tag that appears once gives a single value and not a list of one, so your code has to be ready for both.',
    },
    {
      q: 'Why are the numbers in quotes?',
      answerHtml: 'XML doesn’t say what is a number, so everything stays text. Guessing would turn the ZIP code <code>00501</code> into 501.',
    },
    {
      q: 'Where does the text go when a tag has attributes too?',
      answerHtml: 'Under <code>#text</code>. <code>&lt;price currency="EUR"&gt;5&lt;/price&gt;</code> becomes <code>{"price":{"@currency":"EUR","#text":"5"}}</code>.',
    },
    {
      q: 'Does anything get lost?',
      answerHtml: 'Comments do. So does the exact place of a tag in the middle of a sentence, because the text around it is joined together. If different tags take turns, such as step, note, step, the steps are grouped together, so you can’t tell where the note was.',
    },
    {
      q: 'It refuses my file because of a DOCTYPE.',
      answerHtml: 'A <code>&lt;!DOCTYPE&gt;</code> can define shortcuts that blow a small file up to gigabytes, so files that have one are turned away. Delete everything from <code>&lt;!DOCTYPE</code> to its closing <code>&gt;</code> and try again.',
    },
  ],
  relatedSlugs: ['yaml-to-json', 'json-to-csv', 'xlsx-to-json'],
};
