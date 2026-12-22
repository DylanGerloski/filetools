// For tools that take text instead of a file: puts whatever another page sent
// into the first box. Loaded after the tool's own script has built its panel.

import { readText } from '../pure/decodeText.mjs';
import { collect } from './handoff.js';

const tool = document.getElementById('tool');
const [file] = await collect();
if (tool && file) {
  const fields = Array.from(tool.querySelectorAll('textarea, input[type="text"]'));
  const text = await readText(file);
  // A side-by-side tool starts with an example in both boxes. Leave the second
  // one empty and waiting, not full of text that has nothing to do with this.
  const values = tool.dataset.mode.endsWith('-diff') ? [text, ''] : [text];
  values.forEach((value, i) => {
    if (!fields[i]) return;
    fields[i].value = value;
    fields[i].dispatchEvent(new Event('input', { bubbles: true }));
  });
  (fields[values.length - 1] || fields[0])?.focus();
}
