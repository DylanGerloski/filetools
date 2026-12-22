'use strict';

/**
 * Two-part icon marks: replaces the old single-color, single-shape glyph
 * set (24x24 monochrome outline, 8 of 17 tool slugs silently sharing one
 * generic fallback icon) with a per-family icon/color system.
 *
 * Construction ("no taste calls left" once the mark table below is fixed):
 *   FORMAT PLATE (family identity, filled var(--mark-plate), a shared
 *   rounded-rect keyline with a white knockout motif) + ACTION PIP (the
 *   verb, a small ringed badge over the plate's bottom-right corner,
 *   stroked var(--mark-ink)) = every mark. For a converter, the pip is
 *   inked in the TARGET family, so the mark literally reads "this format
 *   becomes that format". 17 marks compose from 5 plates x 9 verbs (14
 *   drawn primitives total) plus 2 motif modifiers for the two
 *   near-duplicate marks (see the `motif` field on MARKS below).
 *
 * Geometry is a fixed 32x32 keyline grid, identical for every mark --
 * that shared grid is what makes the set read as one family:
 *   - Plate: x 2-22, y 3-29 (20x26), rx 3, fill var(--mark-plate).
 *   - Motif: knocked out of the plate in var(--color-surface), inside
 *     roughly x 5-19, y 7-26.
 *   - Pip: circle cx 24.5 cy 24.5 r 6.5, fill var(--color-surface), ring
 *     stroke var(--mark-ink) width 1.5, overlapping the plate's
 *     bottom-right corner.
 *   - Verb glyph: inside a 7x7 box centred on the pip, stroke
 *     var(--mark-ink) width 1.75, fill none, round caps/joins.
 * No hex or rgb literal appears anywhere below -- every color is a CSS
 * custom property, set by the two wrapper classes markFor() emits
 * (`.mark--<family>` for plate/wash, `.mark-ink--<family>` for the pip) --
 * see src/css.js and src/families.js for where those resolve. The only
 * non-var color values are `var(--color-surface)` (the knockout white)
 * and plain numeric `opacity` (never a color channel).
 */

const { familyOf } = require('./families.js');
const { TOOLS } = require('./tools/index.js');

