'use strict';

/** The page GitHub Pages shows for an address that does not exist. */

const { renderPage, escapeHtml, HOME_CRUMB } = require('../shell.js');
const { absoluteUrl, url, SITE_NAME } = require('../site.js');
const { TOOLS } = require('../tools/index.js');
const { FOLDERS, toolsInFolder } = require('../folders.js');
const {
  renderFolderSidebarRow, renderWindowChrome, renderWindowStatusBar, renderExplorerWindow,
} = require('./explorerWindow.js');

function render404Page() {
  const folderRows = FOLDERS.map((f) => renderFolderSidebarRow(f, toolsInFolder(f.key).length)).join('\n        ');
  const window = renderExplorerWindow({
    chrome: renderWindowChrome('~ / not found', 0, 'items', false),
    body: `<nav class="window-sidebar window-sidebar-full" aria-label="Folders">${folderRows}</nav>`,
    statusBar: renderWindowStatusBar(`${TOOLS.length} tools in ${FOLDERS.length} folders, none of them at this address`),
  });

  const mainHtml = `<h1>There is no file here</h1>
    <p class="deck">The address may have a typo, or the link that brought you here is old. If you came with a file and don’t know what to do with it, <a href="${escapeHtml(url('data/file-type-identifier/'))}">find out what it is</a>. Otherwise, start with a folder.</p>
    <h2 id="notfound-folders-h" class="sr-only">Folders</h2>
    <div aria-labelledby="notfound-folders-h">
    ${window}
    </div>
`;

  return renderPage({
    slug: null,
    title: `Page not found | ${SITE_NAME}`,
    metaDescription: 'There is no page at this address. Here are the folders with all the tools.',
    breadcrumb: [HOME_CRUMB, { name: 'not found' }],
    mainHtml,
    canonical: absoluteUrl('404.html'),
    noindex: true,
    wide: true,
    sheets: ['window'],
  });
}

module.exports = { render404Page };
