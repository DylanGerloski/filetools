/**
 * Makes JSON smaller or easier to read by changing the spaces and nothing
 * else. The text is checked with JSON.parse and then rewritten from the
 * original characters, never from the parsed value: parsing turns
 * 12345678901234567890 into 12345678901234567000, 1.50 into 1.5, moves keys
 * that look like numbers to the front and drops a repeated key.
 */

/**
 * @param {string} text
 * @returns {{ok:true, value:*} | {ok:false, error:string}}
 */
export function parseJsonSafe(text) {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (err) {
    return { ok: false, error: formatJsonParseError(err) };
  }
}

/** @returns {string} the browser's own reason, in a sentence. */
export function formatJsonParseError(err) {
  const raw = err && typeof err.message === 'string' ? err.message : '';
  const reason = raw.trim() || 'the syntax couldn’t be parsed';
  return `That isn’t valid JSON: ${reason}. Check the syntax and try again.`;
}

const PLAIN = /[^\s"{}[\],:]+/y;

/**
 * In valid JSON everything is a string, a bracket, a comma, a colon, or a run
 * of anything else (a number, true, false, null). Strings are scanned by hand:
 * a pattern for them overflows the stack on a string a few megabytes long.
 */
export function tokensOf(text) {
  const out = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '"') {
      let end = i + 1;
      while (end < text.length && text[end] !== '"') end += text[end] === '\\' ? 2 : 1;
      out.push(text.slice(i, end + 1));
      i = end + 1;
    } else if ('{}[],:'.includes(ch)) {
      out.push(ch);
      i += 1;
    } else {
      PLAIN.lastIndex = i;
      const run = PLAIN.exec(text);
      if (run) out.push(run[0]);
      i += run ? run[0].length : 1; // no match means whitespace
    }
  }
  return out;
}

/** The three choices on the page, by <option> value. */
export const INDENT_OPTIONS = { '2': 2, '4': 4, tab: '\t' };

/** @param {string} text valid JSON. @returns {string} the same JSON on one line, without spaces. */
export function minifyJson(text) {
  return tokensOf(text).join('');
}

/**
 * @param {string} text valid JSON.
 * @param {string|number} [indent] a key of INDENT_OPTIONS, a number of
 *   spaces, or the characters to indent with.
 * @returns {string} the same JSON with one item per line.
 */
export function beautifyJson(text, indent = 2) {
  const chosen = Object.hasOwn(INDENT_OPTIONS, indent) ? INDENT_OPTIONS[indent] : indent;
  const step = typeof chosen === 'number' ? ' '.repeat(chosen) : chosen;
  const tokens = tokensOf(text);
  const out = [];
  let depth = 0;
  const newLine = () => out.push('\n', step.repeat(depth));
  tokens.forEach((token, i) => {
    if (token === '{' || token === '[') {
      out.push(token);
      const empty = tokens[i + 1] === '}' || tokens[i + 1] === ']';
      if (!empty) { depth += 1; newLine(); }
    } else if (token === '}' || token === ']') {
      const empty = tokens[i - 1] === '{' || tokens[i - 1] === '[';
      if (!empty) { depth -= 1; newLine(); }
      out.push(token);
    } else if (token === ',') {
      out.push(token);
      newLine();
    } else {
      out.push(token === ':' ? ': ' : token);
    }
  });
  return out.join('');
}
