/**
 * RFC 4180 CSV serialization. Pure data in, pure data out -- no DOM, no
 * pdf.js -- directly unit-testable in Node (test/csv.test.mjs) and loaded
 * client-side the same way src/pure/pageRange.mjs already is.
 */

/**
 * A leading '=', '+', '@', TAB, or CR makes Excel/Sheets/LibreOffice
 * interpret the cell as a formula when the CSV is opened -- the OWASP
 * "CSV Injection" class. RFC 4180 quoting alone does not neutralize this:
 * a formula-injection payload rarely contains a comma/quote/CR/LF itself,
 * so it can sail through csvEscapeField's quoting check untouched.
 */
const DANGEROUS_LEADING_CHAR_RE = /^[=+@\t\r]/;

/**
 * Values that start with one of those characters and still cannot do
 * anything: a negative amount (-5, -$45.10, -1.234,56 €, -1e5), a phone number ("+44 20 7946 0958"), a lone
 * dash standing for "nothing here", and an @handle. A formula needs a name, a
 * bracket or a pipe to cause harm, and none of these can hold one. Marking
 * them would change the visitor's data for no gain.
 */
const HARMLESS_RE = /^(?:[+-]\s?[$€£¥]?[\d\s.,/-]*(?:\(\d+\)[\d\s.,/-]*)?(?:%|[eE][+-]?\d{1,3}|\s?[$€£¥]|\s?[A-Z]{3})?|@[\p{L}\p{N}_.]+)$/u;

/**
 * @param {string} str
 * @returns {string} str, or str prefixed with a single quote if its first
 *   character would make a spreadsheet application treat the cell as a
 *   formula on open.
 */
function neutralizeFormulaInjection(str) {
  if (str.length === 0) return str;
  if (!DANGEROUS_LEADING_CHAR_RE.test(str) && str[0] !== '-') return str;
  return HARMLESS_RE.test(str) ? str : `'${str}`;
}

/**
 * @param {string} field
 * @returns {string} the field, formula-injection-neutralized (see
 *   neutralizeFormulaInjection), then quoted and with internal quotes
 *   doubled if it contains a comma, a double quote, a CR, or an LF --
 *   otherwise returned as-is.
 */
export function csvEscapeField(field, separator = ',') {
  const str = neutralizeFormulaInjection(String(field == null ? '' : field));
  if (/[",\r\n]/.test(str) || str.includes(separator)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * @param {string[][]} rows
 * @param {string} [separator]
 * @returns {string} RFC 4180 CSV text with CRLF row endings. No UTF-8 BOM
 *   here -- the BOM is a download-time concern (it must be the first three
 *   bytes of the actual downloaded blob, not the string), so the caller
 *   that builds the Blob is what prefixes '﻿'.
 */
export function rowsToCsv(rows, separator = ',') {
  return rows.map((row) => row.map((cell) => csvEscapeField(cell, separator)).join(separator)).join('\r\n') + '\r\n';
}
