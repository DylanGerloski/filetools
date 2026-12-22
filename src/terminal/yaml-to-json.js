'use strict';

module.exports = {
  slug: 'yaml-to-json',
  intro: 'PyYAML reads it and Python writes the JSON. The part to watch is what YAML decides your values are.',
  commands: [
    {
      shell: 'python',
      needs: ['pyyaml'],
      code: String.raw`import json, yaml

with open("config.yaml", encoding="utf-8") as f:
    data = yaml.safe_load(f)
with open("config.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2, default=str)`,
      note: 'The default=str is for dates, which JSON has no type for. If the file holds several documents separated by ---, use list(yaml.safe_load_all(f)).',
    },
    {
      shell: 'python',
      needs: ['pyyaml'],
      code: String.raw`import json, yaml

with open("config.yaml", encoding="utf-8") as f:
    data = yaml.load(f, Loader=yaml.BaseLoader)
with open("config.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)`,
      note: 'Keeps every value as the text you typed, with no guessing at all.',
    },
  ],
  gotcha: 'PyYAML follows the older YAML rules. The country code NO becomes false, version 1.10 becomes the number 1.1, and 0123 becomes 83. Put quotes around values like that in the YAML, or use the second script.',
};
