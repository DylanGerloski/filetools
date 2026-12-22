import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { useSite, DIST } from './helpers/site.mjs';

const site = useSite();
const verdict = (page, re) => page.waitForFunction((s) => new RegExp(s).test(document.querySelector('.readout-label').textContent), re.source);
const sample = (p) => fs.readFileSync(path.join(DIST, 'samples', p));

for (const where of ['', 'data/file-type-identifier/']) {
  test(`${where || 'home'}: every example gives a verdict, and the marked bytes are on the screen`, async () => {
    const page = await site.open(where);
    const tries = page.locator('.bench-try');
    const n = await tries.count();
    assert.ok(n >= 4, String(n));
    const seen = new Set();
    for (let i = 0; i < n; i += 1) {
      const before = await page.locator('.readout').innerHTML();
      await tries.nth(i).click();
      if (i) await page.waitForFunction((old) => document.querySelector('.readout').innerHTML !== old, before);
      assert.equal(await tries.nth(i).getAttribute('aria-pressed'), 'true');
      seen.add(await page.locator('.readout-label').textContent());
      assert.ok(await page.locator('.by.on').count(), `example ${i + 1} marks something`);
    }
    assert.equal(seen.size, n);
    assert.deepEqual(page.problems, []);
    assert.deepEqual(page.outside, []);
  });
}

test('a file named wrongly gets a warning, and its next step opens with the file in it', async () => {
  const page = await site.open('');
  await page.setInputFiles('.bench-file', { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: sample('heic-to-jpg-png/sample-photo.heic') });
  await verdict(page, /HEIC/);
  assert.match(await page.locator('.readout-warn').textContent(), /named \.jpg, but inside it is a HEIC photo/);
  await page.setInputFiles('.bench-file', { name: 'pages.pdf', mimeType: 'application/pdf', buffer: sample('split-pdf/sample.pdf') });
  await verdict(page, /PDF/);
  await page.locator('[data-next="split-pdf"]').click();
  await page.waitForURL('**/pdf/split-pdf/');
  await page.waitForFunction(() => /pages ready/.test(document.querySelector('.dz-status').textContent));
  assert.deepEqual(page.problems, []);
});

test('pasted text is read as it is typed, and goes along to the next tool', async () => {
  const page = await site.open('');
  await page.locator('.bench-text').fill('[{"a":1},{"a":2}]');
  await verdict(page, /^JSON$/);
  await page.locator('[data-next="json-to-csv"]').click();
  await page.waitForSelector('.result .extracted-table');
  assert.deepEqual(await page.locator('.result .extracted-table').locator('th, td').allTextContents(), ['a', '1', '2']);
});

test('a single-value tool receives pasted text too', async () => {
  const page = await site.open('');
  await page.locator('.bench-text').fill('1735689600');
  await verdict(page, /Unix timestamp/);
  await page.locator('[data-next="unix-timestamp-converter"]').click();
  await page.waitForURL('**/data/unix-timestamp-converter/');
  await page.waitForFunction(() => /2025/.test(document.querySelector('#tool').textContent));
});

test('dropping a file anywhere on the page works, and markup in its name stays a name', async () => {
  const page = await site.open('');
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(['a,b\n1,2\n'], '<img src=x onerror=window.bad=1>.csv', { type: 'text/csv' }));
    document.querySelector('footer').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
  });
  await verdict(page, /CSV table/);
  assert.match(await page.locator('.readout-cmd').textContent(), /<img src=x/);
  assert.equal(await page.evaluate(() => window.bad), undefined);
});

test('a 40 MB file is judged from its ends, without reading all of it', async () => {
  const page = await site.open('');
  const ms = await page.evaluate(async () => {
    const big = new File([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]), new Uint8Array(40e6)], 'film.mkv');
    const dt = new DataTransfer();
    dt.items.add(big);
    const input = document.querySelector('.bench-file');
    input.files = dt.files;
    const start = performance.now();
    input.dispatchEvent(new Event('change'));
    while (!/Matroska/.test(document.querySelector('.readout-label').textContent)) await new Promise((r) => setTimeout(r, 5));
    return performance.now() - start;
  });
  assert.ok(ms < 1500, `${ms} ms`);
});
