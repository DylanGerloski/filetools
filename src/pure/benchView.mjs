/**
 * Turns an identify() result into the HTML the bench shows: the byte grid on
 * the left, the verdict on the right. Used twice with the same code, once at
 * build time for the example that ships in the page and once in the browser
 * for whatever the visitor drops, so the two always look alike.
 *
 * File names and pasted text come from strangers, so every value goes through
 * esc() on its way into the markup.
 */

import { byteCells, formatBytes } from './identify.mjs';

export const GRID_BYTES = 128;

export function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** The byte grid. Hidden from screen readers: the verdict beside it says the same in words. */
export function renderBytes(head, marks, fresh = false) {
  const cells = byteCells(head, marks, GRID_BYTES);
  const html = cells.map((c, i) => {
    const cls = ['by'];
    if (c.on) {
      cls.push('on');
      if (!i || !cells[i - 1].on || i % 16 === 0) cls.push('on-first');
      if (!cells[i + 1] || !cells[i + 1].on || i % 16 === 15) cls.push('on-last');
    }
    const offset = i % 16 === 0 ? ` data-o="${i.toString(16).padStart(4, '0')}"` : '';
    const delay = fresh ? ` style="--i:${i}"` : '';
    return `<span class="${cls.join(' ')}" data-c="${esc(c.ch)}"${offset}${delay}>${c.hex}</span>`;
  }).join('');
  return `<div class="bytes${fresh ? ' fresh' : ''}" aria-hidden="true">${html}</div>`;
}

/**
 * @param {object} result what identify() returned.
 * @param {{name?: string, size: number, toolUrl: (slug: string) => string|null}} ctx
 */
export function renderReadout(result, { name, size, toolUrl }) {
  const facts = [...result.facts, ['Size', formatBytes(size)]]
    .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  const next = result.tools
    .map((t) => ({ ...t, url: toolUrl(t.slug) }))
    .filter((t) => t.url)
    .map((t) => `<li><a class="next-link" href="${esc(t.url)}" data-next="${esc(t.slug)}">${esc(t.why)}</a></li>`).join('');
  return `<p class="readout-cmd">$ file ${name ? esc(name) : '-'}</p>`
    + `<h2 class="readout-label">${esc(result.label)}</h2>`
    + (result.warning ? `<p class="readout-warn">${esc(result.warning)}</p>` : '')
    + `<p class="readout-why note">${esc(result.evidence)}</p>`
    + `<dl class="readout-facts">${facts}</dl>`
    + (next ? `<ul class="readout-next">${next}</ul>` : '');
}
