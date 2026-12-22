// The timestamp page: two converters and a clock. The arithmetic is in
// ../pure/unixTimestampConverter.mjs.

import {
  UNITS, dateInputToEpoch, detectUnit, epochToDate, nowSnapshot, relativeTo,
} from '../pure/unixTimestampConverter.mjs';

const FIRST = '1735689600';

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/** A list of answers, each a button that copies itself. */
function answers(list, rows) {
  list.replaceChildren(...rows.map(([label, value]) => {
    const copy = el('button', { type: 'button', className: 'answer-value', textContent: value, title: 'Click to copy' });
    const said = el('span', { className: 'answer-copied' });
    said.setAttribute('role', 'status');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(value);
        said.textContent = 'Copied';
      } catch {
        said.textContent = 'Select it and copy by hand';
      }
      setTimeout(() => { said.textContent = ''; }, 1500);
    });
    return el('div', {}, el('dt', { textContent: label }), el('dd', {}, copy, said));
  }));
}

function choice(label, options) {
  const box = el('select', {}, ...options.map(([value, text]) => el('option', { value, textContent: text })));
  return [box, el('label', {}, `${label} `, box)];
}

function block(title, controls) {
  const status = el('p', { className: 'paste-status' });
  status.setAttribute('role', 'status');
  const list = el('dl', { className: 'answer-list' });
  const node = el('div', { className: 'table-block' }, el('h3', { textContent: title }), el('div', { className: 'table-block-head' }, ...controls), status, list);
  return { node, status, list };
}

const panel = document.querySelector('#tool .result');

const stamp = el('input', { type: 'text', inputMode: 'numeric', value: FIRST, placeholder: FIRST, spellcheck: false, autocomplete: 'off' });
stamp.setAttribute('aria-label', 'Unix timestamp');
const [unit, unitLabel] = choice('Unit', [['auto', 'Work it out'], ...Object.keys(UNITS).map((u) => [u, u[0].toUpperCase() + u.slice(1)])]);
const toDate = block('Timestamp to date', [el('label', {}, 'Timestamp ', stamp), unitLabel]);

function convertStamp() {
  const raw = stamp.value.replace(/[,_\s]/g, '');
  const value = Number(raw);
  const as = unit.value === 'auto' ? detectUnit(value) : unit.value;
  const found = raw === '' ? { error: 'Enter a timestamp.' } : Number.isFinite(value) ? epochToDate(value, as) : { error: 'That is not a valid number.' };
  toDate.status.textContent = found.ok ? (unit.value === 'auto' ? `Read as ${as}.` : '') : found.error;
  answers(toDate.list, found.ok ? [
    ['UTC', found.utcLabel],
    [`Your time, ${found.localTimeZone}`, found.localLabel],
    ['ISO 8601', found.isoUtc],
    ['That is', `${found.weekday}, ${relativeTo(found.epochMilliseconds, Date.now())}`],
  ] : []);
}
stamp.addEventListener('input', convertStamp);
unit.addEventListener('change', convertStamp);

const when = el('input', { type: 'datetime-local', step: '1' });
when.setAttribute('aria-label', 'Date and time to convert');
const [zone, zoneLabel] = choice('This is', [['local', 'my local time'], ['utc', 'UTC']]);
const toStamp = block('Date to timestamp', [el('label', {}, 'Date and time ', when), zoneLabel]);

function convertDate() {
  const found = dateInputToEpoch(when.value, zone.value);
  toStamp.status.textContent = found.ok ? '' : found.error;
  answers(toStamp.list, found.ok ? [['Seconds', String(found.epochSeconds)], ['Milliseconds', String(found.epochMilliseconds)]] : []);
}
when.addEventListener('input', convertDate);
zone.addEventListener('change', convertDate);
// The box wants local clock time, so take the zone's offset out of the ISO form.
when.value = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

const now = block('Right now', []);
now.node.classList.add('now');
function tick() {
  const { epochSeconds, epochMilliseconds, utcLabel } = nowSnapshot();
  answers(now.list, [['Seconds', String(epochSeconds)], ['Milliseconds', String(epochMilliseconds)], ['UTC', utcLabel]]);
}

convertStamp();
convertDate();
tick();
setInterval(() => { if (!now.node.matches(':hover, :focus-within')) tick(); }, 1000);
panel.replaceChildren(toDate.node, toStamp.node, now.node);
panel.hidden = false;
