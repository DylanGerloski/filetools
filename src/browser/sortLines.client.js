// The sort tool: the controls, the preview and the download. What sorting
// means (numbers, dates, text, blanks last) lives in ../pure/sortLines.mjs.

import { readText } from '../pure/decodeText.mjs';
import { columnCount, joinLines, parseCsvLine, sortLines, splitLines } from '../pure/sortLines.mjs';
import { separatorHint } from '../pure/readCsv.mjs';
import { downloadBlob } from './download.js';
import { appendSupportNote } from './supportNote.js';

const PREVIEW_LIMIT = 500;

const TYPES = [
  ['auto', 'Auto-detect'], ['numeric', 'Numbers'], ['alpha', 'Text'],
  ['mdy', 'Dates, month first'], ['dmy', 'Dates, day first'],
];
const SORTED_AS = {
  numeric: 'as numbers', alpha: 'as text', named: 'as dates', mdy: 'as dates, month first', dmy: 'as dates, day first',
};
const ORDERS = [['asc', 'Up (A to Z, 0 to 9, oldest first)'], ['desc', 'Down (Z to A, 9 to 0, newest first)']];

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function select(label, choices, value, onChange) {
  const box = el('select', {}, ...choices.map(([v, text]) => el('option', { value: v, textContent: text, selected: v === value })));
  box.addEventListener('change', () => onChange(box.value));
  return el('label', {}, `${label} `, box);
}

function checkbox(label, checked, onChange, disabled = false) {
  const box = el('input', { type: 'checkbox', checked, disabled });
  box.addEventListener('change', () => onChange(box.checked));
  return el('label', {}, box, ` ${label}`);
}

function preview({ sorted, header, columnCount: width, separator }, sortedColumn) {
  const rows = sorted.slice(0, PREVIEW_LIMIT).map((line) => (width > 1 ? parseCsvLine(line, separator) : [line]));
  const titles = header !== null ? rows.shift() : width === 1 ? ['Line'] : null;
  const cells = (tag, row) => Array.from({ length: width }, (_, i) => {
    const cell = el(tag, { textContent: row[i] ?? '' });
    if (tag === 'th') {
      cell.scope = 'col';
      if (width > 1 && i === sortedColumn.at) cell.setAttribute('aria-sort', sortedColumn.order === 'desc' ? 'descending' : 'ascending');
    }
    return cell;
  });
  return el('div', { className: 'table-scroll' }, el(
    'table',
    { className: 'extracted-table' },
    ...(titles ? [el('thead', {}, el('tr', {}, ...cells('th', titles)))] : []),
    el('tbody', {}, ...rows.map((row) => el('tr', {}, ...cells('td', row)))),
  ));
}

/** @param {string} hint the file's own sep= line, which goes back on top. */
function render(resultEl, lines, options, isCsv, hint) {
  const again = (change) => { Object.assign(options, change); render(resultEl, lines, options, isCsv, hint); };
  const outcome = sortLines(lines, options);
  const wide = outcome.columnCount > 1;
  const names = wide && outcome.header !== null ? parseCsvLine(outcome.header, outcome.separator) : [];
  const nameOf = (i) => names[i] || `Column ${i + 1}`;
  const count = `${outcome.totalCount.toLocaleString('en-US')} ${wide ? 'row' : 'line'}${outcome.totalCount === 1 ? '' : 's'}`;

  const head = el(
    'div',
    { className: 'table-block-head' },
    el('span', { className: 'page-badge', textContent: `${count}, sorted ${wide ? `by ${nameOf(options.column)} ` : ''}${SORTED_AS[outcome.resolvedType]}` }),
    ...(wide ? [select('Sort by column', Array.from({ length: outcome.columnCount }, (_, i) => [String(i), nameOf(i)]), String(options.column), (v) => again({ column: Number(v) }))] : []),
    select('Order', ORDERS, options.order, (order) => again({ order })),
    select('Sort as', TYPES, options.type, (type) => again({ type })),
    checkbox(`First ${wide ? 'row' : 'line'} is a header (keep it on top)`, options.hasHeader, (hasHeader) => again({ hasHeader })),
    checkbox('Case-sensitive', options.caseSensitive, (caseSensitive) => again({ caseSensitive }), outcome.resolvedType !== 'alpha'),
  );

  const name = isCsv ? 'sorted.csv' : 'sorted.txt';
  const button = el('button', { type: 'button', className: 'btn-primary', textContent: `Download ${name}` });
  button.addEventListener('click', () => {
    // The mark at the front is what tells Excel the file is UTF-8.
    downloadBlob(new Blob(['\ufeff', hint && `${hint}\n`, joinLines(outcome.sorted)], { type: `text/${isCsv ? 'csv' : 'plain'};charset=utf-8` }), name);
  });

  const block = el('div', { className: 'table-block' }, head, preview(outcome, { at: options.column, order: options.order }));
  if (outcome.sorted.length > PREVIEW_LIMIT) {
    block.append(el('p', { className: 'caption', textContent: `Showing the first ${PREVIEW_LIMIT} of ${outcome.sorted.length.toLocaleString('en-US')}. The download has them all.` }));
  }
  block.append(el('div', { className: 'download-btn-row' }, button));
  appendSupportNote(block);

  resultEl.replaceChildren(block);
  resultEl.hidden = false;
}

/** @param {{files:File[], resultEl:Element, setState:Function, setStatus:Function}} ctx */
export async function run({ files: [file], resultEl, setState, setStatus }) {
  setState('working');
  setStatus('Reading that file on this device…');
  const text = await readText(file);
  const lines = splitLines(text);

  if (!lines.length) {
    const message = el('div', { className: 'alert alert-warn', textContent: 'There’s nothing to sort. That file or pasted text is empty.' });
    message.setAttribute('role', 'alert');
    resultEl.replaceChildren(message);
    resultEl.hidden = false;
    setState('done');
    setStatus('Nothing to sort.', 'error');
    return;
  }

  const wide = columnCount(lines) > 1;
  render(resultEl, lines, { column: 0, order: 'asc', type: 'auto', hasHeader: wide, caseSensitive: false }, wide || /\.(csv|tsv)$/i.test(file.name), separatorHint(text));
  setState('done');
  setStatus('Sorted. Look it over, then download.', 'success');
}
