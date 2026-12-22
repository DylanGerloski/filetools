// Pipes: a line such as `merge | dedupe | sort --by city | to-xlsx`, read,
// checked and run one step at a time. Pure data in and out, so the same code
// runs on the page, in the build (for the worked examples) and in the tests.
//
// What flows between steps is a list of streams, one per file:
//   { name, kind: 'table', rows: string[][] }   the first row is the header;
//                          decimalComma: true if it writes 1,50
//   { name, kind: 'lines', lines: string[] }
//   { name, kind: 'json',  value: any }
//   { name, kind: 'file',  ext, type, text | rows }   finished, ready to save
// A step never changes the stream it was given.

import { csvEscapeField, rowsToCsv } from './csv.mjs';
import { csvRowsToJsonRecords } from './csvToJson.mjs';
import { jsonToCsvRows, isPlainObject } from './jsonToCsv.mjs';
import { generateInsertStatements } from './csvToSqlInsert.mjs';
import { mergeCsvFiles } from './csvMerge.mjs';
import { CASES } from './textCaseConverter.mjs';
import { showExact } from './exactJson.mjs';
import { parseCsv } from './readCsv.mjs';
import { compareDigits, dateKey, decimalMark, natural, plainNumber, slashDateOrder, toNumber } from './sortValues.mjs';

/** A problem the visitor can fix, in words meant for them. */
export class PipeError extends Error {}

const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

// --- Reading delimited text ---------------------------------------------------

/** Blank lines are not rows. */
export function parseDelimited(text, separator) {
  return parseCsv(text, separator).filter((row) => row.length > 1 || row[0] !== '');
}

// --- Turning one kind of stream into another -------------------------------------

function tableOf(s) {
  if (s.kind === 'table') return s.rows;
  if (s.kind === 'lines') return [['line'], ...s.lines.map((l) => [l])];
  if (s.kind === 'json') {
    if (Array.isArray(s.value)) {
      if (!s.value.length) throw new PipeError('That list is empty, so there is nothing to turn into rows.');
      const { header, dataRows } = jsonToCsvRows(s.value);
      return [header, ...dataRows];
    }
    if (isPlainObject(s.value)) {
      const lists = Object.keys(s.value).filter((k) => Array.isArray(s.value[k]));
      if (lists.length) throw new PipeError(`This JSON is one object with the list inside it. Put "pick ${quote(lists[0])}" before this step.`);
      const { header, dataRows } = jsonToCsvRows([s.value]);
      return [header, ...dataRows];
    }
    throw new PipeError('This JSON is a single value, not a list of records.');
  }
  throw new PipeError(`The file is already finished as .${s.ext}. Move this step to before that one.`);
}

function linesOf(s) {
  if (s.kind === 'lines') return s.lines;
  if (s.kind === 'file') throw new PipeError(`The file is already finished as .${s.ext}. Move this step to before that one.`);
  const rows = tableOf(s);
  return rows[0].length === 1 ? rows.slice(1).map((r) => r[0]) : rowsToCsv(rows).trimEnd().split('\r\n');
}

function jsonOf(s) {
  if (s.kind === 'json') return s.value;
  if (s.kind === 'lines') return s.lines;
  return csvRowsToJsonRecords(tableOf(s));
}

const asTable = (s, rows) => ({ name: s.name, kind: 'table', rows, ...(s.decimalComma && { decimalComma: true }) });
const markOf = (s, values) => decimalMark(values.filter((v) => v.trim() !== ''), s.decimalComma ? ',' : '.');
const asLines = (s, lines) => ({ name: s.name, kind: 'lines', lines });
const finished = (s, ext, type, rest) => ({ name: s.name, kind: 'file', ext, type, ...rest });

/** How many things a stream holds, in words. */
export function describe(s) {
  if (s.kind === 'table') return `${plural(s.rows.length - 1, 'row')}, ${plural(s.rows[0].length, 'column')}`;
  if (s.kind === 'lines') return plural(s.lines.length, 'line');
  if (s.kind === 'json') return Array.isArray(s.value) ? plural(s.value.length, 'item') : 'one JSON object';
  return `a finished .${s.ext} file`;
}

/** What to save when the pipe stops here: a finished file, or the natural format for what is left. */
export function toFile(s) {
  if (s.kind === 'file') return s;
  if (s.kind === 'table') return finished(s, 'csv', 'text/csv;charset=utf-8', { text: rowsToCsv(s.rows) });
  if (s.kind === 'lines') return finished(s, 'txt', 'text/plain;charset=utf-8', { text: `${s.lines.join('\n')}\n` });
  return finished(s, 'json', 'application/json', { text: `${showExact(JSON.stringify(s.value, null, 2))}\n` });
}

