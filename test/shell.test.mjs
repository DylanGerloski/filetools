import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { contentSecurityPolicy, documentHead } from '../src/shell.js';

const opts = { title: 'Test Page', description: 'A test page.', canonical: 'https://example.com/test/' };
const rules = (csp) => Object.fromEntries(csp.split('; ').map((r) => { const [name, ...rest] = r.split(' '); return [name, rest]; }));
const COUNTER = 'https://dg-filetools.goatcounter.com';

test('a page may talk to this site and the visit counter, and nobody else', () => {
  const csp = rules(contentSecurityPolicy());
  assert.deepEqual(csp['default-src'], ["'none'"]);
  assert.deepEqual(csp['connect-src'], ["'self'", COUNTER]);
  assert.deepEqual(csp['img-src'], ["'self'", 'data:', 'blob:', COUNTER]);
  for (const name of ['object-src', 'base-uri', 'form-action']) assert.deepEqual(csp[name], ["'none'"], name);
  assert.ok(csp['script-src'].every((s) => !/^https?:|unsafe-inline|unsafe-eval'$/.test(s.replace("'wasm-unsafe-eval'", ''))), csp['script-src'].join(' '));
});

test('what one page needs on top is added for that page only', () => {
  const csp = rules(contentSecurityPolicy({ connect: ['https://api.example.com'], script: ["'unsafe-eval'"] }));
  assert.deepEqual(csp['connect-src'], ["'self'", COUNTER, 'https://api.example.com']);
  assert.ok(csp['script-src'].includes("'unsafe-eval'"));
  assert.ok(!contentSecurityPolicy().includes("'unsafe-eval'"));
});

test('the policy comes before anything it has to cover, and allows the one inline script by its hash', () => {
  const head = documentHead(opts);
  assert.ok(head.indexOf('Content-Security-Policy') < head.indexOf('<script'));
  const inline = [...head.matchAll(/<script>([^<]+)<\/script>/g)].map((m) => m[1]);
  assert.equal(inline.length, 1);
  assert.ok(head.includes(`'sha256-${crypto.createHash('sha256').update(inline[0]).digest('base64')}'`));
});

test('documentHead ships the strict-origin-when-cross-origin referrer meta tag', () => {
  assert.match(documentHead(opts), /<meta name="referrer" content="strict-origin-when-cross-origin">/);
});

test('no page runs a script from another site', () => {
  for (const m of documentHead(opts).matchAll(/<script[^>]+src="([^"]+)"/g)) assert.match(m[1], /^\/js\//);
});
