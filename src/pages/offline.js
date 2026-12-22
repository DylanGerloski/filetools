'use strict';

const { renderPage, HOME_CRUMB } = require('../shell.js');
const { url, absoluteUrl } = require('../site.js');

/** Shown by the service worker for a page that was never opened on this device. */
function renderOfflinePage() {
  return renderPage({
    slug: null,
    title: 'You are offline | filetools',
    metaDescription: 'This page has not been saved on your device yet.',
    breadcrumb: [HOME_CRUMB, { name: 'offline' }],
    mainHtml: `    <h1>You are offline</h1>
    <p class="deck">This page has not been opened on this device before, so there is no copy of it here. The tools you have used already still work.</p>
    <p><a href="${url()}">Go to the front page</a>. Next time you have a connection, you can <a href="${url('how-this-works/')}#offline">save the whole toolbox</a> in one go.</p>
`,
    canonical: absoluteUrl('offline/'),
    noindex: true,
  });
}

module.exports = { renderOfflinePage };
