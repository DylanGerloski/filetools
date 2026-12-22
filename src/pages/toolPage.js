'use strict';

const { renderPage, adSlot, escapeHtml, HOME_CRUMB, ogImageFor } = require('../shell.js');
const { breadcrumbJsonLd, softwareApplicationJsonLd, faqPageJsonLd } = require('../structuredData.js');
const { toolBySlug } = require('../tools/index.js');
const { url, absoluteUrl } = require('../site.js');
const { markFor } = require('../icons.js');
const { familyOf } = require('../families.js');
const { folderOf, FOLDER_BY_KEY } = require('../folders.js');
const { assembleBrowserClients } = require('../browserClients.js');
const { codeWeightSentence } = require('../jsWeight.js');
const { terminalFor } = require('../terminal/index.js');
const { nextFor } = require('../next.js');
const { guideFor } = require('../guides.js');

const { MAX_BYTES_BY_CLIENT } = assembleBrowserClients();
const DEFAULT_MAX_BYTES = 20 * 1024 * 1024;
const SHELL_NAMES = { bash: 'Mac or Linux', powershell: 'Windows PowerShell', python: 'Python' };
// What a command needs that is not already on the machine, said as a person would.
const NEED_NAMES = { python3: 'Python 3', git: 'git', poppler: 'Poppler' };