const SURFACE = 'var(--color-surface)';
const MOTIF_STROKE = `stroke="${SURFACE}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
const PIP_STROKE = 'stroke="var(--mark-ink)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none"';

function plateRect() {
  return '<rect x="2" y="3" width="20" height="26" rx="3" fill="var(--mark-plate)"/>';
}

/**
 * `csv`'s grid lines, reused verbatim by `sheet` (sheet = csv grid plus
 * two sheet tabs cut into the bottom edge -- Excel's one unmistakable
 * visual, and what keeps `sheet` from reading as plain `csv`).
 */
function csvGridLines() {
  return `<path d="M8.5 8V26M12 8V26M15.5 8V26" stroke="${SURFACE}" stroke-width="1.5"/>`
    + `<path d="M5 12.5H19M5 17H19M5 21.5H19" stroke="${SURFACE}" stroke-width="1.5"/>`;
}

/**
 * @param {'default'|'html'} variant `html` (html-table-to-csv) swaps the
 *   header-row band for a white angle-bracket pair -- a csv plate whose
 *   input is HTML markup, not an actual table, so the header band (which
 *   implies "these are already columns") would be misleading.
 */
function csvMotif(variant) {
  const header = variant === 'html'
    ? `<path d="M8.5 7.75 5.75 9.75 8.5 11.75M14.5 7.75 17.25 9.75 14.5 11.75" ${MOTIF_STROKE.replace('1.75', '1.5')}/>`
    : `<rect x="5" y="7" width="14" height="5.5" fill="${SURFACE}" opacity="0.22"/>`;
  return header + csvGridLines();
}

/**
 * @param {'default'|'bank'} variant `bank` (bank-statement-to-csv) swaps
 *   the lower ruled line for the currency-squiggle path already drawn for
 *   this tool in the pre-two-part icon set -- reused verbatim (same `d`,
 *   only repositioned via a wrapping <g transform> from its old 24x24
 *   coordinate space into this plate's motif box) rather than redrawn,
 *   so this tool keeps the same distinguishing motif it already had.
 */
function pdfMotif(variant) {
  const fold = `<path d="M15 3 22 3 22 10Z" fill="${SURFACE}" opacity="0.55"/>`;
  const topLine = `<path d="M7 17H17" stroke="${SURFACE}" stroke-width="1.75" stroke-linecap="round"/>`;
  const lowerLine = variant === 'bank'
    // Original path (src/icons.js pre-rewrite, 24x24 space): a 3-hump
    // currency squiggle starting at (6, 14.2). Translated +3/+5.8 to land
    // where the replaced y=21, x7-17 ruled line sat in this 32x32 plate.
    ? `<g transform="translate(3,5.8)"><path d="M6 14.2c0-.7.7-1 1.5-1s1.5.3 1.5 1-.7 1-1.5 1-1.5.3-1.5 1 .7 1 1.5 1 1.5-.3 1.5-1" stroke="${SURFACE}" stroke-width="1.75" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`
    : `<path d="M7 21H17" stroke="${SURFACE}" stroke-width="1.75" stroke-linecap="round"/>`;
  return fold + topLine + lowerLine;
}

/**
 * @param {'default'|'xml'} variant `xml` (xml-to-json) swaps the curly-
 *   brace strokes for an angle-bracket pair -- a json plate whose INPUT is
 *   XML markup, not already-JSON data, distinguishing it from
 *   yaml-to-json (which would otherwise render an identical
 *   json/convert/json mark -- same "two near-duplicate marks" reasoning
 *   csvMotif's `html` variant documents above for html-table-to-csv).
 */
function jsonMotif(variant) {
  const brackets = variant === 'xml'
    ? `<path d="M10.5 9.5 7 16 10.5 22.5M13.5 9.5 17 16 13.5 22.5" ${MOTIF_STROKE}/>`
    : `<path d="M9.5 9c-2 0-2.5 1.2-2.5 2.8v2.2c0 1-.5 1.7-1.5 2 1 .3 1.5 1 1.5 2v2.2c0 1.6.5 2.8 2.5 2.8" ${MOTIF_STROKE}/>`
      + `<path d="M14.5 9c2 0 2.5 1.2 2.5 2.8v2.2c0 1 .5 1.7 1.5 2-1 .3-1.5 1-1.5 2v2.2c0 1.6-.5 2.8-2.5 2.8" ${MOTIF_STROKE}/>`;
  const dot = `<circle cx="12" cy="16.5" r="1" fill="${SURFACE}"/>`;
  return brackets + dot;
}

function sheetMotif() {
  const header = `<rect x="5" y="7" width="14" height="5.5" fill="${SURFACE}" opacity="0.22"/>`;
  const tabs = `<rect x="5" y="26" width="4" height="3" fill="${SURFACE}"/><rect x="10" y="26" width="4" height="3" fill="${SURFACE}"/>`;
  return header + csvGridLines() + tabs;
}

function textMotif() {
  return `<path d="M6 10H18M6 15H15M6 20H17M6 25H12" stroke="${SURFACE}" stroke-width="1.75" stroke-linecap="round"/>`;
}

/**
 * Craft-audit fix (item 7): a `</>` code-bracket motif for genuine
 * developer-utility tools (Regex Tester, Hash Generator, UUID Generator,
 * Base64/URL/HTML-entity encode-decode, SQL Formatter -- every tool whose
 * folders.js `folder` is `'developer'`) so they read as their own kind in
 * the file-browser listing instead of sharing `text`'s plate/Kind chip
 * with genuine plain-text tools (Sort Lines, Word Frequency Counter, and
 * similar). The folder-level 'dev' color axis and Kind label
 * ('Dev'/FAMILY_KIND_LABELS) already existed (src/folders.js,
 * src/pages/explorerWindow.js) in anticipation of exactly this -- only the
 * per-tool plate motif was still missing, which is what made assigning
 * `family: 'dev'` throw before this function existed.
 */
function devMotif() {
  const brackets = `<path d="M10 10 6 16 10 22M14 10 18 16 14 22" ${MOTIF_STROKE}/>`;
  const slash = `<path d="M13.4 9 10.6 23" stroke="${SURFACE}" stroke-width="1.5" stroke-linecap="round" opacity="0.85"/>`;
  return brackets + slash;
}

/**
 * The image family's plate motif (Image Resize/Compress, this repo's first
 * image-*manipulation* tool): a sun-and-mountains silhouette, the same
 * "standard image-placeholder convention" shape
 * src/pageStripDiagrams.mjs's photo() already draws for tools whose real
 * output can't be computed at build time -- reused here (recolored to
 * this plate's own knockout-white fill instead of that diagram's
 * currentColor stroke) so the site's two different "this represents a
 * photo" drawings agree with each other rather than inventing a second
 * unrelated image glyph.
 */
function imageMotif() {
  const sun = `<circle cx="9.5" cy="11" r="2" fill="${SURFACE}"/>`;
  const mountains = `<path d="M5.5 21 10 14.5 13 18 17.5 11 19.5 21Z" fill="${SURFACE}" opacity="0.85"/>`;
  return sun + mountains;
}

const PLATE_MOTIFS = {
  pdf: pdfMotif,
  csv: csvMotif,
  json: jsonMotif,
  sheet: sheetMotif,
  text: textMotif,
  dev: devMotif,
  image: imageMotif,
};

function pipRing() {
  return '<circle cx="24.5" cy="24.5" r="6.5" fill="var(--color-surface)" stroke="var(--mark-ink)" stroke-width="1.5"/>';
}

// The nine verb glyphs, each inside a 7x7 box centred on the pip
// (21-28, 21-28), drawn once and reused across every mark that needs it.
const VERB_PATHS = {
  merge: `<path ${PIP_STROKE} d="M22 22 24.5 24.5 22 27M24.5 24.5 27.3 24.5"/>`,
  split: `<path ${PIP_STROKE} d="M21.3 24.5 24.5 24.5M24.5 24.5 27.5 22M24.5 24.5 27.5 27"/>`,
  rotate: `<path ${PIP_STROKE} d="M24.5 21.3A3.2 3.2 0 1 1 21.3 24.5M20.2 23L21.3 24.5 22.9 23.6"/>`,
  convert: `<path ${PIP_STROKE} d="M21.3 24.5 27.3 24.5M24.8 22 27.3 24.5 24.8 27"/>`,
  compare: `<path ${PIP_STROKE} d="M22 22.8 27 22.8M24.7 21.3 27 22.8 24.7 24.3M27 26.2 22 26.2M24.3 24.7 22 26.2 24.3 27.7"/>`,
  dedupe: `<path ${PIP_STROKE} d="M22 22.3 27 22.3M22 26.7 27 26.7M22 25.3 27 28.1"/>`,
  sort: `<path ${PIP_STROKE} d="M21 21.8 26.5 21.8M21 24.5 25 24.5M21 27.2 23.5 27.2M27.6 21.3V27.3M26.1 25.8 27.6 27.3 29.1 25.8"/>`,
  transpose: `<path ${PIP_STROKE} d="M21.3 22.5 25.5 22.5 25.5 27.3M24.3 26.1 25.5 27.3 26.7 26.1"/>`,
  flatten: `<path ${PIP_STROKE} d="M21.7 23.3 23.2 21.5 24.7 23.3M25.3 23.3 26.8 21.5 28.3 23.3M21.7 27.3 28.3 27.3"/>`,
  // Word-frequency-counter's verb: three descending bars on a shared
  // baseline, reading as a mini ranked bar chart -- tallest bar first,
  // shortest last -- the same shape the tool's own frequency table has
  // (most-frequent word first).
  count: `<path ${PIP_STROKE} d="M22 27V21.7M25 27V24M28 27V25.8"/>`,
  // Image Resize/Compress's verb: a diagonal resize-handle arrow -- a
  // straight line between two opposite corners with an L-shaped corner
  // bracket at each end pointing away from center, the same "drag this
  // corner to resize" affordance convention as a real OS window/image
  // editor's own resize handle.
  // A magnifying glass, for the page that looks inside a file.
  find: `<path ${PIP_STROKE} d="M26.5 23.8A2.5 2.5 0 1 1 21.5 23.8A2.5 2.5 0 1 1 26.5 23.8M25.9 25.6 27.8 27.5"/>`,
  resize: `<path ${PIP_STROKE} d="M22 27 27 22M22 24.5V27H24.5M27 24.5V22H24.5"/>`,
};

/**
 * The 17-tool mark table. `plate` = format family (silhouette + wash),
 * `verb` = the pip glyph, `ink` = the pip's color family (the TARGET
 * family for a converter, so the pip literally reads "becomes"). `motif`
 * names one of the two special-case plate variants -- a swapped motif
 * detail on an existing plate, never a whole new plate.
 *
 * Assembled (2026-08-22 fragment-pattern refactor), not hand-typed: each
 * row now lives as the `mark` field on that tool's own
 * src/tools/<slug>.js (`plate` is never declared there since it's always
 * === that tool's own `family`, see pdf-merge.js's comment above its own
 * `family` field, and test/icons.test.mjs's own consistency check below).
 * A newly merged tool adds its own file; no existing file, this one
 * included, changes.
 */
const MARKS = Object.fromEntries(TOOLS.map((t) => [
  t.slug,
  { plate: t.family, verb: t.mark.verb, ink: t.mark.ink || t.family, ...(t.mark.motif ? { motif: t.mark.motif } : {}) },
]));

// Never hit for a real registry slug (test/icons.test.mjs asserts that) --
// exists only so an unmapped/new slug fails safe instead of throwing.
// familyOf() itself already falls back to 'text'; this mirrors that here
// so a mark can still render (as a plain text/convert/text mark) for a
// brief window before a new tool's MARKS row lands.
function markDef(slug) {
  return MARKS[slug] || { plate: familyOf(slug), verb: 'convert', ink: familyOf(slug) };
}

/**
 * @param {string} slug a tool's `slug` field.
 * @param {string} [extraClass] an additional class to add alongside the
 *   two color-context classes (e.g. `"tool-row-icon"`, `"dz-icon"`) so
 *   callers can size the mark without a second markup pass -- unlike the
 *   old iconFor()+string-replace pattern, markFor() never needs its
 *   output post-processed, since a two-part mark already carries the
 *   `mark mark--<family> mark-ink--<family>` classes that set its own
 *   `--mark-plate`/`--mark-wash`/`--mark-ink` custom properties.
 * @returns {string} inline SVG markup for that tool's mark.
 */
function markFor(slug, extraClass) {
  const def = markDef(slug);
  const classes = ['mark', `mark--${def.plate}`, `mark-ink--${def.ink}`];
  if (extraClass) classes.push(extraClass);
  const motif = PLATE_MOTIFS[def.plate](def.motif);
  const verb = VERB_PATHS[def.verb];
  return `<svg viewBox="0 0 32 32" class="${classes.join(' ')}" aria-hidden="true" focusable="false">${plateRect()}${motif}${pipRing()}${verb}</svg>`;
}

/**
 * A folder glyph -- unrelated to the tool-mark system above (no plate
 * motif, no verb pip: a folder doesn't convert one format into another,
 * so encoding "becomes" doesn't apply). Single flat folder-tab outline,
 * stroked var(--mark-plate), for the site-wide navigation/IA redesign's
 * folder tree, folder pages, and footer groups. Reuses the same
 * `.mark--<familyKey>` color-context class every tool mark already uses
 * (src/css.js), so a folder's glyph color always matches its own
 * familyKey (src/folders.js) with zero new color logic.
 *
 * @param {string} familyKey a src/families.js family key, or folders.js's
 *   'dev' key for the Developer folder.
 * @param {string} [extraClass] an additional class alongside the
 *   color-context class, same convention as markFor()'s own param.
 * @returns {string} inline SVG markup for the folder glyph.
 */
function folderGlyph(familyKey, extraClass) {
  const classes = ['folder-glyph', `mark--${familyKey}`];
  if (extraClass) classes.push(extraClass);
  return `<svg viewBox="0 0 24 24" class="${classes.join(' ')}" aria-hidden="true" focusable="false" fill="none" stroke="var(--mark-plate)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a1 1 0 0 1 1-1h4.6l1.8 2H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7Z"/></svg>`;
}

module.exports = {
  markFor, MARKS, VERB_PATHS, PLATE_MOTIFS, folderGlyph,
};
