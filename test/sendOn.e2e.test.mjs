// "Send the result straight on": every tool that has a sample makes a result,
// and every button under it has to land in the next tool with the work done.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useSite } from './helpers/site.mjs';
import { TOOLS, toolBySlug } from '../src/tools/index.js';
import { nextFor } from '../src/next.js';

const site = useSite();
const at = (tool) => `${tool.category}/${tool.slug}/`;
const hasResult = (page) => page.waitForFunction(() => {
  const r = document.querySelector('.result');
  return !r.hidden && r.querySelector('.btn-primary:not([disabled])');
}, null, { timeout: 30000 });

/** Runs a tool on its sample, or on something pasted, until there is something to save. */
async function finish(page, tool) {
  if (tool.sampleInput) await page.locator('.dz-sample').click();
  else {
    await page.locator('#paste-textarea').fill(PASTE[tool.slug]);
    await page.locator('#paste-convert').click();
  }
  // Some tools start by themselves, some wait for a button.
  await page.waitForFunction(() => document.querySelector('.pipe-on:not([hidden])')
    || [...document.querySelectorAll('.result .btn-primary, .result button')].some((b) => !b.disabled), null, { timeout: 30000 });
  if (!(await page.locator('.pipe-on:visible').count())) await page.locator('.result .btn-primary').first().click();
  await hasResult(page);
}

const CSV = 'name,city\nAda,London\nGrace,New York\nAda,London\n';
const JSON_ROWS = '[{"name":"Ada","city":{"now":"London"}},{"name":"Grace","city":{"now":"New York"}}]';
const PASTE = {
  'base64-encode-decode': 'Hello there', 'csv-to-json': CSV, 'csv-to-sql-insert': CSV, 'remove-duplicate-lines': CSV,
  'flatten-json': JSON_ROWS, 'html-entity-encode-decode': 'Fish & chips', 'json-minify-beautify': JSON_ROWS, 'json-to-csv': JSON_ROWS,
  'html-table-to-csv': '<table><tr><th>a</th><th>b</th></tr><tr><td>1</td><td>2</td></tr></table>', 'json-to-yaml': JSON_ROWS, 'sort-lines': CSV,
  'sql-formatter': 'select a from b where c = 1', 'text-case-converter': 'some words here', 'transpose-csv': CSV, 'url-encode-decode': 'a b&c',
  'word-frequency-counter': 'one two two', 'xml-to-json': '<r><i>1</i><i>2</i></r>', 'yaml-to-json': '- a: 1\n- a: 2\n',
};

const starters = TOOLS.filter((t) => nextFor(t.slug).length);

test('every tool that offers a next step is tried here', () => {
  assert.deepEqual(starters.filter((t) => !t.sampleInput && !PASTE[t.slug]).map((t) => t.slug), []);
  assert.ok(starters.length > 25, String(starters.length));
});

for (const tool of starters) {
  test(`${tool.slug}: every next step takes what it made`, { concurrency: 3 }, async (t) => {
    await Promise.all(nextFor(tool.slug).map((next) => t.test(next.slug, async (t) => {
      const page = await site.open(at(tool));
      t.after(() => page.context().close());
      await finish(page, tool);
      await page.locator('.pipe-on-btn', { hasText: next.step }).click();
      const target = toolBySlug(next.slug);
      await Promise.race([
        page.waitForURL(`**/${at(target)}`),
        page.waitForFunction(() => /takes one at a time/.test(document.querySelector('.pipe-on-note')?.textContent || '')),
      ]);
      if (!page.url().endsWith(at(target))) return; // several files, and it said so in plain words
      await page.waitForFunction(() => {
        const status = document.querySelector('.dz-status');
        const r = document.querySelector('.result');
        const fields = [...document.querySelectorAll('#tool textarea')].some((f) => f.value);
        return (status && /ready|\d/.test(status.textContent)) || (r && !r.hidden) || fields || document.querySelector('.readout-label');
      });
      assert.equal(await page.locator('.alert-warn:visible').count(), 0, await page.locator('.alert-warn').allTextContents().then((x) => x.join()));
      assert.doesNotMatch((await page.locator('.dz-status').allTextContents()).join(), /isn’t a/);
      assert.deepEqual(page.problems, []);
    })));
  });
}

test('sending still works in the two seconds after the copy button was pressed', async () => {
  const page = await site.open('data/sql-formatter/', { permissions: ['clipboard-read', 'clipboard-write'] });
  await finish(page, toolBySlug('sql-formatter'));
  await page.locator('.result').getByRole('button', { name: /^Copy/ }).first().click();
  await page.getByText('Copied').waitFor();
  await page.locator('.pipe-on-btn').first().click();
  await page.waitForURL('**/data/text-diff/', { timeout: 5000 });
});

test('a tab that sends nothing picks nothing up, and a parcel is delivered once', async () => {
  const page = await site.open('data/sort-lines/');
  await finish(page, toolBySlug('sort-lines'));
  await page.locator('.pipe-on-btn', { hasText: 'Turn it into JSON' }).click();
  await page.waitForSelector('.result .json-preview');
  await page.reload();
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.result').isVisible(), false);
});
