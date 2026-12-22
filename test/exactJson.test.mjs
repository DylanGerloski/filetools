import { test } from 'node:test';
import assert from 'node:assert/strict';
import yaml from 'js-yaml';
import { losesDigits, parseExact, showExact } from '../src/pure/exactJson.mjs';
import { parseJsonArray, jsonToCsvRows } from '../src/pure/jsonToCsv.mjs';
import { flattenValue, cellText } from '../src/pure/flattenJson.mjs';
import { diffJsonValues, diffStats } from '../src/pure/jsonDiff.mjs';
import { detectNumericColumns } from '../src/pure/csvToXlsx.mjs';
import { parsePipe, runPipe, toFile } from '../src/pure/pipeline.mjs';

const ID = '12345678901234567890';

test('only numbers that JSON.parse would change are marked', () => {
  for (const n of [ID, '9007199254740993', '-9007199254740993', '0.1234567890123456789', '1234567890.12345678901', `1${'0'.repeat(400)}`]) assert.ok(losesDigits(n), n);
  for (const n of ['1', '1.50', '-0', '9007199254740992', '1000000000000000000000', '1.000000000000000000', '0.00000000000000000100', '1.7976931348623157e308', '1735689600000000']) assert.ok(!losesDigits(n), n);
});

test('a long number comes out as it went in, wherever it is written', () => {
  const text = `{"id":${ID},"s":"${ID}","list":[${ID},1.50],"n":1}`;
  const value = parseExact(text);
  assert.equal(value.s, ID);
  assert.equal(value.n, 1);
  assert.equal(showExact(JSON.stringify(value)), `{"id":${ID},"s":"${ID}","list":[${ID},1.5],"n":1}`);
  assert.equal(showExact(yaml.dump(value)), `id: ${ID}\ns: '${ID}'\nlist:\n  - ${ID}\n  - 1.5\n'n': 1\n`);
  assert.equal(parseExact('[1,2]').length, 2);
  assert.throws(() => parseExact(`{"id":${ID},}`), SyntaxError);
});

test('JSON to CSV and flatten keep every digit', () => {
  assert.deepEqual(jsonToCsvRows(parseJsonArray(`[{"a":{"id":${ID}},"l":[${ID}]}]`).records).dataRows, [[ID, `[${ID}]`]]);
  assert.equal(cellText(flattenValue(parseExact(`{"a":{"id":${ID}}}`))['a.id']), ID);
});

test('two ids that differ only in the last digit are different', () => {
  const diff = diffJsonValues(parseExact('{"id":9007199254740993}'), parseExact('{"id":9007199254740992}'));
  assert.equal(diffStats(diff).changed, 1);
});

test('Pipes keeps them too, through to JSON, YAML and Excel', () => {
  const input = () => [{ name: 'x', kind: 'json', value: parseExact(`[{"id":${ID},"n":1}]`) }];
  const text = (line) => toFile(runPipe(input(), parsePipe(line), { yaml }).stages.at(-1).streams[0]).text;
  assert.equal(text('to-json --compact'), `[{"id":${ID},"n":1}]`);
  assert.equal(text('to-yaml'), `- id: ${ID}\n  'n': 1\n`);
  assert.equal(text('sort --by id | to-csv'), `id,n\r\n${ID},1\r\n`);
  assert.deepEqual(detectNumericColumns([['id', 'n', 'z'], [ID, '1', '000000000000000000000001']]), [false, true, false]);
});
