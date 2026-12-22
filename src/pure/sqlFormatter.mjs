/**
 * Lays a SQL query out for reading, or puts it on one line. No DOM.
 *
 * This is not a SQL parser. It knows no database's full grammar, so it makes
 * one promise and keeps it for text it has never seen before: apart from
 * spaces, line breaks and the capitals of keywords, nothing changes. Two
 * things that touched in the query still touch afterwards ($1, ->>, N'x',
 * :id, @id, {{ name }}), unless a space between them is known to be harmless.
 * Quoted text, comments and dollar-quoted blocks are copied letter for letter.
 */

/** What the menu changes: how # and a backslash in a string are read. Names in
 *  backticks and square brackets are recognized whichever one is picked. */
export const DIALECTS = {
  ansi: { label: 'PostgreSQL, SQLite, Snowflake, Oracle' },
  mysql: { label: 'MySQL, MariaDB, BigQuery' },
  tsql: { label: 'SQL Server' },
};

const KEYWORDS = new Set([
  'select', 'from', 'where', 'group', 'by', 'order', 'having', 'limit', 'offset',
  'insert', 'into', 'values', 'update', 'set', 'delete', 'merge',
  'create', 'table', 'view', 'index', 'database', 'schema', 'drop', 'alter', 'add', 'column',
  'join', 'inner', 'left', 'right', 'full', 'outer', 'cross', 'on', 'using',
  'union', 'all', 'intersect', 'except', 'distinct',
  'and', 'or', 'not', 'in', 'exists', 'between', 'like', 'ilike', 'is', 'null',
  'as', 'with', 'recursive', 'case', 'when', 'then', 'else', 'end',
  'asc', 'desc', 'nulls', 'first', 'last',
  'primary', 'key', 'foreign', 'references', 'unique', 'default', 'constraint', 'check',
  'begin', 'commit', 'rollback', 'transaction',
  'over', 'partition', 'window', 'row', 'rows', 'range', 'unbounded', 'preceding', 'following', 'current',
  'top', 'fetch', 'next', 'only', 'for',
  'true', 'false', 'cast', 'convert', 'returning',
]);

// Words that are just as often the name of a column. Each is a keyword only
// next to the words given here: `before` it, or `after` it. '#' stands for a
// number, '?' for a placeholder, 'word' and 'string' for any name or text.
const OBJECT = ['create', 'drop', 'alter', 'replace', 'unique', 'temporary', 'temp', 'materialized', 'truncate'];
const SOMETIMES = {
  first: { before: ['nulls', 'fetch'] },
  last: { before: ['nulls'] },
  next: { before: ['fetch'] },
  only: { before: ['row', 'rows'] },
  key: { before: ['primary', 'foreign', 'unique', 'duplicate'] },
  row: { before: ['current', '#'], after: ['only'] },
  left: { after: ['join', 'outer', 'semi', 'anti'] },
  right: { after: ['join', 'outer', 'semi', 'anti'] },
  full: { after: ['join', 'outer'] },
  inner: { after: ['join'] },
  cross: { after: ['join', 'apply'] },
  primary: { after: ['key'] },
  foreign: { after: ['key'] },
  check: { after: ['('] },
  rows: { before: ['#'], after: ['between', 'unbounded', 'current', 'only', '#'] },
  range: { after: ['between', 'unbounded', 'current'] },
  current: { after: ['row'] },
  top: { after: ['#', '(', '@', ':', '?'] },
  column: { before: ['add', 'drop', 'alter', 'rename', 'modify', 'change'] },
  view: { before: OBJECT },
  index: { before: OBJECT },
  database: { before: OBJECT },
  schema: { before: OBJECT },
  transaction: { before: ['begin', 'commit', 'rollback', 'start'] },
  partition: { after: ['by'] },
  offset: { after: ['#', '?', '$', ':', '@', '('] },
  window: { before: [')', 'word', 'string', '#'] },
  convert: { after: ['('] },
  cast: { after: ['('] },
};

// Each of these starts a new line. Longest first, so "group by" is one start.
const CLAUSE_STARTS = [
  'union all', 'union', 'intersect', 'except',
  'left outer join', 'right outer join', 'full outer join',
  'left join', 'right join', 'full join', 'cross join', 'inner join', 'join',
  'group by', 'order by',
  'select', 'from', 'where', 'having', 'limit', 'offset', 'set', 'values',
  'insert into', 'update', 'delete from', 'with',
  'on',
].map((p) => p.split(' ')).sort((a, b) => b.length - a.length);

