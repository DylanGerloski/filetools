'use strict';

module.exports = {
  slug: 'yaml-to-json',
  category: 'data',
  // See pdf-merge.js's launchDate comment for what reads this and when to
  // set it.
  launchDate: '2026-08-15',
  navLabel: 'YAML to JSON',
  h1: 'Convert YAML to JSON',
  title: 'YAML to JSON Converter: See What Your YAML Really Says',
  metaDescription: 'Paste YAML and get the JSON it really means. It is a quick way to spot an indent that put a key in the wrong place. Runs in your browser, no upload.',
  deck: 'Paste YAML, or drop a .yaml or .yml file, and download it as JSON.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'See what your YAML really says',
  rank: 5,
  clientEntry: 'yamlToJson',
  // Registration fragment -- see pdf-merge.js's comment above its own
  // `family` field for what these mean and how they're assembled.
  family: 'json',
  folder: 'data-formats',
  mark: { verb: 'convert', ink: 'json' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.yaml', type: 'application/yaml' },
  mode: 'yaml-to-json',
  fileTypeLabel: 'YAML file',
  accepts: '.yaml,.yml,application/yaml,text/yaml,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste YAML',
    placeholder: 'name: Coffee\nprice: 4.50\ntags:\n  - hot\n  - drink',
    buttonLabel: 'Convert pasted YAML',
  },
  howSteps: [
    'Paste your YAML, or drop a .yaml or .yml file.',
    'Check the JSON.',
    'Download it as a .json file.',
  ],
  faqs: [
    {
      q: 'Why did my value change?',
      answerHtml: 'YAML guesses types when there are no quotes. <code>version: 1.10</code> is read as the number 1.1, and <code>0123</code> as 123. This is a good way to see what a program really gets from your file. Put quotes around anything that has to stay text.',
    },
    {
      q: 'What if the file has several documents, separated by ---?',
      answerHtml: 'Each one is converted, and you get them together in one list, in order.',
    },
    {
      q: 'Are anchors and aliases supported?',
      answerHtml: 'Yes. <code>&amp;name</code> and <code>*name</code> are filled in, so the JSON has the full value in each place.',
    },
    {
      q: 'Are comments kept?',
      answerHtml: 'No. JSON has no comments, so they are dropped.',
    },
    {
      q: 'What happens to .inf and .nan?',
      answerHtml: 'JSON has no way to write them. They come out as the text <code>"Infinity"</code> and <code>"NaN"</code>, so you can see they were there.',
    },
    {
      q: 'It says my YAML isn’t valid.',
      answerHtml: 'The message gives the line and column. Most often it’s a tab used for indenting, which YAML doesn’t allow, or a missing space after a colon.',
    },
  ],
  relatedSlugs: ['json-to-yaml', 'json-to-csv', 'flatten-json', 'xlsx-to-json'],
};
