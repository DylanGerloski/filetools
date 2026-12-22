import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderToolPage } from '../src/pages/toolPage.js';
import { TOOLS } from '../src/tools/index.js';
import { codeWeightSentence, laterBytes, realPageLibraryBytes } from '../src/jsWeight.js';

test('every tool page says how much code it starts with, once, and the number is the measured one', () => {
  for (const tool of TOOLS) {
    const html = renderToolPage(tool);
    const said = [...html.matchAll(/<span class="code-weight">([^<]+)<\/span>/g)].map((m) => m[1]);
    assert.deepEqual(said, [codeWeightSentence(tool)], tool.slug);
  }
});

test('a page that brings a library along says so, and one that does not, does not', () => {
  const page = (slug) => TOOLS.find((t) => t.slug === slug);
  assert.ok(realPageLibraryBytes(page('split-pdf')) > 100 * 1024);
  assert.match(codeWeightSentence(page('split-pdf')), /^The page’s own code is \d+ KB, plus \d+ KB of libraries\. The first use adds \d+ KB\.$/);
  assert.match(codeWeightSentence(page('csv-to-json')), /^The page’s own code is \d+ KB\.$/);
  assert.match(codeWeightSentence(page('merge-pdf')), /^The page’s own code is \d+ KB, plus \d+ KB of libraries\.$/, 'merging draws no pages');
  assert.match(codeWeightSentence(page('compare-csv')), /^The page’s own code is \d+ KB\.$/, 'the paid add-on is not everybody’s first use');
  assert.ok(laterBytes(page('heic-to-jpg-png')) > 500 * 1024, 'the photo library counts too');
  assert.match(codeWeightSentence(page('heic-to-jpg-png')), /^The page’s own code is \d+ KB\. The first use adds \d+ KB\.$/);
});
