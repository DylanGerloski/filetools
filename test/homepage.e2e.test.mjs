import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import http from 'node:http';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

/**
 * End-to-end coverage for the homepage explorer window (site-wide
 * navigation/IA redesign, see the folder taxonomy/nav spec section 1.5).
 * Real rendering against the built dist/ output. Requires `npm run build`.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function startServer(root) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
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
  server = await startServer(DIST);
  baseUrl = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch();
});

after(async () => {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
});

test('homepage: the explorer window renders a sidebar row and a section for all six folders', async () => {
  const page = await browser.newPage();
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  const sidebarLabels = await page.$$eval('.window-sidebar-row .window-sidebar-label', (els) => els.map((e) => e.textContent.trim()));
  assert.deepEqual(sidebarLabels, ['PDF', 'CSV & Spreadsheets', 'JSON & Data Formats', 'Text', 'Developer', 'Image']);
  const sectionHeadings = await page.$$eval('.window-section-heading a', (els) => els.map((e) => e.textContent.trim()));
  assert.deepEqual(sectionHeadings, ['PDF', 'CSV & Spreadsheets', 'JSON & Data Formats', 'Text', 'Developer', 'Image']);
  await page.close();
});

test('homepage: the chrome strip and status bar show the real, current tool count', async () => {
  const page = await browser.newPage();
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  const toolCount = await page.$$eval('.tool-row', (els) => els.length);
  const countText = await page.locator('.window-count').textContent();
  const statusText = await page.locator('[data-window-status]').textContent();
  assert.equal(countText.trim(), `${toolCount} tools`);
  assert.ok(statusText.includes(`${toolCount} tools`));
  await page.close();
});

test('homepage: each folder page shows what kind of file every tool is for', async () => {
  const page = await browser.newPage({ viewport: { width: 1024, height: 900 } });
  await page.goto(`${baseUrl}spreadsheets/`, { waitUntil: 'networkidle' });
  const chip = page.locator('.tool-row-kind').first();
  await assertVisible(chip);
  assert.equal((await chip.textContent()).trim(), 'CSV');
  await page.close();
});

test('homepage: the whole first answer fits on the screen at 1440x900', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  const box = await page.locator('.bench').boundingBox();
  assert.ok(box.y + box.height < 900, `the bench ends at ${box.y + box.height}`);
  await page.close();
});

test('homepage: the bench is within reach at 360x800, with no horizontal scroll', async () => {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  const overflowsX = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  assert.equal(overflowsX, false);
  const box = await page.locator('.bench-text').boundingBox();
  assert.ok(box.y + box.height < 600, `the box to paste into ends at ${box.y + box.height}`);
  await page.close();
});

async function assertVisible(locator) {
  assert.equal(await locator.isVisible(), true);
}