// --- Columns and values ------------------------------------------------------------

function columnIndex(rows, wanted) {
  const header = rows[0];
  const exact = header.indexOf(wanted);
  if (exact !== -1) return exact;
  const loose = header.findIndex((h) => h.trim().toLowerCase() === String(wanted).trim().toLowerCase());
  if (loose !== -1) return loose;
  const names = header.slice(0, 12).map((h) => h || '(blank)').join(', ');
  throw new PipeError(`There is no column called "${wanted}". This table has: ${names}${header.length > 12 ? ', and more' : ''}.`);
}

/** `columns "a, b"` and `columns a b` both work, and so does a name with a comma in it. */
function columnList(rows, names) {
  const given = names.flatMap((n) => (rows[0].includes(n) ? [n] : n.split(',').map((x) => x.trim()).filter(Boolean)));
  if (!given.length) throw new PipeError('Name at least one column.');
  return given.map((n) => columnIndex(rows, n));
}

function sorter(s, values, as, note) {
  const filled = values.filter((v) => v.trim() !== '');
  const mark = markOf(s, values);
  let kind = as;
  if (!kind) {
    const order = filled.length ? slashDateOrder(filled) : null;
    if (order === 'unclear') note('These look like dates, but nothing shows whether the day or the month comes first, so they were sorted as text. Add --as mdy or --as dmy.');
    kind = order && order !== 'unclear' ? order : filled.length && filled.every((v) => !Number.isNaN(toNumber(v, mark))) ? 'number' : 'text';
  }
  if (kind === 'text') return { key: (v) => v, compare: (a, b) => natural.compare(a.k, b.k) };
  const key = kind === 'number' ? (v) => toNumber(v, mark) : (v) => dateKey(v, kind);
  const odd = filled.filter((v) => Number.isNaN(key(v))).length;
  if (odd) note(`${plural(odd, 'value')} could not be read as a ${kind === 'number' ? 'number' : 'date'} and went to the end.`);
  return { key, compare: (a, b) => a.k - b.k || (kind === 'number' ? compareDigits(plainNumber(a.v, mark), plainNumber(b.v, mark)) : 0) };
}

/** Exact sums: 0.1 + 0.2 is 0.3 here, because money goes through this. */
function addUp(values, mark) {
  const cleaned = values.map((v) => plainNumber(v, mark));
  const places = cleaned.reduce((most, v) => Math.max(most, (v.split('.')[1] || '').length), 0);
  let total = 0n;
  for (const v of cleaned) {
    const [whole, part = ''] = v.replace('-', '').split('.');
    const scaled = BigInt((whole || '0') + part.padEnd(places, '0'));
    total += v.startsWith('-') ? -scaled : scaled;
  }
  const digits = (total < 0n ? -total : total).toString().padStart(places + 1, '0');
  const at = digits.length - places;
  return `${total < 0n ? '-' : ''}${digits.slice(0, at)}${places ? `${mark}${digits.slice(at)}` : ''}`;
}

function matcher(text, { regex, exact, case: matchCase }) {
  if (regex) {
    let re;
    try { re = new RegExp(text, matchCase ? '' : 'i'); } catch (e) { throw new PipeError(`That pattern does not work: ${e.message}`); }
    return (v) => re.test(v);
  }
  const fold = matchCase ? (v) => v : (v) => v.toLowerCase();
  const want = fold(text);
  return exact ? (v) => fold(v).trim() === want.trim() : (v) => fold(v).includes(want);
}

const wholeNumber = (value, what) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new PipeError(`${what} needs a whole number of 1 or more.`);
  return n;
};

/** Runs `change` on every cell, or only on those in one column. The header is left alone. */
function editCells(s, column, change) {
  if (s.kind === 'lines' && !column) return asLines(s, s.lines.map(change));
  const rows = tableOf(s);
  const at = column ? columnIndex(rows, column) : -1;
  return asTable(s, [rows[0], ...rows.slice(1).map((r) => r.map((c, i) => (at === -1 || i === at ? change(c) : c)))]);
}

/** One text for a whole row, extra cells included. Empty ones at the end say nothing. */
function wholeRow(cells) {
  let end = cells.length;
  while (end > 0 && cells[end - 1] === '') end -= 1;
  return JSON.stringify(cells.slice(0, end));
}

// Blanks at either end, and the characters web pages and exports leave there
// that take up no room at all.
const EDGES = /^[\s\u200b-\u200d\u2060\ufeff]+|[\s\u200b-\u200d\u2060\ufeff]+$/g;
const trimmed = (text) => text.replace(EDGES, '');

