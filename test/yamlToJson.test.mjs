import { test } from 'node:test';
import assert from 'node:assert/strict';
import yaml from 'js-yaml';
import { showExact } from '../src/pure/exactJson.mjs';
import { combineDocuments, exactSchema, jsonSafeValue, formatYamlError } from '../src/pure/yamlToJson.mjs';

// -- combineDocuments --------------------------------------------------------

test('combineDocuments: a single document becomes the top-level value, not wrapped in an array', () => {
  const result = combineDocuments([{ a: 1 }]);
  assert.deepEqual(result, { ok: true, value: { a: 1 }, multiDoc: false });
});

test('combineDocuments: multiple documents become a JSON array of documents, in order', () => {
  const result = combineDocuments([{ a: 1 }, { b: 2 }]);
  assert.deepEqual(result, { ok: true, value: [{ a: 1 }, { b: 2 }], multiDoc: true });
});

test('combineDocuments: a single null document is a real, valid value -- not an error', () => {
  const result = combineDocuments([null]);
  assert.deepEqual(result, { ok: true, value: null, multiDoc: false });
});

test('combineDocuments: zero documents is a friendly error', () => {
  const result = combineDocuments([]);
  assert.equal(result.ok, false);
  assert.match(result.error, /empty/i);
});

test('combineDocuments: a non-array input is a friendly error, not a throw', () => {
  const result = combineDocuments(undefined);
  assert.equal(result.ok, false);
});

// -- jsonSafeValue -------------------------------------------------------------

test('jsonSafeValue: plain primitives pass through unchanged', () => {
  assert.equal(jsonSafeValue('hi'), 'hi');
  assert.equal(jsonSafeValue(42), 42);
  assert.equal(jsonSafeValue(true), true);
  assert.equal(jsonSafeValue(null), null);
});

test('jsonSafeValue: NaN and +/-Infinity become their string name instead of silently becoming null', () => {
  assert.equal(jsonSafeValue(NaN), 'NaN');
  assert.equal(jsonSafeValue(Infinity), 'Infinity');
  assert.equal(jsonSafeValue(-Infinity), '-Infinity');
});

test('jsonSafeValue: recurses into arrays and objects', () => {
  assert.deepEqual(jsonSafeValue({ a: [1, NaN, { b: Infinity }] }), { a: [1, 'NaN', { b: 'Infinity' }] });
});

test('jsonSafeValue: writes a Date as ISO text', () => {
  const d = new Date('2026-08-15T12:00:00.000Z');
  const out = jsonSafeValue({ when: d });
  assert.equal(JSON.stringify(out), '{"when":"2026-08-15T12:00:00.000Z"}');
});

// -- formatYamlError -------------------------------------------------------------

test('formatYamlError: keeps only the first line of a multi-line js-yaml message', () => {
  const err = { message: 'bad indentation of a mapping entry (2:4)\n\n 1 | a: b\n 2 |   c: d\n--------^' };
  const msg = formatYamlError(err);
  assert.match(msg, /^That isn’t valid YAML: bad indentation of a mapping entry \(2:4\)\./);
  assert.doesNotMatch(msg, /\n/);
});

test('formatYamlError: falls back to a generic reason when the error has no message', () => {
  const msg = formatYamlError({});
  assert.match(msg, /the syntax couldn’t be parsed/);
});

const read = (text) => showExact(JSON.stringify(jsonSafeValue(yaml.load(text, { schema: exactSchema(yaml) }))));

test('a date stays the text it was, with no time added', () => {
  assert.equal(read('joined: 2026-01-05\nat: 2026-01-05 14:30:00'), '{"joined":"2026-01-05","at":"2026-01-05 14:30:00"}');
});

test('a long number keeps every digit, as a value and as a key', () => {
  assert.equal(read('id: 12345678901234567890'), '{"id":12345678901234567890}');
  assert.equal(read('ids: [12345678901234567890, 12345678901234567891]'), '{"ids":[12345678901234567890,12345678901234567891]}');
  assert.equal(read('12345678901234567890: x'), '{"12345678901234567890":"x"}');
  assert.equal(read('rate: 0.12345678901234567891'), '{"rate":0.12345678901234567891}');
});

test('the rest of YAML reads as js-yaml reads it', () => {
  const doc = 'a: 1\nb: -2.50\nc: yes\nd: true\ne: ~\nf: 0x1F\ng: 0o17\nh: 1e3\ni: .5\nj: "12"\nk: &x {p: 1}\nl: {<<: *x, q: 2}\nm: [1, two]\nn: .nan\no: 0123\n';
  assert.deepEqual(yaml.load(doc, { schema: exactSchema(yaml) }), yaml.load(doc));
});
