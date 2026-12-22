'use strict';

module.exports = {
  slug: 'json-to-yaml',
  intro: 'Modern YAML is designed so that JSON is already valid YAML. If a program only needs to read the file, you may not need to convert it at all.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`cp settings.json settings.yaml`,
      note: 'Not a joke: YAML parsers read this. If the JSON is indented with tabs, some of them refuse it, PyYAML included.',
    },
    {
      shell: 'python',
      needs: ['pyyaml'],
      code: String.raw`import json, yaml

with open("settings.json", encoding="utf-8") as f:
    data = json.load(f)
with open("settings.yaml", "w", encoding="utf-8") as f:
    yaml.safe_dump(data, f, sort_keys=False, allow_unicode=True)`,
      note: 'For a file people will read and edit.',
    },
  ],
  gotcha: 'Left to itself, PyYAML puts your keys in alphabetical order and turns é into \\xE9. The two options on the last line stop both.',
};