function formatMb(bytes) {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

function renderPaste(tool) {
  if (tool.customPanelMode || !tool.pasteInput) return '';
  const { label, placeholder, buttonLabel, live } = tool.pasteInput;
  return `<div class="or-divider" role="separator" aria-label="or"><span>or</span></div>
      <div class="paste-input"${live ? ' data-live="true"' : ''}>
        <label for="paste-textarea">${escapeHtml(label)}</label>
        <textarea id="paste-textarea" class="paste-textarea" placeholder="${escapeHtml(placeholder)}" rows="6" spellcheck="false"></textarea>
        <button type="button" id="paste-convert" class="btn-secondary paste-convert-btn">${escapeHtml(buttonLabel)}</button>
        <p class="paste-status" role="status" aria-live="polite"></p>
      </div>`;
}

function renderDropzone(tool, fileTypeLabel) {
  if (tool.customPanelMode) return '';
  const one = fileTypeLabel ? `Drop your ${fileTypeLabel} here` : 'Drop a file here';
  const many = fileTypeLabel ? `Drop your ${fileTypeLabel} files here` : 'Drop your files here';
  // Fixture files under dist/samples/<slug>/, handed to the tool by
  // dropzone.client.js exactly as if they had been dropped.
  const files = tool.sampleInput ? tool.sampleInput.files : [];
  const sample = files.length
    ? `<button type="button" class="dz-sample" data-sample-urls="${escapeHtml(files.map((f) => url(`samples/${tool.slug}/${f.filename}`)).join(','))}" data-sample-names="${escapeHtml(files.map((f) => f.filename).join(','))}" data-sample-types="${escapeHtml(files.map((f) => f.mimeType).join(','))}">Try ${escapeHtml(tool.sampleInput.label)}</button>`
    : '';
  return `<div class="dropzone" data-state="idle">
        <div class="dz-icon-wrap mark--${escapeHtml(familyOf(tool.slug))}">
          ${markFor(tool.slug, 'dz-icon')}
          <svg class="dz-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 12.5 9.5 18 20 6"/></svg>
        </div>
        <p class="dz-title">${escapeHtml(tool.multiple ? many : one)}</p>
        <label class="btn-primary" for="file-input">${tool.multiple ? 'Choose files' : 'Choose file'}</label>
        <input id="file-input" type="file" class="sr-only" accept="${escapeHtml(tool.accepts)}"${tool.multiple ? ' multiple' : ''}>
        <p class="dz-caption">Up to ${formatMb(MAX_BYTES_BY_CLIENT[tool.clientEntry] || DEFAULT_MAX_BYTES)} per file. Stays on this device.</p>
        ${sample}
        <div class="progress-track" aria-hidden="true"><div class="progress-fill"></div></div>
        <button type="button" class="btn-secondary dz-cancel">Cancel</button>
      </div>`;
}

function renderHow(tool, { exampleHtml, exampleAriaLabel, exampleNote }) {
  const steps = `<ol class="how-steps">
        ${tool.howSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('\n        ')}
      </ol>`;
  // The example is made by the tool's own code at build time, never drawn.
  const example = exampleHtml
    ? `<figure class="output-example mark--${escapeHtml(familyOf(tool.slug))}"${exampleAriaLabel ? ` aria-label="${escapeHtml(exampleAriaLabel)}"` : ''}>
        <figcaption>What comes out</figcaption>
        <div class="output-example-body">${exampleHtml}</div>
        <p class="output-example-note">${escapeHtml(exampleNote)}</p>
      </figure>`
    : '';
  return `<section class="how" aria-labelledby="how-h">
        <h2 id="how-h">How it works</h2>
        ${steps}
        ${example}
      </section>`;
}

/** Longer explanations, only on tools that have something worth explaining. */
function renderGuide(tool, guide = guideFor(tool.slug)) {
  return guide.map((g, i) => `<section class="guide" aria-labelledby="guide-${i}">
        <h2 id="guide-${i}">${escapeHtml(g.h)}</h2>
        ${g.html}
      </section>`).join('\n      ');
}

function renderTerminal(tool) {
  const entry = terminalFor(tool.slug);
  if (!entry) return '';
  const items = entry.commands.map((c) => {
    const needs = c.needs.length ? `needs ${c.needs.map((n) => NEED_NAMES[n] || n).join(' and ')}` : '';
    return `<div class="terminal-item">
          <h3>${SHELL_NAMES[c.shell]}${needs ? ` <span class="terminal-needs">${escapeHtml(needs)}</span>` : ''}</h3>
          <pre tabindex="0" data-copy><code>${escapeHtml(c.code)}</code></pre>${c.note ? `
          <p>${escapeHtml(c.note)}</p>` : ''}
        </div>`;
  }).join('\n        ');
  return `<section class="terminal-section" aria-labelledby="terminal-h">
        <h2 id="terminal-h">The same job in a terminal</h2>
        <p>${escapeHtml(entry.intro)}</p>
        ${items}${entry.gotcha ? `
        <p class="gotcha"><strong>Where this goes wrong.</strong> ${escapeHtml(entry.gotcha)}</p>` : ''}
      </section>`;
}

function renderFaq(faqs) {
  // Native <details>, so every answer is in the page whether or not it is open.
  const items = faqs.map((f, i) => `<details class="faq-item"${i < 2 ? ' open' : ''}>
        <summary><h3>${escapeHtml(f.q)}</h3></summary>
        <p>${f.answerHtml}</p>
      </details>`).join('\n      ');
  return `<section class="faq" aria-labelledby="faq-h">
        <h2 id="faq-h">Questions people ask</h2>
        ${items}
      </section>`;
}

function renderRail(tool) {
  const next = nextFor(tool.slug);
  // One link per tool: what usually comes next first, then its neighbours.
  const seen = new Set([tool.slug]);
  const links = [...next.map((n) => n.slug), ...tool.relatedSlugs]
    .filter((slug) => !seen.has(slug) && seen.add(slug))
    .map(toolBySlug)
    .filter(Boolean)
    .map((t) => `<li><a class="related-link" href="${escapeHtml(url(`${t.category}/${t.slug}/`))}">${markFor(t.slug)}<span>${escapeHtml(t.navLabel)}</span></a></li>`)
    .join('\n          ');
  return `<aside class="tool-rail">
        <section class="related" aria-labelledby="related-h">
          <h2 id="related-h">Often used with this</h2>
          <ul class="rail-list">
          ${links}
          </ul>
        </section>
        <p class="rail-pipe">Doing the same steps every week? Chain them into <a href="${escapeHtml(url('pipes/'))}">one pipe</a> and keep the link.</p>
      </aside>`;
}

/** The paid add-on on compare-csv, driven by its own script. */
function renderProFeature(tool) {
  const pro = tool.proFeature;
  if (!pro) return '';
  return `<section class="pro-feature" aria-labelledby="pro-h"${pro.gumroadBuyUrl ? ` data-gumroad-buy-url="${escapeHtml(pro.gumroadBuyUrl)}"` : ''}${pro.gumroadProductPermalink ? ` data-gumroad-product="${escapeHtml(pro.gumroadProductPermalink)}"` : ''}>
        <h2 id="pro-h">${escapeHtml(tool.h1)} Pro</h2>
        <div class="pro-feature-body"></div>
      </section>
      <script type="module" src="${escapeHtml(url(`js/${pro.clientEntry}.client.js`))}"></script>`;
}

/**
 * @param {object} tool one entry from src/tools/index.js.
 * @param {{exampleHtml?:string, exampleAriaLabel?:string, exampleNote?:string, panelHtml?:string, guide?:{h:string, html:string}[]}} [example]
 *   the example panel from src/examples/, resolved by src/build.js. `panelHtml`
 *   and `guide` replace the tool's panel and reference part where those need
 *   an ES module to be made.
 * @returns {string} the tool's whole page. Every tool uses this one template.
 *   A tool with `customPanelMode` has no drop zone: its own script builds the
 *   whole panel, and js/receive.client.js fills it with whatever another page
 *   sent here.
 */
function renderToolPage(tool, example = {}) {
  const { exampleHtml = '', exampleAriaLabel = '', exampleNote = '', panelHtml = '', guide } = example;
  const canonical = absoluteUrl(`${tool.category}/${tool.slug}/`);
  // An empty label means "any file", which reads "Drop a file here".
  const fileTypeLabel = tool.fileTypeLabel === undefined ? 'PDF' : tool.fileTypeLabel;
  const { faqs } = tool;
  const next = nextFor(tool.slug);
  const scripts = tool.customPanelMode ? [`${tool.clientEntry}.client.js`, ...(tool.collectsItself ? [] : ['receive.client.js'])] : ['dropzone.client.js'];
  const folder = FOLDER_BY_KEY[folderOf(tool.slug)];

  // room: how tall a live tool's panel ends up, on a phone and wider, so the
  // page can keep that space free until the script has drawn it.
  const panel = panelHtml || `<section id="tool"${tool.customPanelMode ? ' class="tool-live"' : ''}${tool.room ? ` style="--room-phone:${tool.room[0]}px;--room:${tool.room[1]}px"` : ''} aria-labelledby="tool-h" data-mode="${escapeHtml(tool.mode)}" data-client="${escapeHtml(tool.clientEntry)}" data-accept="${escapeHtml(tool.accepts)}" data-file-type-label="${escapeHtml(fileTypeLabel)}"${tool.multiple ? ' data-multiple="true"' : ''}${tool.gathers ? ` data-gathers="${tool.gathers}"` : ''}${next.length ? ` data-next="${escapeHtml(JSON.stringify(next))}"` : ''}>
      <h2 id="tool-h" class="sr-only">${escapeHtml(tool.h1)}</h2>
      ${renderDropzone(tool, fileTypeLabel)}
      ${renderPaste(tool)}
      <div class="dz-status" role="status" aria-live="polite"></div>
      <div class="result" hidden></div>
    </section>`;

  const mainHtml = `    <div class="tool-head">
      <h1>${escapeHtml(tool.h1)}</h1>
      <p class="deck">${escapeHtml(tool.deck)}</p>
    </div>
    ${panel}
    <p class="lock-line" data-lock-line>${panelHtml ? 'Nothing you drop here is sent anywhere.' : tool.customPanelMode ? 'What you type stays on this page.' : 'Your file stays on this device.'} <a href="${escapeHtml(url('how-this-works/'))}">See how that is enforced</a>. <span class="code-weight">${codeWeightSentence(tool)}</span></p>

    <div class="tool-below">
      <div class="tool-main">
      ${renderHow(tool, { exampleHtml, exampleAriaLabel, exampleNote })}
      ${renderProFeature(tool)}
      ${renderGuide(tool, guide)}
      ${renderFaq(faqs)}
      ${renderTerminal(tool)}
      ${adSlot('inContent')}
      </div>
      ${renderRail(tool)}
    </div>
    ${scripts.map((s) => `<script type="module" src="${escapeHtml(url(`js/${s}`))}"></script>`).join('\n    ')}
`;

  return renderPage({
    slug: tool.slug,
    title: tool.title,
    metaDescription: tool.metaDescription,
    // The folder in the path is the one on the site, not the /data/ in the
    // address. Those addresses are indexed and GitHub Pages cannot redirect.
    breadcrumb: [HOME_CRUMB, { name: folder.slug, href: url(`${folder.slug}/`) }, { name: tool.slug }],
    mainHtml,
    jsonLd: [
      softwareApplicationJsonLd({
        name: tool.h1, description: tool.metaDescription, url: canonical, image: ogImageFor(tool.slug), datePublished: tool.launchDate,
      }),
      breadcrumbJsonLd([
        { name: 'Home', url: absoluteUrl() },
        { name: folder.label, url: absoluteUrl(`${folder.slug}/`) },
        { name: tool.h1, url: canonical },
      ]),
      faqPageJsonLd(faqs.map((f) => ({ q: f.q, answerHtml: f.answerHtml }))),
    ],
    canonical,
    wide: true,
    skipTarget: '#tool',
    sheets: panelHtml ? ['tool', 'bench'] : ['tool'],
    csp: { connect: tool.proFeature ? ['https://api.gumroad.com'] : [] },
  });
}

module.exports = { renderToolPage };
