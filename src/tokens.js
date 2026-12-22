'use strict';

/**
 * Every colour, size and spacing value on the site. No hex value appears
 * anywhere else: the stylesheets in src/styles/ only ever use var(--name).
 *
 * Three things from a desk, and nothing else:
 *   manila     the folder the work arrives in
 *   aubergine  the ink it is written in, near black with plum in it
 *   ballpoint  the blue somebody uses for a note in the margin
 *
 *   LIGHT  the day shift. Aubergine ink on manila.
 *   DARK   the night shift. The same two turned over: manila lettering on
 *          aubergine. Blue stays the note in both.
 *
 * The typeface is Recursive (SIL OFL 1.1, assets/fonts/recursive/OFL.txt),
 * one variable file that goes from casual to linear and from sans to mono.
 * That range is the point: friendly in the headings, exact in the bytes.
 * Set the axes through --vf-text / --vf-head / --vf-mono / --vf-note, and set
 * them AFTER any `font:` shorthand, which resets them.
 */

const LIGHT = {
  '--color-bg': '#f1dfaf',
  '--color-surface': '#fffaea',
  '--color-surface-alt': '#e8d098',
  '--color-field': '#ffffff',
  '--color-text': '#2a1225',
  '--color-muted': '#664a56',
  '--color-accent': '#7d1a56',
  '--color-accent-hover': '#611041',
  '--color-accent-edge': '#470a2f',
  '--color-accent-contrast': '#fff6dc',
  '--color-accent-tint': 'rgba(125, 26, 86, 0.09)',
  '--color-border': '#d6b970',
  '--color-border-strong': '#86655a',
  '--color-grid': 'rgba(35, 82, 163, 0.10)',
  '--color-grid-strong': 'rgba(35, 82, 163, 0.18)',
  '--color-term': '#2a1225',
  '--color-term-text': '#f8e7bb',
  '--color-term-pipe': '#8fc1ff',
  '--color-pencil': '#1c4896',
  '--color-pencil-tint': 'rgba(28, 72, 150, 0.14)',
  '--color-success': '#1f5a2c',
  '--color-success-bg': '#dcebc0',
  '--color-warn': '#7a4300',
  '--color-warn-bg': '#ffe3a1',
  '--color-danger': '#a01d1d',
  '--color-danger-bg': '#fbdccb',
  '--color-backdrop': 'rgba(42, 18, 37, 0.5)',
  '--shadow-sm': '0 1px 0 rgba(94, 62, 20, 0.18)',
  '--shadow-md': '0 1px 0 rgba(94, 62, 20, 0.18), 0 16px 32px -20px rgba(94, 50, 20, 0.5)',
};

const DARK = {
  '--color-bg': '#200e1c',
  '--color-surface': '#2d1728',
  '--color-surface-alt': '#3b2135',
  '--color-field': '#200e1c',
  '--color-text': '#f8e9c6',
  '--color-muted': '#c4a7ae',
  '--color-accent': '#f2ce7e',
  '--color-accent-hover': '#ffe3a3',
  '--color-accent-edge': '#a9813a',
  '--color-accent-contrast': '#2a1225',
  '--color-accent-tint': 'rgba(242, 206, 126, 0.12)',
  '--color-border': '#523248',
  '--color-border-strong': '#9b7488',
  '--color-grid': 'rgba(143, 193, 255, 0.07)',
  '--color-grid-strong': 'rgba(143, 193, 255, 0.13)',
  '--color-term': '#140711',
  '--color-term-text': '#f8e7bb',
  '--color-term-pipe': '#8fc1ff',
  '--color-pencil': '#8fc1ff',
  '--color-pencil-tint': 'rgba(143, 193, 255, 0.16)',
  '--color-success': '#a9da8d',
  '--color-success-bg': '#263a1f',
  '--color-warn': '#ffc46b',
  '--color-warn-bg': '#4a3010',
  '--color-danger': '#ff9f8f',
  '--color-danger-bg': '#541e23',
  '--color-backdrop': 'rgba(12, 4, 10, 0.7)',
  '--shadow-sm': '0 0 0 transparent',
  '--shadow-md': '0 16px 32px -20px rgba(0, 0, 0, 0.85)',
};

