/**
 * Sorts a list or a CSV by a chosen column. Rows are moved, never rewritten:
 * each one comes out with the quotes and separators it came in with. A plain
 * list is a CSV with one column, so both take the same path.
 */

import { detectSeparator, parseCsv, splitRecords } from './readCsv.mjs';
import { compareDigits, dateKey, decimalMark, isDate, natural, plainNumber, slashDateOrder, toNumber } from './sortValues.mjs';

export { splitRecords as splitLines };

/**
 * @param {string[]} lines
 * @returns {string} lines rejoined with '\n' plus one trailing newline.
 */
export function joinLines(lines) {
  return lines.length ? lines.join('\n') + '\n' : '';
}

/** @returns {string[]} one row's cells. */
export function parseCsvLine(line, separator = ',') {
  return parseCsv(line, separator)[0] || [''];
}

/** The comma in March 15, 2026 is part of the date, so a list of those has one column. */
function isDateList(lines) {
  const [first, ...rest] = lines.filter((line) => line.trim() !== '');
  return first !== undefined && rest.every(isDate) && (isDate(first) || (rest.length > 0 && !first.includes(',')));
}

function separatorOf(lines) {
  const sample = lines.slice(0, 500);
  return isDateList(sample) ? '\t' : detectSeparator(sample.join('\n'));
}

/** @returns {number} the widest row's cell count, and 1 for no rows at all. */
export function columnCount(lines, separator = separatorOf(lines)) {
  return lines.reduce((max, line) => Math.max(max, parseCsvLine(line, separator).length), 1);
}

/**
 * Numbers or dates only when every filled cell is one: sorting half a column
 * by value would put the other half somewhere no one expects.
 *
 * @param {string[]} values the column, without its header.
 * @param {'.'|','} [mark] the decimal mark it uses.
 * @returns {'numeric'|'named'|'mdy'|'dmy'|'alpha'} 'named' is Mar 5, 2026.
 */
export function detectColumnType(values, mark = decimalMark(values)) {
  const filled = values.filter((v) => v.trim() !== '');
  if (!filled.length) return 'alpha';
  if (filled.every((v) => !Number.isNaN(toNumber(v, mark)))) return 'numeric';
  const order = slashDateOrder(filled);
  // 03/04/2026 with nothing to settle it: the page says which way it was read.
  return order === 'unclear' ? 'mdy' : order || 'alpha';
}

/**
 * @param {string[]} lines every row, in its original order.
 * @param {{
 *   column?: number,
 *   order?: 'asc'|'desc',
 *   type?: 'auto'|'numeric'|'alpha'|'mdy'|'dmy',
 *   hasHeader?: boolean,
 *   caseSensitive?: boolean,
 *   separator?: string,
 * }} [opts]
 *   hasHeader keeps the first row on top. Blank cells, and values that cannot
 *   be read as the chosen type, go last in either direction.
 * @returns {{
 *   sorted: string[],
 *   header: string|null,
 *   columnCount: number,
 *   resolvedType: 'numeric'|'alpha'|'named'|'mdy'|'dmy',
 *   totalCount: number,
 *   separator: string,
 * }}
 */
export function sortLines(lines, opts = {}) {
  const {
    column = 0, order = 'asc', type = 'auto', hasHeader = false, caseSensitive = false, separator = separatorOf(lines),
  } = opts;
  const header = hasHeader && lines.length ? lines[0] : null;
  const body = hasHeader ? lines.slice(1) : lines;
  const count = columnCount(lines, separator);
  const at = Math.max(0, Math.min(column, count - 1));
  const values = body.map((line) => parseCsvLine(line, separator)[at] ?? '');
  // A file with semicolons comes from a place that writes 1,50.
  const mark = decimalMark(values.filter((v) => v.trim() !== ''), separator === ';' ? ',' : '.');
  const resolvedType = type === 'auto' ? detectColumnType(values, mark) : type;

  const text = resolvedType === 'alpha';
  const keyOf = text ? (v) => v : resolvedType === 'numeric' ? (v) => toNumber(v, mark) : (v) => dateKey(v, resolvedType);
  const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const inOrder = text && !caseSensitive ? natural.compare : byCode;
  // Order numbers longer than 16 digits look alike to JavaScript.
  const tie = (a, b) => (resolvedType === 'numeric' ? compareDigits(plainNumber(a, mark), plainNumber(b, mark)) : 0);
  const direction = order === 'desc' ? -1 : 1;
  const rows = body.map((line, i) => ({ line, value: values[i], key: keyOf(values[i]), last: values[i].trim() === '' }));
  if (!text) for (const row of rows) row.last = Number.isNaN(row.key);
  rows.sort((a, b) => (a.last - b.last) || (a.last ? 0 : (inOrder(a.key, b.key) || tie(a.value, b.value)) * direction));

  const sorted = rows.map((row) => row.line);
  return {
    sorted: header === null ? sorted : [header, ...sorted],
    header,
    columnCount: count,
    resolvedType,
    totalCount: body.length,
    separator,
  };
}
