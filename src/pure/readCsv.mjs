// One reader for every tool that takes a CSV. The files people have are not
// all comma-separated: Excel writes semicolons wherever the comma is the
// decimal point, and cells copied out of a spreadsheet arrive with tabs.

// The comma comes last: where another one fits every row as well, a comma is
// the decimal mark in 1,50 or part of the text.
const SEPARATORS = [';', '\t', '|', ','];

/** Every row, a blank line being [''], with quotes and doubled quotes resolved. */
function read(text, separator) {
  const rows = [];
  let row = [];
  let i = 0;
  while (i < text.length) {
    let cell = '';
    if (text[i] === '"') {
      i += 1;
      for (;;) {
        const quote = text.indexOf('"', i);
        if (quote === -1) { cell += text.slice(i); i = text.length; break; }
        cell += text.slice(i, quote);
        i = quote + 1;
        if (text[i] !== '"') break;
        cell += '"';
        i += 1;
      }
    }
    const from = i;
    while (i < text.length && text[i] !== separator && text[i] !== '\n' && text[i] !== '\r') i += 1;
    row.push(cell + text.slice(from, i));
    if (text[i] === separator) {
      i += 1;
      if (i < text.length) continue;
      row.push(''); // the file ends on a separator
    } else if (text[i] === '\r' && text[i + 1] === '\n') i += 2;
    else i += 1;
    rows.push(row);
    row = [];
  }
  return rows;
}

const HINT = /^sep=(.)(?:\r\n|\n|\r|$)/i; // a first line Excel understands, and writes in some languages
const clean = (text) => String(text ?? '').replace(/^\ufeff/, '');

/**
 * The separator that gives every row the same number of cells. If none does,
 * the one the header uses most. A comma when there is nothing to go on.
 */
export function detectSeparator(text) {
  const src = clean(text);
  const hint = HINT.exec(src);
  if (hint) return hint[1];
  const sample = src.slice(0, 65536);
  let best = { separator: ',', even: false, cells: 1 };
  for (const separator of SEPARATORS) {
    let rows = read(sample, separator).filter((r) => r.length > 1 || r[0].trim() !== '');
    if (sample.length < src.length) rows = rows.slice(0, -1);
    if (!rows.length || rows[0].length < 2) continue;
    if (rows.filter((r) => r.length > 1).length * 2 < rows.length) continue;
    // A cell with half a pair of quotes was cut through the middle.
    const even = rows.every((r) => r.length === rows[0].length && r.every((c) => (c.split('"').length - 1) % 2 === 0));
    const found = { separator, even, cells: rows[0].length };
    if (best.cells === 1 || found.even > best.even || (!found.even && !best.even && found.cells > best.cells)) best = found;
  }
  return best.separator;
}

/**
 * @param {string} text
 * @param {string} [separator] worked out from the text when left out.
 * @returns {string[][]}
 */
export function parseCsv(text, separator = detectSeparator(text)) {
  return read(clean(text).replace(HINT, ''), separator);
}

/** The "sep=;" line some files start with, or ''. It says how to read the file and is not a row. */
export function separatorHint(text) {
  const hint = HINT.exec(clean(text));
  return hint ? hint[0].trimEnd() || hint[0] : '';
}

/**
 * What to write the answer with. Semicolons stay, because the Excel that made
 * them would open a comma file as one column. Anything else becomes a comma.
 */
export function outputSeparator(text) {
  return detectSeparator(text) === ';' ? ';' : ',';
}

/**
 * The text cut into rows without touching them. A line break inside a quoted
 * cell does not end a row; a stray quote mark in ordinary text changes nothing.
 */
export function splitRecords(text, separator = detectSeparator(text)) {
  const src = clean(text).replace(HINT, '').replace(/\r\n?/g, '\n');
  if (src === '') return [];
  const records = [];
  let start = 0;
  let i = 0;
  while (i < src.length) {
    if (src[i] === '"') {
      let end = i + 1;
      while (end < src.length && (src[end] !== '"' || src[end + 1] === '"')) end += src[end] === '"' ? 2 : 1;
      const after = src[end + 1];
      if (end < src.length && (after === undefined || after === '\n' || after === separator)) i = end + 1;
    }
    while (i < src.length && src[i] !== separator && src[i] !== '\n') i += 1;
    if (src[i] === '\n') { records.push(src.slice(start, i)); start = i + 1; }
    i += 1;
  }
  if (start < src.length) records.push(src.slice(start));
  return records;
}