/**
 * Tool families (src/families.js) as hues on one shared lightness ladder.
 * 1 is the wash behind a mark, 6 the filled plate, 8 the ink. Families only
 * ever colour marks and chips. Links, buttons and focus rings belong to the
 * accent. The dark ladder is the same hues with lightness turned over.
 */
const FAMILY_HUES = {
  pdf: [27, 0.155], csv: [250, 0.13], json: [320, 0.14], sheet: [150, 0.11],
  text: [250, 0.03], dev: [90, 0.1], image: [200, 0.13],
};

function familyRamp(ladder) {
  const out = {};
  for (const [name, [hue, chroma]] of Object.entries(FAMILY_HUES)) {
    for (const [step, [light, scale]] of Object.entries(ladder)) {
      out[`--family-${name}-${step}`] = `oklch(${light}% ${+(chroma * scale).toFixed(3)} ${hue})`;
    }
  }
  return out;
}

Object.assign(LIGHT, familyRamp({ 1: [94, 0.2], 6: [45, 1], 8: [30, 0.68] }));
Object.assign(DARK, familyRamp({ 1: [27, 0.3], 6: [74, 0.75], 8: [88, 0.45] }));

const SHARED = {
  '--font-ui': '"Recursive", "Recursive Fallback", system-ui, "Segoe UI", Roboto, sans-serif',
  '--font-mono': 'ui-monospace, "Cascadia Code", "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
  '--vf-text': '"MONO" 0, "CASL" 0',
  '--vf-head': '"MONO" 0, "CASL" 0.45',
  '--vf-mono': '"MONO" 1, "CASL" 0',
  '--vf-note': '"MONO" 0, "CASL" 1',

  '--text-xs': '0.78rem',
  '--text-sm': '0.875rem',
  '--text-base': '1rem',
  '--text-md': '1.125rem',
  '--text-lg': '1.3rem',
  '--text-xl': '1.6rem',
  '--text-2xl': 'clamp(1.85rem, 1.45rem + 1.7vw, 2.6rem)',
  '--text-3xl': 'clamp(2.1rem, 1.5rem + 2.9vw, 3.5rem)',

  '--leading-tight': '1.12',
  '--leading-snug': '1.35',
  '--leading-normal': '1.6',

  '--weight-regular': '400',
  '--weight-medium': '560',
  '--weight-bold': '720',

  '--tracking-tight': '-0.018em',

  '--measure': '66ch',
  '--width-page': '760px',
  '--width-app': '1120px',

  '--space-1': '0.25rem',
  '--space-2': '0.5rem',
  '--space-3': '0.75rem',
  '--space-4': '1rem',
  '--space-5': '1.5rem',
  '--space-6': '2rem',
  '--space-7': '3rem',
  '--space-8': '4.5rem',

  '--radius-sm': '4px',
  '--radius-md': '6px',
  '--radius-lg': '9px',
  '--radius-pill': '999px',

  '--border-hairline': '1px',
  '--border-control': '2px',

  // No transition runs longer than 400ms. The working bar is the only loop.
  '--motion-duration-fast': '120ms',
  '--motion-duration-standard': '200ms',
  '--motion-duration-loop': '1200ms',
  '--motion-ease-standard': 'cubic-bezier(0.4, 0, 0.2, 1)',
  '--motion-ease-decelerate': 'cubic-bezier(0, 0, 0.2, 1)',

  '--focus-ring-width': '3px',
  '--focus-ring-offset': '2px',
  '--focus-ring-color': 'var(--color-accent)',

  '--ad-min-h-mobile': '100px',
  '--ad-min-h-desktop': '250px',

  '--grid-cell': '12px',
  '--rail-width': '17rem',
  '--sidebar-width': '12.5rem',

  '--icon-sm': '22px',
  '--icon-md': '28px',
  '--icon-lg': '48px',
  '--icon-wrap-lg': '68px',
  '--icon-wrap-md': '40px',
};

const DESIGN_TOKENS = { ...SHARED, ...LIGHT };

/** One `--name: value;` declaration per token. */
function designTokensCss(tokens) {
  return Object.entries(tokens).map(([name, value]) => `  ${name}: ${value};`).join('\n');
}

module.exports = { DESIGN_TOKENS, LIGHT, DARK, SHARED, designTokensCss };
