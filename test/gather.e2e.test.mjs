// Merging and comparing need more than one file, and those files are often in
// different folders. So each file added joins the ones already there.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import { useSite, download } from './helpers/site.mjs';

const site = useSite();
const csv = (name, text) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });
const pdf = async (name, width) => {
  const doc = await PDFDocument.create();
  doc.addPage([width, 300]);
  return { name, mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) };
};
const add = (page, ...files) => page.setInputFiles('#file-input', files);
const status = (page, re) => page.waitForFunction((s) => new RegExp(s).test(document.querySelector('.dz-status').textContent), re.source);
const names = (page) => page.locator('.file-name').allTextContents();
const startOver = (page) => page.getByRole('button', { name: 'Start over' });

test('merge-csv: one file waits for the next, and the third joins too', async () => {
  const page = await site.open('data/merge-csv/');
  assert.equal(await startOver(page).count(), 0);
  await add(page, csv('jan.csv', 'a,b\n1,2\n'));
  await status(page, /One file so far\. Add at least one more/);
  assert.equal(await page.locator('label[for="file-input"]').first().textContent(), 'Add another file');
  await add(page, csv('feb.csv', 'a,b\n3,4\n'));
  await status(page, /Merged 2 rows from 2 files/);
  await page.getByLabel(/Source file/).check();
  await add(page, csv('mar.csv', 'a,b\n5,6\n'), csv('jan.csv', 'a,b\n1,2\n'));
  await status(page, /from \d files/);
  await page.waitForFunction(() => document.querySelectorAll('.file-name').length > 2);
  assert.deepEqual((await names(page)).slice(0, 3), ['jan.csv', 'feb.csv', 'mar.csv']);
  assert.ok(await page.getByLabel(/Source file/).isChecked(), 'adding a file keeps the choices already made');
  await startOver(page).click();
  assert.equal(await page.locator('.result').isVisible(), false);
  assert.equal(await startOver(page).count(), 0);
  await add(page, csv('x.csv', 'a,b\n1,2\n'), csv('y.csv', 'a,b\n1,2\n'));
  await status(page, /Merged 2 rows from 2 files/);
  assert.deepEqual(page.problems, []);
});

test('compare-csv: the second file can come later, and a third starts a new comparison', async () => {
  const page = await site.open('data/compare-csv/');
  await add(page, csv('old.csv', 'id,v\n1,a\n2,b\n'));
  await status(page, /Got old\.csv\. Now add the file to compare it with\./);
  assert.equal(await page.locator('.dropzone').getAttribute('data-state'), 'idle');
  await add(page, csv('new.csv', 'id,v\n1,a\n2,c\n'));
  await page.waitForSelector('.table-block');
  await add(page, csv('other.csv', 'id,v\n1,a\n'));
  await status(page, /Got other\.csv/);
  assert.equal(await page.locator('.table-block').count(), 0);
  await add(page, csv('1.csv', 'a\n'), csv('2.csv', 'a\n'), csv('3.csv', 'a\n'));
  await status(page, /compares two CSV files, and you chose 3/);
});

test('merge-pdf: added one by one, put in order with the keyboard, and the order survives adding more', async () => {
  const page = await site.open('pdf/merge-pdf/');
  await add(page, await pdf('a.pdf', 100));
  await status(page, /One PDF so far/);
  assert.ok(await page.getByRole('button', { name: 'Merge PDFs' }).isDisabled());
  await add(page, await pdf('b.pdf', 200));
  await status(page, /2 PDFs ready/);
  await page.getByRole('button', { name: 'Move b.pdf up' }).press('Enter');
  assert.deepEqual(await names(page), ['b.pdf', 'a.pdf']);
  assert.equal(await page.evaluate(() => document.activeElement.closest('.file-row')?.querySelector('.file-name').textContent), 'b.pdf');
  await add(page, await pdf('c.pdf', 300));
  await status(page, /3 PDFs ready/);
  assert.deepEqual(await names(page), ['b.pdf', 'a.pdf', 'c.pdf']);
  await page.getByRole('button', { name: 'Remove a.pdf' }).click();
  await status(page, /2 PDFs ready/);
  const file = await download(page, () => page.getByRole('button', { name: 'Merge PDFs' }).click());
  const merged = await PDFDocument.load(file.bytes);
  assert.deepEqual(merged.getPages().map((p) => p.getWidth()), [200, 300]);
  await page.getByRole('button', { name: 'Remove b.pdf' }).click();
  await page.getByRole('button', { name: 'Remove c.pdf' }).click();
  assert.equal(await page.locator('.result').isVisible(), false);
  assert.deepEqual(page.problems, []);
});

test('your own files never mix with the samples, and a wrong file does not cost you the right ones', async () => {
  const page = await site.open('pdf/merge-pdf/');
  await page.locator('.dz-sample').click();
  await status(page, /2 PDFs ready/);
  await add(page, await pdf('mine.pdf', 100));
  await status(page, /One PDF so far/);
  assert.deepEqual(await names(page), ['mine.pdf']);
  await add(page, csv('oops.csv', 'a\n'));
  await status(page, /isn’t a PDF/);
  await add(page, await pdf('mine2.pdf', 100));
  await status(page, /2 PDFs ready/);
});

test('a file name with markup in it is only ever a name', async () => {
  const page = await site.open('pdf/merge-pdf/');
  await add(page, await pdf('<img src=x onerror=window.bad=1>.pdf', 100));
  await status(page, /One PDF so far/);
  assert.equal(await page.locator('.file-row img').count(), 0);
  assert.equal(await page.evaluate(() => window.bad), undefined);
});

test('a tool that takes each file on its own does not collect them', async () => {
  const page = await site.open('data/csv-to-json/');
  await add(page, csv('a.csv', 'a\n1\n'));
  await page.waitForSelector('.result .json-preview');
  assert.equal(await startOver(page).count(), 0);
  assert.equal(await page.locator('label[for="file-input"]').first().textContent(), 'Choose file');
});
