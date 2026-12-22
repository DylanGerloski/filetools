/**
 * CSV to SQL INSERT statement generation -- the shared logic behind the
 * "CSV to SQL INSERT" tool. Pure data in, pure data out -- no DOM --
 * directly unit-testable in Node (test/csvToSqlInsert.test.mjs) and loaded
 * client-side the same way every other src/pure/*.mjs module is.
 */

import { parseCsv } from './readCsv.mjs';

export { parseCsv };

const quoteText = (value) => `'${value.replace(/'/g, "''")}'`;

/**
 * Where the four databases differ:
 *   quoteIdent  how a table or column name is quoted.
 *   text        how a string is written. MySQL reads \ as an escape, so it is
 *               doubled there. SQL Server turns characters outside its code
 *               page into ? unless the string starts with N.
 *   maxRows     how many rows one INSERT may carry. SQL Server stops at 1,000.
 *               Oracle took only one until version 23ai.
 * @type {Record<string, {label:string, quoteIdent:(name:string)=>string,
 *   text:(value:string)=>string, maxRows:number}>}
 */
export const DIALECTS = {
  mysql: { label: 'MySQL', quoteIdent: (name) => `\`${name.replace(/`/g, '``')}\``, text: (v) => quoteText(v.replace(/\\/g, '\\\\')), maxRows: Infinity },
  postgres: { label: 'PostgreSQL', quoteIdent: (name) => `"${name.replace(/"/g, '""')}"`, text: quoteText, maxRows: Infinity },
  sqlserver: { label: 'SQL Server', quoteIdent: (name) => `[${name.replace(/]/g, ']]')}]`, text: (v) => (/[^\x00-\x7f]/.test(v) ? 'N' : '') + quoteText(v), maxRows: 1000 },
  oracle: { label: 'Oracle', quoteIdent: (name) => `"${name.replace(/"/g, '""')}"`, text: quoteText, maxRows: 1 },
};

// Integer part is either a bare "0" or a non-zero digit followed by more
// digits ("[1-9]\d*") -- this is what excludes a leading-zero code like
// "0042" or "007" from matching while still accepting "0" itself and a
// leading-zero decimal like "0.5" (whose integer part is just "0").
const NUMBER_RE = /^-?(0|[1-9]\d*)(\.\d+)?$/;

/**
 * @param {string[]} values every row's value for one column (header
 *   excluded).
 * @returns {'number'|'text'} 'number' only when every non-empty value in
 *   the column matches a plain integer or decimal (optionally negative) --
 *   a single non-numeric-looking value (a leading zero like "0123" some
 *   systems use as a code, a phone number, free text) is enough to keep
 *   the whole column quoted as text, since a wrongly-unquoted value would
 *   produce invalid or silently wrong SQL. An all-empty column defaults
 *   to text (every value would render as NULL regardless).
 */
export function detectColumnType(values) {
  const nonEmpty = values.filter((v) => v !== '');
  if (nonEmpty.length === 0) return 'text';
  return nonEmpty.every((v) => NUMBER_RE.test(v)) ? 'number' : 'text';
}

/**
 * @param {string} value the raw CSV cell text.
 * @param {'number'|'text'} columnType from detectColumnType().
 * @param {string} [dialect] a key of DIALECTS.
 * @returns {string} the SQL literal for this one cell: NULL (unquoted) for
 *   an empty cell regardless of column type, the raw digits for a number-
 *   typed column, or an escaped string literal for a text-typed column.
 */
export function formatValue(value, columnType, dialect = 'postgres') {
  if (value === '') return 'NULL';
  return columnType === 'number' ? value : DIALECTS[dialect].text(value);
}

/**
 * @param {string} name a visitor-supplied or CSV-derived table name.
 * @returns {string} a safe SQL identifier: anything but letters (of any
 *   alphabet), digits and _ becomes an underscore, a leading digit gets prefixed, empty input falls
 *   back to a plain default -- table/column names are never taken as
 *   literal SQL text the way string values are, so this sanitizes rather
 *   than escapes.
 */
export function sanitizeIdentifier(name, fallback = 'table_name') {
  const cleaned = String(name || '').trim().replace(/[^\p{L}\p{M}\p{N}_]/gu, '_').replace(/^_+|_+$/g, '');
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `t_${cleaned}` : cleaned;
}

/**
 * @param {string[][]} rows parseCsv()'s output, including the header row.
 * @param {{tableName?:string, dialect?:string, oneStatementPerRow?:boolean}} [opts]
 * @returns {{ok:true, sql:string, rowCount:number, columns:string[]} | {ok:false, error:string}}
 *   the generated SQL, or a friendly error for input with no real data.
 */
export function generateInsertStatements(rows, opts = {}) {
  const { tableName = 'my_table', dialect = 'mysql', oneStatementPerRow = false } = opts;
  const dialectDef = DIALECTS[dialect] || DIALECTS.mysql;

  if (!rows.length) {
    return { ok: false, error: 'That’s empty. There’s no data to convert.' };
  }
  const [names, ...dataRows] = rows;
  const realDataRows = dataRows.filter((r) => r.some((cell) => cell !== ''));
  // Values past the last header get a column too, rather than being left out.
  let width = names.length;
  for (const r of realDataRows) {
    let used = r.length;
    while (used > width && r[used - 1] === '') used -= 1;
    width = Math.max(width, used);
  }
  const header = Array.from({ length: width }, (_, i) => names[i] ?? '');
  if (!realDataRows.length) {
    return { ok: false, error: 'That has a header row but no data rows. There’s nothing to insert.' };
  }

  const columnTypes = header.map((_, colIndex) => detectColumnType(realDataRows.map((r) => r[colIndex] ?? '')));
  // dbo.orders is a table inside a schema, so each part is quoted by itself.
  const parts = String(tableName || '').split('.').filter((part) => part.trim());
  const quotedTable = (parts.length ? parts : ['']).map((part) => dialectDef.quoteIdent(sanitizeIdentifier(part))).join('.');
  // "First Name" and "first-name" both clean up to the same column name.
  const taken = new Set();
  const quotedColumns = header.map((h, i) => {
    const base = sanitizeIdentifier(h, `column_${i + 1}`);
    let name = base;
    for (let n = 2; taken.has(name.toLowerCase()); n += 1) name = `${base}_${n}`;
    taken.add(name.toLowerCase());
    return dialectDef.quoteIdent(name);
  });
  const columnList = quotedColumns.join(', ');

  const valueTuples = realDataRows.map((row) => {
    const values = header.map((_, i) => formatValue(row[i] ?? '', columnTypes[i], DIALECTS[dialect] ? dialect : 'mysql'));
    return `(${values.join(', ')})`;
  });

  const insert = `INSERT INTO ${quotedTable} (${columnList}) VALUES`;
  const perStatement = oneStatementPerRow ? 1 : dialectDef.maxRows;
  const statements = [];
  if (perStatement === 1) {
    valueTuples.forEach((tuple) => statements.push(`${insert} ${tuple};`));
  } else {
    for (let i = 0; i < valueTuples.length; i += perStatement) {
      statements.push(`${insert}\n${valueTuples.slice(i, i + perStatement).map((t) => `  ${t}`).join(',\n')};`);
      if (perStatement === Infinity) break;
    }
  }
  const sql = statements.join(perStatement === 1 ? '\n' : '\n\n');

  return { ok: true, sql, rowCount: realDataRows.length, columns: header };
}
