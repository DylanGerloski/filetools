'use strict';

/**
 * One page per folder (/pdf/, /spreadsheets/, ...): what is in it, and a
 * table for people who know their problem but not the name of the tool.
 */

const { renderPage, escapeHtml, HOME_CRUMB } = require('../shell.js');
const { breadcrumbJsonLd, collectionPageJsonLd } = require('../structuredData.js');
const { url, absoluteUrl } = require('../site.js');
const { TOOLS, toolBySlug } = require('../tools/index.js');
const { FOLDERS, toolsInFolder } = require('../folders.js');
const {
  renderToolRow, renderWindowChrome, renderWindowRuler, renderWindowStatusBar, renderExplorerWindow,
} = require('./explorerWindow.js');

/** `picks` are [what you want to do, tool slug]. */
const FOLDER_PAGE_CONTENT = {
  pdf: {
    title: 'PDF Tools: Merge, Split, Rotate and Convert, No Upload',
    h1: 'PDF tools',
    metaDescription: 'Merge, split and rotate PDFs, turn photos into one, or get tables and pictures out. Free, no watermark, and the file never leaves your computer.',
    intro: 'Put PDFs together, take them apart, or get out what’s locked inside. Your file stays on your computer, which matters more for contracts and bank statements than for anything else.',
    picks: [
      ['Send several documents as one file', 'merge-pdf'],
      ['Send only pages 3 to 5', 'split-pdf'],
      ['Remove a page', 'split-pdf'],
      ['Fix a scan that’s sideways', 'rotate-pdf'],
      ['Turn photos of a receipt into a PDF', 'jpg-png-to-pdf'],
      ['Get a table into Excel', 'pdf-to-csv'],
      ['Get bank transactions into a spreadsheet', 'bank-statement-to-csv'],
      ['Put a page in a slide or a chat', 'pdf-to-jpg-png'],
      ['Save the logo or the photos in it', 'extract-images-from-pdf'],
    ],
  },
  spreadsheets: {
    title: 'CSV and Excel Tools: Merge, Split, Compare, Convert',
    h1: 'CSV and Excel tools',
    metaDescription: 'Merge, split, compare and convert CSV and Excel files without breaking leading zeros or long ids. Free, in your browser, nothing uploaded.',
    intro: 'For the exports that never come out the way you need them. Leading zeros stay, long ids keep every digit, and semicolons are understood.',
    picks: [
      ['Put twelve monthly exports in one file', 'merge-csv'],
      ['See what changed since last week’s export', 'compare-csv'],
      ['Cut a long CSV into files an import form will take', 'split-csv'],
      ['Get every sheet of a workbook as CSV', 'xlsx-to-csv'],
      ['Give somebody a real Excel file', 'csv-to-xlsx'],
      ['Feed a spreadsheet to a script or an API', 'csv-to-json'],
      ['Sort by a column', 'sort-lines'],
      ['Remove duplicate rows', 'remove-duplicate-lines'],
      ['Swap the rows and the columns', 'transpose-csv'],
      ['Load rows into a database', 'csv-to-sql-insert'],
      ['Copy a table off a web page', 'html-table-to-csv'],
    ],
  },
  'data-formats': {
    title: 'JSON, YAML and XML Tools: Format, Compare, Convert',
    h1: 'JSON and data tools',
    metaDescription: 'Format and compare JSON, flatten it, or convert between JSON, CSV, YAML and XML. Free, in your browser, and your data is never sent anywhere.',
    intro: 'For API responses, config files and exports. Real data often has customers or keys in it, so it’s good to know that none of it leaves this page.',
    picks: [
      ['Read JSON that’s all on one line', 'json-minify-beautify'],
      ['Find out where JSON is broken', 'json-minify-beautify'],
      ['See what changed between two responses', 'json-diff'],
      ['Open JSON in Excel', 'json-to-csv'],
      ['Get nested fields into columns', 'flatten-json'],
      ['See what a config file really says', 'yaml-to-json'],
      ['Turn settings into YAML', 'json-to-yaml'],
      ['Get rid of XML', 'xml-to-json'],
    ],
  },
  text: {
    title: 'Text Tools: Compare, Count, Sort and Clean Up',
    h1: 'Text tools',
    metaDescription: 'Compare two texts word by word, count words and characters, sort lines, remove duplicates or change the case. Free, in your browser, nothing sent.',
    intro: 'Paste some text and get it compared, counted, sorted or cleaned. Nothing you paste is sent or kept.',
    picks: [
      ['See what somebody changed in a text', 'text-diff'],
      ['Stay under a character limit', 'word-character-counter'],
      ['Clean up a list of email addresses', 'remove-duplicate-lines'],
      ['Put a list in order', 'sort-lines'],
      ['Turn column names into snake_case', 'text-case-converter'],
      ['Find the word I use too often', 'word-frequency-counter'],
    ],
  },
  developer: {
    title: 'Developer Tools: Timestamps, Base64, JWT, Hashes, Regex',
    h1: 'Developer tools',
    metaDescription: 'Convert Unix timestamps, decode Base64 and JWTs, hash files, test a regex, make UUIDs. Free, and your tokens are never sent anywhere.',
    intro: 'The small things you look up ten times a week. Tokens and queries from work stay in this tab, and every page shows the terminal command too.',
    picks: [
      ['Find out what this file or string is', 'file-type-identifier'],
      ['Read 1735689600 as a date', 'unix-timestamp-converter'],
      ['Read something that ends in ==', 'base64-encode-decode'],
      ['Check a download against its SHA-256', 'hash-generator'],
      ['See when a token expires', 'jwt-decoder'],
      ['Work out why a pattern doesn’t match', 'regex-tester'],
      ['Get ids for test data', 'uuid-generator'],
      ['Read a link full of %20 and %3D', 'url-encode-decode'],
      ['Put a link on a poster', 'qr-code-generator'],
      ['Understand somebody else’s query', 'sql-formatter'],
      ['Show code on a web page', 'html-entity-encode-decode'],
    ],
  },
  image: {
    title: 'Image Tools: Resize, Compress and Convert HEIC',
    h1: 'Image tools',
    metaDescription: 'Make a photo smaller, or turn an iPhone HEIC into a JPG that opens anywhere. Free, in your browser. Your photos are never uploaded.',
    intro: 'For photos that are too big to send or won’t open. They stay on your computer the whole time.',
    picks: [
      ['Get a photo under an upload limit', 'image-resize-compress'],
      ['Open an iPhone photo on Windows', 'heic-to-jpg-png'],
      ['Put several photos in one PDF', 'jpg-png-to-pdf'],
      ['Take the pictures out of a PDF', 'extract-images-from-pdf'],
    ],
  },
};

