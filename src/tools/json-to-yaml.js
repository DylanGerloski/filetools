'use strict';

module.exports = {
  slug: 'json-to-yaml',
  category: 'data',
  launchDate: '2026-08-25',
  navLabel: 'JSON to YAML',
  h1: 'Convert JSON to YAML',
  title: 'JSON to YAML Converter Online',
  metaDescription: 'Paste JSON or drop a .json file and get clean YAML back, ready for a config file. Keys stay in the same order. Runs in your browser, nothing uploaded.',
  deck: 'Paste JSON, or drop a .json file, and download it as YAML with the keys in the same order.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'JSON in, config-ready YAML out',
  rank: 6,
  clientEntry: 'jsonToYaml',
  family: 'json',
  folder: 'data-formats',
  // Same plate/verb/ink combo as json-minify-beautify and yaml-to-json
  // (this tool's own reverse direction) - YAML has no family of its own
  // (see yaml-to-json.js's own family field, which falls back to its
  // OUTPUT format's family for the identical reason), so ink stays the
  // default plate color rather than pointing at a family that doesn't
  // exist. This tolerated mark reuse across a handful of json-family
  // tools already exists in this codebase (json-minify-beautify and
  // yaml-to-json render identically today); not introducing a new motif
  // for it here keeps this consistent with that existing precedent.
  mark: { verb: 'convert' },
  maxBytes: 20 * 1024 * 1024,
  pasteFile: { name: 'pasted-input.json', type: 'application/json' },
  mode: 'json-to-yaml',
  fileTypeLabel: 'JSON file',
  accepts: '.json,application/json,text/plain',
  multiple: false,
  pasteInput: {
    label: 'Or paste JSON',
    placeholder: '{\n  "name": "Widget",\n  "tags": ["hardware", "sale"]\n}',
    buttonLabel: 'Convert pasted JSON',
  },
  howSteps: [
    'Paste your JSON, or drop a .json file.',
    'Check the YAML.',
    'Download it as a .yaml file.',
  ],
  faqs: [
    {
      q: 'Why are some values in quotes?',
      answerHtml: 'Because without quotes they would turn into something else. The text <code>"01234"</code> would become a number, and <code>"true"</code> would become a true/false value. The quotes keep them text.',
    },
    {
      q: 'Do I get the same JSON if I convert it back?',
      answerHtml: 'Nearly always. YAML can hold everything JSON can. What may differ is the way a number is written, so 1.50 comes back as 1.5. Very long numbers keep every digit here, but many other programs round them when they read the file.',
    },
    {
      q: 'Does the order of the keys stay the same?',
      answerHtml: 'Yes, with one exception that comes from JavaScript: keys that are whole numbers, like <code>"10"</code>, go first.',
    },
    {
      q: 'Can I use the result for Docker Compose, Kubernetes or GitHub Actions?',
      answerHtml: 'Yes, they all read ordinary YAML. The tool converts the layout only. It doesn’t check that the settings make sense to them.',
    },
  ],
  relatedSlugs: ['yaml-to-json', 'json-minify-beautify', 'flatten-json'],
};
