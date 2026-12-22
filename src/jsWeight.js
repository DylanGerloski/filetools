'use strict';

/**
 * How much JavaScript a tool page loads, measured from the files themselves.
 * Follows every static import from the scripts the page starts with, so the
 * number printed on the page cannot drift from what the browser downloads.
 * Libraries that come along with those scripts are measured on their own.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { renderDropzoneRegistry } = require('./browserClients.js');
const { renderToolIndexModule } = require('./shell.js');

const BROWSER_DIR = path.join(__dirname, 'browser');
const COUNTER = path.join(__dirname, '..', 'assets', 'third-party', 'goatcounter-count.js');
/** Modules that exist only in dist/, written by the build. */
const GENERATED = {
  [path.join(BROWSER_DIR, 'dropzone.registry.generated.js')]: renderDropzoneRegistry,
  [path.join(BROWSER_DIR, 'toolIndex.generated.js')]: renderToolIndexModule,
};

/** Loaded on every page, see renderPage() in src/shell.js. */
const EVERY_PAGE = ['site.client.js', 'filter.client.js'];
/** Workers that start with the page, not on first use. */
const EAGER_WORKER_BY_CLIENT = { regexTester: 'regexTester.worker.js' };

const cache = new Map();
function sourceOf(file) {
  if (!cache.has(file)) {
    const text = GENERATED[file] ? GENERATED[file]() : fs.readFileSync(file, 'utf8');
    cache.set(file, { text, gzip: zlib.gzipSync(text).length });
  }
  return cache.get(file);
}

/** @returns {string[]} the scripts a tool page starts with. */
function entriesFor(tool) {
  const entries = tool.customPanelMode
    ? [`${tool.clientEntry}.client.js`, ...(tool.collectsItself ? [] : ['receive.client.js'])]
    : ['dropzone.client.js', `${tool.clientEntry}.client.js`];
  if (EAGER_WORKER_BY_CLIENT[tool.clientEntry]) entries.push(EAGER_WORKER_BY_CLIENT[tool.clientEntry]);
  if (tool.proFeature) entries.push(`${tool.proFeature.clientEntry}.client.js`);
  return [...EVERY_PAGE, ...entries];
}

/** @returns {Set<string>} every script of this site's own that the page loads by itself. */
function ownFiles(tool) {
  const files = new Set([COUNTER, ...entriesFor(tool).map((f) => path.join(BROWSER_DIR, f))]);
  for (const file of files) {
    for (const m of sourceOf(file).text.matchAll(/^import[^'"]*['"](\.[^'"]+)['"]/gm)) {
      const target = path.join(path.dirname(file), m[1]);
      if (!target.includes('vendor')) files.add(target);
    }
  }
  return files;
}

/** @returns {number} gzipped bytes of those. */
function realPageJsWeightBytes(tool) {
  return [...ownFiles(tool)].reduce((sum, f) => sum + sourceOf(f).gzip, 0);
}

/** @returns {number} gzipped bytes of the libraries they fetch right away. */
function realPageLibraryBytes(tool) {
  const libraries = new Set();
  for (const file of ownFiles(tool)) {
    for (const m of sourceOf(file).text.matchAll(/^(?:import\b[^'"]*|const \w+ = import\()['"]\.\.\/vendor\/([^'"]+)['"]/gm)) {
      libraries.add(path.join(__dirname, '..', 'vendor', m[1]));
    }
  }
  return [...libraries].reduce((sum, f) => sum + sourceOf(f).gzip, 0);
}

/** @returns {string} e.g. "The page’s own code is 19 KB, plus 105 KB of libraries." */
function codeWeightSentence(tool) {
  const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;
  const libraries = realPageLibraryBytes(tool);
  return `The page’s own code is ${kb(realPageJsWeightBytes(tool))}${libraries ? `, plus ${kb(libraries)} of libraries` : ''}.`;
}

module.exports = { realPageJsWeightBytes, realPageLibraryBytes, codeWeightSentence };
