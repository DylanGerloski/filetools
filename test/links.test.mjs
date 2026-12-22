import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CONTACT_EMAIL, SUPPORT_LINKS, X_URL } from '../src/links.js';
import { renderFooter } from '../src/shell.js';
import { renderPrivacyPage } from '../src/pages/privacy.js';

const html = (href) => href.replace(/&/g, '&amp;');
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('the footer offers every way to chip in, and an address to write to', () => {
  const footer = renderFooter();
  for (const { href } of SUPPORT_LINKS) assert.ok(footer.includes(`href="${html(href)}"`), href);
  assert.ok(footer.includes(`href="mailto:${CONTACT_EMAIL}"`));
  assert.ok(footer.includes(`href="${X_URL}"`));
});

test('the note under a finished result links to the same places as the footer', () => {
  const note = read('../src/browser/supportNote.js');
  const linked = [...note.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(linked, SUPPORT_LINKS.map((l) => html(l.href)));
});

test('the privacy page names every support link and says where to write', () => {
  const page = renderPrivacyPage();
  for (const { name, href } of SUPPORT_LINKS) assert.ok(page.includes(`href="${html(href)}"`) && page.includes(`>${name}</a>`), name);
  assert.ok(page.includes(`mailto:${CONTACT_EMAIL}`));
});

test('no page source still points at the old X account', () => {
  const files = readdirSync(new URL('../src/', import.meta.url), { recursive: true }).filter((f) => /\.m?js$/.test(f));
  for (const f of files) assert.doesNotMatch(read(`../src/${f.replaceAll('\\', '/')}`), /x\.com\/builtittheycome/, f);
});
