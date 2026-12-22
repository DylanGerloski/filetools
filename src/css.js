'use strict';

/**
 * The site's stylesheet: the design tokens (src/tokens.js) plus the plain
 * .css files in src/styles/, minified and inlined into each page's <head>.
 * Inlining keeps the first view to one round trip. A page only carries the
 * sheets it uses.
 */

const fs = require('fs');
const path = require('path');
const { SHARED, LIGHT, DARK, designTokensCss } = require('./tokens.js');
const { url: sitePath } = require('./site.js');

const FONT_WOFF2_PATH = 'fonts/recursive-latin.woff2';
const FONT_WOFF2_URL = sitePath(FONT_WOFF2_PATH);

const STYLES_DIR = path.join(__dirname, 'styles');
const SHEETS = ['base', 'shell', 'window', 'tool', 'bench', 'pipes'];

const ROOT_CSS = `
@font-face {
  font-family: "Recursive";
  font-style: normal;
  font-display: swap;
  font-weight: 400 800;
  src: url('${FONT_WOFF2_URL}') format('woff2');
  unicode-range: U+0020-007E, U+00A0, U+00A3, U+00A9, U+00B7, U+00D7, U+00E9, U+00F6, U+00FC, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026, U+20AC, U+2190-2193, U+2212, U+2713;
}
/* Arial stretched to Recursive's measurements, so nothing moves when the real one arrives. */
@font-face {
  font-family: "Recursive Fallback";
  src: local("Arial"), local("Liberation Sans"), local("Roboto");
  size-adjust: 116.2%;
  ascent-override: 81.7%;
  descent-override: 21.5%;
  line-gap-override: 0%;
}
:root {
  color-scheme: light;
${designTokensCss(SHARED)}
${designTokensCss(LIGHT)}
}
:root[data-theme="dark"] {
  color-scheme: dark;
${designTokensCss(DARK)}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
${designTokensCss(DARK)}
  }
}
`;

/** Comments and layout whitespace out, nothing clever. Strings are left alone. */
function minifyCss(css) {
  return css
    .split(/("[^"]*"|'[^']*')/)
    .map((part, i) => (i % 2 ? part : part.replace(/\s+/g, ' ')))
    .join('')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*([{};,])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    .trim();
}

function readSheet(name) {
  return fs.readFileSync(path.join(STYLES_DIR, `${name}.css`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

const RAW = Object.fromEntries(SHEETS.map((name) => [name, readSheet(name)]));

/**
 * @param {string[]} [extra] sheets beyond the two every page needs.
 * @returns {string} minified CSS, safe to drop into a <style> element.
 */
function cssFor(extra = []) {
  const names = SHEETS.filter((s) => s === 'base' || s === 'shell' || extra.includes(s));
  return minifyCss([ROOT_CSS, ...names.map((n) => RAW[n])].join('\n'));
}

const SITE_CSS = [ROOT_CSS, ...SHEETS.map((n) => RAW[n])].join('\n');

module.exports = { SITE_CSS, SHEETS, cssFor, minifyCss, FONT_WOFF2_URL, FONT_WOFF2_PATH };
