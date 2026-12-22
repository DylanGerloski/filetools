/**
 * Says where a JSON text goes wrong, and what to do about it. The browsers each
 * have their own wording for this, and some give no position at all.
 */

const LITERAL = /^(true|false|null)$/;
const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/;
const RUN = /[^\s,:[\]{}"'“”‘’]+/y;
const CLOSES = { '}': '{', ']': '[' };

const short = (word) => (word.length > 30 ? `${word.slice(0, 30)}…` : word);

function whyNotAValue(word) {
  if (/^(true|false|null|none)$/i.test(word)) return `JSON writes it ${/^none$/i.test(word) ? 'null' : word.toLowerCase()}, not ${word}`;
  if (/^(-?Infinity|NaN|undefined)$/.test(word)) return `JSON has no ${word}. Use null, or put it in double quotes`;
  if (/^-?0\d/.test(word)) return `a number can’t start with a zero. If ${short(word)} is a code, put it in double quotes`;
  if (/^\+/.test(word)) return 'a number can’t start with a plus sign';
  if (/^-?\.\d/.test(word)) return 'a number needs a digit before the point, such as 0.5';
  if (/^-?\d+\.($|[eE])/.test(word)) return 'a number needs a digit after the point';
  if (/^-?\d/.test(word)) return `“${short(word)}” isn’t a number. If it’s text, put it in double quotes`;
  return `“${short(word)}” needs double quotes around it`;
}

/** @returns {{end:number} | {at:number, why:string}} where the text in quotes ends. */
function readText(text, start) {
  let i = start + 1;
  for (; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"') return { end: i + 1 };
    if (ch === '\\') {
      const ok = text[i + 1] === 'u' ? /^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6)) : /["\\/bfnrt]/.test(text[i + 1] || '');
      if (!ok) return { at: i, why: 'a backslash has to be written twice: \\\\' };
      i += 1;
    } else if (ch === '\n' || ch === '\r') break;
    else if (ch === '\t') return { at: i, why: 'there’s a tab inside this text. Write it as \\t' };
    else if (ch < ' ') return { at: i, why: 'there’s an invisible control character inside this text' };
  }
  return { at: start, why: 'this text has no closing double quote on its line' };
}

/** @returns {{at:number, why:string} | null} null when the text is valid JSON. */
function look(text) {
  const open = []; // the brackets we are inside, and where each began
  let want = 'value';
  let comma = -1; // the last comma, for as long as nothing follows it
  let i = 0;
  const wrong = (why, at = i) => ({ at, why });
  while (i < text.length) {
    const ch = text[i];
    if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t') { i += 1; continue; }
    if (/\s|[\u200b-\u200d\u2060]/.test(ch)) return wrong('there’s a special space here. Replace it with an ordinary one');
    if (ch === '#' || (ch === '/' && /[/*]/.test(text[i + 1] || ''))) return wrong('JSON can’t have comments. Take this one out');
    if (want === 'end') return wrong('the JSON is already finished here. If every line is a value of its own, this is JSON Lines, not one JSON file');
    if (want === 'colon') {
      if (ch !== ':') return wrong('there should be a colon after the name');
      want = 'value after a colon';
      i += 1;
      continue;
    }
    const inside = open.length ? open[open.length - 1].ch : '';
    if (want === 'comma') {
      if (ch === ',') { comma = i; want = inside === '{' ? 'name' : 'value'; i += 1; continue; }
      if (!(ch in CLOSES)) return wrong('there’s a comma missing before this');
    }
    if (ch in CLOSES) {
      if (comma >= 0 && (want === 'name' || want === 'value')) return wrong('there’s nothing after this comma. Take it out', comma);
      if (want === 'value after a colon') return wrong('this name has no value');
      if (!open.length) return wrong(`this ${ch} closes nothing`);
      if (inside !== CLOSES[ch]) return wrong(`this ${ch} can’t close a ${inside}`);
      open.pop();
      want = open.length ? 'comma' : 'end';
      i += 1;
      continue;
    }
    comma = -1;
    if (ch === ',') return wrong('there’s nothing before this comma');
    if (ch === ':') return wrong(want === 'name' || want === 'name or end' ? 'there’s no name before this colon' : 'there shouldn’t be a colon here');
    const wantsName = want === 'name' || want === 'name or end';
    if (ch === '"') {
      const read = readText(text, i);
      if (read.why) return read;
      i = read.end;
      want = wantsName ? 'colon' : (open.length ? 'comma' : 'end');
      continue;
    }
    if (/['“”‘’]/.test(ch)) return wrong('JSON needs straight double quotes: "');
    if (wantsName) {
      if (ch === '{' || ch === '[') return wrong('a name in double quotes should come here');
      RUN.lastIndex = i;
      return wrong(`the name “${short(RUN.exec(text)[0])}” needs double quotes around it`);
    }
    if (ch === '{' || ch === '[') {
      open.push({ ch, at: i });
      want = ch === '{' ? 'name or end' : 'value or end';
      i += 1;
      continue;
    }
    RUN.lastIndex = i;
    const word = RUN.exec(text)[0];
    if (!LITERAL.test(word) && !NUMBER.test(word)) return wrong(whyNotAValue(word));
    i += word.length;
    want = open.length ? 'comma' : 'end';
  }
  if (want === 'end') return null;
  if (!open.length) return wrong('there’s nothing here');
  const last = open[open.length - 1];
  return wrong(`this ${last.ch} is never closed. Part of the text may be missing at the end`, last.at);
}

/**
 * @param {string} text
 * @returns {{line:number, column:number, why:string} | null} null when the
 *   text is valid JSON.
 */
export function findJsonMistake(text) {
  const found = look(text);
  if (!found) return null;
  const before = text.slice(0, found.at).split(/\r\n|\n|\r/);
  return { line: before.length, column: before[before.length - 1].length + 1, why: found.why };
}

/** @returns {string} one sentence for the visitor, such as "Line 2, column 7: there’s a comma missing before this." */
export function explainJsonMistake(text) {
  const found = findJsonMistake(text);
  return found ? `Line ${found.line}, column ${found.column}: ${found.why}.` : 'Check for a missing comma, bracket or quote.';
}
