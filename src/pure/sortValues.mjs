// Works out how a column wants to be sorted: as numbers, as dates or as text.
// Shared by the sort tool and by the sort, sum and filter steps in Pipes.

const MONEY = '(?:[$€£¥]|(?:USD|EUR|GBP|CAD|AUD|CHF|JPY)\\b)?';
// A group of three after a first group that is not just a zero: 1,250 but not 0,500.
const grouped = (group, mark) => new RegExp(`^\\s*[-+]?\\s?${MONEY}\\s?[-+]?((?:[1-9]\\d{0,2}(?:${group}\\d{3})+|\\d+)?(?:${mark}\\d+)?)\\s*(?:%|${MONEY})\\s*$`);
const NUMBER = { '.': grouped(',', '\\.'), ',': grouped('[.\\u00a0\\u202f ]', ',') };

/**
 * The bare digits of "$1,234.50", "-12%" or "1.234,50 €", with a point and a
 * minus sign, or null if it is not a number.
 * @param {string} text
 * @param {'.'|','} [mark] what stands before the cents.
 */
export function plainNumber(text, mark = '.') {
  const m = /\d/.test(text) ? NUMBER[mark].exec(text) : null;
  if (!m) return null;
  const digits = mark === '.' ? m[1].replace(/,/g, '') : m[1].replace(/[^\d,]/g, '').replace(',', '.');
  return (/^[^\d]*-/.test(text) ? '-' : '') + digits;
}

/** "$1,234.50" and "12%" count as numbers. @returns {number} NaN if it is not one. */
export function toNumber(text, mark = '.') {
  const plain = plainNumber(text, mark);
  return plain === null ? NaN : Number(plain);
}

/**
 * Does this column write 1.5 or 1,5? Values that work only one way decide it.
 * When all of them work both ways (1,250) the file's own habit does.
 * @param {string[]} values
 * @param {'.'|','} [habit] ',' for a file with semicolons between its values.
 */
export function decimalMark(values, habit = '.') {
  let point = false;
  let comma = false;
  for (const v of values) {
    const asPoint = plainNumber(v, '.') !== null;
    const asComma = plainNumber(v, ',') !== null;
    if (asPoint && !asComma) point = true;
    if (asComma && !asPoint) comma = true;
  }
  return point === comma ? habit : comma ? ',' : '.';
}

/** Orders two plain numbers that came out equal because JavaScript keeps only 16 digits. */
export function compareDigits(a, b) {
  if (a === b) return 0;
  const parts = [a, b].map((v) => v.replace('-', '').split('.'));
  const places = Math.max(...parts.map((p) => (p[1] || '').length));
  const [x, y] = parts.map(([whole, part = ''], i) => BigInt((whole || '0') + part.padEnd(places, '0')) * ([a, b][i].startsWith('-') ? -1n : 1n));
  return x < y ? -1 : x > y ? 1 : 0;
}

const SLASH_DATE = /^\s*(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})(?!\d)(.*)$/;
// 2026-03-15 sorts well as text. Only an AM or PM after it needs reading.
const ISO_WITH_AM_PM = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})([\sT]+\d{1,2}:\d{2}.*[ap]\.?m\.?\s*)$/i;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const NAMED = '(jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\\.?';
const MONTH_FIRST = new RegExp(`^\\s*(?:[a-z]{3,9},?\\s+)?${NAMED}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})(?!\\d)(.*)$`, 'i');
const DAY_FIRST = new RegExp(`^\\s*(?:[a-z]{3,9},?\\s+)?(\\d{1,2})(?:st|nd|rd|th)?[\\s-]+${NAMED},?[\\s-]+(\\d{4})(?!\\d)(.*)$`, 'i');
const TIME = /^[\sT,]*(?:at\s+)?(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*([ap])?\.?m?\.?/i;

/** @returns {{first:number, second:number, year:number, rest:string}|{month:number, day:number, year:number, rest:string}|null} */
function readDate(value) {
  const p = SLASH_DATE.exec(value);
  // 1.2.10 is more often a version than a date, so a short year needs slashes.
  if (p && (p[4].length === 4 || p[2] === '/')) {
    const year = Number(p[4]) + (p[4].length === 4 ? 0 : Number(p[4]) < 30 ? 2000 : 1900);
    return { first: Number(p[1]), second: Number(p[3]), year, rest: p[5] };
  }
  const iso = ISO_WITH_AM_PM.exec(value);
  if (iso) return { month: Number(iso[2]), day: Number(iso[3]), year: Number(iso[1]), rest: iso[4] };
  const monthOf = (name) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
  const m = MONTH_FIRST.exec(value);
  if (m) return { month: monthOf(m[1]), day: Number(m[2]), year: Number(m[3]), rest: m[4] };
  const d = DAY_FIRST.exec(value);
  return d ? { month: monthOf(d[2]), day: Number(d[1]), year: Number(d[3]), rest: d[4] } : null;
}

/** Is this a date and nothing else, give or take a time of day? */
export function isDate(value) {
  const d = readDate(value);
  return Boolean(d) && d.rest.replace(TIME, '').trim() === '';
}

/** Which of the first two parts is the month? Only the data can say. */
export function slashDateOrder(values) {
  const dates = values.map(readDate);
  if (!dates.length || !dates.every(Boolean)) return null;
  const slashed = dates.filter((d) => d.first !== undefined);
  if (!slashed.length) return 'named'; // Mar 5, 2026: nothing to settle
  if (slashed.some((d) => d.first > 12)) return 'dmy';
  if (slashed.some((d) => d.second > 12)) return 'mdy';
  return 'unclear';
}

/** A number that grows with the date, and with the time of day if there is one. */
export function dateKey(value, order) {
  const d = readDate(value);
  if (!d) return NaN;
  const [day, month] = d.first === undefined ? [d.day, d.month] : order === 'dmy' ? [d.first, d.second] : [d.second, d.first];
  const t = TIME.exec(d.rest);
  let hours = t ? Number(t[1]) : 0;
  if (t?.[4]) hours = (hours % 12) + (t[4].toLowerCase() === 'p' ? 12 : 0);
  const seconds = t ? hours * 3600 + Number(t[2]) * 60 + Number(t[3] || 0) : 0;
  return d.year * 10000 + month * 100 + day + seconds / 86400;
}

/** Item 9 before item 10, and é next to e. */
export const natural = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
