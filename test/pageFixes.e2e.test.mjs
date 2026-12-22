// Things that once went wrong on a page, each checked in a real browser.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jsQR from 'jsqr';
import { PDFDocument } from 'pdf-lib';
import { useSite } from './helpers/site.mjs';
import { TOOLS } from '../src/tools/index.js';

const site = useSite();
const where = (slug) => `${TOOLS.find((t) => t.slug === slug).category}/${slug}/`;
const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const status = (page, pattern) => page.waitForFunction(([p]) => new RegExp(p).test(document.querySelector('.dz-status').textContent), [pattern]);
const file = (name, mimeType, content) => ({ name, mimeType, buffer: Buffer.from(content) });

async function pdf(pages) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i += 1) doc.addPage([100 + i, 100]);
  return Buffer.from(await doc.save());
}

test('a PDF with a password is called that, not broken, in every PDF tool', { concurrency: 4 }, async (t) => {
  await Promise.all(['merge-pdf', 'split-pdf', 'rotate-pdf', 'pdf-to-jpg-png', 'extract-images-from-pdf', 'pdf-to-csv', 'bank-statement-to-csv'].map((slug) => t.test(slug, async () => {
    const page = await site.open(where(slug));
    const merging = slug === 'merge-pdf';
    await page.locator('#file-input').setInputFiles((merging ? ['no-editing.pdf', 'locked.pdf'] : ['locked.pdf']).map((f) => path.join(FIXTURES, f)));
    if (merging) await page.getByRole('button', { name: /^Merge/ }).click({ timeout: 8000 });
    await status(page, 'password');
    assert.doesNotMatch(await page.locator('.dz-status').textContent(), /valid PDF/);
    await page.context().close();
  })));
});

test('a PDF that may be read but not changed says so before anybody picks pages', async () => {
  const page = await site.open('pdf/split-pdf/');
  await page.locator('#file-input').setInputFiles(path.join(FIXTURES, 'no-editing.pdf'));
  await status(page, 'turned off editing');
  await page.context().close();
});

test('split-pdf: the box and the grid always say the same', async () => {
  const page = await site.open('pdf/split-pdf/');
  await page.locator('#file-input').setInputFiles({ name: 'six.pdf', mimeType: 'application/pdf', buffer: await pdf(6) });
  await status(page, '6 pages ready');
  const box = page.locator('#page-range-input');
  const picked = () => page.locator('.page-card[data-selected="true"]').count();
  await page.locator('.page-card').nth(1).click();
  await page.locator('.page-card').nth(4).click();
  assert.equal(await box.inputValue(), '1, 3-4, 6');
  await box.fill('2-3');
  await box.blur();
  assert.equal(await picked(), 2);
  await box.fill('');
  await box.blur();
  assert.equal(await picked(), 6, 'an empty box means every page');
  await page.context().close();
});

for (const [when, ready] of [['while the tool is still loading', false], ['once it has loaded', true]]) test(`two files dropped one right after the other leave one result, for the second, ${when}`, async () => {
  const page = await site.open('pdf/split-pdf/');
  if (ready) await page.waitForFunction(() => performance.getEntriesByType('resource').some((r) => r.name.includes('pdf-lib')));
  const [slow, quick] = [await pdf(60), await pdf(2)];
  await page.locator('#file-input').setInputFiles({ name: 'first.pdf', mimeType: 'application/pdf', buffer: slow });
  await page.locator('#file-input').setInputFiles({ name: 'second.pdf', mimeType: 'application/pdf', buffer: quick });
  await status(page, '2 pages ready');
  await page.waitForTimeout(2500); // the first one finishes in the meantime
  assert.equal(await page.getByRole('button', { name: 'Split PDF' }).count(), 1);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Split PDF' }).click()]);
  assert.equal(download.suggestedFilename(), 'second-selected.pdf');
  await page.context().close();
});

test('a photo wider than the limit keeps its shape', async () => {
  const page = await site.open(where('image-resize-compress'));
  const wide = await page.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 10000, height: 2500 });
    c.getContext('2d').fillRect(0, 0, 9, 9);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.locator('#file-input').setInputFiles({ name: 'wide.png', mimeType: 'image/png', buffer: Buffer.from(wide, 'base64') });
  await status(page, 'Ready');
  const size = async () => [await page.locator('#resize-width').inputValue(), await page.locator('#resize-height').inputValue()];
  assert.deepEqual(await size(), ['8000', '2000']);
  await page.locator('#resize-height').fill('4000');
  assert.deepEqual(await size(), ['8000', '2000']);
  await page.locator('#resize-width').fill('400');
  assert.deepEqual(await size(), ['400', '100']);
  // It has a see-through background, which has to come out white in a JPG.
  await page.locator('#output-format').selectOption('jpeg');
  await page.waitForFunction(() => !document.querySelector('.result .btn-primary').disabled);
  assert.deepEqual(await page.evaluate(() => [...document.querySelector('.image-preview-canvas').getContext('2d').getImageData(200, 50, 1, 1).data]), [255, 255, 255, 255]);
  await page.context().close();
});

