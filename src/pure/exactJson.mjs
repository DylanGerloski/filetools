// JSON.parse keeps about 16 digits of a number and rounds the rest away, so
// the order number 12345678901234567890 comes back as 12345678901234567000.
// parseExact() carries such numbers through as marked text, and showExact()
// takes the marks off again in whatever is written at the end.

import { tokensOf } from './jsonMinifyBeautify.mjs';

const MARK = '\ue000'; // a private-use character, which means nothing to anyone else
const MARKED = new RegExp(`(["']?)${MARK}(-?[\\d.eE+-]+)${MARK}\\1`, 'g');
const LONG = /\d[\d.]{15}|\d[eE][+-]?\d{3}/; // may not survive as a JavaScript number

/** The digits that matter and where the point goes, so 1.50 and 1.5 come out the same. */
function shape(text) {
  const [, sign, whole, part = '', power = '0'] = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(text);
  const digits = (whole + part).replace(/^0+/, '');
  const kept = digits.replace(/0+$/, '');
  return `${sign}${kept}e${kept ? Number(power) - part.length + (digits.length - kept.length) : 0}`;
}

/** Would this number come back from JSON.parse as a different one? */
export function losesDigits(source) {
  if (!LONG.test(source)) return false;
  const value = Number(source);
  return !Number.isFinite(value) || shape(source) !== shape(String(value));
}

/** @returns {string} the number as marked text, for showExact() to write out as it was. */
export const markExact = (source) => `${MARK}${source}${MARK}`;

/**
 * @param {string} text JSON.
 * @returns {*} what JSON.parse gives, except that a number it would round is a
 *   marked string.
 * @throws {SyntaxError} exactly as JSON.parse does.
 */
export function parseExact(text) {
  const value = JSON.parse(text);
  if (!LONG.test(text)) return value;
  let found = false;
  const tokens = tokensOf(text).map((t) => {
    if (t[0] === '"' || !losesDigits(t)) return t;
    found = true;
    return `"${markExact(t)}"`;
  });
  return found ? JSON.parse(tokens.join('')) : value;
}

/** The digits alone, for a place where only text will do, such as a key. */
export const bareExact = (text) => text.replaceAll(MARK, '');

/** Takes the marks, and any quotes a serializer put around them, off again. */
export function showExact(text) {
  return text.includes(MARK) ? text.replace(MARKED, '$2') : text;
}
