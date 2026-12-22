import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { exactSchema, jsonSafeValue } from '../src/pure/yamlToJson.mjs';

const require = createRequire(import.meta.url);
const yaml = require('js-yaml');
const { guideFor } = require('../src/guides.js');

const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

test('the YAML table shows what the YAML to JSON page really gives', () => {
  const html = guideFor('yaml-to-json').map((g) => g.html).join('');
  const rows = [...html.matchAll(/<tr><th scope="row">(.*?)<\/th><td>(.*?)<\/td>/g)];
  assert.ok(rows.length >= 9, `found ${rows.length} rows`);
  for (const [, written, shown] of rows) {
    const value = yaml.load(plain(written), { schema: exactSchema(yaml) });
    assert.equal(plain(shown), JSON.stringify(jsonSafeValue(value)), plain(written));
  }
});
