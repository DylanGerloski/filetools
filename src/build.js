'use strict';

/**
 * Builds the whole site into dist/: every page as finished HTML, the browser
 * scripts, the libraries they use, and the files search engines ask for.
 *
 * Usage: npm run build
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const { copyVendor } = require('../scripts/copy-vendor.js');
const { renderHomePage } = require('./pages/home.js');
const { loadBench, loadSignatureGuide } = require('./pages/bench.js');
const { renderToolIndexModule } = require('./shell.js');
const { FONT_WOFF2_PATH } = require('./css.js');
const { renderHowThisWorksPage } = require('./pages/howThisWorks.js');
const { renderPrivacyPage } = require('./pages/privacy.js');
const { renderToolPage } = require('./pages/toolPage.js');
const { renderFolderPage, renderDataIndexPage } = require('./pages/folder.js');
const { render404Page } = require('./pages/notFound.js');
const { renderPipesPage } = require('./pages/pipes.js');
const { renderOfflinePage } = require('./pages/offline.js');
const { TOOLS } = require('./tools/index.js');
const { FOLDERS } = require('./folders.js');
const { sitemapPathsFor, renderSitemapXml, robotsTxtContent } = require('./sitemap.js');
const { lastModified } = require('./lastmod.js');
const { renderRssXml } = require('./rss.js');
const { INDEXNOW_KEY } = require('./indexnow.js');
const { ICON_SVG } = require('./icon.js');
const { renderLlmsTxt } = require('./llms.js');
const { manifest } = require('./manifest.js');
const { filesByPage, LOADS } = require('./pageFiles.js');
const { url } = require('./site.js');
const { renderDropzoneRegistry } = require('./browserClients.js');

const ROOT = path.join(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'dist');
const ASSETS_DIR = path.join(ROOT, 'assets');
const BROWSER_DIR = path.join(ROOT, 'src', 'browser');
const PURE_DIR = path.join(ROOT, 'src', 'pure');

function rimraf(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

function writeHtml(relDirPath, html) {
  const dir = path.join(OUT_DIR, relDirPath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dest);
    else fs.copyFileSync(src, dest);
  }
}

function adsTxtContent() {
  return `# ads.txt for filetools\n# Declares authorized sellers of this site's ad inventory.\n# See https://iabtechlab.com/ads-txt/ for the spec.\ngoogle.com, pub-9767914878112531, DIRECT, f08c47fec0942fa0\n`;
}

/** Every file under dist/, as site paths with "/index.html" left off. */
function listOutput(dir = OUT_DIR) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listOutput(full);
    const rel = path.relative(OUT_DIR, full).split(path.sep).join('/');
    return [{ path: `/${rel.replace(/(^|\/)index\.html$/, '$1')}`, full }];
  });
}

