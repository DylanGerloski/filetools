import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { zipSync, strToU8 } from 'fflate';
import { identify, SIGNATURES, ALL_NEXT_SLUGS, byteCells, formatBytes } from '../src/pure/identify.mjs';
import { renderBytes, renderReadout } from '../src/pure/benchView.mjs';
import { TOOLS } from '../src/tools/index.js';

const SAMPLES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'samples');
const NOW = Date.UTC(2026, 11, 22);
const bytes = (x) => (typeof x === 'string' ? new TextEncoder().encode(x) : new Uint8Array(x));
const what = (x, name) => identify({ head: bytes(x), name, now: NOW });
const fact = (result, key) => (result.facts.find(([k]) => k === key) || [])[1];

test('every sample file on the site is named for what it is', () => {
  const kinds = { pdf: 'pdf', csv: 'csv', heic: 'heic', jpg: 'jpeg', png: 'png', xlsx: 'xlsx' };
  let seen = 0;
  for (const dir of fs.readdirSync(SAMPLES)) {
    for (const file of fs.readdirSync(path.join(SAMPLES, dir))) {
      const got = what(fs.readFileSync(path.join(SAMPLES, dir, file)), file);
      assert.equal(got.id, kinds[file.split('.').pop()], `${dir}/${file}`);
      assert.equal(got.warning, null, `${dir}/${file}`);
      seen += 1;
    }
  }
  assert.ok(seen > 12, String(seen));
});

test('every signature in the published table is one the code finds', () => {
  // What a few formats need besides their first bytes before they are believed.
  const extra = { gzip: [2, 8], ico: [4, 1], bmp: [26, 0], otf: [4, 0], ogg: [4, 0] };
  for (const s of SIGNATURES) {
    const b = new Uint8Array(600);
    b.fill(0x80, s.offset + s.pattern.length);
    if (['bmp', 'ico', 'exe'].includes(s.id)) b.fill(0);
    if (s.id === 'mp3') b[3] = 4;
    if (s.id === 'bzip2') b.set([0x39, 0x31, 0x41, 0x59], 3);
    if (extra[s.id]) b[extra[s.id][0]] = extra[s.id][1];
    if (s.offset) b.fill(0x61, 0, s.offset);
    s.pattern.forEach((v, i) => { b[s.offset + i] = v === null ? (s.id === 'gif' ? 0x39 : 7) : v; });
    const got = identify({ head: b, now: NOW });
    assert.equal(got.id, s.id, s.label);
    assert.ok(got.marks.length, `${s.id} shows which bytes gave it away`);
  }
});

test('a zip is opened far enough to say what it is a zip of', () => {
  const zip = (files) => zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));
  assert.equal(what(zip({ '[Content_Types].xml': 'x', 'word/document.xml': 'x' })).id, 'docx');
  assert.equal(what(zip({ '[Content_Types].xml': 'x', 'ppt/presentation.xml': 'x' })).id, 'pptx');
  assert.equal(what(zip({ '[Content_Types].xml': 'x', 'xl/workbook.xml': 'x' })).id, 'xlsx');
  assert.equal(what(zip({ 'META-INF/MANIFEST.MF': 'x', 'a.class': 'x' })).id, 'jar');
  assert.equal(what(zip({ 'AndroidManifest.xml': 'x', 'META-INF/MANIFEST.MF': 'x' })).id, 'apk');
  const plain = what(zip({ 'a.txt': 'x', 'b.txt': 'y' }));
  assert.deepEqual([plain.id, fact(plain, 'Files inside')], ['zip', '2']);
});

test('pasted text: ids, tokens, hashes and dates', () => {
  const jwt = `${['{"alg":"HS256"}', '{"exp":1700000000}'].map((s) => Buffer.from(s).toString('base64url')).join('.')}.c2ln`;
  const cases = {
    '1735689600': 'timestamp', '1735689600000': 'timestamp', '1735689600000000': 'timestamp', '1735689600000000000': 'timestamp',
    '018f3c5e-7b1a-7cc0-98c4-dc0c0c07398f': 'uuid',
    d41d8cd98f00b204e9800998ecf8427e: 'hash',
    e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855: 'hash',
    'https://example.com/a': 'url', 'https://example.com/a?q=x%20y': 'url-encoded', 'q%3Da%26b': 'url-encoded',
    'data:image/png;base64,iVBORw0KGgo=': 'data-uri',
    [`$2b$12$${'a'.repeat(53)}`]: 'bcrypt',
    SGVsbG8sIHdvcmxkISBIb3cgYXJlIHlvdT8: 'base64',
    [jwt]: 'jwt',
  };
  for (const [text, id] of Object.entries(cases)) assert.equal(what(text).id, id, text);
  assert.equal(fact(what('1735689600'), 'Means'), '2025-01-01 00:00:00 UTC');
  assert.equal(fact(what('1735689600000000'), 'Means'), '2025-01-01 00:00:00 UTC');
  assert.match(what('d41d8cd98f00b204e9800998ecf8427e').label, /MD5/);
  assert.match(fact(what(jwt), 'Expired'), /^2023-11-14 22:13:20 UTC \(3 years ago\)$/);
  assert.match(fact(what('SGVsbG8sIHdvcmxkISBIb3cgYXJlIHlvdT8'), 'Begins'), /^Hello, world!/);
});

