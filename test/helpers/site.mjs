// The built site on a local server and a browser to open it with, for tests
// that need the real thing. Run `npm run build` first.

import { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.png': 'image/png', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.csv': 'text/csv',
};

/**
 * @returns {{base:string, browser:object, open:Function, stop:Function}} filled in
 *   before the first test. `open(path)` gives a page with `.problems` (console
 *   errors and page errors) and `.outside` (requests to any other host).
 */
export function useSite() {
  const site = {};
  let server;
  before(async () => {
    assert.ok(fs.existsSync(DIST), 'dist/ does not exist. Run `npm run build` first.');
    server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (p.endsWith('/')) p += 'index.html';
      fs.readFile(path.join(DIST, p), (err, data) => {
        res.writeHead(err ? 404 : 200, { 'Content-Type': err ? 'text/plain' : TYPES[path.extname(p)] || 'application/octet-stream' });
        res.end(err ? 'not found' : data);
      });
    });
    await new Promise((resolve) => server.listen(0, 'localhost', resolve));
    site.base = `http://localhost:${server.address().port}/`;
    site.browser = await chromium.launch();
  });
  after(async () => {
    await site.browser?.close();
    server?.closeAllConnections();
    server?.close();
  });
  site.stop = () => { server.closeAllConnections(); return new Promise((resolve) => server.close(resolve)); };
  site.open = async (where, options = {}) => {
    const context = await site.browser.newContext({ serviceWorkers: 'block', acceptDownloads: true, ...options });
    const page = await context.newPage();
    page.problems = [];
    page.outside = [];
    page.on('pageerror', (e) => page.problems.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') page.problems.push(`${m.text()} ${m.location().url}`); });
    page.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(site.base)) page.outside.push(r.url()); });
    await page.goto(site.base + where, { waitUntil: 'load' });
    return page;
  };
  return site;
}

/** Clicks, and gives back what was downloaded: { name, bytes }. */
export async function download(page, click) {
  const [d] = await Promise.all([page.waitForEvent('download'), click()]);
  return { name: d.suggestedFilename(), bytes: fs.readFileSync(await d.path()) };
}
