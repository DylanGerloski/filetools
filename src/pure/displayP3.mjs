/**
 * iPhones save colors in Display P3, a wider range than most programs expect.
 * Read as ordinary sRGB they look a little washed out, so they are converted.
 */

const NAME = [...'Display P3'].flatMap((c) => [0, c.charCodeAt(0)]);

/** @returns {boolean} the color profile near the start of the file says Display P3. */
export function isDisplayP3(bytes) {
  const end = Math.min(bytes.length, 262144) - NAME.length;
  for (let i = 0; i <= end; i += 1) {
    if (bytes[i + 1] === NAME[1] && NAME.every((v, k) => bytes[i + k] === v)) return true;
  }
  return false;
}

// Both color spaces have the same curve and white point, so one matrix between
// the straightened-out values does it.
const straight = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const curved = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const STEPS = 16383;

/**
 * Changes the pixels in place.
 * @param {Uint8ClampedArray} pixels red, green, blue, alpha, over and over.
 */
export function displayP3ToSrgb(pixels) {
  const open = Float32Array.from({ length: 256 }, (_, i) => straight(i / 255) * STEPS);
  const close = Uint8ClampedArray.from({ length: STEPS + 1 }, (_, i) => curved(i / STEPS) * 255);
  const fit = (v) => close[v < 0 ? 0 : v > STEPS ? STEPS : (v + 0.5) | 0];
  for (let i = 0; i < pixels.length; i += 4) {
    const r = open[pixels[i]];
    const g = open[pixels[i + 1]];
    const b = open[pixels[i + 2]];
    pixels[i] = fit(1.2249401 * r - 0.2249402 * g);
    pixels[i + 1] = fit(-0.0420569 * r + 1.0420571 * g);
    pixels[i + 2] = fit(-0.0196376 * r - 0.0786361 * g + 1.0982735 * b);
  }
}
