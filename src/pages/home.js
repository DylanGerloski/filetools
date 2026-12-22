'use strict';

const { renderPage, escapeHtml } = require('../shell.js');
const { websiteJsonLd, toolListJsonLd } = require('../structuredData.js');
const { TOOLS } = require('../tools/index.js');
const { url, absoluteUrl } = require('../site.js');
const { FOLDERS, toolsInFolder } = require('../folders.js');
const {
  renderToolRow, renderFolderSidebarRow, renderWindowChrome,
  renderWindowStatusBar, renderExplorerWindow,
} = require('./explorerWindow.js');

/** One folder: its heading (stable id, so #folder-pdf links keep working) and its tools. */
function renderFolderSection(folder) {
  const tools = toolsInFolder(folder.key);
  return `<section class="window-section" aria-labelledby="folder-${escapeHtml(folder.key)}-h">
        <h3 id="folder-${escapeHtml(folder.key)}-h" class="window-section-heading">
          <a href="${escapeHtml(url(`${folder.slug}/`))}">${escapeHtml(folder.label)}</a>
          <span class="window-section-count">${tools.length}</span>
        </h3>
        <div class="tool-list" data-window-rows>
          ${tools.map(renderToolRow).join('\n          ')}
        </div>
      </section>`;
}

/** Every tool on the site, in the file-explorer window. */
function renderExplorerHome() {
  return renderExplorerWindow({
    chrome: renderWindowChrome('~', TOOLS.length, 'tools'),
    sidebar: FOLDERS.map((f) => renderFolderSidebarRow(f, toolsInFolder(f.key).length)).join('\n        '),
    body: FOLDERS.map(renderFolderSection).join('\n      '),
    statusBar: renderWindowStatusBar(`${TOOLS.length} tools · 0 uploads · works offline`),
  });
}

/** @param {{benchHtml?: string}} [parts] the bench, made by loadBench() in src/pages/bench.js. */
function renderHomePage({ benchHtml = '' } = {}) {
  const mainHtml = `    <div class="hero">
      <h1>File tools for whatever just landed on your desk</h1>
      <p class="deck">Drop in a file that won’t open or a string you don’t recognize. This page reads the first few bytes, tells you what it really is, and hands you the right tool. It all happens on your computer.</p>
    </div>
    ${benchHtml}
    <p class="lock-line" data-lock-line>Nothing you drop here is sent anywhere. <a href="${escapeHtml(url('how-this-works/'))}">See how that is enforced</a>.</p>

    <h2 id="all-tools">All ${TOOLS.length} tools</h2>
    <div id="explorer-window" tabindex="-1">
    ${renderExplorerHome()}
    </div>

    <section class="pipe-tease" aria-labelledby="pipe-tease-h">
      <div>
        <h2 id="pipe-tease-h">Three jobs, one line</h2>
        <p>Merge the exports, drop the duplicates, sort by city, hand back an Excel file. In a terminal that is one line. Here it is one line too, and you can see the data at every step.</p>
        <p><a href="${escapeHtml(url('pipes/'))}">Build a pipe</a></p>
      </div>
      <a class="pipe-line" href="${escapeHtml(url('pipes/'))}#r=${encodeURIComponent('merge | dedupe | sort --by city | to-xlsx')}">merge <b>|</b> dedupe <b>|</b> sort --by city <b>|</b> to-xlsx<span class="cursor" aria-hidden="true"></span></a>
    </section>

    <section class="maker" aria-labelledby="maker-h">
      <h2 id="maker-h">Who makes this</h2>
      <p>I’m Dylan. The work I did kept needing small tools like these, so I built the set I wanted to have open in a tab. If something here is wrong or missing, <a href="https://x.com/builtittheycome" rel="noopener noreferrer">tell me</a>, or look at <a href="https://github.com/DylanGerloski/filetools" rel="noopener noreferrer">the source</a>.</p>
    </section>

    <script type="module" src="${escapeHtml(url('js/bench.client.js'))}"></script>
`;

  return renderPage({
    slug: null,
    title: 'File Tools: Convert, Merge and Fix Files Without Uploading',
    metaDescription: `${TOOLS.length} free file tools for PDF, CSV, Excel, JSON, text and images. Drop in any file to find out what it is, then fix it. Nothing is uploaded, no account.`,
    mainHtml,
    jsonLd: [websiteJsonLd(), toolListJsonLd(TOOLS)],
    canonical: absoluteUrl(),
    ogSlug: 'home',
    wide: true,
    sheets: ['window', 'bench', 'tool'],
  });
}

module.exports = { renderHomePage, renderExplorerHome, renderFolderSection };
