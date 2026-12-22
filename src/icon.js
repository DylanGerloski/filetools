'use strict';

/**
 * The site's mark: a manila folder with a cursor waiting on it. It has to
 * read at 16 pixels in a search result, so it is a few flat shapes and
 * nothing thinner than two pixels at that size. The colours are written out
 * because an image file cannot read the page's custom properties.
 */

const ACCENT = '#5c1240';
const CONTRAST = '#fff6dc';

const SHAPES = '<path d="M10 17a4 4 0 0 1 4-4h11a4 4 0 0 1 3 1.4L31.5 18H50a4 4 0 0 1 4 4v8H10z" fill="#c9983f"/><path d="M10 24h44v23a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#f5d791"/><path d="M19 30h8v15h-8z" fill="#1c4896"/>';

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${ACCENT}"/>${SHAPES}</svg>`;

/** Full bleed, with the folder inside the circle every launcher keeps. */
const MASKABLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${ACCENT}"/><g transform="translate(9.6 9.6) scale(0.7)">${SHAPES}</g></svg>`;

module.exports = { ICON_SVG, MASKABLE_SVG, ACCENT, CONTRAST };
