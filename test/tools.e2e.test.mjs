import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import http from 'node:http';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { collectPageErrors } from './helpers/collectPageErrors.mjs';
import { PDFDocument, rgb } from 'pdf-lib';

/**
 * End-to-end tests: drive the built dist/ output in a real headless
 * browser and verify the three merge/split/rotate tools
 * actually work, not just that the page renders. Requires `npm run build`
 * to have already produced dist/ (this test does not build it itself, so a
 * stale dist/ against fresh src/ would be a false pass -- CI/QA should run
 * `npm run build` immediately before `npm test`).
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const TMP = path.join(ROOT, 'tmp_test');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const BASE_PREFIX = '/filetools/';

function startServer(root, prefix) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (p.startsWith(prefix)) p = p.slice(prefix.length - 1);
      if (p.endsWith('/') || p === '') p += 'index.html';
      const resolved = path.join(root, p);
      fs.readFile(resolved, (err, data) => {
        if (err) { res.writeHead(404); res.end('not found: ' + p); return; }
        const ext = path.extname(resolved).toLowerCase();
        res.writeHead(200, { 'Content-Type': CONTENT_TYPES[ext] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(0, 'localhost', () => resolve(server));
  });
}

let server;
let browser;
let baseUrl;

before(async () => {
  assert.ok(fs.existsSync(DIST), 'dist/ does not exist -- run `npm run build` before `npm test`.');
  fs.mkdirSync(TMP, { recursive: true });

  const a = await PDFDocument.create();
  for (let i = 0; i < 2; i += 1) {
    const p = a.addPage([300, 300]);
    p.drawText(`a page ${i + 1}`, { x: 20, y: 150, size: 20, color: rgb(0, 0, 0) });
  }
  fs.writeFileSync(path.join(TMP, 'a.pdf'), await a.save());

  const b = await PDFDocument.create();
  for (let i = 0; i < 3; i += 1) {
    const p = b.addPage([300, 300]);
    p.drawText(`b page ${i + 1}`, { x: 20, y: 150, size: 20, color: rgb(0, 0, 0) });
  }
  fs.writeFileSync(path.join(TMP, 'b.pdf'), await b.save());

  server = await startServer(DIST, BASE_PREFIX);
  baseUrl = `http://localhost:${server.address().port}${BASE_PREFIX}`;
  browser = await chromium.launch();
});

after(async () => {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
});

test('merge-pdf: combines two files into one, in order, with no console errors', async () => {
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = collectPageErrors(page);

  await page.goto(`${baseUrl}pdf/merge-pdf/`, { waitUntil: 'networkidle' });
  await page.locator('#file-input').setInputFiles([path.join(TMP, 'a.pdf'), path.join(TMP, 'b.pdf')]);
  await page.waitForSelector('.file-list .file-row');
  assert.equal(await page.locator('.file-list .file-row').count(), 2);

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.locator('button:has-text("Merge PDFs")').click(),
  ]);
  const outPath = path.join(TMP, 'merged-out.pdf');
  await download.saveAs(outPath);
  const doc = await PDFDocument.load(fs.readFileSync(outPath));
  assert.equal(doc.getPageCount(), 5, 'merged file should have 2 + 3 = 5 pages');
  assert.deepEqual(errors, []);
  await page.close();
});

test('merge-pdf: clicking "Try sample PDFs" loads the two real bundled fixtures and merges them, with no console errors', async () => {
  // Covers the sample-input affordance (src/pages/toolPage.js's
  // sampleInput field / dropzone.client.js's .dz-sample handler) through
  // the real built site, not a mocked fetch -- clicking the button should
  // reach the exact same file-list/state/processor path a real drop does.
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = collectPageErrors(page);

  await page.goto(`${baseUrl}pdf/merge-pdf/`, { waitUntil: 'networkidle' });
  await page.locator('.dz-sample').click();
  await page.waitForSelector('.file-list .file-row');
  assert.equal(await page.locator('.file-list .file-row').count(), 2, 'both bundled sample PDFs should be picked up');

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.locator('button:has-text("Merge PDFs")').click(),
  ]);
  const outPath = path.join(TMP, 'sample-merged-out.pdf');
  await download.saveAs(outPath);
  const doc = await PDFDocument.load(fs.readFileSync(outPath));
  assert.equal(doc.getPageCount(), 4, 'the two bundled 2-page sample PDFs should merge into 4 real pages');
  assert.deepEqual(errors, []);
  await page.close();
});

test('split-pdf: a typed page range extracts exactly those pages', async () => {
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = collectPageErrors(page);

  await page.goto(`${baseUrl}pdf/split-pdf/`, { waitUntil: 'networkidle' });
  await page.locator('#file-input').setInputFiles(path.join(TMP, 'b.pdf'));
  await page.waitForSelector('.page-grid .page-card');
  assert.equal(await page.locator('.page-grid .page-card').count(), 3);

  await page.fill('#page-range-input', '1-2');
  await page.locator('#page-range-input').dispatchEvent('change');

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.locator('button:has-text("Split PDF")').click(),
  ]);
  const outPath = path.join(TMP, 'split-out.pdf');
  await download.saveAs(outPath);
  const doc = await PDFDocument.load(fs.readFileSync(outPath));
  assert.equal(doc.getPageCount(), 2);
  assert.deepEqual(errors, []);
  await page.close();
});

test('split-pdf: clicking "Try sample PDF" loads the real bundled 4-page fixture and extracts a real range from it', async () => {
  // Covers the sample-input affordance (src/pages/toolPage.js's
  // sampleInput field / dropzone.client.js's .dz-sample handler) through
  // the real built site - the bundled fixture (scripts/generate-sample-
  // assets.js's writePdfSplitSample()) is a real 4-page PDF, so this only
  // passes if the click actually fetched it and ran it through the same
  // real split path a drop takes.
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = collectPageErrors(page);

  await page.goto(`${baseUrl}pdf/split-pdf/`, { waitUntil: 'networkidle' });
  await page.locator('.dz-sample').click();
  await page.waitForSelector('.page-grid .page-card');
  assert.equal(await page.locator('.page-grid .page-card').count(), 4);

  await page.fill('#page-range-input', '1-2');
  await page.locator('#page-range-input').dispatchEvent('change');

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.locator('button:has-text("Split PDF")').click(),
  ]);
  const outPath = path.join(TMP, 'sample-split-out.pdf');
  await download.saveAs(outPath);
  const doc = await PDFDocument.load(fs.readFileSync(outPath));
  assert.equal(doc.getPageCount(), 2);
  assert.deepEqual(errors, []);
  await page.close();
});

test('rotate-pdf: rotating one page writes that rotation into the saved file', async () => {
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = collectPageErrors(page);

  await page.goto(`${baseUrl}pdf/rotate-pdf/`, { waitUntil: 'networkidle' });
  await page.locator('#file-input').setInputFiles(path.join(TMP, 'a.pdf'));
  await page.waitForSelector('.page-grid .page-card');

  await page.locator('.page-grid .page-card').first().locator('button[aria-label$="right"]').click();

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.locator('button:has-text("Save rotated PDF")').click(),
  ]);
  const outPath = path.join(TMP, 'rotate-out.pdf');
  await download.saveAs(outPath);
  const doc = await PDFDocument.load(fs.readFileSync(outPath));
  assert.equal(doc.getPage(0).getRotation().angle, 90);
  assert.deepEqual(errors, []);
  await page.close();
});

test('rotate-pdf: clicking "Try sample PDF" loads the real bundled fixture and rotates a real page in it', async () => {
  // Covers the sample-input affordance (src/pages/toolPage.js's
  // sampleInput field / dropzone.client.js's .dz-sample handler) through
  // the real built site - the bundled fixture (scripts/generate-sample-
  // assets.js's writePdfRotateSample()) is a real 2-page PDF, so this only
  // passes if the click actually fetched it and ran it through the same
  // real rotate path a drop takes.
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = collectPageErrors(page);

  await page.goto(`${baseUrl}pdf/rotate-pdf/`, { waitUntil: 'networkidle' });
  await page.locator('.dz-sample').click();
  await page.waitForSelector('.page-grid .page-card');

  await page.locator('.page-grid .page-card').first().locator('button[aria-label$="right"]').click();

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.locator('button:has-text("Save rotated PDF")').click(),
  ]);
  const outPath = path.join(TMP, 'sample-rotate-out.pdf');
  await download.saveAs(outPath);
  const doc = await PDFDocument.load(fs.readFileSync(outPath));
  assert.equal(doc.getPage(0).getRotation().angle, 90);
  assert.deepEqual(errors, []);
  await page.close();
});

test('cold path: still works offline even when the drop zone was never hovered/focused first', async () => {
  // This is the exact scenario the pre-deploy review found broken: load
  // the page, do NOT hover or focus the drop zone (so the old
  // pointerenter/focusin-only warming never fires), go offline, then
  // choose files. The fix warms the processor unconditionally on idle
  // after load, so this must now succeed instead of showing a raw
  // "Failed to fetch dynamically imported module" error.
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = collectPageErrors(page);

  await page.goto(`${baseUrl}pdf/merge-pdf/`, { waitUntil: 'networkidle' });
  // Give the load-event/idle-callback warm a moment to actually fetch the
  // processor and vendor modules before the connection drops -- this is
  // real-world equivalent to "let it finish loading" from the site's own
  // copy, not "hover the drop zone".
  await page.waitForTimeout(1500);
  await page.context().setOffline(true);

  try {
    await page.locator('#file-input').setInputFiles([path.join(TMP, 'a.pdf'), path.join(TMP, 'b.pdf')]);
    await page.waitForSelector('.file-list .file-row', { timeout: 15000 });
    assert.equal(await page.locator('.file-list .file-row').count(), 2);
    assert.deepEqual(errors, []);
  } finally {
    await page.context().setOffline(false);
    await page.close();
  }
});

test('a dynamic-import failure surfaces a human-readable message, never a raw fetch error', async () => {
  // Simulate the module genuinely never being reachable (not just "went
  // offline after warming"): block the processor module at the network
  // layer for the whole page lifetime, so both the idle-warm attempt and
  // the on-selection await fail. The visitor should see one clear sentence,
  // never the raw "Failed to fetch dynamically imported module" text.
  const page = await browser.newPage({ acceptDownloads: true, serviceWorkers: 'block' });
  await page.route('**/js/pdfPages.client.js*', (route) => route.abort());

  await page.goto(`${baseUrl}pdf/merge-pdf/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500); // let the idle-warm attempt run and fail first

  await page.locator('#file-input').setInputFiles([path.join(TMP, 'a.pdf'), path.join(TMP, 'b.pdf')]);
  await page.waitForFunction(() => {
    const el = document.querySelector('.dz-status');
    return el && el.textContent && el.textContent.trim().length > 0;
  }, { timeout: 15000 });

  const statusText = await page.locator('.dz-status').textContent();
  assert.ok(statusText && statusText.length > 0, 'status line should show a message');
  assert.doesNotMatch(statusText, /Failed to fetch|dynamically imported module|TypeError/i, `status text leaked a raw error: "${statusText}"`);
  assert.match(statusText, /reconnect/i, `status text should be the human-readable backstop sentence, got: "${statusText}"`);

  await page.close();
});

test('merge-pdf: a corrupt/non-PDF file among the selection is reported by name, without crashing the page', async () => {
  // loadPdfLibDoc's "doesn't look like a valid PDF" branch (pdfPages.client.js)
  // had no test coverage at all before this -- only the analogous xlsx/yaml
  // "not really a workbook"/"invalid" error paths were exercised elsewhere.
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = collectPageErrors(page);

  const garbagePath = path.join(TMP, 'garbage.pdf');
  fs.writeFileSync(garbagePath, Buffer.from('this is not a pdf file, just plain text pretending to be one'));

  await page.goto(`${baseUrl}pdf/merge-pdf/`, { waitUntil: 'networkidle' });
  await page.locator('#file-input').setInputFiles([path.join(TMP, 'a.pdf'), garbagePath]);
  await page.waitForSelector('.file-list .file-row');
  assert.equal(await page.locator('.file-list .file-row').count(), 2);

  await page.locator('button:has-text("Merge PDFs")').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.dz-status');
    return el && /doesn.t look like a valid pdf/i.test(el.textContent || '');
  }, { timeout: 15000 });

  const statusText = await page.locator('.dz-status').textContent();
  assert.match(statusText, /"garbage\.pdf" doesn.t look like a valid pdf/i);
  assert.deepEqual(errors, [], 'a corrupt file should produce a friendly status message, never an uncaught page error');
  await page.close();
});

test('split-pdf: a corrupt/non-PDF file is reported by name at selection time, never reaches the page grid', async () => {
  // Same untested error branch as above, but split-pdf's own code path:
  // the pdf.js render-thumbnails step (runSplit), which fails independently
  // of pdf-lib's loadPdfLibDoc used by merge/rotate's own initial catch.
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = collectPageErrors(page);

  const garbagePath = path.join(TMP, 'garbage2.pdf');
  fs.writeFileSync(garbagePath, Buffer.from('also not a real pdf'));

  await page.goto(`${baseUrl}pdf/split-pdf/`, { waitUntil: 'networkidle' });
  await page.locator('#file-input').setInputFiles(garbagePath);

  await page.waitForFunction(() => {
    const el = document.querySelector('.dz-status');
    return el && /doesn.t look like a valid pdf/i.test(el.textContent || '');
  }, { timeout: 15000 });

  const statusText = await page.locator('.dz-status').textContent();
  assert.match(statusText, /"garbage2\.pdf" doesn.t look like a valid pdf/i);
  assert.equal(await page.locator('.page-grid .page-card').count(), 0, 'no page thumbnails should render for an unparseable file');
  assert.deepEqual(errors, []);
  await page.close();
});

test('the word "upload" never appears inside the dropzone control itself (design-standard language rule)', async () => {
  // The rule scopes to control/status/error copy inside
  // the drop zone widget itself -- "choose", "add", "reading", etc. Plain
  // marketing prose elsewhere on the page ("no file uploads", meta
  // descriptions) legitimately uses the word to describe what does NOT
  // happen, so this check is scoped to the <div class="dropzone"> markup,
  // not the whole document.
  for (const slug of ['merge-pdf', 'split-pdf', 'rotate-pdf']) {
    const html = fs.readFileSync(path.join(DIST, 'pdf', slug, 'index.html'), 'utf8');
    const match = html.match(/<div class="dropzone"[\s\S]*?<\/div>/);
    assert.ok(match, `${slug}/index.html should contain a .dropzone block`);
    assert.doesNotMatch(match[0].toLowerCase(), /upload/, `${slug}/index.html's dropzone control should not use the word "upload"`);
  }
});