test('text formats', () => {
  const cases = [
    ['{"a":1,"b":[2]}', 'json'], ['[{"a":1},{"a":2}]', 'json'], ['{"a":1,}', 'json-broken'], ['{"a":1}\n{"a":2}\n', 'jsonl'],
    ['<?xml version="1.0"?><a/>', 'xml'], ['<note><to>x</to></note>', 'xml'], ['<svg xmlns="x"></svg>', 'svg'],
    ['<!doctype html><title>x</title>', 'html'], ['<table><tr><td>1</td></tr></table>', 'html'],
    ['name: x\nport: 80\nlist:\n  - a\n  - b\n', 'yaml'],
    ['SELECT name, age FROM users', 'sql'], ['select id from users where id = 3;', 'sql'], ['UPDATE users SET age = 3 WHERE id = 1', 'sql'],
    ['INSERT INTO t (a) VALUES (1);', 'sql'], ['-- a note\nCREATE TABLE t (a int);', 'sql'],
    ['a,b\n1,2\n3,4\n', 'csv'], ['a;b\n1;2\n3;4\n', 'csv'], ['a\tb\n1\t2\n', 'tsv'], ['name,note\n"Smith, J","a ""b"""\n', 'csv'],
    ['Fish &amp; chips', 'entities'], ['#!/bin/sh\necho hi\n', 'script'],
    ['pear\napple\nfig\n', 'list'], ['A plain sentence with nothing special about it.', 'text'],
  ];
  for (const [text, id] of cases) assert.equal(what(text).id, id, text);
  assert.equal(fact(what('{"a":1,\n"b":2,}'), 'First problem'), 'line 2, column 7');
  assert.equal(what('a;b\n1;2\n3;4\n').label, 'CSV table, split by semicolons');
});

test('ordinary words are not mistaken for something clever', () => {
  const cases = {
    'BMW makes cars, and this note starts with BM.': 'text',
    'MZ is how this sentence begins, oddly enough.': 'text',
    'Select a color from the list and press the button.': 'text',
    'Update the values where you see a red mark.': 'text',
    'Delete from this list whatever you do not need.': 'text',
    'internationalization': 'text',
    'HelloWorldFooBar': 'text',
    '555123': 'text',
    'Dear all,\nThe meeting moved, sadly, to Friday.\nPlease bring lunch, a pen and a friend.\n': 'text',
    'Note: the shop is shut on Monday.\nIt opens again on Tuesday at nine in the morning.': 'text',
    'He said 50% of people agree & disagree.': 'text',
    'cafebabe': 'text',
  };
  const wrong = Object.entries(cases).map(([text, id]) => [text, id, what(text).id]).filter(([, id, got]) => id !== got);
  assert.deepEqual(wrong, []);
});

test('a name that does not fit the contents gets a warning, and a program gets a louder one', () => {
  const jpg = [0xff, 0xd8, 0xff, 0xe0, ...new Array(60).fill(0)];
  assert.match(what(jpg, 'photo.png').warning, /^It is named \.png, but inside it is a JPEG image\. Renaming it to \.jpg/);
  assert.equal(what(jpg, 'photo.JPG').warning, null);
  assert.equal(what(jpg, 'photo').warning, null);
  const exe = new Uint8Array(200); exe.set([0x4d, 0x5a]);
  assert.match(what(exe, 'invoice.pdf').warning, /^Careful: .*Do not open it/);
  assert.match(what('just some words here', 'photo.jpg').warning, /inside it is plain text\. Renaming it to \.txt/);
  assert.match(what('{"a":1}', 'data.csv').warning, /inside it is JSON\./);
  assert.equal(what('a,b\n1,2\n', 'data.csv').warning, null);
  assert.equal(what('hello there, just words', 'notes.md').warning, null);
});

test('encodings: the reading is right and the marks land on the right bytes', () => {
  const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('a,b\n1,2\n', 'utf16le')]);
  const got = what(utf16);
  assert.deepEqual([got.id, fact(got, 'Encoding')], ['csv', 'UTF-16 (little-endian)']);
  assert.deepEqual(got.marks[0], { start: 4, end: 6 });
  const bom = what([0xef, 0xbb, 0xbf, ...bytes('é,b\n1,2\n')]);
  assert.deepEqual(bom.marks[0], { start: 5, end: 6 });
  assert.match(fact(what([0x63, 0x61, 0x66, 0xe9, 0x20, 0x61, 0x75]), 'Encoding'), /Windows-1252/);
});

