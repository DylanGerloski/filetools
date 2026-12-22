import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_EDITS, diffSequences } from '../src/pure/sequenceDiff.mjs';

/** Follows the steps and checks that they turn a into b, in order. */
function check(a, b, ops) {
  let i = 0;
  let j = 0;
  let kept = 0;
  for (const op of ops) {
    if (op.type !== 'insert') { assert.equal(op.ai, i); i += 1; }
    if (op.type !== 'delete') { assert.equal(op.bj, j); j += 1; }
    if (op.type === 'equal') { assert.equal(a[op.ai], b[op.bj]); kept += 1; }
  }
  assert.deepEqual([i, j], [a.length, b.length]);
  return kept;
}

let seed = 9;
const below = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };

test('long lists with scattered changes are lined up as well as short ones', () => {
  // The same change to a short list (full grid) and to a long one (Myers) that
  // begins and ends differently: both have to keep the same number of items.
  for (let round = 0; round < 40; round += 1) {
    const words = 1 + below(30);
    const a = Array.from({ length: 40 }, () => `w${below(words)}`);
    const b = a.flatMap((w) => (below(5) ? [w] : below(2) ? [] : [`w${below(words)}`, w]));
    const short = check(a, b, diffSequences(a, b));
    const filler = Array.from({ length: 3200 }, (_, i) => `line ${i}`);
    const longA = ['first', ...filler, ...a, 'last'];
    const longB = ['erste', ...filler, ...b, 'letzte'];
    assert.equal(check(longA, longB, diffSequences(longA, longB)), short + filler.length);
  }
});

test('two edits at the far ends of 60,000 lines are found at once', () => {
  const a = Array.from({ length: 60000 }, (_, i) => `line ${i}`);
  const b = [...a];
  b[3] = 'changed near the top';
  b[59990] = 'changed near the end';
  const start = Date.now();
  assert.equal(check(a, b, diffSequences(a, b)), 59998);
  assert.ok(Date.now() - start < 2000);
});

test('two long lists with nothing in common are refused, and quickly', () => {
  const a = Array.from({ length: MAX_EDITS + 2000 }, (_, i) => `a${i}`);
  const b = Array.from({ length: MAX_EDITS + 2000 }, (_, i) => `b${i}`);
  const start = Date.now();
  assert.equal(diffSequences(a, b), null);
  assert.ok(Date.now() - start < 3000);
});

test('empty lists', () => {
  assert.deepEqual(diffSequences([], []), []);
  assert.deepEqual(diffSequences(['x'], []), [{ type: 'delete', ai: 0 }]);
  assert.deepEqual(diffSequences([], ['x']), [{ type: 'insert', bj: 0 }]);
});
