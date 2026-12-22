// The Pipes page. The line of text is the truth: the step cards are drawn from
// it, and touching a card writes the line again. Everything the pipe does is in
// ../pure/pipeline.mjs. This file reads files, listens and saves.

import { OP_BY_NAME, formatPipe, parsePipe, parseDelimited, runPipe, toFile } from '../pure/pipeline.mjs';
import { renderCaption, renderPreview, renderPrompt, renderSteps } from '../pure/pipeView.mjs';
import { decodeText } from '../pure/decodeText.mjs';
import { detectSeparator } from '../pure/readCsv.mjs';
import { parseExact } from '../pure/exactJson.mjs';
import { explainJsonMistake } from '../pure/jsonMistake.mjs';
import { FIRST, RECIPES, SAMPLES } from '../pure/pipeRecipes.mjs';
import { downloadBlob } from './download.js';
import { collect } from './handoff.js';

const root = document.querySelector('[data-pipes]');
const line = root.querySelector('#pipe-line');
const problem = root.querySelector('.pipe-problem');
const stepsEl = root.querySelector('[data-steps]');
const previewEl = root.querySelector('[data-preview]');
const promptEl = root.querySelector('.pipe-prompt');
const captionEl = root.querySelector('[data-caption]');
const inputNote = root.querySelector('[data-input-note]');
const saveBtn = root.querySelector('[data-save]');
const linkBtn = root.querySelector('[data-link]');

const MAX_BYTES = 50 * 1024 * 1024;
const lib = {}; // libraries some steps need, loaded on first use

let inputs = [];
let mine = false; // false while the page is showing its own sample
let steps = [];
let run = null;
let selected = null; // null follows the last step
let which = 0;

// --- Reading files ------------------------------------------------------------

const baseName = (name) => name.replace(/\.[^.]+$/, '') || name;

function fromJson(text, name) {
  try {
    return [{ name, kind: 'json', value: parseExact(text) }];
  } catch {
    throw new Error(`${name} is not valid JSON. ${explainJsonMistake(text)}`);
  }
}