const escapeRegExp = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// --- The steps -----------------------------------------------------------------------

const BY = { key: 'by', type: 'column', label: 'Column' };
const IN = { key: 'in', type: 'column', label: 'Only in column', none: 'any' };

/**
 * Every step a pipe can have. `args` come in order, `flags` by name. `all`
 * steps get every stream at once, the rest get one stream at a time and may
 * return several. `needs` names a library the caller has to supply in ctx.
 */
export const OPS = [
  {
    name: 'merge', group: 'Rows', label: 'Merge the files into one', all: true, args: [], flags: [],
    does: 'Puts every file into one. Tables are matched by column name, and a column missing from one file is left blank there.',
    run(streams, _, { note }) {
      if (streams.length < 2) { note('There is only one file, so there was nothing to merge.'); return streams; }
      if (streams.every((s) => s.kind === 'lines')) return [{ name: 'merged', kind: 'lines', lines: streams.flatMap((s) => s.lines) }];
      const tables = streams.map((s) => ({ name: s.name, rows: tableOf(s) }));
      const merged = mergeCsvFiles(tables, { hasHeader: true });
      merged.perFile.filter((f) => f.missingColumns.length).forEach((f) => note(`${f.name} has no ${f.missingColumns.length === 1 ? 'column' : 'columns'} called ${f.missingColumns.slice(0, 4).map((c) => `"${c}"`).join(', ')}${f.missingColumns.length > 4 ? ' and more' : ''}, so ${f.missingColumns.length === 1 ? 'it is' : 'they are'} blank for those rows.`));
      return [asTable({ name: 'merged', decimalComma: streams.every((s) => s.decimalComma) }, [merged.headers, ...merged.rows])];
    },
  },
  {
    name: 'filter', group: 'Rows', label: 'Keep rows that match', args: [{ key: 'text', type: 'text', label: 'Containing', optional: true }],
    flags: [IN, { key: 'not', type: 'bool', label: 'Keep the others instead' }, { key: 'exact', type: 'bool', label: 'The whole value' }, { key: 'above', type: 'text', label: 'Above' }, { key: 'below', type: 'text', label: 'Below' }, { key: 'case', type: 'bool', label: 'Match capitals' }, { key: 'regex', type: 'bool', label: 'Text is a pattern' }],
    does: 'Keeps the rows that contain the text. With --in it looks at one column only, and --above or --below compare numbers. --not keeps everything else. Capitals are ignored unless you add --case.',
    run(s, o) {
      if (o.text === undefined && o.above === undefined && o.below === undefined) throw new PipeError('Say what to look for, for example: filter Chicago --in city');
      const tests = [];
      const rows = s.kind === 'lines' && !o.in ? null : tableOf(s);
      const at = o.in ? columnIndex(rows, o.in) : -1;
      if (o.text !== undefined) tests.push(matcher(o.text, o));
      for (const [flag, sign] of [['above', 1], ['below', -1]]) {
        if (o[flag] === undefined) continue;
        if (!o.in) throw new PipeError(`--${flag} needs a column to look in, for example: filter --in amount --${flag} 100`);
        const mark = markOf(s, rows.slice(1).map((r) => r[at] ?? ''));
        const [here, plain] = [toNumber(o[flag], mark), toNumber(o[flag])];
        const limit = Number.isNaN(here) ? plain : here;
        if (Number.isNaN(limit)) throw new PipeError(`--${flag} needs a number.`);
        tests.push((v) => (toNumber(v, mark) - limit) * sign > 0);
      }
      const keep = (values) => tests.every((test) => values.some(test)) !== !!o.not;
      if (!rows) return asLines(s, s.lines.filter((l) => keep([l])));
      return asTable(s, [rows[0], ...rows.slice(1).filter((r) => keep(at === -1 ? r : [r[at] ?? '']))]);
    },
  },
  {
    name: 'dedupe', group: 'Rows', label: 'Remove duplicates', args: [], flags: [{ ...BY, label: 'Judge by', none: 'the whole row' }, { key: 'case', type: 'bool', label: 'Match capitals' }],
    does: 'Removes repeated rows and keeps the first. With --by, two rows are duplicates when that one column matches. Capitals and outer spaces are ignored unless you add --case.',
    run(s, o) {
      const fold = o.case ? (v) => v : (v) => v.trim().toLowerCase();
      const seen = new Set();
      const first = (key) => !seen.has(key) && seen.add(key);
      if (s.kind === 'lines' && !o.by) return asLines(s, s.lines.filter((l) => first(fold(l))));
      const rows = tableOf(s);
      const at = o.by ? columnIndex(rows, o.by) : -1;
      return asTable(s, [rows[0], ...rows.slice(1).filter((r) => first(at === -1 ? wholeRow(r.map(fold)) : fold(r[at] ?? '')))]);
    },
  },
  {
    name: 'sort', group: 'Rows', label: 'Put in order', args: [], flags: [{ ...BY, none: 'the first' }, { key: 'desc', type: 'bool', label: 'Largest or Z first' }, { key: 'as', type: 'choice', label: 'Treat as', none: 'work it out', choices: ['number', 'text', 'mdy', 'dmy'] }],
    does: 'Sorts by a column. Numbers, money and dates are recognized. Text sorts the way a person would, so item 9 comes before item 10. Blanks go last.',
    run(s, o, { note }) {
      const lines = s.kind === 'lines' && !o.by;
      const rows = lines ? null : tableOf(s);
      const at = lines || !o.by ? 0 : columnIndex(rows, o.by);
      const items = lines ? s.lines : rows.slice(1);
      const valueOf = lines ? (l) => l : (r) => r[at] ?? '';
      const { key, compare } = sorter(s, items.map(valueOf), o.as, note);
      const keyed = items.map((item) => ({ item, v: valueOf(item), k: key(valueOf(item)), blank: valueOf(item).trim() === '' }));
      const last = (x) => x.blank || Number.isNaN(x.k);
      keyed.sort((a, b) => (last(a) - last(b)) || (last(a) ? 0 : compare(a, b) * (o.desc ? -1 : 1)));
      const sorted = keyed.map((x) => x.item);
      return lines ? asLines(s, sorted) : asTable(s, [rows[0], ...sorted]);
    },
  },
  {
    name: 'head', group: 'Rows', label: 'Keep the first rows', args: [{ key: 'n', type: 'number', label: 'How many', fallback: '10' }], flags: [],
    does: 'Keeps the first rows, ten if you do not say how many.',
    run(s, o) { const n = wholeNumber(o.n ?? 10, 'head'); return s.kind === 'lines' ? asLines(s, s.lines.slice(0, n)) : asTable(s, tableOf(s).slice(0, n + 1)); },
  },
  {
    name: 'tail', group: 'Rows', label: 'Keep the last rows', args: [{ key: 'n', type: 'number', label: 'How many', fallback: '10' }], flags: [],
    does: 'Keeps the last rows, ten if you do not say how many.',
    run(s, o) {
      const n = wholeNumber(o.n ?? 10, 'tail');
      if (s.kind === 'lines') return asLines(s, s.lines.slice(-n));
      const rows = tableOf(s);
      return asTable(s, [rows[0], ...rows.slice(1).slice(-n)]);
    },
  },
  {
    name: 'split', group: 'Rows', label: 'Split into several files', args: [{ key: 'n', type: 'number', label: 'Rows in each', optional: true }], flags: [{ ...BY, label: 'Or one file per value of', none: '(no column)' }],
    does: 'Cuts one file into many, each with the number of rows you give. With --by you get one file for every different value in a column. They download as a zip.',
    run(s, o) {
      const parts = new Map();
      const lines = s.kind === 'lines' && !o.by;
      const rows = lines ? null : tableOf(s);
      const body = lines ? s.lines : rows.slice(1);
      if (o.by) {
        const at = columnIndex(rows, o.by);
        for (const r of body) {
          const value = (r[at] ?? '').trim() || 'blank';
          if (!parts.has(value)) parts.set(value, []);
          parts.get(value).push(r);
        }
      } else {
        if (o.n === undefined) throw new PipeError('Say how many rows go in each file, for example: split 1000');
        const n = wholeNumber(o.n, 'split');
        for (let i = 0; i < body.length; i += n) parts.set(String(i / n + 1), body.slice(i, i + n));
      }
      if (parts.size > 1000) throw new PipeError(`That would make ${plural(parts.size, 'file')}. The limit is 1,000.`);
      const used = new Set();
      return [...parts].map(([value, part]) => {
        const base = `${s.name}-${value.replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^[-.]+|-+$/g, '').slice(0, 60) || 'other'}`;
        let name = base;
        for (let k = 2; used.has(name.toLowerCase()); k += 1) name = `${base}-${k}`;
        used.add(name.toLowerCase());
        return lines ? asLines({ name }, part) : asTable({ ...s, name }, [rows[0], ...part]);
      });
    },
  },
  {
    name: 'columns', group: 'Columns', label: 'Keep only some columns', args: [{ key: 'names', type: 'columns', label: 'Columns, in the order you want' }], flags: [],
    does: 'Keeps the columns you name, in the order you name them.',
    run(s, o) { const rows = tableOf(s); const at = columnList(rows, o.names || []); return asTable(s, rows.map((r) => at.map((i) => r[i] ?? ''))); },
  },
  {
    name: 'drop', group: 'Columns', label: 'Remove columns', args: [{ key: 'names', type: 'columns', label: 'Columns to remove' }], flags: [],
    does: 'Removes the columns you name and keeps the rest.',
    run(s, o) {
      const rows = tableOf(s);
      const gone = new Set(columnList(rows, o.names || []));
      if (gone.size === rows[0].length) throw new PipeError('That would remove every column.');
      return asTable(s, rows.map((r) => rows[0].map((_, i) => r[i] ?? '').filter((_, i) => !gone.has(i))));
    },
  },
  {
    name: 'rename', group: 'Columns', label: 'Rename a column', args: [{ key: 'from', type: 'column', label: 'Column' }, { key: 'to', type: 'text', label: 'New name' }], flags: [],
    does: 'Gives a column a new name.',
    run(s, o) {
      if (!o.from || o.to === undefined) throw new PipeError('Give the old name and the new one, for example: rename "First Name" first_name');
      const rows = tableOf(s);
      const at = columnIndex(rows, o.from);
      return asTable(s, [rows[0].map((h, i) => (i === at ? o.to : h)), ...rows.slice(1)]);
    },
  },
  {
    name: 'transpose', group: 'Columns', label: 'Swap rows and columns', args: [], flags: [],
    does: 'Turns every row into a column and every column into a row.',
    run(s) { const rows = tableOf(s); const width = rows.reduce((most, r) => Math.max(most, r.length), 0); return asTable(s, Array.from({ length: width }, (_, i) => rows.map((r) => r[i] ?? ''))); },
  },
  {
    name: 'count', group: 'Work it out', label: 'Count how often each value appears', args: [], flags: [{ ...BY, none: 'the whole row' }],
    does: 'Counts how often each value in a column appears, most common first. Without --by it counts whole rows or lines.',
    run(s, o) {
      const lines = s.kind === 'lines' && !o.by;
      const rows = lines ? null : tableOf(s);
      const at = o.by ? columnIndex(rows, o.by) : -1;
      const values = lines ? s.lines : rows.slice(1).map((r) => (at === -1 ? rowsToPlainCsv([r]).trimEnd() : r[at] ?? ''));
      const tally = new Map();
      values.forEach((v) => tally.set(v, (tally.get(v) || 0) + 1));
      return asTable(s, [[at === -1 ? (lines ? 'line' : 'row') : rows[0][at], 'count'], ...[...tally].sort((a, b) => b[1] - a[1]).map(([v, n]) => [v, String(n)])]);
    },
  },
  {
    name: 'sum', group: 'Work it out', label: 'Add up a column', args: [{ key: 'column', type: 'column', label: 'Add up' }], flags: [{ ...BY, label: 'For each', none: 'one total' }],
    does: 'Adds up a column of numbers. With --by you get one total for each value in another column. Sums are exact to the cent.',
    run(s, o, { note }) {
      const rows = tableOf(s);
      if (!o.column) throw new PipeError('Say which column to add up, for example: sum amount --by city');
      const at = columnIndex(rows, o.column);
      const by = o.by ? columnIndex(rows, o.by) : -1;
      const mark = markOf(s, rows.slice(1).map((r) => r[at] ?? ''));
      const groups = new Map();
      let skipped = 0;
      for (const r of rows.slice(1)) {
        const value = r[at] ?? '';
        const key = by === -1 ? '' : r[by] ?? '';
        if (!groups.has(key)) groups.set(key, []);
        if (value.trim() === '') continue;
        if (Number.isNaN(toNumber(value, mark))) skipped += 1; else groups.get(key).push(value);
      }
      if (skipped) note(`${plural(skipped, 'cell')} in "${rows[0][at]}" ${skipped === 1 ? 'was not a number and was' : 'were not numbers and were'} left out.`);
      const totals = [...groups].map(([key, values]) => [key, addUp(values, mark)]);
      return asTable(s, by === -1 ? [[rows[0][at]], ...totals.map((t) => [t[1]])] : [[rows[0][by], rows[0][at]], ...totals]);
    },
  },
  {
    name: 'trim', group: 'Clean up', label: 'Trim stray spaces', args: [], flags: [],
    does: 'Removes spaces from the start and end of every value, including the invisible kind copied from web pages.',
    run(s) {
      if (s.kind === 'lines') return asLines(s, s.lines.map(trimmed));
      return asTable(s, tableOf(s).map((r) => r.map(trimmed)));
    },
  },
  {
    name: 'replace', group: 'Clean up', label: 'Find and replace', args: [{ key: 'find', type: 'text', label: 'Find' }, { key: 'with', type: 'text', label: 'Replace with', fallback: '' }],
    flags: [IN, { key: 'case', type: 'bool', label: 'Match capitals' }, { key: 'regex', type: 'bool', label: 'Find is a pattern' }],
    does: 'Replaces text everywhere, or in one column with --in. Leave the second part empty ("") to delete it. Capitals are ignored unless you add --case.',
    run(s, o) {
      if (!o.find) throw new PipeError('Say what to find and what to put there, for example: replace "St." "Street"');
      let re;
      try { re = new RegExp(o.regex ? o.find : escapeRegExp(o.find), o.case ? 'g' : 'gi'); } catch (e) { throw new PipeError(`That pattern does not work: ${e.message}`); }
      const put = o.with ?? '';
      return editCells(s, o.in, (c) => c.replace(re, o.regex ? put : () => put));
    },
  },
  {
    name: 'case', group: 'Clean up', label: 'Change capitals', args: [{ key: 'style', type: 'choice', label: 'Style', choices: CASES.map((c) => c.key) }], flags: [IN],
    does: `Changes capitals: ${CASES.map((c) => c.key).join(', ')}.`,
    run(s, o) {
      const style = CASES.find((c) => c.key === o.style);
      if (!style) throw new PipeError(`Choose one of: ${CASES.map((c) => c.key).join(', ')}. For example: case lower --in email`);
      return editCells(s, o.in, style.fn);
    },
  },
  {
    name: 'pick', group: 'Clean up', label: 'Go inside the JSON', args: [{ key: 'path', type: 'text', label: 'Path' }], flags: [],
    does: 'For JSON where the list you want sits inside something else. "pick data.items" goes to items inside data.',
    run(s, o) {
      if (s.kind !== 'json') throw new PipeError('pick only works on JSON, straight after it is read.');
      if (!o.path) throw new PipeError('Say where to go, for example: pick data.items');
      let value = s.value;
      for (const part of o.path.split('.')) {
        const here = value;
        value = value !== null && typeof value === 'object' && Object.hasOwn(value, part) ? value[part] : undefined;
        if (value === undefined) {
          const names = isPlainObject(here) ? Object.keys(here).slice(0, 12).join(', ') : '';
          throw new PipeError(`There is no "${part}" there.${names ? ` You can pick: ${names}.` : ''}`);
        }
      }
      return { name: s.name, kind: 'json', value };
    },
  },
  {
    name: 'to-csv', group: 'Save as', label: 'CSV', args: [], flags: [{ key: 'semicolon', type: 'bool', label: 'Semicolons between values' }],
    does: 'Saves a CSV. --semicolon suits Excel in countries that write 1,5 for one and a half.',
    run(s, o) {
      const rows = tableOf(s);
      return finished(s, 'csv', 'text/csv;charset=utf-8', { text: o.semicolon ? delimited(rows.map((r) => r.map(guardFormula)), ';') : rowsToCsv(rows) });
    },
  },
  {
    name: 'to-xlsx', group: 'Save as', label: 'Excel', args: [], flags: [],
    does: 'Saves a real Excel workbook, with number columns as numbers.',
    run(s) { return finished(s, 'xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', { rows: tableOf(s) }); },
  },
  {
    name: 'to-json', group: 'Save as', label: 'JSON', args: [], flags: [{ key: 'compact', type: 'bool', label: 'All on one line' }, { key: 'lines', type: 'bool', label: 'One record per line' }],
    does: 'Saves JSON, one object per row. --lines writes one record per line (NDJSON) and --compact leaves out the spaces.',
    run(s, o) {
      const value = jsonOf(s);
      if (o.lines) {
        if (!Array.isArray(value)) throw new PipeError('--lines needs a list of records.');
        return finished(s, 'ndjson', 'application/x-ndjson', { text: `${value.map((v) => showExact(JSON.stringify(v))).join('\n')}\n` });
      }
      return finished(s, 'json', 'application/json', { text: showExact(o.compact ? JSON.stringify(value) : `${JSON.stringify(value, null, 2)}\n`) });
    },
  },
  {
    name: 'to-yaml', group: 'Save as', label: 'YAML', args: [], flags: [], needs: 'yaml',
    does: 'Saves YAML.',
    run(s, _, { yaml }) { return finished(s, 'yaml', 'application/yaml', { text: showExact(yaml.dump(jsonOf(s), { lineWidth: -1 })) }); },
  },
  {
    name: 'to-sql', group: 'Save as', label: 'SQL', args: [], flags: [{ key: 'table', type: 'text', label: 'Table name' }, { key: 'for', type: 'choice', label: 'Database', none: 'default (mysql)', choices: ['mysql', 'postgres', 'sqlserver', 'oracle'] }],
    does: 'Saves INSERT statements for MySQL, PostgreSQL, SQL Server or Oracle.',
    run(s, o) {
      const made = generateInsertStatements(tableOf(s), { tableName: o.table || s.name, dialect: o.for || 'mysql' });
      if (!made.ok) throw new PipeError(made.error);
      return finished(s, 'sql', 'application/sql', { text: `${made.sql.trimEnd()}\n` });
    },
  },
  {
    name: 'to-markdown', group: 'Save as', label: 'Markdown table', args: [], flags: [],
    does: 'Saves a table to paste into GitHub, Notion or a README.',
    run(s) {
      const rows = tableOf(s);
      const line = (cells) => `| ${cells.map((c) => String(c ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>')).join(' | ')} |`;
      return finished(s, 'md', 'text/markdown;charset=utf-8', { text: `${[line(rows[0]), line(rows[0].map(() => '---')), ...rows.slice(1).map((r) => line(rows[0].map((_, i) => r[i])))].join('\n')}\n` });
    },
  },
  {
    name: 'to-text', group: 'Save as', label: 'Plain text', args: [], flags: [],
    does: 'Saves plain lines. A table with one column becomes just its values.',
    run(s) { return finished(s, 'txt', 'text/plain;charset=utf-8', { text: `${linesOf(s).join('\n')}\n` }); },
  },
];

