import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearJpegOrientation, jpegOrientation, uprightPlacement } from '../src/pure/jpegOrientation.mjs';

/** The start of a JPEG with an EXIF block holding one tag. */
function jpeg(orientation, little = true) {
  const u16 = (n) => (little ? [n & 255, n >> 8] : [n >> 8, n & 255]);
  const u32 = (n) => (little ? [...u16(n), 0, 0] : [0, 0, ...u16(n)]);
  const tiff = [...(little ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(8), ...u16(1), ...u16(0x0112), ...u16(3), ...u32(1), ...u16(orientation), 0, 0, ...u32(0)];
  const body = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xe1, 0, body.length + 2, ...body, 0xff, 0xda, 0, 2]);
}

test('reads the tag in both byte orders', () => {
  for (let n = 1; n <= 8; n += 1) assert.deepEqual([jpegOrientation(jpeg(n)), jpegOrientation(jpeg(n, false))], [n, n]);
});

test('the tag can be cleared without touching anything else', () => {
  for (const little of [true, false]) {
    const b = jpeg(6, little);
    clearJpegOrientation(b);
    assert.deepEqual(b, jpeg(1, little));
  }
  const none = new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]);
  clearJpegOrientation(none);
  assert.deepEqual(none, new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]));
});

test('no tag, a nonsense tag, a cut-off file and a PNG all count as upright', () => {
  assert.equal(jpegOrientation(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2])), 1);
  assert.equal(jpegOrientation(jpeg(99)), 1);
  const whole = jpeg(6);
  for (let n = 0; n < whole.length; n += 1) assert.ok([1, 6].includes(jpegOrientation(whole.slice(0, n))));
  assert.equal(jpegOrientation(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), 1);
});

test('every orientation puts the picture’s own top left corner where it belongs, inside the page', () => {
  // Where the first stored pixel should be seen, per the EXIF standard.
  const topLeftGoesTo = { 1: 'top left', 2: 'top right', 3: 'bottom right', 4: 'bottom left', 5: 'top left', 6: 'top right', 7: 'bottom right', 8: 'bottom left' };
  // And the end of the first stored row.
  const topRightGoesTo = { 1: 'top right', 2: 'top left', 3: 'bottom left', 4: 'bottom right', 5: 'bottom left', 6: 'bottom right', 7: 'top right', 8: 'top left' };
  for (let n = 1; n <= 8; n += 1) {
    const p = uprightPlacement(n, 30, 20);
    const t = (p.turn * Math.PI) / 180;
    const place = (u, v) => {
      const [a, b] = [u * p.width, v * p.height];
      const x = Math.round(p.x + a * Math.cos(t) - b * Math.sin(t));
      const y = Math.round(p.y + a * Math.sin(t) + b * Math.cos(t));
      assert.ok([0, p.pageWidth].includes(x) && [0, p.pageHeight].includes(y), `orientation ${n}`);
      return `${y ? 'top' : 'bottom'} ${x ? 'right' : 'left'}`;
    };
    assert.equal(place(0, 1), topLeftGoesTo[n], `orientation ${n}`);
    assert.equal(place(1, 1), topRightGoesTo[n], `orientation ${n}`);
    assert.deepEqual([p.pageWidth, p.pageHeight], n > 4 ? [20, 30] : [30, 20]);
  }
});
