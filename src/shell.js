'use strict';

/**
 * The page shell every page is built from. There is no second layout. The
 * header, the footer's tool list and the search index all come from the TOOLS
 * registry (src/tools/index.js), so a new tool never means editing this file.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { SITE_NAME, url, absoluteUrl } = require('./site.js');
const { SITE_CSS, cssFor, FONT_WOFF2_URL } = require('./css.js');
const { adSlot, adsScriptTag } = require('./ads.js');
const adConfig = require('./adConfig.js');
const { LIGHT, DARK } = require('./tokens.js');
const { TOOLS } = require('./tools/index.js');
const { FOLDERS, FOLDER_BY_KEY, toolsInFolder, folderOf } = require('./folders.js');

const COUNTER_ORIGIN = 'https://dg-filetools.goatcounter.com';
const KOFI_URL = 'https://ko-fi.com/flavaa';
const BMC_URL = 'https://buymeacoffee.com/dylanger254';
const REPO_URL = 'https://github.com/DylanGerloski/filetools';
const OG_DIR = path.join(__dirname, '..', 'assets', 'og');

/** A page's own share image when one has been drawn for it, the site's otherwise. */
function ogImageFor(slug) {
  return slug && fs.existsSync(path.join(OG_DIR, `${slug}.png`)) ? absoluteUrl(`og/${slug}.png`) : absoluteUrl('og-default.png');
}

/**
 * Shared social-link mark (a ring, a jagged upward line, a dot at the tip)
 * recreated as inline SVG from the operator's own profile picture. Colors
 * are the artist's fixed brand colors, not derived from this site's own
 * token ramp, so the mark stays recognizable and identical across every
 * property and the social profile itself -- same self-contained-asset
 * exemption from the tokens-only rule as icon.js's ICON_SVG.
 */
const SOCIAL_ICON_SVG = '<svg width="18" height="18" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="47" fill="#0f2233"/><circle cx="50" cy="50" r="35" fill="none" stroke="#6f95a1" stroke-width="3"/><path d="M16 74 L38 58 L50 66 L83 27" fill="none" stroke="#c99a44" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="83" cy="27" r="9" fill="#f2e0a8"/></svg>';

/**
 * Portfolio-wide footer credit line -- identical wording/type role on all
 * three properties, naming the operator and linking to the other two, by
 * design (this is deliberately shared across the whole portfolio).
 */
function renderFooterCredit() {
  return `<p class="footer-credit">Built by Dylan, also making <a href="https://repertoire-builder.com" rel="noopener noreferrer">Repertoire Builder</a> and <a href="https://lol-practice-system.com" rel="noopener noreferrer">Solo Queue Practice</a>. <a class="footer-social" href="https://x.com/builtittheycome" rel="noopener noreferrer">${SOCIAL_ICON_SVG}Follow @builtittheycome</a></p>`;
}

/**
 * The list quick open searches and the bench links to, written once by
 * src/build.js as js/toolIndex.generated.js and fetched only when needed.
 */
function toolIndex() {
  return TOOLS.map((t) => ({
    slug: t.slug,
    navLabel: t.navLabel,
    deck: t.deck,
    folder: FOLDER_BY_KEY[folderOf(t.slug)].label,
    url: url(`${t.category}/${t.slug}/`),
  }));
}