async function readFile(file) {
  if (file.size > MAX_BYTES) throw new Error(`${file.name} is over 50 MB, which is more than a browser tab can hold comfortably.`);
  const { identify } = await import('../pure/identify.mjs');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = identify({ head: bytes, name: file.name, size: file.size });
  const name = baseName(file.name);
  const ext = file.name.split('.').pop().toLowerCase();
  if (kind.id === 'xlsx') {
    const { readSheets } = await import('./excel.js');
    const sheets = await readSheets(bytes.buffer);
    return sheets.map((s) => ({ name: sheets.length > 1 ? `${name}-${s.name}` : name, kind: 'table', rows: s.rows }));
  }
  if (kind.id === 'zip') {
    const { unzipSync } = await import('../vendor/fflate/browser.js');
    const inside = Object.entries(unzipSync(bytes)).filter(([n]) => !n.endsWith('/') && !n.startsWith('__MACOSX'));
    return (await Promise.all(inside.map(([n, b]) => readFile(new File([b], n.split('/').pop()))))).flat();
  }
  if (bytes.subarray(0, 8192).includes(0) && !(bytes[0] === 0xff && bytes[1] === 0xfe)) {
    throw new Error(`${file.name} is ${kind.id === 'unknown' ? 'not something a pipe can read' : kind.label}. Pipes work on CSV, Excel, JSON, YAML, XML and plain text.`);
  }
  if (kind.id === 'pdf' || kind.id.startsWith('image')) throw new Error(`${file.name} is ${kind.label}. Turn it into a table first, then bring that here.`);
  const text = decodeText(bytes);
  if (kind.id === 'json' || kind.id === 'json-broken') return fromJson(text, name);
  if (kind.id === 'jsonl') return fromJson(`[${text.split('\n').filter((l) => l.trim()).join(',')}]`, name);
  if (kind.id === 'xml') {
    const { xmlToValue } = await import('./xml.js');
    return [{ name, kind: 'json', value: xmlToValue(text) }];
  }
  if (kind.id === 'yaml' || ext === 'yaml' || ext === 'yml') {
    const [yaml, { combineDocuments, exactSchema, jsonSafeValue }] = await Promise.all([import('../vendor/js-yaml/js-yaml.mjs'), import('../pure/yamlToJson.mjs')]);
    const read = combineDocuments(yaml.loadAll(text, null, { schema: exactSchema(yaml) }));
    if (!read.ok) throw new Error(read.error);
    return [{ name, kind: 'json', value: jsonSafeValue(read.value) }];
  }
  if (kind.delimiter || ext === 'csv' || ext === 'tsv') {
    const rows = parseDelimited(text, kind.delimiter);
    // Semicolons mean the file comes from a place that writes 1,50.
    if (rows.length) return [{ name, kind: 'table', rows, ...((kind.delimiter || detectSeparator(text)) === ';' && { decimalComma: true }) }];
  }
  return [{ name, kind: 'lines', lines: text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n') }];
}

async function takeFiles(files) {
  if (!files.length) return;
  problem.textContent = '';
  try {
    const read = await Promise.all(files.map(async (f) => (await readFile(f)).map((s) => ({ ...s, file: f.name }))));
    inputs = read.flat();
    mine = true;
    selected = null;
    inputNote.textContent = '';
    await go();
  } catch (err) {
    problem.textContent = err.message;
  }
}

function useSample(name) {
  // Read synchronously: the samples are small and their kinds are known.
  inputs = SAMPLES[name].map((f) => ({
    file: f.name,
    name: baseName(f.name),
    ...(f.type === 'text/csv' ? { kind: 'table', rows: parseDelimited(f.text) }
      : f.type === 'application/json' ? { kind: 'json', value: JSON.parse(f.text) }
        : { kind: 'lines', lines: f.text.trimEnd().split('\n') }),
  }));
  inputNote.textContent = 'This is sample data. Drop your own files anywhere on the page to use them instead.';
}

// --- Drawing -------------------------------------------------------------------

function draw() {
  // A redraw replaces the field being typed in, so put the cursor back.
  const active = stepsEl.contains(document.activeElement) ? document.activeElement : null;
  const again = active && (active.id ? `#${active.id}` : active.dataset.column !== undefined ? `[data-step="${active.dataset.step}"][data-column="${CSS.escape(active.dataset.column)}"]` : active.dataset.show ? `[data-show="${active.dataset.show}"]` : null);
  const caret = active && active.selectionStart;
  const at = selected === null || selected > run.stages.length ? run.stages.length : selected;
  stepsEl.innerHTML = renderSteps(run, at);
  if (again) {
    const el = stepsEl.querySelector(again);
    if (el) { el.focus(); try { if (caret !== null) el.setSelectionRange(caret, caret); } catch { /* numbers have no caret */ } }
  }
  const streams = at === 0 ? run.inputs : run.stages[at - 1].streams;
  if (which >= streams.length) which = 0;
  promptEl.innerHTML = renderPrompt(run.inputs);
  captionEl.innerHTML = renderCaption(run, at);
  previewEl.innerHTML = renderPreview(streams, which);
  const out = run.stages.length ? run.stages.at(-1).streams : run.inputs;
  saveBtn.disabled = !!run.error || !out.length;
  if (!saveBtn.disabled) saveBtn.textContent = `Download ${downloadName(out)}`;
}

/** Something new to call the result, so it never looks like the file that went in. */
function nameFor(stream, file) {
  const name = `${stream.name}.${file.ext}`;
  return run.inputs.some((i) => i.file === name) ? `${stream.name}-piped.${file.ext}` : name;
}

/** The files to save. Two that would have the same name are numbered, so neither replaces the other. */
function outputs() {
  const taken = new Set();
  return (run.stages.length ? run.stages.at(-1).streams : run.inputs).map((stream) => {
    const file = toFile(stream);
    let name = nameFor(stream, file);
    for (let n = 2; taken.has(name.toLowerCase()); n += 1) name = nameFor({ ...stream, name: `${stream.name}-${n}` }, file);
    taken.add(name.toLowerCase());
    return { name, file };
  });
}
function downloadName(streams) {
  return streams.length === 1 ? nameFor(streams[0], toFile(streams[0])) : `${streams.length} files as a zip`;
}

let turn = 0;
async function go() {
  const mineTurn = ++turn;
  for (const { op } of steps) {
    if (OP_BY_NAME[op].needs === 'yaml' && !lib.yaml) lib.yaml = await import('../vendor/js-yaml/js-yaml.mjs');
  }
  if (mineTurn !== turn) return;
  run = runPipe(inputs, steps, lib, run);
  draw();
  history.replaceState(null, '', steps.length ? `#r=${encodeURIComponent(formatPipe(steps))}` : window.location.pathname);
}

/** The line was edited by hand. */
function readLine() {
  problem.textContent = '';
  saveBtn.disabled = true; // until the new line has run, what is there belongs to the old one
  try {
    steps = parsePipe(line.value);
  } catch (err) {
    problem.textContent = err.message;
    return;
  }
  selected = null;
  go();
}

/** A card was edited: write the line from it. */
function writeLine() {
  line.value = formatPipe(steps);
  fit();
  problem.textContent = '';
  go();
}

function fit() {
  line.style.height = 'auto';
  line.style.height = `${line.scrollHeight}px`;
}

// --- Listening -------------------------------------------------------------------

let timer = null;
line.addEventListener('input', () => {
  fit();
  saveBtn.disabled = true;
  clearTimeout(timer);
  timer = setTimeout(readLine, 250);
});
line.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  clearTimeout(timer);
  readLine();
});

function setOption(step, key, value) {
  const opts = { ...steps[step].opts };
  if (value === undefined || value === '' || value === false || (Array.isArray(value) && !value.length)) delete opts[key]; else opts[key] = value;
  steps = steps.map((s, i) => (i === step ? { ...s, opts } : s));
  writeLine();
}