async function build() {
  rimraf(OUT_DIR);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const write = (rel, text) => fs.writeFileSync(path.join(OUT_DIR, rel), text, 'utf8');
  copyVendor(); // first, because the pages say how big the libraries are

  // 1. Pages. The example on each tool page is computed here, by the tool's
  // own code, which is ES modules and so needs a dynamic import.
  const { exampleFor, ariaLabelFor, noteFor } = await import('./examples/index.mjs');
  const benchHtml = await loadBench();
  const benchPage = { panelHtml: benchHtml, guide: await loadSignatureGuide() };
  writeHtml('', renderHomePage({ benchHtml }));
  writeHtml('how-this-works', renderHowThisWorksPage());
  writeHtml('privacy', renderPrivacyPage());
  writeHtml('offline', renderOfflinePage());
  writeHtml('pipes', await renderPipesPage());
  TOOLS.forEach((tool) => {
    writeHtml(path.join(tool.category, tool.slug), renderToolPage(tool, {
      exampleHtml: exampleFor(tool.slug),
      exampleAriaLabel: ariaLabelFor(tool.slug),
      exampleNote: noteFor(tool.slug),
      ...(tool.clientEntry === 'bench' ? benchPage : {}),
    }));
  });
  FOLDERS.forEach((folder) => writeHtml(folder.slug, renderFolderPage(folder)));
  writeHtml('data', renderDataIndexPage());
  write('404.html', render404Page());

  // 2. Browser scripts, copied as they are written. Nothing is bundled.
  const jsDir = path.join(OUT_DIR, 'js');
  fs.mkdirSync(jsDir, { recursive: true });
  const clientFiles = fs.readdirSync(BROWSER_DIR).filter((f) => f.endsWith('.js') && f !== 'sw.js');
  clientFiles.forEach((f) => fs.copyFileSync(path.join(BROWSER_DIR, f), path.join(jsDir, f)));
  write('js/dropzone.registry.generated.js', renderDropzoneRegistry());
  write('js/toolIndex.generated.js', renderToolIndexModule());
  // GoatCounter's own counting script, unmodified (ISC licence, see its first
  // line), served from here so no page runs code from another site.
  fs.copyFileSync(path.join(ASSETS_DIR, 'third-party', 'goatcounter-count.js'), path.join(jsDir, 'count.js'));

  // 3. The pure modules those scripts import, and whatever those import.
  const pureDir = path.join(OUT_DIR, 'pure');
  fs.mkdirSync(pureDir, { recursive: true });
  const pureModules = new Set();
  for (const file of clientFiles) {
    const src = fs.readFileSync(path.join(BROWSER_DIR, file), 'utf8');
    for (const m of src.matchAll(/\.\.\/pure\/([\w.-]+\.mjs)/g)) pureModules.add(m[1]);
  }
  for (const file of pureModules) {
    const src = fs.readFileSync(path.join(PURE_DIR, file), 'utf8');
    for (const m of src.matchAll(/(?:from|import\()\s*'\.\/([\w.-]+\.mjs)'/g)) pureModules.add(m[1]);
    fs.copyFileSync(path.join(PURE_DIR, file), path.join(pureDir, file));
  }

  // 4. Libraries and the typeface, all served from this site.
  copyDir(path.join(ROOT, 'vendor'), path.join(OUT_DIR, 'vendor'));
  const fontDir = path.dirname(FONT_WOFF2_PATH);
  copyDir(path.join(ASSETS_DIR, 'fonts', 'recursive'), path.join(OUT_DIR, fontDir));

  // 5. Icons, share images and the sample files. The PNGs are drawn by
  // scripts/build-images.js and kept in assets/.
  // google679d03facc8b0931.html proves to Search Console who owns the site.
  // It has to stay at this address for good.
  write('favicon.svg', ICON_SVG);
  for (const file of ['favicon.ico', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'og-default.png', 'apple-touch-icon.png', 'google679d03facc8b0931.html']) {
    fs.copyFileSync(path.join(ASSETS_DIR, file), path.join(OUT_DIR, file));
  }
  copyDir(path.join(ASSETS_DIR, 'og'), path.join(OUT_DIR, 'og'));
  copyDir(path.join(ASSETS_DIR, 'samples'), path.join(OUT_DIR, 'samples'));

  // 6. For search engines, feed readers and ad buyers.
  write('sitemap.xml', renderSitemapXml(sitemapPathsFor(TOOLS), lastModified()));
  write('robots.txt', robotsTxtContent());
  write('ads.txt', adsTxtContent());
  write('feed.xml', renderRssXml(TOOLS));
  write('llms.txt', renderLlmsTxt());
  write(`${INDEXNOW_KEY}.txt`, `${INDEXNOW_KEY}\n`);

  // 7. Installing and working offline.
  write('manifest.webmanifest', JSON.stringify(manifest(), null, 2));
  const files = listOutput();
  const hash = crypto.createHash('sha256');
  files.forEach((f) => hash.update(f.path).update(fs.readFileSync(f.full)));
  const buildId = hash.digest('hex').slice(0, 12);
  const kit = files.filter((f) => /\/$|^\/samples\/|\.(m?js|webmanifest|svg|ico|woff2)$/.test(f.path) && f.path !== '/data/');
  const kitPaths = kit.map((f) => f.path);
  const needs = filesByPage(OUT_DIR, kitPaths.filter((p) => p.endsWith('/')));
  write('offline-kit.json', JSON.stringify({
    cache: `filetools-${buildId}`,
    bytes: kit.reduce((sum, f) => sum + fs.statSync(f.full).size, 0),
    files: kitPaths,
    // Page -> positions in `files`, to keep the list short.
    pages: Object.fromEntries(Object.entries(needs).map(([page, list]) => [page, list.map((f) => kitPaths.indexOf(f))])),
  }));
  stampScripts(buildId);
  write('sw.js', fs.readFileSync(path.join(BROWSER_DIR, 'sw.js'), 'utf8')
    .replace('__BUILD_ID__', buildId)
    .replace('__START_WITH__', JSON.stringify(['/', '/offline/', url(FONT_WOFF2_PATH), '/favicon.svg', '/js/site.client.js', '/js/filter.client.js', '/js/toolIndex.generated.js'])));

  console.log(`Built ${files.filter((f) => f.path.endsWith('/')).length} pages plus 404.html into dist/.`);
}

/**
 * Browsers keep a script for ten minutes. After a deploy that could pair an old
 * one with a new page, so every page and script asks for the scripts of its own
 * build: /js/x.js?v=3f2a.... The server ignores the ending.
 */
function stampScripts(buildId) {
  for (const { full, path: name } of listOutput()) {
    if (name.startsWith('/vendor/') || !/\/$|\.(html|m?js)$/.test(name)) continue;
    const text = fs.readFileSync(full, 'utf8');
    const stamped = /\.m?js$/.test(name)
      ? text.replace(LOADS, (all, file) => (/\.m?js$/.test(file) ? all.replace(file, `${file}?v=${buildId}`) : all))
      : text.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)="\/(?:js|pure|vendor)\/[^"?]+\.m?js)"/g, `$1?v=${buildId}"`);
    if (stamped !== text) fs.writeFileSync(full, stamped);
  }
}

if (require.main === module) {
  build().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
}

module.exports = { build };
