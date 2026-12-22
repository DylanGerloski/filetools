'use strict';

/**
 * The bench: "drop a file or paste anything and find out what it is". Shown
 * on the home page and on /data/file-type-identifier/.
 *
 * The example that ships in the HTML is a real run of src/pure/identify.mjs
 * on a real file, made at build time by loadBench(), so the page has something
 * true to show before any script runs.
 */

const fs = require('fs');
const path = require('path');
const { escapeHtml, toolIndex } = require('../shell.js');
const { url } = require('../site.js');

const SAMPLES = path.join(__dirname, '..', '..', 'assets', 'samples');

// An expired, made-up token signed with the word "secret".
const DEMO_JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MiIsIm5hbWUiOiJBZGEgTG92ZWxhY2UiLCJleHAiOjE3NjcyMjU2MDB9.iga1ByUJTkkJB5XFj46vVGu8uGxBR7jM7piAYpShaBI';

/** Things to try, in order. The first one is what the page shows on arrival. */
const TRIES = [
  { label: 'report_final.csv', file: 'xlsx-to-csv/sample.xlsx', name: 'report_final.csv', type: 'text/csv' },
  { label: '1735689600', text: '1735689600' },
  { label: 'eyJhbGciOiJIUzI1…', text: DEMO_JWT },
  { label: 'IMG_4032', file: 'heic-to-jpg-png/sample-photo.heic', name: 'IMG_4032', type: '' },
  { label: 'SGVsbG8sIGh1bWFuLg==', text: 'SGVsbG8sIGh1bWFuLg==' },
];

/** @returns {Promise<string>} the bench markup, with its first example already worked out. */
async function loadBench() {
  const { identify } = await import('../pure/identify.mjs');
  const { renderBytes, renderReadout } = await import('../pure/benchView.mjs');
  const urls = Object.fromEntries(toolIndex().map((t) => [t.slug, t.url]));
  const first = TRIES[0];
  const head = new Uint8Array(fs.readFileSync(path.join(SAMPLES, first.file)));
  const result = identify({ head, name: first.name });

  const tries = TRIES.map((t, i) => {
    const data = t.text
      ? `data-text="${escapeHtml(t.text)}"`
      : `data-file="${escapeHtml(url(`samples/${t.file}`))}" data-name="${escapeHtml(t.name)}" data-type="${escapeHtml(t.type)}"`;
    return `<button type="button" class="bench-try" aria-pressed="${i === 0}" ${data}>${escapeHtml(t.label)}</button>`;
  }).join('');

  return `<section class="bench" id="tool" data-bench aria-label="Find out what a file or a piece of text is">
      <div class="bench-in">
        <textarea class="bench-text" rows="1" spellcheck="false" autocomplete="off" aria-label="Paste anything to find out what it is" placeholder="Paste anything, or drop a file"></textarea>
        <label class="btn-primary" for="bench-file">Choose a file</label>
        <input id="bench-file" class="bench-file sr-only" type="file">
        <div class="bench-tries"><span>Or try one of these:</span>${tries}</div>
      </div>
      <div class="bench-out">
        <div class="bytes-pad">${renderBytes(head, result.marks)}</div>
        <div class="readout" aria-live="polite">${renderReadout(result, { name: first.name, size: head.length, toolUrl: (slug) => urls[slug] || null })}</div>
      </div>
    </section>`;
}

/** The list of signatures the identifier checks, as a section for its own page. */
async function loadSignatureGuide() {
  const { SIGNATURES } = await import('../pure/identify.mjs');
  const groups = [...new Set(SIGNATURES.map((s) => s.group))];
  const row = (s) => `<tr><th scope="row">${escapeHtml(s.label)}</th><td>${escapeHtml(s.ext.filter(Boolean).map((e) => `.${e}`).join(' ') || 'none')}</td><td><code>${escapeHtml(s.hex)}</code>${s.offset ? ` at byte ${s.offset}` : ''}</td><td>${escapeHtml(s.evidence)}</td></tr>`;
  return [{
    h: 'File signatures, also called magic numbers',
    html: `<p>Most file formats begin with the same few bytes every time. These are the ${SIGNATURES.length} this page checks. Two question marks stand for a byte that can be anything.</p>
        <div class="table-scroll" tabindex="0"><table class="signatures">
          <thead><tr><th scope="col">File</th><th scope="col">Extension</th><th scope="col">First bytes in hex</th><th scope="col">What they say</th></tr></thead>
          ${groups.map((g) => `<tbody><tr><th scope="rowgroup" colspan="4">${escapeHtml(g)}</th></tr>${SIGNATURES.filter((s) => s.group === g).map(row).join('')}</tbody>`).join('\n          ')}
        </table></div>
        <p>Word, Excel, PowerPoint, EPUB and Java .jar files are ZIP archives underneath, so they share its first bytes. To tell them apart, the page reads the names of the files inside. MP4, MOV, HEIC and AVIF share a header too, and four letters after it say which one it is.</p>
        <p>Plain text has no signature. For CSV, JSON, XML, YAML, SQL and the rest, it reads the text and looks for the habits of each one.</p>`,
  }];
}

module.exports = { loadBench, loadSignatureGuide, TRIES };