stepsEl.addEventListener('input', (e) => {
  const { step, key } = e.target.dataset;
  if (key === undefined) return;
  setOption(Number(step), key, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
});

stepsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const { show, move, remove, column, step, key } = btn.dataset;
  if (show !== undefined) { selected = Number(show); draw(); return; }
  if (column !== undefined) {
    const now = Array.from(btn.parentElement.querySelectorAll('[aria-pressed="true"]'), (b) => b.dataset.column);
    setOption(Number(step), key, now.includes(column) ? now.filter((c) => c !== column) : [...now, column]);
    return;
  }
  if (move !== undefined) {
    const i = Number(move);
    steps = steps.map((s, k) => (k === i - 1 ? steps[i] : k === i ? steps[i - 1] : s));
  } else if (remove !== undefined) {
    steps = steps.filter((_, k) => k !== Number(remove));
  } else return;
  selected = null;
  writeLine();
});

root.querySelector('[data-add]').addEventListener('change', (e) => {
  const op = OP_BY_NAME[e.target.value];
  e.target.value = '';
  if (!op) return;
  const step = { op: op.name, opts: {} };
  // A finishing step stays last, so a new one goes in front of it.
  const last = steps.at(-1);
  const finishing = last && OP_BY_NAME[last.op].group === 'Save as';
  if (finishing && op.group === 'Save as') steps = [...steps.slice(0, -1), step];
  else if (finishing) steps = [...steps.slice(0, -1), step, last];
  else steps = [...steps, step];
  selected = steps.indexOf(step) + 1;
  writeLine();
});

previewEl.addEventListener('change', (e) => {
  if (!e.target.matches('[data-which]')) return;
  which = Number(e.target.value);
  draw();
  previewEl.querySelector('[data-which]').focus();
});

saveBtn.addEventListener('click', async () => {
  saveBtn.disabled = true;
  try {
    const made = [];
    for (const { name, file } of outputs()) {
      let body = file.text;
      if (file.ext === 'xlsx') body = await (await import('./excel.js')).writeSheet(file.rows);
      // Excel reads accents in a CSV correctly only when it starts with this mark.
      else if (file.ext === 'csv') body = `\ufeff${body}`;
      made.push({ name, blob: new Blob([body], { type: file.type }) });
    }
    if (made.length === 1) downloadBlob(made[0].blob, made[0].name);
    else {
      const { zipSync } = await import('../vendor/fflate/browser.js');
      const entries = {};
      for (const m of made) entries[m.name] = new Uint8Array(await m.blob.arrayBuffer());
      downloadBlob(new Blob([zipSync(entries, { level: 6 })], { type: 'application/zip' }), 'piped-files.zip');
    }
  } catch (err) {
    problem.textContent = err.message;
  }
  saveBtn.disabled = !!run.error;
});

linkBtn.addEventListener('click', async () => {
  const label = linkBtn.textContent;
  try {
    await navigator.clipboard.writeText(window.location.href);
    linkBtn.textContent = 'Copied';
  } catch {
    linkBtn.textContent = 'Copy it from the address bar';
  }
  setTimeout(() => { linkBtn.textContent = label; }, 1800);
});

const fileInput = root.querySelector('#pipe-files');
fileInput.addEventListener('change', () => { takeFiles(Array.from(fileInput.files)); fileInput.value = ''; });
window.addEventListener('dragover', (e) => { e.preventDefault(); if (Array.from(e.dataTransfer.types).includes('Files')) root.dataset.drag = 'true'; });
window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) delete root.dataset.drag; });
window.addEventListener('drop', (e) => {
  delete root.dataset.drag;
  const files = Array.from(e.dataTransfer.files);
  if (!files.length) return;
  e.preventDefault();
  takeFiles(files);
});
document.addEventListener('paste', (e) => {
  if (e.target.closest('input, textarea, select')) return;
  const files = Array.from(e.clipboardData.files);
  const text = e.clipboardData.getData('text');
  if (files.length) takeFiles(files);
  else if (text.trim()) takeFiles([new File([text], 'pasted.txt')]);
});

// --- Starting ---------------------------------------------------------------------

function lineFromAddress() {
  const m = /^#r=(.*)$/s.exec(window.location.hash);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return m[1]; }
}

function load(text) {
  const recipe = RECIPES.find((r) => r.line === text);
  if (!mine) useSample(recipe ? recipe.sample : FIRST.sample);
  line.value = text;
  fit();
  readLine();
}

window.addEventListener('hashchange', () => {
  const text = lineFromAddress();
  if (text !== null) load(text);
});

document.fonts.ready.then(fit);
const arrived = await collect();
if (arrived.length) {
  // Handed over by another tool: start with an empty line and their file.
  line.value = '';
  steps = [];
  await takeFiles(arrived);
} else {
  load(lineFromAddress() ?? FIRST.line);
}
