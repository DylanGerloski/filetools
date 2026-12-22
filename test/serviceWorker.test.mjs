// The service worker sits between the visitor and every page, so a mistake in
// it can make the whole site unreachable. It is run here with a pretend browser.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync(new URL('../src/browser/sw.js', import.meta.url), 'utf8')
  .replace('__BUILD_ID__', 'new').replace('__START_WITH__', '["/","/offline/"]');
const SITE = 'https://site.test';

function browser({ stored = {}, network, blocked = false }) {
  const names = new Map(Object.entries(stored).map(([name, files]) => [name, new Map(Object.entries(files))]));
  const full = (key) => new URL(typeof key === 'string' ? key : key.url, SITE).href;
  const open = async (name) => {
    if (blocked) throw new Error('storage is blocked');
    if (!names.has(name)) names.set(name, new Map());
    const files = names.get(name);
    return {
      keys: async () => [...files.keys()].map((path) => ({ url: full(path) })),
      match: async (key) => files.get(full(key).slice(SITE.length)),
      put: async (key, value) => { files.set(full(key).slice(SITE.length), value); },
    };
  };
  const asked = [];
  const listeners = {};
  const self = {
    location: { origin: SITE }, clients: { claim: async () => {} }, skipWaiting: async () => {},
    addEventListener: (type, fn) => { listeners[type] = fn; },
  };
  vm.runInNewContext(SOURCE, {
    self, URL, Promise, Error, Set,
    caches: { open, keys: async () => [...names.keys()], delete: async (name) => names.delete(name) },
    fetch: async (target) => { const url = full(target); asked.push(url.slice(SITE.length)); return network(url.slice(SITE.length)); },
  });
  const fire = async (type, extra = {}) => {
    const waits = [];
    let answer;
    listeners[type]({ waitUntil: (p) => waits.push(p), respondWith: (p) => { answer = p; }, ...extra });
    try { return answer && (await answer); } finally { await Promise.all(waits); }
  };
  return { names, asked, fire, get: (path, mode = 'no-cors') => fire('fetch', { request: { url: SITE + path, method: 'GET', mode } }) };
}

const page = (text) => ({ status: 200, type: 'basic', text, clone() { return this; } });
const down = async () => { throw new TypeError('Failed to fetch'); };

test('with storage blocked the site still opens', async () => {
  const b = browser({ blocked: true, network: async (path) => page(path) });
  assert.equal((await b.get('/data/csv-to-json/', 'navigate')).text, '/data/csv-to-json/');
});

test('with storage blocked and no connection, the browser shows its own error', async () => {
  await assert.rejects(browser({ blocked: true, network: down }).get('/', 'navigate'), /Failed to fetch/);
});

test('without a connection a saved page opens, and any other says you are offline', async () => {
  const b = browser({ stored: { 'filetools-new': { '/a/': page('saved'), '/offline/': page('offline') } }, network: down });
  assert.equal((await b.get('/a/?x=1', 'navigate')).text, 'saved');
  assert.equal((await b.get('/b/', 'navigate')).text, 'offline');
  await assert.rejects(b.get('/js/b.js'), /Failed to fetch/);
});

test('an update fetches again what was kept, and never keeps the old copies', async () => {
  const b = browser({
    stored: { 'filetools-old': { '/': page('old'), '/a/': page('old'), '/js/a.js': page('old'), '/gone/': page('old'), '/kept/a/': page('old') }, other: {} },
    network: async (path) => (path.startsWith('/gone/') ? { status: 404 } : page('new')),
  });
  await b.fire('install');
  assert.ok(b.asked.every((path) => path.endsWith('?v=new')), b.asked.join(' '));
  await b.fire('activate');
  assert.deepEqual([...b.names.keys()].sort(), ['filetools-new', 'other']);
  const files = b.names.get('filetools-new');
  assert.deepEqual([...files.keys()].sort(), ['/', '/a/', '/js/a.js', '/offline/']);
  assert.ok([...files.values()].every((f) => f.text === 'new'));
});

test('an update that breaks off half way leaves the saved copies alone', async () => {
  const b = browser({ stored: { 'filetools-old': { '/a/': page('old') } }, network: async (path) => { if (path.startsWith('/a/')) throw new TypeError('Failed to fetch'); return page('new'); } });
  await assert.rejects(b.fire('install'));
  assert.equal(b.names.get('filetools-old').get('/a/').text, 'old');
});