test('empty, unknown, and cut short: always an answer, never an exception', () => {
  assert.equal(what('').id, 'empty');
  assert.equal(what([1, 2, 3, 0, 5, 6]).id, 'unknown');
  // A steady stream of nonsense, from a fixed seed so a failure can be repeated.
  let seed = 7;
  const next = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 16) & 255; };
  for (let i = 0; i < 3000; i += 1) {
    const s = SIGNATURES[i % SIGNATURES.length];
    const b = Uint8Array.from({ length: next() }, next);
    s.pattern.forEach((v, k) => { if (v !== null && s.offset + k < b.length) b[s.offset + k] = v; });
    const got = identify({ head: b, now: NOW });
    assert.ok(got.label && got.evidence && Array.isArray(got.tools), JSON.stringify([...b.slice(0, 40)]));
  }
  for (const file of ['heic-to-jpg-png/sample-photo.heic', 'xlsx-to-csv/sample.xlsx', 'image-resize-compress/sample-photo.jpg']) {
    const whole = fs.readFileSync(path.join(SAMPLES, file));
    for (let n = 0; n < 400; n += 1) identify({ head: whole.subarray(0, n), size: whole.length, now: NOW });
  }
});

test('a phone photo that stopped downloading right after its first bytes', () => {
  for (const n of [8, 9, 11]) assert.equal(what([0, 0, 0, 24, ...bytes('ftypheic')].slice(0, n), 'IMG_1.heic').id, 'unknown');
  assert.equal(what([0, 0, 0, 24, ...bytes('ftypheic')], 'IMG_1.heic').id, 'heic');
});

test('gzip says what was inside, when it was told', () => {
  const body = zlib.gzipSync('x');
  const named = Buffer.concat([body.subarray(0, 3), Buffer.from([8]), body.subarray(4, 10), Buffer.from('report.csv\0'), body.subarray(10)]);
  assert.equal(fact(what(named), 'Original name'), 'report.csv');
});

test('every "do this next" leads to a real tool', () => {
  const slugs = new Set(TOOLS.map((t) => t.slug));
  assert.deepEqual(ALL_NEXT_SLUGS.filter((s) => !slugs.has(s)), []);
});

test('sizes read the way a file manager writes them', () => {
  assert.deepEqual([0, 1, 999, 1000, 1234, 15600, 999949, 999950, 2.5e9].map(formatBytes), ['0 bytes', '1 byte', '999 bytes', '1.0 KB', '1.2 KB', '16 KB', '1000 KB', '1.0 MB', '2.5 GB']);
});

test('what a stranger wrote is shown as text, never run as markup', () => {
  const evil = '<img src=x onerror=alert(1)>';
  const files = [
    [`{"${evil.replace(/"/g, '')}":1}`, 'x.json'],
    [`${evil},b\n1,2\n`, 'x.csv'],
    [evil, `"><script>alert(1)</script>.txt`],
    [`#!${evil}\nx`, 'x.sh'],
  ];
  for (const [text, name] of files) {
    const head = bytes(text);
    const result = identify({ head, name, now: NOW });
    const html = renderReadout(result, { name, size: head.length, toolUrl: (s) => `/${s}/` }) + renderBytes(head, result.marks);
    assert.doesNotMatch(html, /<img|<script/i, text);
  }
  assert.equal(byteCells(bytes('<'), [], 1)[0].ch, '<');
  assert.match(renderBytes(bytes('<"'), []), /data-c="&lt;".*data-c="&quot;"/);
});

const named = (text, name) => identify({ head: new TextEncoder().encode(text), name, size: text.length, now: NOW });

test('a table that begins with the letters of another format is still a table', () => {
  assert.equal(named('OTTO,Bremen\nIDA,Kiel\n', 'a.csv').id, 'csv');
  assert.equal(named('OggS,1\nfLaC,2\n', 'a.csv').id, 'csv');
});

test('line breaks inside quoted cells do not hide a table, or add to its rows', () => {
  const got = named('name,note\nAda,"first\nsecond\nthird"\nBo,"x\ny"\n', 'a.csv');
  assert.equal(got.id, 'csv');
  assert.deepEqual(got.facts.find(([k]) => k === 'Rows'), ['Rows', '2 under the header']);
});

test('decimal commas do not make a semicolon file look comma-separated', () => {
  assert.equal(named('Datum;Preis, EUR;Menge, kg\n01.01.2026;1,50;2,75\n02.01.2026;3,10;4,25\n', 'a.csv').delimiter, ';');
});

test('camera files are TIFF inside and are not told to change their name', () => {
  for (const [head, name] of [[[0x4d, 0x4d, 0, 0x2a], 'a.nef'], [[0x49, 0x49, 0x2a, 0], 'a.dng'], [[0x4d, 0x4d, 0, 0x2a], 'a.dng']]) {
    const b = new Uint8Array(600).fill(0x80);
    b.set(head);
    assert.equal(identify({ head: b, name, size: 600, now: NOW }).warning ?? null, null, name);
  }
});