export const OP_BY_NAME = Object.fromEntries(OPS.map((op) => [op.name, op]));

/** The same guard csv.mjs applies: a value a spreadsheet would run as a formula gets a leading quote. */
function guardFormula(value) {
  const safe = csvEscapeField(value);
  const text = String(value ?? '');
  return safe.replace(/^"/, '').startsWith("'") && !text.startsWith("'") ? `'${text}` : text;
}

/** CSV for our own parser to read back: no formula guard, because nothing opens it in Excel. */
function rowsToPlainCsv(rows) { return delimited(rows, ','); }
function delimited(rows, delimiter) {
  const cell = (c) => { const t = String(c ?? ''); return /["\r\n]/.test(t) || t.includes(delimiter) ? `"${t.replace(/"/g, '""')}"` : t; };
  return `${rows.map((r) => r.map(cell).join(delimiter)).join('\r\n')}\r\n`;
}

// What people type from habit, and the name it has here.
const HABITS = {
  grep: 'filter', where: 'filter', search: 'filter', uniq: 'dedupe', unique: 'dedupe', distinct: 'dedupe', cut: 'columns', select: 'columns', keep: 'columns',
  remove: 'drop', cat: 'merge', concat: 'merge', join: 'merge', combine: 'merge', order: 'sort', limit: 'head', first: 'head', last: 'tail', top: 'head',
  sed: 'replace', tr: 'replace', upper: 'case', lower: 'case', group: 'count', total: 'sum', strip: 'trim', wc: 'count', flip: 'transpose', chunk: 'split',
  csv: 'to-csv', excel: 'to-xlsx', xlsx: 'to-xlsx', 'to-excel': 'to-xlsx', json: 'to-json', yaml: 'to-yaml', sql: 'to-sql', markdown: 'to-markdown', 'to-md': 'to-markdown', md: 'to-markdown', jq: 'pick', get: 'pick',
};

// --- The line of text -----------------------------------------------------------------

function words(text) {
  const out = [];
  const re = /\s*(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|(\|)|([^\s|"']+))/gy;
  let m;
  let at = 0;
  while ((m = re.exec(text))) {
    at = re.lastIndex;
    if (m[3]) out.push({ pipe: true });
    else out.push({ text: m[1] !== undefined ? m[1].replace(/\\(["\\])/g, '$1') : m[2] ?? m[4], quoted: m[4] === undefined });
  }
  if (text.slice(at).trim()) throw new PipeError('There is a quote mark with no partner.');
  return out;
}

/**
 * @param {string} text the line as typed.
 * @returns {{op:string, opts:object}[]}
 * @throws {PipeError} with `.index`, the step that is wrong.
 */
export function parsePipe(text) {
  const groups = [[]];
  for (const w of words(text)) {
    if (w.pipe) groups.push([]); else groups[groups.length - 1].push(w);
  }
  if (groups.length === 1 && !groups[0].length) return [];
  return groups.map((group, index) => {
    const fail = (message) => { throw Object.assign(new PipeError(message), { index }); };
    if (!group.length) fail(index === groups.length - 1 ? 'Add a step after the last |' : 'There is nothing between two | signs.');
    const [name, ...rest] = group;
    const op = OP_BY_NAME[name.text.toLowerCase()];
    if (!op) {
      const guess = HABITS[name.text.toLowerCase()] || OPS.find((o) => o.name.startsWith(name.text.toLowerCase()))?.name;
      fail(`There is no step called "${name.text}".${guess ? ` Did you mean ${guess}?` : ''}`);
    }
    const opts = {};
    const plain = [];
    for (let i = 0; i < rest.length; i += 1) {
      const word = rest[i];
      if (word.quoted || !/^--[a-z]/i.test(word.text)) { plain.push(word.text); continue; }
      const [key, inline] = word.text.slice(2).split(/=(.*)/s);
      const flag = op.flags.find((f) => f.key === key.toLowerCase());
      if (!flag) fail(`${op.name} has no option --${key}.${op.flags.length ? ` It has: ${op.flags.map((f) => `--${f.key}`).join(', ')}.` : ''}`);
      if (flag.type === 'bool') { opts[flag.key] = true; continue; }
      const value = inline !== undefined ? inline : rest[i + 1] && (i += 1, rest[i].text);
      if (value === undefined) fail(`--${key} needs something after it.`);
      if (flag.choices && !flag.choices.includes(value)) fail(`--${key} can be: ${flag.choices.join(', ')}.`);
      opts[flag.key] = value;
    }
    op.args.forEach((arg, i) => {
      if (arg.type === 'columns') { if (plain.length) opts[arg.key] = plain.splice(0); } else if (plain[i] !== undefined) opts[arg.key] = plain[i];
    });
    if (plain.length > op.args.length) fail(`${op.name} does not know what to do with "${plain[op.args.length]}". Put text with spaces in quotes.`);
    return { op: op.name, opts };
  });
}

function quote(value) {
  const t = String(value);
  return t === '' || /[\s|"'\\]/.test(t) || t.startsWith('--') ? `"${t.replace(/(["\\])/g, '\\$1')}"` : t;
}

/** The inverse of parsePipe: one tidy line. */
export function formatPipe(steps) {
  return steps.map(({ op, opts }) => {
    const spec = OP_BY_NAME[op];
    const out = [op];
    const args = spec.args.map((a) => opts[a.key]);
    // An empty first argument still has to hold its place if a later one is set.
    const lastSet = args.reduce((last, v, i) => (v === undefined ? last : i), -1);
    args.slice(0, lastSet + 1).forEach((v) => out.push(...(Array.isArray(v) ? v.map(quote) : [quote(v ?? '')])));
    spec.flags.forEach((f) => {
      const v = opts[f.key];
      if (v === undefined || v === false || (v === '' && f.type !== 'text')) return;
      out.push(f.type === 'bool' ? `--${f.key}` : `--${f.key} ${quote(v)}`);
    });
    return out.join(' ');
  }).join(' | ');
}

// --- Running it -------------------------------------------------------------------------

/**
 * @param {object[]} inputs the streams to start with.
 * @param {{op:string, opts:object}[]} steps
 * @param {object} [ctx] libraries some steps need, such as { yaml }.
 * @param {{inputs:object[], steps:object[], stages:object[]}} [before] the last
 *   run. Steps up to the first difference are not done again.
 * @returns {{inputs:object[], steps:object[], stages:{streams:object[], notes:string[]}[],
 *   error: {index:number, message:string}|null}}
 */
export function runPipe(inputs, steps, ctx = {}, before = null) {
  const stages = [];
  let streams = inputs;
  let same = !!before && before.inputs === inputs;
  for (let index = 0; index < steps.length; index += 1) {
    same = same && !!before.stages[index] && JSON.stringify(before.steps[index]) === JSON.stringify(steps[index]);
    if (same) {
      stages.push(before.stages[index]);
      streams = before.stages[index].streams;
      continue;
    }
    const op = OP_BY_NAME[steps[index].op];
    const notes = new Set();
    const tools = { ...ctx, note: (text) => notes.add(text) };
    try {
      streams = op.all ? op.run(streams, steps[index].opts, tools) : streams.flatMap((s) => op.run(s, steps[index].opts, tools));
    } catch (err) {
      const message = err instanceof PipeError ? err.message : `This step failed on your data: ${err.message}`;
      return { inputs, steps, stages, error: { index, message } };
    }
    stages.push({ streams, notes: [...notes] });
  }
  return { inputs, steps, stages, error: null };
}
