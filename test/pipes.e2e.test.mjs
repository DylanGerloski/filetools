import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { unzipSync } from 'fflate';
import { useSite, download } from './helpers/site.mjs';
import { RECIPES } from '../src/pure/pipeRecipes.mjs';

const ExcelJS = createRequire(import.meta.url)('exceljs');
const site = useSite();
const line = (page) => page.locator('#pipe-line');
const cells = (page) => page.locator('[data-preview] tbody tr').evaluateAll((rows) => rows.map((r) => Array.from(r.cells, (c) => c.textContent)));
const ready = (page) => page.waitForFunction(() => window.location.hash.startsWith('#r='));
/** Types a line the way a person does, and waits until it has run. */
const type = async (page, text) => { await line(page).fill(text); await line(page).press('Enter'); await page.waitForFunction((t) => window.location.hash === `#r=${encodeURIComponent(t)}`, text); };
const csv = (name, text) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });

test('the page the build made and the page the script makes are the same', async () => {
  const page = await site.open('pipes/');
  const plain = await (await fetch(`${site.base}pipes/`)).text();
  await ready(page);
  const tidy = (html) => html.replace(/\s+/g, ' ');
  const drawn = await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = document.querySelector('[data-preview]').innerHTML; return d.innerHTML; });
  const shipped = await page.evaluate((html) => new DOMParser().parseFromString(html, 'text/html').querySelector('[data-preview]').innerHTML, plain);
  assert.equal(tidy(drawn), tidy(shipped));
  assert.deepEqual(page.problems, []);
});

test('own files: typed line, live preview, and an Excel file that keeps leading zeros', async () => {
  const page = await site.open('pipes/');
  await ready(page);
  await page.setInputFiles('#pipe-files', [csv('a.csv', 'zip,total\n00501,10\n90210,7\n'), csv('b.csv', 'zip,total\n00501,10\n')]);
  await line(page).fill('merge | dedupe | sort --by total | to-xlsx');
  await page.waitForFunction(() => document.querySelectorAll('[data-preview] tbody tr').length === 2);
  assert.deepEqual(await cells(page), [['90210', '7'], ['00501', '10']]);
  const file = await download(page, () => page.click('[data-save]'));
  assert.equal(file.name, 'merged.xlsx');
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(file.bytes);
  assert.deepEqual(book.worksheets[0].getSheetValues().slice(1).map((r) => r.slice(1)), [['zip', 'total'], ['90210', 7], ['00501', 10]]);
  assert.deepEqual(page.problems, []);
  assert.deepEqual(page.outside, []);
});

test('cards and line stay in step: change, add, move and remove', async () => {
  const page = await site.open('pipes/');
  await ready(page);
  await page.selectOption('#s1-by', 'name');
  assert.equal(await line(page).inputValue(), 'merge | dedupe --by name | sort --by city | to-xlsx');
  await page.check('#s2-desc');
  assert.match(await line(page).inputValue(), /sort --by city --desc/);
  assert.equal(await page.evaluate(() => document.activeElement.id), 's2-desc');
  await page.selectOption('[data-add]', 'columns');
  assert.match(await line(page).inputValue(), /\| columns \| to-xlsx$/);
  await page.click('[data-column="city"]');
  await page.click('[data-column="name"]');
  assert.match(await line(page).inputValue(), /\| columns city name \| to-xlsx$/);
  await page.click('[aria-label="Move sort up"]');
  assert.match(await line(page).inputValue(), /^merge \| sort --by city --desc \| dedupe/);
  await page.click('[aria-label="Remove dedupe"]');
  assert.equal(await line(page).inputValue(), 'merge | sort --by city --desc | columns city name | to-xlsx');
  await page.selectOption('[data-add]', 'to-markdown');
  assert.match(await line(page).inputValue(), /columns city name \| to-markdown$/);
  assert.deepEqual(page.problems, []);
});

test('mistakes: a bad line is explained and nothing is lost, a bad column points at its step', async () => {
  const page = await site.open('pipes/');
  await ready(page);
  await line(page).fill('merge | grep x');
  await page.waitForFunction(() => document.querySelector('.pipe-problem').textContent);
  assert.match(await page.textContent('.pipe-problem'), /Did you mean filter/);
  assert.ok((await cells(page)).length);
  await line(page).fill('merge | sort --by town');
  await page.waitForSelector('.step[data-failed]');
  assert.match(await page.textContent('.step[data-failed] .step-error'), /This table has: name, email/);
  assert.equal(await page.isDisabled('[data-save]'), true);
});