function renderToolIndexModule() {
  return `// Written by src/build.js from src/tools/*.js. Do not edit.\nexport const TOOLS = ${JSON.stringify(toolIndex())};\n`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Applied before first paint so a saved choice never flashes the wrong palette.
const THEME_SCRIPT = "try{var t=localStorage.getItem('theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch(e){}";
const THEME_HASH = `'sha256-${crypto.createHash('sha256').update(THEME_SCRIPT).digest('base64')}'`;

/**
 * The lock on the door. The browser itself refuses any request this list does
 * not name, so "your file stays here" does not rest on anybody's word: a page can
 * reach this site and the visit counter, and nothing else. No third-party
 * script is allowed at all.
 *
 * @param {{connect?:string[], script?:string[]}} [extra] what a single page
 *   needs on top: compare-csv checks a license key with Gumroad, and the HEIC
 *   library writes some of its own code as it runs ('unsafe-eval').
 */
function contentSecurityPolicy({ connect = [], script = [] } = {}) {
  // Ad scripts pull code from many hosts, so this lock and ads cannot coexist.
  if (adConfig.enabled) return "object-src 'none'; base-uri 'none'";
  return [
    "default-src 'none'",
    `script-src ${["'self'", "'wasm-unsafe-eval'", ...script, THEME_HASH].join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${COUNTER_ORIGIN}`,
    "font-src 'self' data: blob:",
    `connect-src 'self' ${[COUNTER_ORIGIN, ...connect].join(' ')}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}

/**
 * @param {{title:string, description:string, canonical:string,
 *   ogType?:'website'|'article', ogSlug?:string, jsonLd?:string[],
 *   noindex?:boolean, feedUrl?:string, sheets?:string[],
 *   csp?:{connect?:string[], script?:string[]}}} opts
 * @returns {string} a full <head>...</head> block.
 */
function documentHead(opts) {
  const {
    title, description, canonical, ogType = 'website', ogSlug, jsonLd = [], noindex, feedUrl, sheets = [], csp,
  } = opts;
  const meta = (name, content) => `\n  <meta name="${name}" content="${escapeHtml(content)}">`;
  const prop = (name, content) => `\n  <meta property="${name}" content="${escapeHtml(content)}">`;

  return `<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(csp)}">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>${meta('description', description)}
  <link rel="canonical" href="${escapeHtml(canonical)}">${meta('robots', noindex ? 'noindex' : 'max-image-preview:large')}${meta('referrer', 'strict-origin-when-cross-origin')}
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="${LIGHT['--color-bg']}">
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="${DARK['--color-bg']}">${
  prop('og:title', title)}${prop('og:description', description)}${prop('og:url', canonical)}${prop('og:type', ogType)}${
  prop('og:site_name', SITE_NAME)}${prop('og:image', ogImageFor(ogSlug))}${prop('og:image:width', '1200')}${prop('og:image:height', '630')}${
  prop('og:image:alt', title)}${meta('twitter:card', 'summary_large_image')}${meta('google-adsense-account', adConfig.client)}
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(SITE_NAME)}: new tools" href="${escapeHtml(feedUrl || absoluteUrl('feed.xml'))}">
  <link rel="preload" as="font" type="font/woff2" href="${escapeHtml(FONT_WOFF2_URL)}" crossorigin>
  <link rel="icon" href="${escapeHtml(url('favicon.ico'))}" sizes="48x48">
  <link rel="icon" type="image/svg+xml" href="${escapeHtml(url('favicon.svg'))}" sizes="any">
  <link rel="apple-touch-icon" href="${escapeHtml(url('apple-touch-icon.png'))}">
  <link rel="manifest" href="${escapeHtml(url('manifest.webmanifest'))}">
  <script>${THEME_SCRIPT}</script>
  <style>${cssFor(sheets)}</style>${jsonLd.length ? `\n  ${jsonLd.join('\n  ')}` : ''}${adsScriptTag() ? `\n  ${adsScriptTag()}` : ''}
  <script data-goatcounter="${COUNTER_ORIGIN}/count" async src="${escapeHtml(url('js/count.js'))}"></script>
</head>`;
}

/**
 * Header: the name, a direct link to every folder, and Pipes. The search and
 * theme buttons are added by script (js/site.client.js and
 * js/filter.client.js), so without JavaScript there is no dead control.
 *
 * @param {string|null} activeSlug the current page's tool or folder slug.
 */
function renderHeader(activeSlug) {
  const links = FOLDERS.map((f) => {
    const [short, more] = f.nav;
    const here = activeSlug === f.slug ? ' aria-current="page"'
      : TOOLS.some((t) => t.slug === activeSlug && t.folder === f.key) ? ' aria-current="true"' : '';
    return `<a href="${escapeHtml(url(`${f.slug}/`))}"${here}><span>${escapeHtml(short)}${more ? `<span class="nav-more">${escapeHtml(more)}</span>` : ''}</span></a>`;
  }).join('');
  const pipes = `<a class="nav-pipes" href="${escapeHtml(url('pipes/'))}"${activeSlug === 'pipes' ? ' aria-current="page"' : ''}><span>Pipes</span></a>`;
  return `<header class="site-header">
    <a class="brand" href="${escapeHtml(url())}">file<span class="brand-tail">tools</span></a>
    <nav class="site-nav" aria-label="Folders">${links}${pipes}</nav>
    <div class="header-actions"></div>
  </header>`;
}

/** The path bar starts at ~, the home directory, read aloud as "Home". */
const HOME_CRUMB = { name: '~', href: url(), ariaLabel: 'Home' };

/**
 * @param {Array<{name:string, href?:string, ariaLabel?:string}>} crumbs
 *   first entry is home (see HOME_CRUMB); the last entry (current page)
 *   should omit href. `ariaLabel`, when present, overrides the linked
 *   segment's accessible name without changing its visible text -- used
 *   for HOME_CRUMB's "~" glyph, which needs a real word for a screen
 *   reader even though its printed form is a path shorthand.
 */
function renderBreadcrumb(crumbs) {
  const items = crumbs
    .map((c, i) => {
      const isLast = i === crumbs.length - 1;
      const ariaLabelAttr = c.ariaLabel ? ` aria-label="${escapeHtml(c.ariaLabel)}"` : '';
      const inner = c.href && !isLast
        ? `<a href="${escapeHtml(c.href)}"${ariaLabelAttr}>${escapeHtml(c.name)}</a>`
        : `<span aria-current="page"${ariaLabelAttr}>${escapeHtml(c.name)}</span>`;
      const sep = i > 0 ? '<span class="sep" aria-hidden="true">/</span>' : '';
      return `${sep}${inner}`;
    })
    .join('');
  return `<nav class="breadcrumb" aria-label="Breadcrumb">${items}</nav>`;
}

const SUBSTACK_PUBLICATION_URL = 'https://builtittheycome.substack.com';

/**
 * Sitewide newsletter signup, rendered inside the shared footer so it
 * appears on every page.
 */
function renderNewsletterSignup() {
  return `<div class="newsletter-signup">
      <h2 class="newsletter-heading">Hear about new tools</h2>
      <p class="newsletter-description">One email when a new tool ships. No spam, unsubscribe anytime. <a href="${escapeHtml(SUBSTACK_PUBLICATION_URL)}" target="_blank" rel="noopener noreferrer">Subscribe on Substack</a>.</p>
    </div>`;
}

function renderFooter() {
  const groups = FOLDERS.map((folder) => {
    const items = toolsInFolder(folder.key)
      .map((t) => `<li><a href="${escapeHtml(url(`${t.category}/${t.slug}/`))}">${escapeHtml(t.navLabel)}</a></li>`)
      .join('');
    return `<div class="footer-group">
        <h3><a href="${escapeHtml(url(`${folder.slug}/`))}">${escapeHtml(folder.label)}</a></h3>
        <ul>${items}</ul>
      </div>`;
  }).join('\n      ');

  return `<footer class="site-footer"><div class="footer-inner">
    <div class="footer-groups">
      ${groups}
    </div>
    <div class="footer-base">
      <div>
        <p>No accounts, no file uploads. Your files are processed on your own device. <a href="${escapeHtml(url('how-this-works/'))}">How this works</a>, and how to check it.</p>
        <p class="footer-legal">
          <a href="${escapeHtml(url('pipes/'))}">Pipes</a>
          <a href="${escapeHtml(url('privacy/'))}">Privacy</a>
          <a href="${escapeHtml(REPO_URL)}" rel="noopener noreferrer">Source on GitHub</a>
          <a href="${escapeHtml(KOFI_URL)}" target="_blank" rel="noopener noreferrer">Ko-fi</a>
          <a href="${escapeHtml(BMC_URL)}" target="_blank" rel="noopener noreferrer">Buy Me a Coffee</a>
        </p>
        <p class="caption">&copy; ${new Date().getFullYear()} ${escapeHtml(SITE_NAME)}</p>
      </div>
      <div>
        ${renderFooterCredit()}
        ${renderNewsletterSignup()}
      </div>
    </div>
    ${adSlot('footer')}
  </div></footer>`;
}

/**
 * @param {{slug?:string, title:string, metaDescription:string,
 *   breadcrumb?:Array<{name:string, href?:string}>, mainHtml:string,
 *   jsonLd?:string[], canonical:string, wide?:boolean, noindex?:boolean,
 *   skipTarget?:string, feedUrl?:string, sheets?:string[], ogSlug?:string,
 *   ogType?:string, csp?:{connect?:string[], script?:string[]}}} opts
 * @returns {string} a complete standalone HTML document.
 */
function renderPage(opts) {
  const {
    slug = null, title, metaDescription, breadcrumb, mainHtml, jsonLd, canonical, wide, noindex, skipTarget = '#main',
    feedUrl, sheets, ogSlug, ogType, csp,
  } = opts;
  const breadcrumbHtml = breadcrumb ? renderBreadcrumb(breadcrumb) : '';
  const skipLabel = skipTarget === '#tool' ? 'Skip to tool' : 'Skip to content';

  return `<!doctype html>
<html lang="en">
${documentHead({ title, description: metaDescription, canonical, jsonLd, noindex, feedUrl, sheets, ogSlug: ogSlug || slug, ogType, csp })}
<body>
  <a class="skip-link" href="${escapeHtml(skipTarget)}">${escapeHtml(skipLabel)}</a>
  ${renderHeader(slug)}
  <main id="main" class="page-shell${wide ? ' page-shell-app' : ''}">
    ${breadcrumbHtml}
${mainHtml}
  </main>
  ${renderFooter()}
  <script type="module" src="${escapeHtml(url('js/site.client.js'))}"></script>
  <script type="module" src="${escapeHtml(url('js/filter.client.js'))}"></script>
</body>
</html>
`;
}

module.exports = {
  SITE_CSS,
  KOFI_URL,
  BMC_URL,
  HOME_CRUMB,
  escapeHtml,
  ogImageFor,
  toolIndex,
  renderToolIndexModule,
  contentSecurityPolicy,
  REPO_URL,
  documentHead,
  renderHeader,
  renderFooter,
  renderNewsletterSignup,
  renderBreadcrumb,
  renderPage,
  adSlot,
};
