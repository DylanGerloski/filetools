// The promise on every tool page: open it, wait a moment, turn off the
// network, and it still does its whole job. Each tool that has a sample is
// opened once, cut off, reloaded, and made to run.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useSite } from './helpers/site.mjs';
import { TOOLS } from '../src/tools/index.js';

const site = useSite();
const kept = (page) => page.waitForFunction(() => document.documentElement.dataset.kept === 'true', null, { timeout: 30000 });

async function cutOff(where) {
  const page = await site.open(where, { serviceWorkers: 'allow' });
  await kept(page);
  await page.context().setOffline(true);
  await page.reload();
  return page;
}

const withSample = TOOLS.filter((t) => t.sampleInput && !t.customPanelMode);

test('there are samples to try this with', () => assert.ok(withSample.length > 8, String(withSample.length)));

test('every tool with a sample runs it without a connection', { concurrency: 4 }, async (t) => {
  await Promise.all(withSample.map((tool) => t.test(tool.slug, async () => {
    const page = await cutOff(`${tool.category}/${tool.slug}/`);
    await page.locator('.dz-sample').click();
    await page.waitForFunction(() => {
      const r = document.querySelector('.result');
      return !r.hidden && r.querySelector('button, a, table, pre, img, canvas');
    }, null, { timeout: 30000 });
    assert.doesNotMatch(await page.locator('.dz-status').textContent(), /reconnect|connection|went wrong|could not/i);
    assert.deepEqual(page.problems, []);
    assert.deepEqual(page.outside, []);
    await page.context().close();
  })));
});

test('pasting works without a connection, on a page with no sample', async () => {
  const page = await cutOff('data/json-to-yaml/');
  await page.locator('#paste-textarea').fill('{"a":[1,2]}');
  await page.locator('#paste-convert').click();
  await page.waitForFunction(() => document.querySelector('.result').textContent.includes('- 1'));
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test('the front page still identifies a file, and Pipes still runs', async () => {
  const home = await cutOff('');
  await home.getByRole('button', { name: 'IMG_4032' }).click();
  await home.waitForFunction(() => /HEIC/.test(document.querySelector('.readout-label').textContent));
  await home.context().close();
  const pipes = await cutOff('pipes/');
  await pipes.waitForFunction(() => document.querySelector('.pipe-out').textContent.length > 20);
  assert.deepEqual(pipes.problems, []);
  await pipes.context().close();
});

test('a page nobody opened says so, and the saved toolbox opens everything', async () => {
  const page = await cutOff('data/uuid-generator/');
  await page.goto(`${site.base}data/hash-generator/`);
  assert.equal(await page.locator('h1').textContent(), 'You are offline');
  await page.context().setOffline(false);
  await page.goto(`${site.base}how-this-works/`);
  await page.getByRole('button', { name: /Save all of it/ }).click();
  await page.waitForFunction(() => /^Saved/.test(document.querySelector('.kit-status').textContent), null, { timeout: 60000 });
  await page.context().setOffline(true);
  await page.goto(`${site.base}data/xml-to-json/`);
  await page.locator('#paste-textarea').fill('<a><b>1</b></a>');
  await page.locator('#paste-convert').click();
  await page.waitForFunction(() => document.querySelector('.result').textContent.includes('"b"'));
  await page.context().close();
});
