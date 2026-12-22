// Browsers hold on to a script for ten minutes. Every address carries the build
// it belongs to, so a new page never runs with an old script.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const build = /const BUILD = '([0-9a-f]{12})'/.exec(fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8'))[1];

const all = fs.readdirSync(DIST, { recursive: true }).map(String).filter((f) => !/^vendor/.test(f));

test('every page asks for the scripts of its own build', () => {
  let seen = 0;
  for (const file of all.filter((f) => f.endsWith('.html') && !f.startsWith('google'))) {
    for (const [, src] of fs.readFileSync(path.join(DIST, file), 'utf8').matchAll(/<script[^>]+src="([^"]+)"/g)) {
      seen += 1;
      assert.ok(src.endsWith(`?v=${build}`), `${file}: ${src}`);
    }
  }
  assert.ok(seen > 100);
});

test('every script asks for the others by the same build, so none is loaded twice', () => {
  for (const file of all.filter((f) => /^(js|pure)[\\/].*\.m?js$/.test(f))) {
    const code = fs.readFileSync(path.join(DIST, file), 'utf8');
    for (const [, target] of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|new URL\(\s*)['"](\.{1,2}\/[^'"]+\.m?js[^'"]*)['"]/g)) {
      const [name, ending] = target.split('?');
      assert.equal(ending, `v=${build}`, `${file}: ${target}`);
      assert.ok(fs.existsSync(path.join(DIST, path.dirname(file), name)), `${file}: ${name} is not there`);
    }
  }
});
