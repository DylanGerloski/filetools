// Unix timestamp <-> human-readable date conversion, both directions.
// Pure logic, imported both by the browser client and directly by
// test/unixTimestampConverter.test.mjs -- no DOM or Node built-ins beyond
// the standard Date/Intl objects, which exist identically in both
// environments, so the exact same file runs unmodified in the browser and
// under `node --test` (same convention src/pure/uuidGenerator.mjs's
// header comment states).

/**
 * The units a timestamp comes in, by how many make a millisecond and by the
 * largest value that is still plausible. Seconds have ten digits until the
 * year 2286, and each step down adds three more, so size alone tells them
 * apart for any date within a few thousand years of now.
 */
export const UNITS = {
  seconds: { perMs: 1 / 1000, below: 1e11 },
  milliseconds: { perMs: 1, below: 1e14 },
  microseconds: { perMs: 1000, below: 1e17 },
  nanoseconds: { perMs: 1e6, below: Infinity },
};

/** @param {number} value @returns {'seconds'|'milliseconds'|'microseconds'|'nanoseconds'} */
export function detectUnit(value) {
  return Object.keys(UNITS).find((unit) => Math.abs(value) < UNITS[unit].below) || 'nanoseconds';
}

const STEPS = [['year', 31557600], ['month', 2629800], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];

/** @returns {string} "3 days ago", "in 2 years", "just now". */
export function relativeTo(ms, nowMs) {
  const seconds = Math.round((ms - nowMs) / 1000);
  const [unit, size] = STEPS.find(([, s]) => Math.abs(seconds) >= s) || ['second', 1];
  if (Math.abs(seconds) < 5) return 'just now';
  return new Intl.RelativeTimeFormat('en', { numeric: 'always' }).format(Math.round(seconds / size), unit);
}

function pad(n, width = 2) {
  return String(n).padStart(width, '0');
}

/** @returns {string} "YYYY-MM-DD HH:mm:ss" in UTC, unambiguous and locale-independent. */
function formatUtc(date) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} `
    + `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())} UTC`;
}

/** @returns {string} "YYYY-MM-DD HH:mm:ss" in the runtime's own local time zone, same unambiguous shape as formatUtc. */
function formatLocal(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} `
    + `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function localTimeZoneName() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'local time zone';
  }
}

/**
 * @param {number} value the raw epoch number as typed.
 * @param {'seconds'|'milliseconds'|'microseconds'|'nanoseconds'} unit
 * @returns {{ok: true, epochSeconds: number, epochMilliseconds: number, utcLabel: string, localLabel: string, localTimeZone: string, isoUtc: string, weekday: string} | {ok: false, error: string}}
 */
export function epochToDate(value, unit) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return { ok: false, error: 'Enter a number.' };
  }
  const ms = unit === 'seconds' ? value * 1000 : value / UNITS[unit].perMs;
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) {
    return { ok: false, error: 'That number is outside the range JavaScript can represent as a date.' };
  }
  return {
    ok: true,
    epochSeconds: Math.round(ms / 1000),
    epochMilliseconds: Math.round(ms),
    utcLabel: formatUtc(date),
    localLabel: formatLocal(date),
    localTimeZone: localTimeZoneName(),
    isoUtc: date.toISOString(),
    weekday: date.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }),
  };
}

/**
 * @param {string} datetimeLocalValue the raw value from an
 *   `<input type="datetime-local">` -- always timezone-naive
 *   ("YYYY-MM-DDTHH:mm" or "...:ss"), per the HTML spec.
 * @param {'utc'|'local'} interpretAs how to interpret the naive value:
 *   'utc' treats it as already being UTC clock time; 'local' treats it as
 *   the runtime's own local clock time (the same thing a bare
 *   `new Date(datetimeLocalValue)` call already does, per the ECMAScript
 *   Date Time String Format spec -- a date-time string with no offset is
 *   local, only a date-ONLY string like "2026-08-29" is UTC by default).
 * @returns {{ok: true, epochSeconds: number, epochMilliseconds: number} | {ok: false, error: string}}
 */
export function dateInputToEpoch(datetimeLocalValue, interpretAs) {
  if (!datetimeLocalValue) return { ok: false, error: 'Pick a date and time.' };
  const ms = interpretAs === 'utc'
    ? Date.parse(`${datetimeLocalValue}Z`)
    : new Date(datetimeLocalValue).getTime();
  if (Number.isNaN(ms)) return { ok: false, error: 'That date/time could not be parsed.' };
  return { ok: true, epochSeconds: Math.round(ms / 1000), epochMilliseconds: Math.round(ms) };
}

/**
 * @returns {{epochSeconds: number, epochMilliseconds: number, utcLabel: string, localLabel: string, localTimeZone: string}}
 *   the current moment, for the live "right now" readout.
 */
export function nowSnapshot() {
  const result = epochToDate(Date.now(), 'milliseconds');
  return result;
}