const linkTo = (tool) => `<a href="${escapeHtml(url(`${tool.category}/${tool.slug}/`))}">${escapeHtml(tool.navLabel)}</a>`;

/**
 * @param {object} folder one FOLDERS entry.
 * @returns {string} that folder's whole page.
 */
function renderFolderPage(folder) {
  const content = FOLDER_PAGE_CONTENT[folder.key];
  const tools = toolsInFolder(folder.key);
  const canonical = absoluteUrl(`${folder.slug}/`);

  const window = renderExplorerWindow({
    chrome: renderWindowChrome(`~ / ${folder.slug}`, tools.length, 'tools'),
    ruler: renderWindowRuler(),
    body: `<div class="tool-list" data-window-rows>
        ${tools.map(renderToolRow).join('\n        ')}
      </div>`,
    statusBar: renderWindowStatusBar(`${tools.length} tools · 0 uploads · works offline`),
  });

  // The hidden h2 names the list for people who move through the page by
  // heading. The window's own tab already shows it to everybody else.
  const mainHtml = `    <h1>${escapeHtml(content.h1)}</h1>
    <p class="deck">${escapeHtml(content.intro)}</p>
    <h2 id="folder-tools-h" class="sr-only">All ${escapeHtml(content.h1)}</h2>
    <div aria-labelledby="folder-tools-h">
    ${window}
    </div>
    <section class="picks" aria-labelledby="picks-h">
      <h2 id="picks-h">Which one do I need?</h2>
      <dl class="picks-list">
        ${content.picks.map(([want, slug]) => `<div><dt>${escapeHtml(want)}</dt><dd>${linkTo(toolBySlug(slug))}</dd></div>`).join('\n        ')}
      </dl>
    </section>
    <p class="caption folder-siblings">Other folders: ${FOLDERS.filter((f) => f.key !== folder.key).map((f) => `<a href="${escapeHtml(url(`${f.slug}/`))}">${escapeHtml(f.label)}</a>`).join(', ')}. To do several steps at once, build a <a href="${escapeHtml(url('pipes/'))}">pipe</a>.</p>
`;

  return renderPage({
    slug: folder.slug,
    title: content.title,
    metaDescription: content.metaDescription,
    breadcrumb: [HOME_CRUMB, { name: folder.slug }],
    mainHtml,
    jsonLd: [
      breadcrumbJsonLd([{ name: 'Home', url: absoluteUrl() }, { name: content.h1, url: canonical }]),
      collectionPageJsonLd({
        name: content.h1,
        description: content.metaDescription,
        url: canonical,
        items: tools.map((t) => ({ name: t.navLabel, url: absoluteUrl(`${t.category}/${t.slug}/`) })),
      }),
    ],
    canonical,
    wide: true,
    sheets: ['window'],
  });
}

/**
 * /data/ is part of many tool addresses but is not a folder of its own. This
 * is for people who cut an address short. Not indexed, and not linked.
 */
function renderDataIndexPage() {
  const list = (items) => `<ul>\n        ${items.map((i) => `<li>${i}</li>`).join('\n        ')}\n    </ul>`;
  const mainHtml = `    <h1>Index of /data</h1>
    <p class="deck">Nothing lives at this address itself. These do:</p>
    <h2>Folders</h2>
    ${list(FOLDERS.map((f) => `<a href="${escapeHtml(url(`${f.slug}/`))}">${escapeHtml(f.label)}</a>`))}
    <h2>Tools under /data/</h2>
    ${list(TOOLS.filter((t) => t.category === 'data').map(linkTo))}
`;

  return renderPage({
    slug: null,
    title: 'Index of /data',
    metaDescription: 'Every folder and tool under /data/ on filetools.',
    mainHtml,
    canonical: absoluteUrl('data/'),
    noindex: true,
  });
}

module.exports = { renderFolderPage, FOLDER_PAGE_CONTENT, renderDataIndexPage };
