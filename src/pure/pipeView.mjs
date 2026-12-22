// The parts of the Pipes page that change: the list of steps and the preview.
// Strings in, HTML out, so the build can draw the first view and the page can
// redraw it with the same code.

import { OPS, OP_BY_NAME, describe } from './pipeline.mjs';
import { esc } from './benchView.mjs';
import { showExact } from './exactJson.mjs';

const PREVIEW_ROWS = 50;

const count = (s) => (s.kind === 'table' ? s.rows.length - 1 : s.kind === 'lines' ? s.lines.length : null);

function summary(streams) {
  if (streams.length === 1) return describe(streams[0]);
  const counts = streams.map(count);
  const total = counts.every((n) => n !== null) ? `, ${counts.reduce((a, b) => a + b, 0).toLocaleString('en-US')} rows in all` : '';
  return `${streams.length} files${total}`;
}

/** "-2": how many rows a step took away or added, when that means anything. */
function change(before, after) {
  const total = (streams) => streams.map(count).reduce((a, b) => (a === null || b === null ? null : a + b), 0);
  const [a, b] = [total(before), total(after)];
  if (a === null || b === null || a === b) return '';
  return `<span class="step-change">${b > a ? '+' : '\u2212'}${Math.abs(b - a).toLocaleString('en-US')}</span>`;
}

function columnsIn(streams) {
  const names = new Set();
  for (const s of streams) if (s.kind === 'table') s.rows[0].forEach((h) => names.add(h));
  return [...names];
}

