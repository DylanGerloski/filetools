// Works out how a column wants to be sorted: as numbers, as dates or as text.
// Shared by the sort tool and by the sort step in Pipes.

const NUMBER = /^\s*[-+]?[$€£]?\s?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?\s*%?\s*$/;

/** "$1,234.50" and "12%" count as numbers. @returns {number} NaN if it is not one. */
export function toNumber(text) {
  if (!/\d/.test(text) || !NUMBER.test(text)) return NaN;
  return Number(text.replace(/[^\d.-]/g, ''));
}

const SLASH_DATE = /^\s*(\d{1,2})[/.](\d{1,2})[/.](\d{4})(\D.*)?$/;

/** Which of the first two parts is the month? Only the data can say. */
export function slashDateOrder(values) {
  const parts = values.map((v) => SLASH_DATE.exec(v));
  if (!parts.length || !parts.every(Boolean)) return null;
  if (parts.some((p) => Number(p[1]) > 12)) return 'dmy';
  if (parts.some((p) => Number(p[2]) > 12)) return 'mdy';
  return 'unclear';
}

export function dateKey(value, order) {
  const p = SLASH_DATE.exec(value);
  if (!p) return NaN;
  const [day, month] = order === 'dmy' ? [p[1], p[2]] : [p[2], p[1]];
  return Number(p[3]) * 10000 + Number(month) * 100 + Number(day);
}

/** Item 9 before item 10, and é next to e. */
export const natural = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