// Longest first. An operator missing here is still safe: its characters are
// read one by one and stay as close together as they were.
const OPERATORS = [
  '!~~*', '->>', '#>>', '<=>', '!~~', '~~*', '!~*', '@@@', '||/', '<->', '<#>',
  '->', '#>', '#-', '>>', '<<', '&&', '::', '!=', '<>', '<=', '>=', '^=', '||', ':=', '=>', '<@', '@>', '?|', '?&', '!~', '~*', '~~', '@@', '|/',
  '+=', '-=', '*=', '/=', '%=',
];
// These read better with a space on each side, and never mind one.
const SPACED = new Set(['=', '<', '>', '<=', '>=', '<>', '!=', '||', '<=>', '+=', '-=', '*=', '/=', '%=']);

const WORD = /[\p{L}\p{Nl}_][\p{L}\p{M}\p{N}_$]*/uy;
const NUMBER = /(?:0[xX][0-9a-fA-F]+|(?:\d[\d_]*(?:\.(?!\.)[\d_]*)?|\.\d+)(?:[eE][+-]?\d+)?)/y;
const DOLLAR_QUOTE = /\$(?:[A-Za-z_]\w*)?\$/y;
// What a program fills in before the query runs: {{ x }}, {% if %}, ${x},
// <%= x %>, %(x)s and SQLCMD's $(x). Copied whole, because it is not SQL.
const TEMPLATE = /\{\{[^]*?\}\}|\{%[^]*?%\}|\{#[^]*?#\}|\$\{[^}]*\}|<%[^]*?%>|%\(\w+\)[a-z]|\$\(\w+\)/y;
const PERCENT_S = /%s(?!\w)/y;
const BRACKET_NAME = /\[[\p{L}_#@][^\]\n'"]*\]/uy;
// Lines that other programs read on their own: batch separators for SQL Server
// tools and the MySQL client.
const LINE_COMMAND = /(?:GO(?:[ \t]+\d+)?|DELIMITER[ \t]+\S+)[ \t]*(?=\r?\n|$|--)/iy;

const matchAt = (re, text, i) => { re.lastIndex = i; const m = re.exec(text); return m ? m[0] : ''; };

/** @returns {{end:number, closed:boolean}} where a quoted run that starts at i stops. */
function quotedRun(src, i, quote, backslash) {
  for (let j = i + 1; j < src.length; j += 1) {
    if (backslash && src[j] === '\\') { j += 1; continue; }
    if (src[j] !== quote) continue;
    if (src[j + 1] === quote) { j += 1; continue; }
    return { end: j + 1, closed: true };
  }
  return { end: src.length, closed: false };
}

function read(src, dialect, backslashes) {
  const tokens = [];
  const n = src.length;
  let i = 0;
  let open = false; // a quote that never closes
  let lineStart = true;
  const push = (type, end) => { tokens.push({ type, value: src.slice(i, end) }); i = end; lineStart = false; };
  const lineEnd = (from) => { const j = src.indexOf('\n', from); const e = j === -1 ? n : j; return src[e - 1] === '\r' ? e - 1 : e; };

  while (i < n) {
    const ch = src[i];
    const two = src.slice(i, i + 2);

    if (/\s/.test(ch)) {
      let j = i + 1;
      while (j < n && /\s/.test(src[j])) j += 1;
      const wasStart = lineStart;
      const value = src.slice(i, j);
      push('ws', j);
      lineStart = wasStart || value.includes('\n');
      continue;
    }
    if (lineStart) {
      const command = matchAt(LINE_COMMAND, src, i);
      if (command) { push('line', i + command.trimEnd().length); continue; }
    }

    if (two === '--') {
      // MySQL wants a space after the dashes, or 5--3 is a subtraction there.
      // Such a line is kept as it is, which is right either way.
      const sure = dialect !== 'mysql' || i + 2 >= n || /\s/.test(src[i + 2]);
      push(sure && src[i + 2] !== '+' ? 'comment' : 'line-rest', lineEnd(i));
      continue;
    }
    if (ch === '#' && dialect === 'mysql') { push('comment', lineEnd(i)); continue; }
    // Elsewhere it may be a MySQL comment, or a #temp table from SQL Server,
    // under the wrong setting. Left alone to the end of its line, both work.
    if (ch === '#' && dialect === 'ansi' && !/[>=#-]/.test(src[i + 1] || '')) { push('line-rest', lineEnd(i)); continue; }
    if (two === '/*') {
      let j = src.indexOf('*/', i + 2);
      j = j === -1 ? n : j + 2;
      // Optimizer hints and MySQL's conditional code are instructions.
      push(/[+!]/.test(src[i + 2] || '') ? 'hint' : 'comment', j);
      continue;
    }

    if ('{$<%'.includes(ch)) {
      const template = matchAt(TEMPLATE, src, i) || (/[\s(,=]/.test(src[i - 1] || '') && matchAt(PERCENT_S, src, i));
      if (template) { push('template', i + template.length); continue; }
    }
    if (ch === '$' && !/[\w$]/.test(src[i - 1] || '')) {
      const tag = matchAt(DOLLAR_QUOTE, src, i);
      const close = tag ? src.indexOf(tag, i + tag.length) : -1;
      if (close !== -1) { push('string', close + tag.length); continue; }
    }
    if (ch === "'" || ch === '"') {
      const triple = ch.repeat(3);
      if (dialect === 'mysql' && src.startsWith(triple, i)) {
        const close = src.indexOf(triple, i + 3);
        if (close !== -1) { push('string', close + 3); continue; }
      }
      const escaped = ch === "'"
        ? backslashes || (/[eE]/.test(src[i - 1] || '') && !/[\p{L}\p{N}_]/u.test(src[i - 2] || ''))
        : backslashes && dialect === 'mysql';
      const run = quotedRun(src, i, ch, escaped);
      open = open || !run.closed;
      push(ch === "'" ? 'string' : 'quoted-ident', run.end);
      continue;
    }
    if (ch === '`') { push('quoted-ident', quotedRun(src, i, '`', false).end); continue; }
    if (ch === '[' && (dialect === 'tsql' || !/[\p{L}\p{N}_\])]/u.test(src[i - 1] || ''))) {
      if (dialect === 'tsql') {
        const j = src.indexOf(']', i);
        push('quoted-ident', j === -1 ? n : j + 1);
        continue;
      }
      const name = matchAt(BRACKET_NAME, src, i);
      if (name) { push('quoted-ident', i + name.length); continue; }
    }

    if (/[0-9.]/.test(ch)) {
      const number = matchAt(NUMBER, src, i);
      if (number) { push('number', i + number.length); continue; }
    }
    const word = matchAt(WORD, src, i);
    if (word) { push('word', i + word.length); continue; }

    if (',();.'.includes(ch)) { push('punct', i + 1); continue; }
    const operator = OPERATORS.find((o) => src.startsWith(o, i));
    push('op', i + (operator ? operator.length : String.fromCodePoint(src.codePointAt(i)).length));
  }
  return { tokens, open };
}

/**
 * @param {string} sql
 * @param {string} dialectKey a key of DIALECTS.
 * @returns {Array<{type:string, value:string}>} joined together, the values
 *   are the query again. Types: keyword, word, string, quoted-ident, number,
 *   template, comment, hint, line, line-rest, punct, op, ws.
 */
export function tokenize(sql, dialectKey = 'ansi') {
  const src = String(sql == null ? '' : sql);
  const dialect = DIALECTS[dialectKey] ? dialectKey : 'ansi';
  let { tokens, open } = read(src, dialect, dialect === 'mysql');
  // 'it\'s' ends early where a backslash means nothing. A letter right after
  // that, or a quote left open at the end, says it was meant as an escape.
  if (src.includes('\\') && (open || (dialect !== 'mysql' && /\\'[\p{L}\p{N}]/u.test(src)))) {
    const other = read(src, dialect, dialect !== 'mysql');
    if (!other.open) ({ tokens } = other);
  }
  markKeywords(tokens);
  return tokens;
}

function markKeywords(tokens) {
  const solid = tokens.map((t, k) => k).filter((k) => !['ws', 'comment', 'hint'].includes(tokens[k].type));
  const sign = (t) => {
    if (!t) return [];
    if (t.type === 'number') return ['#'];
    if (t.type === 'word') return [t.value.toLowerCase(), 'word'];
    if (t.type === 'keyword') return [t.value.toLowerCase()];
    if (t.type === 'template') return ['?'];
    if (t.type === 'quoted-ident') return ['word'];
    return t.type === 'string' ? ['string'] : [t.value];
  };
  solid.forEach((k, at) => {
    const t = tokens[k];
    const word = t.value.toLowerCase();
    if (t.type !== 'word' || !KEYWORDS.has(word)) return;
    // t.order, :order, @key, arr[offset]
    const touching = tokens[k - 1]?.type === 'ws' ? '' : tokens[k - 1]?.value.slice(-1) || '';
    if (/[.:@#$%\\{&?[]/.test(touching) || tokens[k + 1]?.value === '.') return;
    const before = tokens[solid[at - 1]];
    const after = tokens[solid[at + 1]];
    const rule = SOMETIMES[word];
    if (rule) {
      const ok = sign(before).some((s) => rule.before?.includes(s)) || sign(after).some((s) => rule.after?.includes(s));
      if (!ok) return;
    }
    t.type = 'keyword';
  });
}

/**
 * Drops the white space, writes keywords in capitals, and leaves on each token
 * what the white space said: `gap` (there was some, or a comment) and `fresh`
 * (it was the first thing on its line).
 */
function significantTokens(sql, dialectKey, { comments }) {
  const out = [];
  let gap = false;
  let fresh = true;
  for (const t of tokenize(sql, dialectKey)) {
    if (t.type === 'ws') { gap = true; fresh = fresh || t.value.includes('\n'); continue; }
    if (t.type === 'comment' && !comments) { gap = true; continue; }
    out.push({ ...t, value: t.type === 'keyword' ? t.value.toUpperCase() : t.value, gap, fresh });
    gap = false;
    fresh = false;
  }
  return out;
}

const is = (t, value) => !!t && t.type === 'punct' && t.value === value;
const isName = (t) => ['word', 'keyword', 'quoted-ident'].includes(t.type);
const isWhole = (t) => ['word', 'keyword', 'number', 'string', 'quoted-ident', 'template'].includes(t.type);

/** Whether a space goes between two neighbors. `tableName` is true when `a` names a table, not a function. */
function spaceBetween(a, b, { tableName, generic }) {
  if (!a) return false;
  if (is(b, ',') || is(b, ';') || is(b, ')') || is(a, '(')) return false;
  // Only names close up around a dot.
  if ((is(a, '.') && (isName(b) || b.value === '*')) || (is(b, '.') && isName(a))) return false;
  if (is(b, '(')) {
    if (a.type === 'word') return tableName;
    if (a.type === 'keyword') return !['CAST', 'CONVERT'].includes(a.value);
    if (a.type === 'quoted-ident') return b.gap || tableName;
  }
  if (is(a, ',') || is(a, ';') || b.gap) return true;
  if (generic && (/^[<>]/.test(a.value) || /^[<>]/.test(b.value))) return false;
  // The source had them touching. Part them only where that is known to be safe.
  if (b.type === 'op' && SPACED.has(b.value)) return isWhole(a) || is(a, ')') || a.value === ']';
  if (a.type === 'op' && SPACED.has(a.value)) return isWhole(b) || is(b, '(') || '-+@:$?'.includes(b.value[0]);
  if (a.type === 'keyword') return !['::', '.', '['].includes(b.value);
  if (b.type === 'keyword') return true;
  if (a.type === 'comment' || b.type === 'comment' || a.type === 'hint' || b.type === 'hint') return true;
  return is(a, ')') && isWhole(b);
}

function clauseStartAt(tokens, index) {
  if (tokens[index].type !== 'keyword') return 0;
  // a IS DISTINCT FROM b
  if (tokens[index].value === 'FROM' && tokens[index - 1]?.value === 'DISTINCT') return 0;
  const found = CLAUSE_STARTS.find((words) => words.every((w, k) => {
    const t = tokens[index + k];
    return t && t.type === 'keyword' && t.value.toLowerCase() === w;
  }));
  return found ? found.length : 0;
}

const NAMES_A_TABLE = new Set(['INTO', 'TABLE', 'UPDATE']);
const hasGenerics = (sql) => /\b(?:array|struct)\s*</i.test(sql);
const INDENT = '  ';

/** @param {string} sql @returns {string} the key of DIALECTS this most looks like. */
export function guessDialect(sql) {
  const src = String(sql == null ? '' : sql);
  if (/^[ \t]*GO[ \t]*$/im.test(src) || /(?:^|[\s,.(])\[[A-Za-z_][\w ]*\]/.test(src) || /\b(?:from|join|into|table|update)\s+#\w/i.test(src)) return 'tsql';
  if (src.includes('`') || /^[ \t]*#/m.test(src) || /\\'[\p{L}\p{N}]/u.test(src)) return 'mysql';
  return 'ansi';
}

/**
 * @param {string} sql
 * @param {string} [dialectKey] a key of DIALECTS.
 * @returns {string} a new line for each clause, one SELECT column per line,
 *   and subqueries indented.
 */
export function beautify(sql, dialectKey = 'ansi') {
  const tokens = significantTokens(sql, dialectKey, { comments: true });
  const generic = hasGenerics(sql);

  const lines = [];
  let current = '';
  let last = null; // the token `current` ends with
  let tableName = false;
  let base = 0; // how far the clauses of this query are indented
  let inClause = false;
  let inSelectList = false;
  let indent = null; // of `current`, when it isn't the usual
  // One entry per open paren: what to go back to after a subquery, or null
  // for a plain one, where everything stays on the line.
  const parens = [];
  let afterNotes = -1; // the first token after the run of comments we are in

  const indentNow = () => indent ?? base + (inClause ? 1 : 0);
  function flush() {
    if (current) lines.push(INDENT.repeat(indentNow()) + current);
    current = '';
    last = null;
    indent = null;
  }
  function append(t) {
    current += (last && spaceBetween(last, t, { tableName, generic }) ? ' ' : '') + t.value;
    last = t;
  }

  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    const inline = parens.at(-1) === null;

    if (t.type === 'line') {
      flush();
      lines.push(t.value);
      inClause = false;
      continue;
    }
    if (t.type === 'comment' || t.type === 'line-rest') {
      const ownLine = t.fresh && t.type === 'comment';
      if (ownLine) {
        flush();
        if (afterNotes < i) for (afterNotes = i; tokens[afterNotes]?.type === 'comment';) afterNotes += 1;
        if (!tokens[afterNotes] || (!inline && clauseStartAt(tokens, afterNotes))) indent = base;
      }
      // A note behind a comma belongs to the line the comma ended.
      if (!current && !t.fresh && lines.length) lines[lines.length - 1] += ` ${t.value}`;
      else append(t);
      if (current && (ownLine || !t.value.startsWith('/*'))) flush();
      continue;
    }

    // Inside a function call or OVER (...), ORDER BY stays where it is.
    const words = inline ? 0 : clauseStartAt(tokens, i);
    if (words) {
      flush();
      const phrase = tokens.slice(i, i + words);
      current = phrase.map((w) => w.value).join(' ');
      last = phrase.at(-1);
      indent = base;
      inClause = true;
      inSelectList = t.value === 'SELECT';
      tableName = NAMES_A_TABLE.has(last.value);
      i += words - 1;
      continue;
    }

    if (is(t, '(')) {
      append(t);
      tableName = false;
      const next = tokens[i + 1];
      if (next && next.type === 'keyword' && (next.value === 'SELECT' || next.value === 'WITH')) {
        const at = indentNow();
        parens.push({ base, inClause, inSelectList, at });
        flush();
        base = at + 1;
        inClause = false;
        inSelectList = false;
      } else parens.push(null);
      continue;
    }
    if (is(t, ')') && parens.length) {
      const back = parens.pop();
      if (back) {
        flush();
        ({ base, inClause, inSelectList, at: indent } = back);
      }
      append(t);
      continue;
    }
    append(t);
    if (is(t, ',') && inSelectList && !inline) flush();
    else if (is(t, ';')) { flush(); inClause = false; inSelectList = false; }
    else if (t.type === 'keyword') tableName = NAMES_A_TABLE.has(t.value);
  }
  flush();
  return lines.join('\n');
}

/**
 * @param {string} sql
 * @param {string} [dialectKey] a key of DIALECTS.
 * @returns {string} the query on one line, without its comments. A line that
 *   has to stand alone (GO, or text that may be a comment) keeps its line break.
 */
export function minify(sql, dialectKey = 'ansi') {
  const generic = hasGenerics(sql);
  let out = '';
  let last = null;
  let tableName = false;
  for (const t of significantTokens(sql, dialectKey, { comments: false })) {
    if (t.type === 'line' && out && !out.endsWith('\n')) { out += '\n'; last = null; }
    out += (last && spaceBetween(last, t, { tableName, generic }) ? ' ' : '') + t.value;
    last = t;
    if (t.type === 'line' || t.type === 'line-rest') { out += '\n'; last = null; }
    if (is(t, '(')) tableName = false;
    else if (t.type === 'keyword') tableName = NAMES_A_TABLE.has(t.value);
  }
  return out.replace(/\n$/, '');
}
