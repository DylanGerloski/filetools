import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { LIGHT, DARK } = createRequire(import.meta.url)('../src/tokens.js');

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const luminance = (hex) => rgb(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Every ink the site prints words in, on every ground it prints them on.
const TEXT = [
  ...['bg', 'surface', 'surface-alt', 'field'].flatMap((ground) => ['text', 'muted', 'accent', 'accent-hover', 'pencil', 'danger'].map((ink) => [ink, ground])),
  ['accent-contrast', 'accent'], ['accent-contrast', 'accent-hover'], ['term-text', 'term'], ['term-pipe', 'term'],
  ['success', 'success-bg'], ['warn', 'warn-bg'], ['danger', 'danger-bg'],
  ['text', 'success-bg'], ['text', 'warn-bg'], ['text', 'danger-bg'],
];
// Edges a person has to see to find a control.
const EDGES = [['border-strong', 'bg'], ['border-strong', 'surface'], ['border-strong', 'field'], ['accent', 'bg'], ['accent', 'surface']];

for (const [name, palette] of [['day', LIGHT], ['night', DARK]]) {
  test(`${name}: every text colour reaches 4.5:1 and every control edge 3:1`, () => {
    const weak = [[TEXT, 4.5], [EDGES, 3]].flatMap(([pairs, least]) => pairs
      .map(([a, b]) => [a, b, contrast(palette[`--color-${a}`], palette[`--color-${b}`])])
      .filter(([, , ratio]) => ratio < least)
      .map(([a, b, ratio]) => `${a} on ${b}: ${ratio.toFixed(2)}`));
    assert.deepEqual(weak, []);
  });
}
