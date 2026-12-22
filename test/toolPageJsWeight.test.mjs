import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderToolPage } from '../src/pages/toolPage.js';
import { TOOLS } from '../src/tools/index.js';
import { realPageJsWeightKbLabel } from '../src/jsWeight.js';

test('every tool page says how much code it starts with, once, and the number is the measured one', () => {
  for (const tool of TOOLS) {
    const html = renderToolPage(tool);
    const said = [...html.matchAll(/<span class="code-weight">([^<]+)<\/span>/g)].map((m) => m[1]);
    assert.deepEqual(said, [`All the code it starts with is ${realPageJsWeightKbLabel(tool)}.`], tool.slug);
  }
});
