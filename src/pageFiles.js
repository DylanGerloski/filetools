'use strict';

/**
 * Which files each built page needs before it can do its whole job without a
 * connection: its scripts, everything those load later, and its samples. Read
 * from dist/ itself, so nobody has to keep a list.
 */

const fs = require('fs');
const path = require('path');

const REGISTRY = '/js/dropzone.registry.generated.js';
// import x from './a.js', import('./a.js') and new URL('./a.js', import.meta.url)
const LOADS = /(?:\bfrom\s*|\bimport\s*\(?\s*|new URL\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;

/** @returns {string[]} the scripts a script loads, now or later. */
function loadedBy(outDir, file, client, cache) {
  if (!cache.has(file)) {
    // The libraries are self-contained, and searching megabytes finds nothing.
    const text = file.startsWith('/vendor/') ? '' : fs.readFileSync(path.join(outDir, file), 'utf8');
    cache.set(file, [...text.matchAll(LOADS)].map((m) => path.posix.join(path.posix.dirname(file), m[1])));
  }
  const found = cache.get(file).filter((f) => fs.existsSync(path.join(outDir, f)));
  // The registry can load every tool's script. This page only wants its own.
  return file === REGISTRY ? found.filter((f) => f === `/js/${client}.client.js`) : found;
}

/**
 * @param {string} outDir the finished dist/.
 * @param {string[]} pages site paths such as '/pdf/merge-pdf/'.
 * @returns {Record<string, string[]>} page -> the files it needs, itself first.
 */
function filesByPage(outDir, pages) {
  const cache = new Map();
  return Object.fromEntries(pages.map((page) => {
    const html = fs.readFileSync(path.join(outDir, page, 'index.html'), 'utf8');
    const client = (/data-client="([^"]+)"/.exec(html) || [])[1];
    const files = new Set([...html.matchAll(/<script[^>]+src="(\/js\/[^"]+)"/g)].map((m) => m[1]));
    for (const file of files) loadedBy(outDir, file, client, cache).forEach((f) => files.add(f));
    for (const m of html.matchAll(/data-(?:sample-urls|file)="([^"]+)"/g)) m[1].split(',').forEach((f) => files.add(f));
    return [page, [page, ...files]];
  }));
}

module.exports = { filesByPage, LOADS };
