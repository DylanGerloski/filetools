import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { displayP3ToSrgb, isDisplayP3 } from '../src/pure/displayP3.mjs';

const convert = (...rgb) => { const p = Uint8ClampedArray.of(...rgb, 77); displayP3ToSrgb(p); return [...p]; };

test('grays, black and white are the same in both', () => {
  for (let v = 0; v < 256; v += 1) {
    const got = convert(v, v, v);
    for (const c of got.slice(0, 3)) assert.ok(Math.abs(c - v) <= 1, `${v}: ${got}`);
    assert.equal(got[3], 77, 'transparency is left alone');
  }
});

test('colors land where a color-managed program puts them', () => {
  // Worked out with LittleCMS (Pillow's ImageCms).
  for (const [from, to] of [[[200, 60, 60], [217, 42, 52]], [[255, 0, 0], [255, 0, 0]], [[0, 255, 0], [0, 255, 0]]]) {
    const got = convert(...from);
    to.forEach((want, i) => assert.ok(Math.abs(got[i] - want) <= 2, `${from}: ${got}`));
  }
});

test('the profile is found by its name, and a photo without one is left as it is', () => {
  const read = (name) => new Uint8Array(fs.readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
  assert.equal(isDisplayP3(read('display-p3.heic')), true);
  assert.equal(isDisplayP3(read('testsrc.heic')), false);
  assert.equal(isDisplayP3(new Uint8Array(3)), false);
});