function field(spec, value, step, columns) {
  const id = `s${step}-${spec.key}`;
  const attrs = `id="${id}" data-step="${step}" data-key="${spec.key}"`;
  const label = `<label for="${id}">${esc(spec.label)}</label>`;
  if (spec.type === 'bool') return `<span class="step-field step-check"><input type="checkbox" ${attrs}${value ? ' checked' : ''}>${label}</span>`;
  if (spec.type === 'column' || spec.type === 'choice') {
    const options = spec.type === 'choice' ? spec.choices : columns;
    const all = value && !options.includes(value) ? [value, ...options] : options;
    return `<span class="step-field">${label}<select ${attrs}><option value="">${esc(spec.none || 'choose')}</option>${all.map((o) => `<option${o === value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></span>`;
  }
  if (spec.type === 'columns') {
    const picked = (value || []).flatMap((v) => (columns.includes(v) ? [v] : v.split(',').map((x) => x.trim()).filter(Boolean)));
    const all = [...new Set([...picked, ...columns])];
    return `<span class="step-field step-columns" role="group" aria-label="${esc(spec.label)}">${all.map((c) => `<button type="button" data-step="${step}" data-key="${spec.key}" data-column="${esc(c)}" aria-pressed="${picked.includes(c)}">${esc(c || '(blank)')}</button>`).join('')}</span>`;
  }
  return `<span class="step-field">${label}<input type="${spec.type === 'number' ? 'number' : 'text'}" ${attrs}${spec.type === 'number' ? ' min="1"' : ''} value="${esc(value ?? '')}"${spec.fallback ? ` placeholder="${esc(spec.fallback)}"` : ''} autocomplete="off" spellcheck="false"></span>`;
}

/**
 * @param {object} run what runPipe returned.
 * @param {number} selected the stage on show: 0 is the files, 1 the first step.
 */
export function renderSteps(run, selected) {
  const start = `<li class="step step-files"${selected === 0 ? ' data-selected' : ''}>
      <button type="button" class="step-name" data-show="0" aria-pressed="${selected === 0}"><b>${run.inputs.length === 1 ? 'your file' : 'your files'}</b><span class="step-label">${run.inputs.map((s) => esc(s.file || s.name)).slice(0, 3).join(', ')}${run.inputs.length > 3 ? ` and ${run.inputs.length - 3} more` : ''}</span></button>
      <span class="step-result">${run.inputs.length ? esc(summary(run.inputs)) : ''}</span>
    </li>`;
  const steps = run.steps.map((step, i) => {
    const op = OP_BY_NAME[step.op];
    const before = i === 0 ? run.inputs : run.stages[i - 1]?.streams || [];
    const stage = run.stages[i];
    const failed = run.error && run.error.index === i;
    const fields = [...op.args, ...op.flags].map((spec) => field(spec, step.opts[spec.key], i, columnsIn(before))).join('');
    const result = stage ? `${change(before, stage.streams)}${esc(summary(stage.streams))}` : '';
    return `<li class="step"${selected === i + 1 ? ' data-selected' : ''}${failed ? ' data-failed' : ''}>
      <button type="button" class="step-name" data-show="${i + 1}" aria-pressed="${selected === i + 1}"><b>${esc(op.name)}</b><span class="step-label">${esc(op.group === 'Save as' ? `Save as ${op.label}` : op.label)}</span></button>
      <span class="step-result">${result}</span>
      ${fields ? `<div class="step-fields">${fields}</div>` : ''}
      ${failed ? `<p class="step-error" role="alert">${esc(run.error.message)}</p>` : ''}${(stage?.notes || []).map((n) => `<p class="step-note">${esc(n)}</p>`).join('')}
      <span class="step-tools"><button type="button" data-move="${i}" aria-label="Move ${esc(op.name)} up"${i === 0 ? ' disabled' : ''}>\u2191</button><button type="button" data-remove="${i}" aria-label="Remove ${esc(op.name)}">\u00d7</button></span>
    </li>`;
  }).join('');
  return `<ol class="steps">${start}${steps}</ol>`;
}

export function renderAddStep() {
  const groups = [...new Set(OPS.map((o) => o.group))];
  return `<label class="add-step"><span>Add a step</span><select data-add><option value="">Choose one</option>${groups.map((g) => `<optgroup label="${esc(g)}">${OPS.filter((o) => o.group === g).map((o) => `<option value="${o.name}">${o.name} \u00b7 ${esc(o.label)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
}

function renderTable(rows, note = '') {
  const body = rows.slice(1, PREVIEW_ROWS + 1);
  const width = Math.max(rows[0].length, ...body.map((r) => r.length));
  const cells = (r, tag) => Array.from({ length: width }, (_, i) => `<${tag}>${esc(r[i] ?? '')}</${tag}>`).join('');
  const more = rows.length - 1 - body.length;
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="Preview"><table class="extracted-table"><thead><tr>${cells(rows[0], 'th scope="col"').replaceAll('</th scope="col">', '</th>')}</tr></thead><tbody>${body.map((r) => `<tr>${cells(r, 'td')}</tr>`).join('')}</tbody></table></div>${more > 0 || note ? `<p class="preview-more">${more > 0 ? `and ${more.toLocaleString('en-US')} more rows. ` : ''}${note}</p>` : ''}`;
}

function renderText(text) {
  const lines = text.split('\n');
  const shown = lines.slice(0, PREVIEW_ROWS).join('\n').slice(0, 8000);
  const more = lines.length - PREVIEW_ROWS;
  return `<pre class="json-preview" tabindex="0">${esc(shown)}</pre>${more > 0 ? `<p class="preview-more">and ${more.toLocaleString('en-US')} more lines.</p>` : ''}`;
}

/** What stands before the first | in the line. */
export function renderPrompt(inputs) {
  const names = [...new Set(inputs.map((s) => s.file || s.name))];
  return `${names.length > 2 ? `${names.length} files` : names.map(esc).join(' ')} <b>|</b>`;
}

/** @param {object} run @param {number} at the stage on show. */
export function renderCaption(run, at) {
  if (at === 0) return 'Your files as they came in';
  return at === run.steps.length ? 'What you will get' : `After ${esc(run.steps[at - 1].op)}, step ${at} of ${run.steps.length}`;
}

/** @param {object[]} streams the stage on show. @param {number} which the file to look at. */
export function renderPreview(streams, which = 0) {
  const s = streams[which];
  if (!s) return '<p class="preview-more">Nothing is left at this step.</p>';
  const tabs = streams.length > 1
    ? `<label class="preview-pick">Looking at <select data-which>${streams.slice(0, 200).map((x, i) => `<option value="${i}"${i === which ? ' selected' : ''}>${esc(x.file || x.name)}</option>`).join('')}</select></label>`
    : '';
  if (s.kind === 'table') return tabs + renderTable(s.rows);
  if (s.kind === 'file' && s.rows) return tabs + renderTable(s.rows, 'Saved as an Excel workbook.');
  if (s.kind === 'file') return tabs + renderText(s.text);
  if (s.kind === 'lines') return tabs + renderText(s.lines.join('\n'));
  return tabs + renderText(showExact(JSON.stringify(s.value, null, 2)));
}
