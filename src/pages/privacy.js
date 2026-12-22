'use strict';

const { renderPage, HOME_CRUMB } = require('../shell.js');
const { url, absoluteUrl } = require('../site.js');
const adConfig = require('../adConfig.js');
const { CONTACT_EMAIL, SUPPORT_LINKS } = require('../links.js');

const out = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;

const ADS = `<p>This site shows ads served by Google AdSense. Google and its partners may use cookies to choose ads based on your visits to this and other websites. You can turn that off in ${out('https://adssettings.google.com/', 'Google’s Ads Settings')}. Google explains ${out('https://policies.google.com/technologies/partner-sites', 'how it uses information from sites like this one')}.</p>`;
const NO_ADS = '<p>There are none. No ad network’s code runs on this site.</p>';

function renderPrivacyPage() {
  const mainHtml = `    <h1>Privacy</h1>
    <p class="deck">The short version: your files stay on your computer, and nobody here knows who you are.</p>

    <h2>Your files</h2>
    <p>Files you choose, drop or paste are read and processed by your own browser. They are never sent to this site or to anyone else. <a href="${url('how-this-works/')}">How this works</a> explains what enforces that and how to check it.</p>

    <h2>What is kept in your browser</h2>
    <p>Three things, all on your own device, and all gone when you clear this site’s data:</p>
    <ul>
      <li>Whether you picked the day or the night look.</li>
      <li>The site’s own pages and code, so tools you have opened work without a connection.</li>
      <li>A file you send from one tool to the next, for the moment it takes the next page to open. It is deleted as soon as that page picks it up. If that page never opens, the file is deleted the next time you open a tool here, once it is ten minutes old.</li>
    </ul>
    <p>If you unlock the add-on for Compare CSV Files, the fact that it is unlocked is remembered there too.</p>

    <h2>Counting visits</h2>
    <p>${out('https://www.goatcounter.com/', 'GoatCounter')} counts page views. It sets no cookies. It is told the address and title of the page you opened, the page that linked to it and how wide your screen is, and it sees the IP address and browser name that come with any request. ${out('https://www.goatcounter.com/help/privacy', 'Its privacy page')} says what it does with them.</p>

    <h2>Ads</h2>
    ${adConfig.enabled ? ADS : NO_ADS}

    <h2>Hosting</h2>
    <p>The site is served by GitHub Pages. Like any web host, GitHub sees the IP address of whoever asks for a page. ${out('https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement', 'GitHub’s privacy statement')} covers that.</p>

    <h2>Links that support the site</h2>
    <p>${SUPPORT_LINKS.map((l) => out(l.href.replace(/&/g, '&amp;'), l.name)).join(', ').replace(/, (?!.*, )/, ' and ')} are optional. No tool works any differently if you ignore them. Each opens on its own site, which has its own privacy rules.</p>

    <h2>Questions</h2>
    <p>Write to <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>
`;

  return renderPage({
    slug: null,
    title: 'Privacy: What filetools Keeps, Counts and Never Sees',
    metaDescription: 'Your files never leave your computer. What this site keeps in your browser, what the visit counter is told, and who hosts the pages.',
    breadcrumb: [HOME_CRUMB, { name: 'privacy' }],
    mainHtml,
    canonical: absoluteUrl('privacy/'),
  });
}

module.exports = { renderPrivacyPage };
