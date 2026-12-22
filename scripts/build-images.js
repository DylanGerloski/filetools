'use strict';

/**
 * Draws every picture the site needs that is not made in the browser: the
 * share image for each page (assets/og/<slug>.png and og-default.png) and the
 * icons. Run it by hand after changing a tool's name, its one-line summary or
 * the mark, then commit what it wrote:
 *
 *   node scripts/build-images.js [slug ...]
 *
 * It is not part of `npm run build`, which must work without a browser.
 */

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { ICON_SVG, MASKABLE_SVG } = require('../src/icon.js');
const { cssFor, FONT_WOFF2_URL } = require('../src/css.js');
const { markFor, folderGlyph } = require('../src/icons.js');
const { familyOf } = require('../src/families.js');
const { TOOLS } = require('../src/tools/index.js');
const { FOLDERS, FOLDER_BY_KEY, toolsInFolder } = require('../src/folders.js');
const { escapeHtml } = require('../src/shell.js');
const { FOLDER_PAGE_CONTENT } = require('../src/pages/folder.js');

const ASSETS = path.join(__dirname, '..', 'assets');
// The page is drawn from a string, with no server to fetch the typeface from.
const FONT = fs.readFileSync(path.join(ASSETS, 'fonts', 'recursive', 'recursive-latin.woff2')).toString('base64');
const CSS = cssFor([]).replaceAll(FONT_WOFF2_URL, `data:font/woff2;base64,${FONT}`);

/** @param {{path:string, title:string, line:string, mark?:string, family?:string}} card */
function cardHtml({ path: where, title, line, mark = '', family = '' }) {
  return `<!doctype html><html data-theme="light"><head><meta charset="utf-8"><style>${CSS}
  html, body { width: 1200px; height: 630px; margin: 0; overflow: hidden; }
  body { position: relative; background-color: var(--color-bg);
    background-image: linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px);
    background-size: 42px 42px; }
  .card { position: absolute; inset: 63px; display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto 1fr auto; gap: 0 40px;
    padding: 46px 54px; background: var(--color-surface); border: 2px solid var(--color-border-strong); border-radius: 18px; }
  .where { grid-column: 1 / -1; font-size: 27px; color: var(--color-muted); font-variation-settings: var(--vf-mono); }
  h1 { font-size: ${title.length > 26 ? 62 : title.length > 18 ? 70 : 80}px; line-height: 1.06; margin: 0 0 18px; text-wrap: balance; }
  .words { display: flex; flex-direction: column; justify-content: center; }
  .line { font-size: 33px; line-height: 1.35; margin: 0; color: var(--color-text); max-width: 21em; }
  .pic { align-self: center; } .pic svg { width: 210px; height: 210px; display: block; }
  .foot { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: baseline; font-size: 31px; }
  .brand-line { font-weight: 800; font-variation-settings: var(--vf-mono); } .brand-line b { color: var(--color-accent); font-weight: 800; }
  .promise { font-variation-settings: var(--vf-note); color: var(--color-pencil); font-weight: 700; }
  </style></head><body><div class="card">
    <div class="where">${escapeHtml(where)}</div>
    <div class="words"><h1>${escapeHtml(title)}</h1><p class="line">${escapeHtml(line)}</p></div>
    <div class="pic mark--${escapeHtml(family)}">${mark}</div>
    <div class="foot"><span class="brand-line">file<b>tools</b></span><span class="promise">Runs in your browser. Nothing is uploaded.</span></div>
  </div></body></html>`;
}

function cards() {
  const tools = TOOLS.map((t) => ({
    slug: t.slug, path: `~/${FOLDER_BY_KEY[t.folder].slug}/${t.slug}`, title: t.h1, line: t.blurb, mark: markFor(t.slug), family: familyOf(t.slug),
  }));
  const folders = FOLDERS.map((f) => ({
    slug: f.slug, path: `~/${f.slug}`, title: FOLDER_PAGE_CONTENT[f.key].h1, line: `${toolsInFolder(f.key).length} of them. ${toolsInFolder(f.key).slice(0, 3).map((t) => t.navLabel).join(', ')}, and more.`, mark: folderGlyph(f.familyKey), family: f.familyKey,
  }));
  return [
    { slug: 'home', path: '~', title: 'What is this file?', line: 'Drop it. See what it really is and what you can do with it.', mark: ICON_SVG },
    { slug: 'pipes', path: '~/pipes', title: 'Pipes', line: 'merge | dedupe | sort | to-xlsx. Chain the steps, keep the link.', mark: ICON_SVG },
    { slug: 'how-this-works', path: '~/how-this-works', title: 'No uploads, and how to check', line: 'Your browser enforces it. Three ways to see for yourself.', mark: ICON_SVG },
    ...folders,
    ...tools,
  ];
}

/** An .ico is a small table followed by the PNGs themselves. */
function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.data)]);
}

async function main() {
  const only = process.argv.slice(2);
  fs.mkdirSync(path.join(ASSETS, 'og'), { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    const icon = async (svg, size) => {
      await page.setViewportSize({ width: size, height: size });
      await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
      return page.screenshot({ omitBackground: true });
    };
    if (!only.length) {
      const save = (name, data) => fs.writeFileSync(path.join(ASSETS, name), data);
      const small = [];
      for (const size of [16, 32, 48]) small.push({ size, data: await icon(ICON_SVG, size) });
      save('favicon.ico', ico(small));
      save('icon-192.png', await icon(ICON_SVG, 192));
      save('icon-512.png', await icon(ICON_SVG, 512));
      save('icon-maskable-512.png', await icon(MASKABLE_SVG, 512));
      // iOS rounds the corners itself, so it gets the full-bleed one.
      save('apple-touch-icon.png', await icon(MASKABLE_SVG.replace('translate(9.6 9.6) scale(0.7)', 'translate(4.8 4.8) scale(0.85)'), 180));
    }
    await page.setViewportSize({ width: 1200, height: 630 });
    for (const card of cards()) {
      if (only.length && !only.includes(card.slug)) continue;
      await page.setContent(cardHtml(card));
      await page.evaluate(() => Promise.all([400, 700, 800].map((w) => document.fonts.load(`${w} 40px Recursive`))));
      const data = await page.screenshot();
      fs.writeFileSync(path.join(ASSETS, 'og', `${card.slug}.png`), data);
      if (card.slug === 'home') fs.writeFileSync(path.join(ASSETS, 'og-default.png'), data);
    }
  } finally {
    await browser.close();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}

module.exports = { cards, cardHtml, ico };
