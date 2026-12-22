import { test } from 'node:test';
import assert from 'node:assert/strict';
import { explainJsonMistake, findJsonMistake } from '../src/pure/jsonMistake.mjs';

test('the usual mistakes, where they are and what to do', () => {
  for (const [text, line, column, why] of [
    ['[1,2,]', 1, 5, /nothing after this comma/],
    ['{\n  "a": 1,\n}', 2, 9, /nothing after this comma/],
    ['{\r\n  "a": 1\r\n  "b": 2\r\n}', 3, 3, /comma missing/],
    ["{'a': 1}", 1, 2, /straight double quotes/],
    ['{“a”: 1}', 1, 2, /straight double quotes/],
    ['{a: 1}', 1, 2, /“a” needs double quotes/],
    ['{"a" 1}', 1, 6, /colon/],
    ['{"a": }', 1, 7, /no value/],
    ['{"a": True}', 1, 7, /writes it true, not True/],
    ['[None]', 1, 2, /writes it null, not None/],
    ['[NaN]', 1, 2, /no NaN/],
    ['{"zip": 01234}', 1, 9, /can’t start with a zero/],
    ['[.5]', 1, 2, /before the point/],
    ['[5.]', 1, 2, /after the point/],
    ['{"path": "C:\\Users"}', 1, 13, /written twice/],
    ['["one\ntwo"]', 1, 2, /no closing double quote/],
    ['{"a": [1, 2}', 1, 12, /can’t close a \[/],
    ['{"a": {"b": 1}', 1, 1, /never closed/],
    ['{"a": 1} // note', 1, 10, /comments/],
    ['{"a":1}\n{"a":2}', 2, 1, /JSON Lines/],
    ['[1,,2]', 1, 4, /nothing before this comma/],
    ['[1]]', 1, 4, /already finished/],
    ['{"a":\u00a01}', 1, 6, /special space/],
    ['', 1, 1, /nothing here/],
  ]) {
    const got = findJsonMistake(text);
    assert.ok(got, text);
    assert.deepEqual([got.line, got.column], [line, column], `${text}: ${got.why}`);
    assert.match(got.why, why, text);
  }
  assert.equal(explainJsonMistake('[1 2]'), 'Line 1, column 4: there’s a comma missing before this.');
});

test('it agrees with JSON.parse on whether there is a mistake, over 60,000 damaged texts', () => {
  let seed = 5;
  const pick = (list) => { seed = (seed * 1103515245 + 12345) % 2147483648; return list[Math.floor((seed / 2147483648) * list.length)]; };
  const good = ['{"a":[1,-2.5e3,true],"b\\u00e9":{"c":null,"d":"x\\\\y"}}', '[[],{},"",0,"a\\nb"]', ' {"k" : [ {"z":false} , 10 ] } '];
  const junk = [...'{}[],:"\'\\ \n\t01.-+eEtfnu/#x', '\u00a0', '\ufeff', '\u2028', 'true', 'null', '\\u12', '\\"'];
  for (let n = 0; n < 60000; n += 1) {
    let text = pick(good);
    for (let k = pick([1, 1, 2, 3]); k > 0; k -= 1) {
      const at = pick([...text].map((_, i) => i));
      text = text.slice(0, at) + pick(['', ...junk]) + text.slice(at + pick([0, 1]));
    }
    let valid = true;
    try { JSON.parse(text); } catch { valid = false; }
    assert.equal(findJsonMistake(text) === null, valid, JSON.stringify(text));
  }
});

test('a long text is looked through once, not again and again', () => {
  const start = Date.now();
  assert.equal(findJsonMistake(`[${'{"a":1},'.repeat(300000)}]`).why.includes('nothing after'), true);
  assert.ok(Date.now() - start < 3000);
});
