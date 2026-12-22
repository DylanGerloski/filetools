// The bench on the home page and on /data/file-type-identifier/. Reads the
// first stretch of whatever is dropped, chosen or pasted, asks
// src/pure/identify.mjs what it is, and shows the bytes that gave it away.

import { identify, READ } from '../pure/identify.mjs';
import { renderBytes, renderReadout } from '../pure/benchView.mjs';
import { TOOLS } from './toolIndex.generated.js';
import { collect, sendTo } from './handoff.js';

const bench = document.querySelector('[data-bench]');

const URL_BY_SLUG = Object.fromEntries(TOOLS.map((t) => [t.slug, t.url]));

// What to call pasted text once it becomes a file for the next tool.
const PASTE_NAME = {
  csv: ['pasted.csv', 'text/csv'], tsv: ['pasted.tsv', 'text/tab-separated-values'],
  json: ['pasted.json', 'application/json'], 'json-broken': ['pasted.json', 'application/json'],
  xml: ['pasted.xml', 'application/xml'], svg: ['pasted.xml', 'application/xml'],
  html: ['pasted.html', 'text/html'], yaml: ['pasted.yaml', 'application/yaml'], sql: ['pasted.sql', 'application/sql'],
};

if (bench) {
  const textEl = bench.querySelector('.bench-text');
  const fileEl = bench.querySelector('.bench-file');
  const bytesEl = bench.querySelector('.bytes-pad');
  const readoutEl = bench.querySelector('.readout');
  const tries = Array.from(bench.querySelectorAll('.bench-try'));
  let current = null; // the File behind what is on screen
  let run = 0;

  async function show(file, { pasted = false } = {}) {
    const mine = ++run;
    const whole = file.size <= READ.wholeUpTo;
    const head = new Uint8Array(await (whole ? file : file.slice(0, READ.head)).arrayBuffer());
    const tail = whole ? undefined : new Uint8Array(await file.slice(-READ.tail).arrayBuffer());
    if (mine !== run) return;
    const result = identify({ head, tail, size: file.size, name: pasted ? '' : file.name });
    const [name, type] = pasted ? (PASTE_NAME[result.id] || ['pasted.txt', 'text/plain']) : [file.name, file.type];
    current = pasted ? new File([file], name, { type }) : file;
    bytesEl.innerHTML = renderBytes(head, result.marks, true);
    readoutEl.innerHTML = renderReadout(result, {
      name: pasted ? '' : file.name, size: file.size, toolUrl: (slug) => URL_BY_SLUG[slug] || null,
    });
  }

  function press(btn) {
    tries.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  }

  function fromFile(file) {
    if (!file) return;
    press(null);
    textEl.value = '';
    show(file);
  }

  let timer = null;
  textEl.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!textEl.value.trim()) return;
      press(null);
      show(new File([textEl.value], 'pasted.txt'), { pasted: true });
    }, 140);
  });
  textEl.addEventListener('paste', (e) => {
    const file = e.clipboardData && e.clipboardData.files[0];
    if (!file) return;
    e.preventDefault();
    fromFile(file);
  });

  fileEl.addEventListener('change', () => {
    fromFile(fileEl.files[0]);
    fileEl.value = '';
  });

  // The whole page is a drop target here: nobody should have to aim.
  let depth = 0;
  const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files');
  window.addEventListener('dragenter', (e) => { if (hasFiles(e)) { depth += 1; bench.dataset.drag = 'true'; } });
  window.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) delete bench.dataset.drag; });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    depth = 0;
    delete bench.dataset.drag;
    if (e.dataTransfer && e.dataTransfer.files[0]) {
      fromFile(e.dataTransfer.files[0]);
      bench.scrollIntoView({ block: 'nearest' });
    }
  });

  async function runTry(btn) {
    press(btn);
    if (btn.dataset.text) {
      textEl.value = btn.dataset.text;
      await show(new File([btn.dataset.text], 'pasted.txt'), { pasted: true });
      return;
    }
    textEl.value = '';
    const res = await fetch(btn.dataset.file);
    await show(new File([await res.blob()], btn.dataset.name, { type: btn.dataset.type }));
  }
  tries.forEach((btn) => btn.addEventListener('click', () => runTry(btn)));

  // A file another page of the site sent here.
  collect().then(([file]) => fromFile(file));
  // A file opened from the desktop with the installed app.
  if ('launchQueue' in window) {
    window.launchQueue.setConsumer(async ({ files }) => {
      if (files && files[0]) fromFile(await files[0].getFile());
    });
  }

  // Every "do this next" link carries the file along with it.
  readoutEl.addEventListener('click', async (e) => {
    const link = e.target.closest('[data-next]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (!current) {
      const first = tries.find((b) => b.getAttribute('aria-pressed') === 'true');
      if (first && first.dataset.file) {
        const res = await fetch(first.dataset.file);
        current = new File([await res.blob()], first.dataset.name, { type: first.dataset.type });
      }
    }
    try {
      await sendTo(link.getAttribute('href'), current ? [current] : []);
    } catch {
      window.location.href = link.href;
    }
  });
}
