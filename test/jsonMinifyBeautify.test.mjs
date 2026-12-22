import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseJsonSafe, formatJsonParseError, minifyJson, beautifyJson, INDENT_OPTIONS } from '../src/pure/jsonMinifyBeautify.mjs';

// -- parseJsonSafe -------------------------------------------------------------

test('parseJsonSafe: parses a well-formed object', () => {
  assert.deepEqual(parseJsonSafe('{"a":1,"b":[2,3]}'), { ok: true, value: { a: 1, b: [2, 3] } });
});

test('parseJsonSafe: parses a bare top-level primitive (a number, string, or null)', () => {
  assert.deepEqual(parseJsonSafe('42'), { ok: true, value: 42 });
  assert.deepEqual(parseJsonSafe('"hello"'), { ok: true, value: 'hello' });
  assert.deepEqual(parseJsonSafe('null'), { ok: true, value: null });
});

test('parseJsonSafe: a malformed object is a friendly error, not a throw', () => {
  const result = parseJsonSafe('{"a":1,}');
  assert.equal(result.ok, false);
  assert.match(result.error, /valid JSON/i);
});

test('parseJsonSafe: an empty string is a friendly error, not a throw', () => {
  const result = parseJsonSafe('');
  assert.equal(result.ok, false);
  assert.match(result.error, /valid JSON/i);
});

// -- formatJsonParseError -------------------------------------------------------------

test('formatJsonParseError: returns a non-empty, plain-English message regardless of the caught error', () => {
  const msg = formatJsonParseError(new SyntaxError('Unexpected token } in JSON at position 7'));
  assert.match(msg, /valid JSON/i);
  assert.match(msg, /Unexpected token/);
});

test('formatJsonParseError: falls back to a generic reason when the error has no message', () => {
  const msg = formatJsonParseError({});
  assert.match(msg, /syntax couldn.t be parsed/i);
});

// -- minifyJson and beautifyJson ----------------------------------------------

// Everything here is changed by a trip through JSON.parse and JSON.stringify.
const FRAGILE = String.raw`{ "10": 1, "2": 2, "id": 12345678901234567890, "price": 1.50, "big": 1E400,
  "again": 1, "again": 2, "esc": "caf\u00e9 \/ \" , : {} [ ]", "empty": {}, "none": [ ], "__proto__": null }`;

test('minifyJson removes spaces between things and nothing else', () => {
  assert.equal(minifyJson('{\n  "a": 1,\n  "b": { "c": [1, 2, 3] }\n}'), '{"a":1,"b":{"c":[1,2,3]}}');
  assert.equal(minifyJson(' "a  b" '), '"a  b"');
  assert.equal(minifyJson(' 42 '), '42');
});

test('beautifyJson lays JSON out the way JSON.stringify does, for every indent', () => {
  const value = { name: 'Ada', tags: ['admin', 'editor'], nested: { active: true, none: {}, list: [] }, n: null, deep: [[1], [{ a: -1.5e3 }]] };
  for (const [key, indent] of Object.entries(INDENT_OPTIONS)) {
    assert.equal(beautifyJson(JSON.stringify(value), key), JSON.stringify(value, null, indent));
  }
  assert.equal(beautifyJson('{"a":1}'), '{\n  "a": 1\n}');
});

test('long numbers, key order, repeated keys, escapes and trailing zeros all survive', () => {
  const squeezed = String.raw`{"10":1,"2":2,"id":12345678901234567890,"price":1.50,"big":1E400,"again":1,"again":2,"esc":"caf\u00e9 \/ \" , : {} [ ]","empty":{},"none":[],"__proto__":null}`;
  assert.equal(minifyJson(FRAGILE), squeezed);
  assert.equal(minifyJson(beautifyJson(FRAGILE, 'tab')), squeezed);
});

test('a very long string does not break it', () => {
  const text = JSON.stringify({ blob: `${'x\\"'.repeat(2000000)}` });
  assert.equal(minifyJson(text), text);
});
