/**
 * Transposes a CSV/TSV/plain-text table: every row becomes a column and
 * every column becomes a row -- the shared logic behind the "transpose CSV"
 * tool. Pure data in, pure data out -- no DOM -- directly unit-testable in
 * Node (test/transposeCsv.test.mjs) and loaded client-side the same way
 * every other src/pure/*.mjs module is.
 *
 * BLANK-ROW HANDLING: a fully blank input line (every cell empty) is
 * dropped before transposing by default, same treatment csvMerge.mjs's
 * mergeCsvFiles gives blank rows -- otherwise a single stray blank line at
 * the end of an export would become an entire extra output column of empty
 * cells. Set skipBlankRows: false to keep a literal 1:1 transpose instead.
 *
 * RAGGED INPUT: a source table doesn't have to be rectangular -- a short
 * row is padded with '' up to the widest row's length before transposing,
 * so the result is always rectangular (every output row has exactly as
 * many cells as there were input rows).
 */

import { parseCsv } from './readCsv.mjs';

export { parseCsv };

/**
 * @param {string[]} row
 * @returns {boolean} true if every field is empty (or whitespace-only).
 */
function isBlankRow(row) {
  return row.every((cell) => String(cell).trim() === '');
}

/**
 * @param {string[][]} rows every row, in original order.
 * @returns {string[][]} the transpose: output[c][r] === rows[r][c]. Ragged
 *   rows are padded with '' up to the widest row's length first, so every
 *   output row comes out exactly `rows.length` cells wide. An empty `rows`
 *   array (or one containing only zero-length rows) returns [].
 */
export function transposeRows(rows) {
  const maxCols = rows.reduce((max, r) => Math.max(max, r.length), 0);
  if (maxCols === 0) return [];
  const out = [];
  for (let c = 0; c < maxCols; c += 1) {
    const newRow = [];
    for (let r = 0; r < rows.length; r += 1) {
      newRow.push(c < rows[r].length ? rows[r][c] : '');
    }
    out.push(newRow);
  }
  return out;
}

/**
 * @param {string} text raw CSV/text file content, any line-ending
 *   convention.
 * @param {{skipBlankRows?: boolean}} [opts] skipBlankRows (default true):
 *   drop input rows whose every cell is empty/whitespace-only before
 *   transposing (see file header for why).
 * @returns {{ transposed: string[][], inputRowCount: number }}
 *   transposed.length is the ORIGINAL column count (0 if there was no
 *   input); each row in transposed is `inputRowCount` cells wide -- so a
 *   caller never needs a separate "output shape" field, only these two.
 */
export function transposeCsv(text, opts = {}) {
  const { skipBlankRows = true } = opts;
  let rows = parseCsv(text);
  if (skipBlankRows) rows = rows.filter((r) => !isBlankRow(r));
  return {
    transposed: transposeRows(rows),
    inputRowCount: rows.length,
  };
}