test('the QR code has the white border scanners need, and the saved one reads back', async () => {
  const page = await site.open(where('qr-code-generator'));
  await page.locator('.result textarea').fill('https://usefiletools.com/pipes/');
  await page.waitForFunction(() => /usefiletools/.test(document.querySelector('.result .caption').textContent));
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PNG' }).click()]);
  const png = fs.readFileSync(await download.path()).toString('base64');
  // Read on a black page: without the border nothing is found.
  const { width, height, data } = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = `data:image/png;base64,${src}`;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width + 200, height: img.height + 200 });
    const ctx = c.getContext('2d');
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 100, 100);
    return { width: c.width, height: c.height, data: [...ctx.getImageData(0, 0, c.width, c.height).data] };
  }, png);
  assert.equal(jsQR(new Uint8ClampedArray(data), width, height)?.data, 'https://usefiletools.com/pipes/');
  await page.locator('.result textarea').fill('x'.repeat(1400));
  await page.locator('.result select').nth(1).selectOption('H');
  await page.waitForFunction(() => /Choose a lower level/.test(document.querySelector('.result .dz-status').textContent));
  await page.context().close();
});

test('html entities: every name the browser knows is decoded, and long text is not refused', async () => {
  const page = await site.open(where('html-entity-encode-decode'));
  const decode = async (text) => {
    await page.locator('#paste-textarea').fill(text);
    await page.locator('#paste-convert').click();
    await page.locator('.result select').first().selectOption('decode');
    return page.locator('.entity-output').textContent();
  };
  assert.equal(await decode('&CounterClockwiseContourIntegral; &semi; &apos; &notit; &nosuchname; &constructor; &#8364;'), '∳ ; \' &notit; &nosuchname; &constructor; €');
  await page.locator('#file-input').setInputFiles(file('long.txt', 'text/plain', '&lt;'.repeat(100000)));
  await status(page, 'Converted');
  assert.match(await page.locator('.result').textContent(), /Showing the first 200,000 characters/);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Download/ }).click()]);
  assert.equal(fs.readFileSync(await download.path(), 'utf8').replace('\ufeff', ''), '&amp;lt;'.repeat(100000));
  await page.context().close();
});

test('csv to excel: the file can be saved twice', async () => {
  const page = await site.open(where('csv-to-xlsx'));
  await page.locator('#file-input').setInputFiles(file('a.csv', 'text/csv', 'a,b\n1,2\n'));
  const save = page.getByRole('button', { name: 'Download converted.xlsx' });
  for (let i = 0; i < 2; i += 1) {
    const [download] = await Promise.all([page.waitForEvent('download'), save.click()]);
    assert.equal(download.suggestedFilename(), 'converted.xlsx');
  }
  await page.context().close();
});

test('a JSON mistake is pointed at, in every tool that reads JSON', { concurrency: 3 }, async (t) => {
  await Promise.all(['json-minify-beautify', 'json-to-csv', 'json-to-yaml', 'flatten-json'].map((slug) => t.test(slug, async () => {
    const page = await site.open(where(slug));
    await page.locator('#paste-textarea').fill('{\n  "a": 1,\n}');
    await page.locator('#paste-convert').click();
    await page.waitForFunction(() => /Line 2, column 9: there’s nothing after this comma/.test(document.querySelector('#tool').textContent));
    await page.context().close();
  })));
});

test('a live tool keeps its space free, so nothing below it jumps', { concurrency: 4 }, async (t) => {
  await Promise.all(TOOLS.filter((tool) => tool.room).map((tool) => t.test(tool.slug, async () => {
    const page = await site.open(where(tool.slug));
    for (const width of [412, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.reload({ waitUntil: 'networkidle' });
      const [kept, drawn] = await page.evaluate(() => {
        const panel = document.getElementById('tool');
        const free = parseFloat(getComputedStyle(panel).minHeight);
        panel.style.minHeight = '0';
        return [free, panel.getBoundingClientRect().height];
      });
      // Text boxes and fonts come out a line or two different on each system.
      assert.ok(Math.abs(kept - drawn) < 70, `${width}px wide: ${kept} kept free, ${drawn} drawn`);
    }
  })));
  assert.deepEqual(TOOLS.filter((tool) => tool.customPanelMode && !tool.room).map((tool) => tool.slug), ['file-type-identifier']); // drawn by the build
});