test('a file per value comes back as a zip, and a file without merge goes through alone', async () => {
  const page = await site.open(`pipes/#r=${encodeURIComponent('merge | split --by city | to-json')}`);
  await ready(page);
  let zip = unzipSync((await download(page, () => page.click('[data-save]'))).bytes);
  assert.deepEqual(Object.keys(zip).sort(), ['merged-Kyoto.json', 'merged-Oslo.json', 'merged-Prague.json', 'merged-Rome.json']);
  await line(page).fill('columns name');
  await page.waitForFunction(() => document.querySelector('[data-save]').textContent.includes('2 files'));
  zip = unzipSync((await download(page, () => page.click('[data-save]'))).bytes);
  assert.deepEqual(Object.keys(zip).sort(), ['april-piped.csv', 'march-piped.csv']);
});

test('reads xlsx, JSON, JSON Lines, YAML, XML, TSV, semicolons and plain text by what is in them', async () => {
  const book = new ExcelJS.Workbook();
  book.addWorksheet('One').addRows([['id', 'n'], ['x', 1]]);
  const files = {
    'wrong.csv': [Buffer.from(await book.xlsx.writeBuffer()), [['x', '1']]],
    'a.json': [Buffer.from('[{"id":"x","n":1}]'), [['x', '1']]],
    'a.ndjson': [Buffer.from('{"id":"x","n":1}\n{"id":"y","n":2}\n'), [['x', '1'], ['y', '2']]],
    'a.yaml': [Buffer.from('- id: x\n  n: 1\n- id: y\n  n: 2\n'), [['x', '1'], ['y', '2']]],
    'a.tsv': [Buffer.from('id\tn\nx\t1\n'), [['x', '1']]],
    'a.txt': [Buffer.from('id;n\nx;1,5\n'), [['x', '1,5']]],
  };
  const page = await site.open('pipes/');
  await ready(page);
  await type(page, 'head 5 | columns id n');
  for (const [name, [buffer, expected]] of Object.entries(files)) {
    await page.setInputFiles('#pipe-files', [{ name, mimeType: '', buffer }]);
    await page.waitForFunction((n) => document.querySelector('.pipe-prompt').textContent.startsWith(n), name);
    assert.deepEqual(await cells(page), expected, name);
  }
  await type(page, 'pick orders.order | columns @id');
  await page.setInputFiles('#pipe-files', [{ name: 'a.xml', mimeType: '', buffer: Buffer.from('<orders><order id="7"/><order id="8"/></orders>') }]);
  await page.waitForFunction(() => document.querySelector('.pipe-prompt').textContent.startsWith('a.xml'));
  assert.deepEqual(await cells(page), [['7'], ['8']]);
  await page.setInputFiles('#pipe-files', [{ name: 'p.pdf', mimeType: '', buffer: Buffer.from('%PDF-1.7\n%\u0000\u0001 binary') }]);
  await page.waitForFunction(() => document.querySelector('.pipe-problem').textContent.includes('p.pdf'));
  assert.deepEqual(page.problems, []);
});

test('every recipe opens from its link, with nothing going wrong', async () => {
  for (const r of RECIPES) {
    const page = await site.open(`pipes/#r=${encodeURIComponent(r.line)}`);
    await ready(page);
    assert.equal(await line(page).inputValue(), r.line);
    assert.equal(await page.isDisabled('[data-save]'), false, r.title);
    assert.equal(await page.locator('.step-error').count(), 0, r.title);
    assert.deepEqual(page.problems, [], r.title);
    await page.context().close();
  }
});

test('hostile names and cells stay text', async () => {
  const page = await site.open('pipes/');
  await ready(page);
  const bad = '<img src=x onerror=window.hit=1>';
  await page.setInputFiles('#pipe-files', [csv(`${bad.replace(/[<>]/g, "'")}.csv`, `"${bad}",b\n"${bad}",2\n`)]);
  await line(page).fill(`columns "${bad}" | sort --by "${bad}"`);
  await page.waitForFunction(() => document.querySelectorAll('.step').length === 3);
  assert.equal(await page.evaluate(() => window.hit), undefined);
  assert.equal(await page.locator('[data-pipes] img').count(), 0);
});
