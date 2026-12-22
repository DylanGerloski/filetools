/**
 * Runs every command shown in "The same job in a terminal" (src/terminal/)
 * and compares what it produces with the right answer. The same goes for each
 * gotcha: the naive command is run too, and has to go wrong in the way the page
 * says it does.
 *
 * bash, Python 3 and PowerShell 7 are expected to be on the machine. On Windows
 * the PowerShell commands are run a second time in Windows PowerShell 5.1.
 * Commands that need more than that are skipped, by name, when it is missing:
 *
 *   python3 -m venv termvenv
 *   termvenv/bin/pip install -r test/terminal-requirements.txt
 *   TERMINAL_VENV_PYTHON=$PWD/termvenv/bin/python node --test test/terminal.test.mjs
 *
 * Poppler comes from the system package manager (poppler-utils on Ubuntu).
 */

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { networkInterfaces } from 'node:os';
import { after, describe, it } from 'node:test';
import {
  BLUE, LOGO_PNG, PHOTO_JPEG, PIP_PACKAGES, PLAIN_PNG, RED,
  createBench, decodeJpeg, decodePng, findMachine, isWindows, missingReason, near,
  ordersWorkbook, pdfPages, pdfWithImages, pdfWithText, pdfWithWidths, withPhoneOrientation,
} from './helpers/terminalFixtures.mjs';

const require = createRequire(import.meta.url);
const { TOOLS } = require('../src/tools/index.js');
const { TERMINAL_BY_SLUG, terminalFor } = require('../src/terminal/index.js');
const { findCopyTells } = require('../scripts/check-copy-tells.js');
const jsQR = require('jsqr');
const yaml = require('js-yaml');

const machine = await findMachine();
const bench = createBench(machine);
after(() => rmSync(bench.root, { recursive: true, force: true }));

const lines = (text) => text.replace(/\n$/, '').split('\n');
/** PowerShell 7.7 warns about a switch that 5.1 cannot do without. */
const withoutWarnings = (text) => lines(text).filter((line) => !line.startsWith('WARNING:'));
const crlf = (...rows) => `${rows.join('\r\n')}\r\n`;
const HEIC = readFileSync(new URL('./fixtures/testsrc.heic', import.meta.url));

/** Every image stored as a JPEG inside a PDF, decoded, in page order. */
function jpegsInPdf(pdf) {
  const found = [];
  for (let at = pdf.indexOf('ffd8ff', 0, 'hex'); at !== -1; at = pdf.indexOf('ffd8ff', at + 3, 'hex')) {
    found.push(decodeJpeg(pdf.subarray(at, pdf.indexOf('endstream', at))));
  }
  return found;
}

/** Width and height from a JPEG's own header. */
const jpegSize = (buffer) => {
  const { width, height } = decodeJpeg(buffer);
  return [width, height];
};

/** Runs SQL in SQLite, through the Python that is already here. */
async function sqlite(lab, sql) {
  const dir = lab.folder({ 'run.sql': sql });
  const result = await lab.run('python', `
import json, sqlite3
db = sqlite3.connect(":memory:")
rows = []
for statement in open("run.sql", encoding="utf-8-sig").read().split(";\\n"):
    if statement.strip():
        rows = db.execute(statement).fetchall()
print(json.dumps(rows))`, { dir });
  return result.exit === 0 ? JSON.parse(result.stdout) : { error: result.stderr };
}

/* ---------- shared fixtures ---------- */

const ORDERS = crlf('order_id,customer,city,total', '0042,"Smith, John",Z\u00fcrich,12.50', '0043,Zo\u00eb,Reno,8');
const ORDERS_ROWS = [
  { order_id: '0042', customer: 'Smith, John', city: 'Z\u00fcrich', total: '12.50' },
  { order_id: '0043', customer: 'Zo\u00eb', city: 'Reno', total: '8' },
];

const JWT = ['{"alg":"HS256","typ":"JWT"}', '{"name":"Zo\u00eb M","exp":1767225600}', 'sig']
  .map((part) => Buffer.from(part).toString('base64url')).join('.');

const PRICES = [['Item', 'Size', 'Price'], ['Mug', '300 ml', '1,250.00'], ['Teapot', '900 ml', '18.00'], ['Spoon', '15 cm', '3.50']];
const pricesAt = (columns, top, height) =>
  PRICES.flatMap((row, r) => row.map((text, c) => ({ x: columns[c], y: top + r * height, text })));
const pricesUnruled = () => pdfWithText([pricesAt([72, 220, 380], 100, 20)]);
const pricesRuled = () => pdfWithText([pricesAt([76, 226, 386], 114, 20)], {
  lines: [
    ...[100, 120, 140, 160, 180].map((y) => [72, y, 500, y]),
    ...[72, 222, 382, 500].map((x) => [x, 100, x, 180]),
  ],
});

const STATEMENT_ROWS = [
  ['01/03', 'COFFEE SHOP', '4.50', '', '995.50'],
  ['01/05', 'PAYROLL DEPOSIT', '', '2,100.00', '3,095.50'],
  ['01/09', 'RENT, JANUARY', '1,200.00', '', '1,895.50'],
];
function statementPdf() {
  const header = ['Date', 'Description', 'Money out', 'Money in', 'Balance'];
  const place = (row, y) => [
    { x: 52, y, text: row[0] },
    { x: 115, y, text: row[1] },
    ...[375, 455, 545].map((x, i) => ({ x, y, text: row[i + 2], right: true })),
  ].filter((item) => item.text);
  const page = (rows, title) => [
    { x: 52, y: 60, text: title },
    ...place(header, 120),
    ...rows.flatMap((row, i) => place(row, 140 + i * 18)),
  ];
  return pdfWithText([page(STATEMENT_ROWS.slice(0, 2), 'Example Bank'), page(STATEMENT_ROWS.slice(2), 'Page 2')]);
}

const QUERY = `select id, name -- the people we email
from users
where active = 1 and name <> 'from  -- here'
order by name;
`;
const USERS = `create table users (id integer, name text, active integer);
insert into users values (1, 'Zo\u00eb', 1);
insert into users values (2, 'Ada', 1);
insert into users values (3, 'Gone', 0);
`;

const ESSAY = 'Caf\u00e9 life. The caf\u00e9 is open? Yes... the price is 3.50, and the tea is well-known!\n';

/* ---------- one entry per tool ---------- */

/**
 * files   what is in the folder before the command runs (or an async function
 *         returning it)
 * checks  one per command, in order: a function given the result, or an object
 *           verify       the same function
 *           exit         expected exit code, when it is not 0
 *           ps7          needs PowerShell 7, so 5.1 is not tried
 *           windowsOnly  cannot run anywhere else
 *           unavailable  async (lab) => a reason to skip, or null
 * gotcha  runs the naive command and shows it going wrong
 * gotchaNeeds  what that takes beyond the shells
 */
const CASES = {
  'base64-encode-decode': {
    files: { 'logo.png': LOGO_PNG },
    checks: [
      (r) => {
        assert.equal(r.bytes('logo.b64').toString(), LOGO_PNG.toString('base64'));
        assert.deepEqual(r.bytes('logo-copy.png'), LOGO_PNG);
        assert.equal(r.stdout.trim(), 'aGVsbG8=');
      },
      (r) => {
        assert.equal(r.read('logo.b64').trim(), LOGO_PNG.toString('base64'));
        assert.deepEqual(r.bytes('logo-copy.png'), LOGO_PNG);
      },
      (r) => assert.equal(r.stdout, '{"name":"Zo\u00eb M"}\n'),
    ],
    async gotcha(lab) {
      const dir = lab.folder();
      assert.equal((await lab.run('bash', 'echo hello | base64', { dir })).stdout, 'aGVsbG8K\n');
      const moved = await lab.run('powershell', 'New-Item sub -ItemType Directory | Out-Null; Set-Location sub\n' +
        '[IO.Path]::GetFullPath("logo.png") -eq "$PWD/logo.png".Replace("/", [IO.Path]::DirectorySeparatorChar)', { dir });
      assert.equal(moved.stdout.trim(), 'False', '.NET paths do not follow Set-Location');
    },
  },

  'compare-csv': {
    files: {
      'old.csv': crlf('sku,name,price', 'A1,Mug,8.50', 'A2,"Tea, green",4', 'A3,Rent,10', 'A4,Caf\u00e9,3'),
      'new.csv': crlf('sku,name,price', 'A3,rent,10', 'A2,"Tea, green",4', 'A1,Mug,9.00', 'A5,Spoon,1'),
    },
    checks: [
      {
        exit: 1,
        verify: (r) => assert.deepEqual(lines(r.stdout).filter((line) => /^[<>]/.test(line)).sort(), [
          '< A1,Mug,8.50', '< A3,Rent,10', '< A4,Caf\u00e9,3', '> A1,Mug,9.00', '> A3,rent,10', '> A5,Spoon,1',
        ]),
      },
      (r) => {
        const [header, ...rows] = r.csv('changes.csv');
        assert.deepEqual(header, ['sku', 'name', 'price', 'SideIndicator']);
        assert.deepEqual(rows, [
          ['A1', 'Mug', '8.50', '<='], ['A1', 'Mug', '9.00', '=>'],
          ['A3', 'Rent', '10', '<='], ['A3', 'rent', '10', '=>'],
          ['A4', 'Caf\u00e9', '3', '<='], ['A5', 'Spoon', '1', '=>'],
        ]);
      },
      (r) => assert.deepEqual(lines(r.stdout), [
        'changed A1 price: 8.50 -> 9.00', 'changed A3 name: Rent -> rent', 'removed A4', 'added A5',
      ]),
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'old.csv': 'sku,name\nA1,"Mug"\nA2,"Tea"\n', 'new.csv': 'sku,name\nA1,Mug\nA2,Tea\n' });
      const diff = await lab.run('bash', 'diff old.csv new.csv', { dir });
      assert.equal(lines(diff.stdout).filter((line) => /^[<>]/.test(line)).length, 4, 'every data row is reported');
      const cased = await lab.run('powershell', `
Compare-Object ([pscustomobject]@{ name = 'Rent' }) ([pscustomobject]@{ name = 'rent' }) -Property name`, { dir });
      assert.equal(cased.stdout.trim(), '', 'without -CaseSensitive the change is not reported');
    },
  },

  'csv-to-json': {
    files: { 'orders.csv': ORDERS },
    checks: [
      (r) => assert.deepEqual(r.json('orders.json'), ORDERS_ROWS),
      (r) => assert.deepEqual(r.json('orders.json'), ORDERS_ROWS),
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'orders.csv': `\ufeff${ORDERS}`, 'one.csv': 'id\n7\n' });
      const code = (encoding) => `
import csv
with open("orders.csv", newline="", encoding="${encoding}") as f:
    print(next(csv.DictReader(f)).get("order_id"))`;
      assert.equal((await lab.run('python', code('utf-8'), { dir })).stdout, 'None\n');
      assert.equal((await lab.run('python', code('utf-8-sig'), { dir })).stdout, '0042\n');
      const one = await lab.run('powershell', `
Import-Csv one.csv | ConvertTo-Json -Compress
ConvertTo-Json @(Import-Csv one.csv) -Compress`, { dir });
      assert.deepEqual(lines(one.stdout), ['{"id":"7"}', '[{"id":"7"}]']);
    },
  },

  'csv-to-sql-insert': {
    files: { 'customers.csv': crlf('id,name,zip,note', "1,Conor O'Brien,00501,", '2,"Smith, John",89501,said ""hi""', '3,Zo\u00eb,,ok') },
    checks: [0, 1].map(() => async (r) => {
      const rows = await sqlite(bench, `create table customers (id integer, name text, zip text, note text);\n${
        r.read('customers.sql')}select * from customers;\n`);
      assert.deepEqual(rows, [
        [1, "Conor O'Brien", '00501', null], [2, 'Smith, John', '89501', 'said ""hi""'], [3, 'Zo\u00eb', null, 'ok'],
      ]);
    }),
    async gotcha(lab) {
      const naive = await sqlite(lab, "create table t (name text);\ninsert into t values ('Conor O'Brien');\n");
      assert.match(naive.error, /syntax error/);
    },
  },

  'csv-to-xlsx': {
    files: { 'orders.csv': ORDERS },
    checks: [
      async (r) => assert.deepEqual(await sheetCells(r.bytes('orders.xlsx')), [
        ['order_id', 'customer', 'city', 'total'], ['0042', 'Smith, John', 'Z\u00fcrich', '12.50'], ['0043', 'Zo\u00eb', 'Reno', '8'],
      ]),
      async (r) => assert.deepEqual(await sheetCells(r.bytes('orders.xlsx')), [
        ['order_id', 'customer', 'city', 'total'], ['0042', 'Smith, John', 'Z\u00fcrich', 12.5], ['0043', 'Zo\u00eb', 'Reno', 8],
      ]),
    ],
    gotchaNeeds: ['openpyxl'],
    async gotcha(lab) {
      const dir = lab.folder({ 'orders.csv': 'note\n"=SUM(1,2)"\n' });
      const [command] = terminalFor('csv-to-xlsx').commands;
      const r = await lab.run('python', command.code, { dir, needs: command.needs });
      assert.deepEqual(await sheetCells(r.bytes('orders.xlsx')), [['note'], [{ formula: 'SUM(1,2)' }]]);
    },
  },

  'remove-duplicate-lines': {
    files: { 'emails.txt': 'zo\u00eb@example.com\nAda@example.com\nzo\u00eb@example.com\nada@example.com\n\nAda@example.com\n\n' },
    checks: [
      (r) => {
        assert.equal(r.read('unique.txt'), 'zo\u00eb@example.com\nAda@example.com\nada@example.com\n\n');
        assert.equal(r.read('unique-any-case.txt'), 'zo\u00eb@example.com\nAda@example.com\n\n');
      },
      (r) => assert.equal(r.read('unique.txt'), 'zo\u00eb@example.com\nAda@example.com\nada@example.com\n\n'),
      (r) => assert.equal(r.read('unique.txt'), 'zo\u00eb@example.com\nAda@example.com\nada@example.com\n\n'),
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'list.csv': 'name\nzed\nada\nzed\n' });
      const r = await lab.run('bash', 'uniq list.csv; echo --; sort -u list.csv', { dir });
      assert.equal(r.stdout, 'name\nzed\nada\nzed\n--\nada\nname\nzed\n');
      const ps = await lab.run('powershell', "'zed', 'Ada', 'ada' | Sort-Object -Unique", { dir });
      assert.equal(lines(ps.stdout).length, 2, 'Sort-Object -Unique ignores case');
      assert.equal(lines(ps.stdout)[1], 'zed', 'and reorders');
    },
  },

  'extract-images-from-pdf': {
    files: async () => ({ 'brochure.pdf': await pdfWithImages() }),
    checks: [
      (r) => {
        const pictures = r.list().filter((name) => name.startsWith('image-'));
        const photo = pictures.find((name) => name.endsWith('.jpg'));
        assert.deepEqual(r.bytes(photo), PHOTO_JPEG, 'the photo is the original file, byte for byte');
        const logo = pictures.filter((name) => name.endsWith('.png')).map((name) => decodePng(r.bytes(name)));
        assert.ok(logo.some((image) => image.width === 60 && near(image.at(30, 20), RED)));
        assert.match(r.stdout, /1600 +800/);
      },
      (r) => {
        const pictures = r.list().filter((name) => name.startsWith('page-'));
        assert.equal(pictures.filter((name) => name.startsWith('page-1-')).length, 2);
        assert.equal(pictures.filter((name) => name.startsWith('page-2-')).length, 1, 'the logo again, from page 2');
        const photo = decodeJpeg(r.bytes(pictures.find((name) => name.endsWith('.jpg'))));
        assert.ok(near(photo.at(100, 100), RED) && near(photo.at(1500, 100), BLUE));
        const logo = decodePng(r.bytes(pictures.find((name) => name.endsWith('.png'))));
        assert.deepEqual([logo.width, logo.height], [60, 40]);
        assert.ok(near(logo.at(30, 20), RED));
      },
    ],
    gotchaNeeds: ['poppler'],
    async gotcha(lab) {
      const dir = lab.folder({ 'brochure.pdf': await pdfWithImages() });
      const r = await lab.run('bash', 'pdfimages -list brochure.pdf', { dir });
      assert.match(r.stdout, / smask /, 'the transparency is listed as an image of its own');
    },
  },

  'flatten-json': {
    files: {
      'order.json': JSON.stringify({ user: { name: 'Zo\u00eb', roles: ['admin', 'editor'] }, zip: '00501', tags: [], meta: {}, paid: true }),
      'orders.json': JSON.stringify([{ id: '0042', user: { name: 'Zo\u00eb', city: 'Reno' } }, { id: '0043', user: { name: 'Smith, John' }, tags: ['a'] }]),
    },
    checks: [
      (r) => assert.deepEqual(JSON.parse(r.stdout), {
        'user.name': 'Zo\u00eb', 'user.roles.0': 'admin', 'user.roles.1': 'editor', zip: '00501', tags: [], meta: {}, paid: true,
      }),
      (r) => assert.deepEqual(r.csv('orders.csv'), [
        ['id', 'user.name', 'user.city', 'tags'], ['0042', 'Zo\u00eb', 'Reno', ''], ['0043', 'Smith, John', '', "['a']"],
      ]),
    ],
    gotchaNeeds: ['pandas'],
    async gotcha(lab) {
      const dir = lab.folder({ 'orders.json': '[{"qty": 3}, {"id": 1}]' });
      const command = terminalFor('flatten-json').commands[1];
      const r = await lab.run('python', command.code, { dir, needs: command.needs });
      assert.equal(r.csv('orders.csv')[1][0], '3.0');
    },
  },

  'file-type-identifier': {
    files: { mystery: '%PDF-1.7\nand then some more' },
    checks: [
      (r) => {
        const [words, mime, bytes] = lines(r.stdout);
        assert.match(words, /^mystery: +PDF document/);
        assert.equal(mime, 'application/pdf');
        assert.match(bytes, /^ *25 50 44 46 2d 31 2e 37 0a 61 6e 64 20 74 68 65$/);
      },
      (r) => assert.equal(r.stdout.trim(), '25-50-44-46-2D-31-2E-37-0A-61-6E-64-20-74-68-65'),
      (r) => assert.deepEqual(lines(r.stdout), ['25 50 44 46 2d 31 2e 37 0a 61 6e 64 20 74 68 65', "b'%PDF-1.7\\nand the'"]),
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'photo.jpg': '%PDF-1.7' });
      const r = await lab.run('python', 'import mimetypes\nprint(mimetypes.guess_type("photo.jpg")[0])', { dir });
      assert.equal(r.stdout.trim(), 'image/jpeg');
    },
  },

  'hash-generator': {
    files: { 'installer.dmg': 'hello' },
    checks: [
      (r) => {
        const sha256 = createHash('sha256').update('hello').digest('hex');
        const out = lines(r.stdout);
        // Git Bash marks the file as binary with a star; elsewhere it is a space.
        assert.match(out[0], new RegExp(`^${sha256} [ *]installer\\.dmg$`));
        assert.ok(out[1].endsWith(createHash('md5').update('hello').digest('hex')));
        assert.match(out[2], new RegExp(`^${sha256} [ *]-$`));
        assert.equal(out[3], 'installer.dmg: OK');
      },
      (r) => {
        assert.match(r.stdout, new RegExp(createHash('sha256').update('hello').digest('hex'), 'i'));
        assert.equal(lines(r.stdout.trim()).at(-1), 'True');
      },
      (r) => assert.deepEqual(lines(r.stdout), ['md5', 'sha1', 'sha256', 'sha384', 'sha512'].map(
        (name) => `${name} ${createHash(name).update('hello').digest('hex')}`
      )),
    ],
    async gotcha(lab) {
      const r = await lab.run('bash', 'echo hello | shasum -a 256', { dir: lab.folder() });
      assert.ok(r.stdout.startsWith(createHash('sha256').update('hello\n').digest('hex')));
      assert.ok(!r.stdout.startsWith(createHash('sha256').update('hello').digest('hex')));
    },
  },

  'heic-to-jpg-png': {
    files: { 'IMG_0412.HEIC': HEIC, 'beach.heic': HEIC, 'notes.txt': 'not a photo' },
    checks: [
      async (r) => {
        assert.deepEqual(r.list(), ['IMG_0412.HEIC', 'IMG_0412.jpg', 'beach.heic', 'beach.jpg', 'notes.txt']);
        const [width, height] = jpegSize(r.bytes('IMG_0412.jpg'));
        assert.deepEqual([width, height], heicSize(HEIC));
        assert.deepEqual(jpegSize(r.bytes('beach.jpg')), [width, height]);
        assert.equal(r.bytes('beach.jpg').indexOf('Exif'), -1);
        // What the note says about PNG.
        const command = terminalFor('heic-to-jpg-png').commands[0];
        const png = await bench.run('python', command.code.replace('.jpg', '.png'), { dir: r.dir, needs: command.needs });
        assert.deepEqual([decodePng(png.bytes('beach.png')).width, png.stderr], [width, '']);
        const dated = bench.folder({ 'dated.heic': await heicWithDate(bench) });
        const plain = await bench.run('python', command.code, { dir: dated, needs: command.needs });
        assert.equal(plain.bytes('dated.jpg').indexOf('2026:08:15'), -1, 'the date is left behind');
      },
      {
        files: async (lab) => ({ 'IMG_0412.HEIC': await heicWithDate(lab) }),
        verify: (r) => {
          const jpeg = r.bytes('IMG_0412.jpg');
          assert.ok(near(decodeJpeg(jpeg).at(16, 16), RED));
          assert.notEqual(jpeg.indexOf('2026:08:15 09:30:00'), -1, 'the date it was taken is still there');
        },
      },
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'IMG_0412.HEIC': HEIC });
      const r = await lab.run('bash', 'shopt -s nullglob; found=(*.heic); echo "$' + '{#found[@]}"', { dir });
      assert.equal(r.stdout, '0\n');
    },
  },

  'html-entity-encode-decode': {
    files: { 'snippet.html': `<a href="/menu">Zo\u00eb's caf\u00e9 & bar</a>\n` },
    checks: [
      (r) => assert.equal(r.read('escaped.html'), '&lt;a href=&quot;/menu&quot;&gt;Zo\u00eb&#39;s caf\u00e9 &amp; bar&lt;/a&gt;\n'),
      (r) => assert.deepEqual(lines(r.stdout).filter(Boolean), [
        '&lt;a href=&quot;/menu&quot;&gt;Zo&#235;&#39;s caf&#233; &amp; bar&lt;/a&gt;', '<b>Caf\u00e9</b> \u00a9 2026',
      ]),
      (r) => {
        assert.equal(r.read('escaped.html'), '&lt;a href=&quot;/menu&quot;&gt;Zo\u00eb&#x27;s caf\u00e9 &amp; bar&lt;/a&gt;\n');
        assert.equal(r.stdout, '<b>Caf\u00e9</b> \u00a9 2026\n');
      },
    ],
    async gotcha(lab) {
      const r = await lab.run('bash', "printf '<b>' | sed -e 's/</\\&lt;/g' -e 's/&/\\&amp;/g'", { dir: lab.folder() });
      assert.equal(r.stdout, '&amp;lt;b>');
      const names = await lab.run('python', 'from html.entities import html5\nprint(len(html5))', { dir: lab.folder() });
      assert.ok(Number(names.stdout) > 2000);
    },
  },

  'html-table-to-csv': {
    files: {
      'report.html': `<!doctype html><meta charset="utf-8"><p>Before, not in a table</p>
<table>
  <tr><th>City</th><th>ZIP</th><th>Note</th></tr>
  <tr><td>Holtsville, NY</td><td>00501</td><td>first &amp; <b>lowest</b></td></tr>
  <tr><td>Z\u00fcrich<td>8001<td>no closing
    tags</tr>
</table>`,
    },
    // pandas leaves two spaces where the HTML had a line break inside a cell; a
    // browser shows one, so runs of spaces are treated as equal here.
    checks: [(cell) => cell, (cell) => cell.replace(/ +/g, ' ')].map((tidy) => (r) =>
      assert.deepEqual(r.csv('report.csv').map((row) => row.map(tidy)), [
        ['City', 'ZIP', 'Note'], ['Holtsville, NY', '00501', 'first & lowest'], ['Z\u00fcrich', '8001', 'no closing tags'],
      ])),
    gotchaNeeds: ['pandas', 'lxml'],
    async gotcha(lab) {
      const dir = lab.folder({
        'report.html': '<table><tr><th>ZIP</th></tr><tr><td>00501</td></tr></table>',
        'merged.html': '<table><tr><th>a</th><th>b</th></tr><tr><td colspan="2">x</td></tr></table>',
      });
      const r = await lab.run('python', `import pandas as pd
print(pd.read_html("report.html")[0].to_csv(index=False).split())
print(pd.read_html("merged.html")[0].values.tolist())`, { dir, needs: ['pandas'] });
      assert.deepEqual(lines(r.stdout), ["['ZIP', '501']", "[['x', 'x']]"]);
    },
  },

  'image-resize-compress': {
    files: { 'photo.jpg': withPhoneOrientation(PHOTO_JPEG) },
    checks: [
      async (r) => {
        uprightPhoto(r.bytes('photo-small.jpg'));
        // What the note says about WebP, PNG and small pictures.
        const { code, needs } = terminalFor('image-resize-compress').commands[0];
        const dir = bench.folder({ 'photo.jpg': PHOTO_JPEG, 'logo.png': LOGO_PNG });
        const webp = await bench.run('python', code.replace('photo-small.jpg', 'photo-small.webp'), { dir, needs });
        assert.equal(webp.bytes('photo-small.webp').toString('latin1', 8, 12), 'WEBP');
        const png = await bench.run('python', code.replace('photo.jpg', 'logo.png')
          .replace('.convert("RGB")', '').replace('photo-small.jpg', 'small.png'), { dir, needs });
        const logo = decodePng(png.bytes('small.png'));
        assert.deepEqual([logo.width, logo.height, logo.at(2, 2)[3]], [60, 40, 0], 'no bigger, still transparent');
      },
      { windowsOnly: true, verify: (r) => uprightPhoto(r.bytes('photo-small.jpg')) },
    ],
    gotchaNeeds: ['pillow'],
    async gotcha(lab) {
      const dir = lab.folder({ 'photo.jpg': withPhoneOrientation(PHOTO_JPEG) });
      await lab.run('python', `from PIL import Image
photo = Image.open("photo.jpg")
photo.thumbnail((1200, 1200))
photo.save("photo-small.jpg")`, { dir, needs: ['pillow'] });
      const small = readFileSync(`${dir}/photo-small.jpg`);
      assert.deepEqual(jpegSize(small), [1200, 600], 'lying on its side');
      assert.equal(small.indexOf('Exif'), -1, 'and the tag that said so is gone');
    },
  },

  'jpg-png-to-pdf': {
    files: { 'receipt-1.jpg': withPhoneOrientation(PHOTO_JPEG), 'receipt-2.png': PLAIN_PNG, 'logo.png': LOGO_PNG },
    checks: [
      async (r) => {
        const pdf = r.bytes('receipts.pdf');
        const pages = await pdfPages(pdf);
        assert.equal(pages.length, 2);
        assert.equal(pages[0].width, pages[0].height * 2, 'the page has the shape of the photo');
        assert.deepEqual(pages.map((page) => page.rotation), [90, 0], 'the phone photo is shown upright');
        assert.notEqual(pdf.indexOf(r.bytes('receipt-1.jpg')), -1, 'the JPEG is in there byte for byte');
      },
      async (r) => {
        const pdf = r.bytes('receipts.pdf');
        assert.deepEqual((await pdfPages(pdf)).map((page) => [page.width, page.height]), [[400, 800], [30, 20]]);
        const [photo, logo] = jpegsInPdf(pdf);
        assert.ok(near(photo.at(100, 100), RED) && near(photo.at(100, 1500), BLUE), 'upright: red on top');
        assert.ok(near(logo.at(2, 2), [255, 255, 255]), 'transparent became white');
        assert.ok(near(logo.at(30, 20), RED));
      },
    ],
    gotchaNeeds: ['pillow'],
    async gotcha(lab) {
      const dir = lab.folder({ 'logo.png': LOGO_PNG });
      await lab.run('python', 'from PIL import Image\nImage.open("logo.png").convert("RGB").save("logo.pdf")', { dir, needs: ['pillow'] });
      assert.ok(near(jpegsInPdf(readFileSync(`${dir}/logo.pdf`))[0].at(2, 2), [0, 0, 0]), 'black');
    },
  },

  'json-diff': {
    files: {
      'old.json': '{"name": "Zo\u00eb", "address": {"city": "Reno", "zip": "00501"}, "tags": [1, 2], "old": null}',
      'new.json': '{"tags": [1, 3], "address": {"zip": "501", "city": "Reno"}, "name": "Zo\u00eb", "paid": true}',
    },
    checks: [
      {
        exit: 1,
        verify: (r) => {
          const changed = lines(r.stdout).filter((line) => /^[<>]/.test(line)).join('\n');
          assert.match(changed, /<\s+"zip": "00501"/);
          assert.match(changed, />\s+"zip": "501"/);
          assert.match(changed, /<\s+"old": null/);
          assert.match(changed, />\s+"paid": true/);
          assert.doesNotMatch(changed, /name|city/, 'keys that only moved are not reported');
        },
      },
      (r) => assert.deepEqual(lines(r.stdout), [
        'changed $.address.zip: "00501" -> "501"', 'removed $.old', 'added $.paid = true', 'changed $.tags: [1, 2] -> [1, 3]',
      ]),
    ],
    async gotcha(lab) {
      const [command] = terminalFor('json-diff').commands;
      const dir = lab.folder({ 'old.json': '{"a": 1}', 'new.json': '{"a": 1, "b": 2}' });
      const r = await lab.run('bash', command.code, { dir });
      assert.match(r.stdout, /<\s+"a": 1\n/);
      assert.match(r.stdout, />\s+"a": 1,\n/);
      const same = lab.folder({ 'old.json': '{"a": 1, "b": 2}', 'new.json': '{"b": 2, "a": 1}' });
      assert.equal((await lab.run('bash', command.code, { dir: same })).stdout, '');
    },
  },

  'json-minify-beautify': {
    files: {
      'orders.json': '{ "city": "Z\u00fcrich", "when": "2026-08-15T10:00:00+02:00",\n "a": {"b": {"c": {"d": [1, 2]}}}, "<b>": "00501" }',
    },
    checks: [
      (r) => {
        assert.equal(r.read('small.json').trim(), '{"city":"Z\u00fcrich","when":"2026-08-15T10:00:00+02:00","a":{"b":{"c":{"d":[1,2]}}},"<b>":"00501"}');
        assert.equal(r.read('pretty.json').trim(), JSON.stringify(JSON.parse(r.read('orders.json')), null, 4));
      },
      {
        ps7: true,
        verify: async (r) => {
          assert.equal(r.read('small.json').trim(), '{"city":"Z\u00fcrich","when":"2026-08-15T10:00:00+02:00","a":{"b":{"c":{"d":[1,2]}}},"<b>":"00501"}');
          assert.equal(r.read('pretty.json').trim(), JSON.stringify(JSON.parse(r.read('orders.json')), null, 2));
          // "Leaves every value exactly as it was", down to the digits.
          const exact = '{"id":12345678901234567890,"price":1.50}';
          const { code } = terminalFor('json-minify-beautify').commands[1];
          const digits = await bench.run('powershell', code, { dir: bench.folder({ 'orders.json': exact }) });
          assert.equal(digits.read('small.json').trim(), exact);
        },
      },
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'orders.json': '{"a":{"b":{"c":{"d":1}}},"when":"2026-08-15T10:00:00+05:45"}', 'accent.json': '"\u00e9"' });
      const r = await lab.run('powershell', 'Get-Content orders.json -Raw | ConvertFrom-Json | ConvertTo-Json -Compress', { dir });
      assert.match(withoutWarnings(r.stdout).join(''), /"@\{d=1\}"|"c":"@\{/);
      assert.doesNotMatch(r.stdout, /10:00:00\+05:45/, 'the time was moved to this machine\u2019s own zone');
      const accent = await lab.run('bash', 'python3 -m json.tool accent.json', { dir });
      assert.equal(accent.stdout, '"\\u00e9"\n');
    },
  },

  'json-to-csv': {
    files: {},
    checks: [
      {
        files: { 'orders.json': '[{"id":"0042","who":"Smith, John"},{"id":"0043","who":"Zo\u00eb","qty":3}]' },
        verify: (r) => assert.deepEqual(r.csv('orders.csv'), [['id', 'who', 'qty'], ['0042', 'Smith, John', ''], ['0043', 'Zo\u00eb', '3']]),
      },
      {
        files: {
          'orders.json': '[{"id":"0042","address":{"city":"Z\u00fcrich","geo":{"lat":1.5}},"tags":["a","\u00e9"]},{"id":"0043","paid":true,"note":null}]',
        },
        verify: (r) => assert.deepEqual(r.csv('orders.csv'), [
          ['id', 'address.city', 'address.geo.lat', 'tags', 'paid', 'note'],
          ['0042', 'Z\u00fcrich', '1.5', '["a", "\u00e9"]', '', ''],
          ['0043', '', '', '', 'true', ''],
        ]),
      },
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'orders.json': '[{"id":1,"address":{"city":"Reno"},"at":"2026-08-15T10:00:00Z"},{"id":2,"note":"lost"}]' });
      const r = await lab.run('powershell', `
Get-Content orders.json -Raw | ConvertFrom-Json | ForEach-Object { $_ } | Export-Csv orders.csv -NoTypeInformation`, { dir });
      assert.deepEqual(r.csv('orders.csv')[0], ['id', 'address', 'at'], 'note is gone');
      assert.equal(r.csv('orders.csv')[1][1], '@{city=Reno}');
      assert.notEqual(r.csv('orders.csv')[1][2], '2026-08-15T10:00:00Z', 'and the date was rewritten');
    },
  },

  'json-to-yaml': {
    files: { 'settings.json': '{\n  "zebra": "caf\u00e9",\n  "country": "NO",\n  "version": "1.10",\n  "apple": [1, true, null]\n}\n' },
    checks: [
      (r) => assert.deepEqual(yaml.load(r.read('settings.yaml')), JSON.parse(r.read('settings.json'))),
      (r) => {
        const text = r.read('settings.yaml');
        assert.deepEqual(yaml.load(text), JSON.parse(r.read('settings.json')));
        assert.ok(text.startsWith('zebra: caf\u00e9\n'), 'same order, readable accents');
        assert.doesNotMatch(text, /[{}]/);
      },
    ],
    gotchaNeeds: ['pyyaml'],
    async gotcha(lab) {
      const dir = lab.folder({ 'tabs.yaml': '{\n\t"a": 1\n}\n', 'spaces.yaml': '{\n  "a": 1\n}\n' });
      const r = await lab.run('python', `import yaml
print(yaml.safe_dump({"zebra": "caf\\u00e9", "apple": 1}))
print(yaml.safe_load(open("spaces.yaml")))
try:
    yaml.safe_load(open("tabs.yaml"))
except yaml.YAMLError as error:
    print("refused")`, { dir, needs: ['pyyaml'] });
      assert.equal(r.stdout, 'apple: 1\nzebra: "caf\\xE9"\n\n{\'a\': 1}\nrefused\n');
    },
  },

  'jwt-decoder': {
    files: { 'token.txt': `${JWT}\n` },
    checks: [
      (r) => assert.equal(r.stdout, '{"name":"Zo\u00eb M","exp":1767225600}'),
      (r) => assert.equal(r.stdout.trim(), '{"name":"Zo\u00eb M","exp":1767225600}'),
      (r) => {
        const [json, expires] = r.stdout.split('expires ');
        assert.deepEqual(JSON.parse(json), [{ alg: 'HS256', typ: 'JWT' }, { name: 'Zo\u00eb M', exp: 1767225600 }]);
        assert.equal(expires, '2026-01-01 00:00:00+00:00\n');
      },
    ],
    async gotcha(lab) {
      assert.match(JWT.split('.')[1], /[-_]/);
      const r = await lab.run('bash', 'cut -d. -f2 token.txt | base64 --decode', { dir: lab.folder({ 'token.txt': JWT }) });
      assert.notEqual(r.stdout, '{"name":"Zo\u00eb M","exp":1767225600}');
      assert.match(r.stderr, /invalid input/);
    },
  },

  'merge-csv': {
    files: {
      'january.csv': crlf('order_id,customer,total', '0042,"Smith, John",12.50').trimEnd(),
      'february.csv': crlf('order_id,customer,total', '0043,Zo\u00eb,8'),
    },
    checks: [
      (r) => assert.deepEqual(r.csv('all.csv'), [['order_id', 'customer', 'total'], ['0042', 'Smith, John', '12.50'], ['0043', 'Zo\u00eb', '8']]),
      ...[0, 1].map(() => ({
        files: {
          'january.csv': crlf('order_id,customer', '0042,"Smith, John"'),
          'february.csv': crlf('phone,order_id,customer', '555,0043,Zo\u00eb'),
        },
        verify: (r) => assert.deepEqual(r.csv('all.csv'), [['order_id', 'customer', 'phone'], ['0042', 'Smith, John', ''], ['0043', 'Zo\u00eb', '555']]),
      })),
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'january.csv': 'id,name\n1,Ada', 'february.csv': 'id,phone\n2,555\n' });
      assert.equal((await lab.run('bash', 'cat january.csv february.csv', { dir })).stdout, 'id,name\n1,Adaid,phone\n2,555\n');
      const r = await lab.run('powershell', 'Import-Csv january.csv, february.csv | Export-Csv all.csv -NoTypeInformation', { dir });
      assert.deepEqual(r.csv('all.csv'), [['id', 'name'], ['1', 'Ada'], ['2', '']], 'phone is gone');
      if (machine.windowsPowerShell) {
        const typed = await lab.run('powershell', 'Import-Csv january.csv | Export-Csv typed.csv', { dir, edition: '5.1' });
        assert.match(typed.read('typed.csv'), /^#TYPE /, '5.1 needs -NoTypeInformation');
      }
      const cased = lab.folder({ 'january.csv': 'Email\na@example.com\n', 'february.csv': 'email\nb@example.com\n' });
      const ps = await lab.run('powershell', terminalFor('merge-csv').commands[1].code, { dir: cased });
      assert.deepEqual(ps.csv('all.csv'), [['Email'], ['a@example.com'], ['b@example.com']]);
    },
  },

  'merge-pdf': {
    files: async () => ({
      'cover.pdf': await pdfWithWidths([201]), 'report.pdf': await pdfWithWidths([202, 203]), 'appendix.pdf': await pdfWithWidths([204]),
    }),
    checks: [0, 1].map(() => async (r) =>
      assert.deepEqual((await pdfPages(r.bytes('combined.pdf'))).map((page) => page.width), [201, 202, 203, 204])),
    gotchaNeeds: ['poppler'],
    async gotcha(lab) {
      const dir = lab.folder({ 'a.pdf': await pdfWithWidths([201]), 'b.pdf': await pdfWithWidths([202]), 'c.pdf': await pdfWithWidths([203]) });
      const r = await lab.run('bash', 'pdfunite *.pdf', { dir });
      assert.deepEqual((await pdfPages(r.bytes('c.pdf'))).map((page) => page.width), [201, 202], 'c.pdf was overwritten');
      const order = await lab.run('bash', 'echo page-*.pdf', { dir: lab.folder({ 'page-2.pdf': '', 'page-10.pdf': '' }) });
      assert.equal(order.stdout, 'page-10.pdf page-2.pdf\n');
    },
  },

  'rotate-pdf': {
    files: async () => ({ 'scan.pdf': await pdfWithWidths([201, 202, 203, 204, 205]) }),
    checks: [
      async (r) => assert.deepEqual((await pdfPages(r.bytes('scan-rotated.pdf'))).map((page) => page.rotation), [90, 90, 90, 90, 90]),
      async (r) => assert.deepEqual(
        (await pdfPages(r.bytes('scan-rotated.pdf'))).map((page) => [page.width, page.rotation]),
        [[201, 0], [202, 180], [203, 0], [204, 0], [205, 180]]
      ),
    ],
    gotchaNeeds: ['pypdf'],
    async gotcha(lab) {
      const dir = lab.folder({ 'scan.pdf': await pdfWithWidths([201, 202, 203]) });
      const r = await lab.run('python', 'from pypdf import PdfReader\nprint(PdfReader("scan.pdf").pages[2].mediabox.width)', { dir, needs: ['pypdf'] });
      assert.equal(Number(r.stdout), 203, 'pages[2] is the third page');
    },
  },

  'split-pdf': {
    files: async () => ({ 'report.pdf': await pdfWithWidths(Array.from({ length: 11 }, (_, i) => 201 + i)) }),
    checks: [
      async (r) => {
        const pages = r.list().filter((name) => name.startsWith('page-'));
        assert.equal(pages.length, 11);
        for (const [i, name] of pages.entries()) assert.deepEqual((await pdfPages(r.bytes(name))).map((page) => page.width), [201 + i]);
        assert.deepEqual(r.list().filter((name) => name.startsWith('part-')), ['part-002.pdf', 'part-003.pdf', 'part-004.pdf']);
      },
      async (r) => assert.deepEqual((await pdfPages(r.bytes('report-extract.pdf'))).map((page) => page.width), [201, 202, 203, 207]),
      async (r) => {
        const pages = r.list().filter((name) => name.startsWith('report-page-'));
        assert.equal(pages.length, 11);
        for (const [i, name] of pages.entries()) assert.deepEqual((await pdfPages(r.bytes(name))).map((page) => page.width), [201 + i]);
      },
    ],
    gotchaNeeds: ['poppler'],
    async gotcha(lab) {
      const dir = lab.folder({ 'report.pdf': await pdfWithWidths(Array.from({ length: 10 }, () => 200)) });
      const r = await lab.run('bash', 'pdfseparate report.pdf page-%d.pdf; ls page-*.pdf', { dir });
      assert.deepEqual(lines(r.stdout).slice(0, 3), ['page-1.pdf', 'page-10.pdf', 'page-2.pdf']);
    },
  },

  'pdf-to-csv': {
    files: async () => ({ 'report.pdf': await pricesRuled(), 'prices.pdf': await pricesUnruled() }),
    checks: [
      (r) => assert.deepEqual(r.csv('report.csv'), PRICES),
      (r) => assert.deepEqual(r.csv('prices.csv'), PRICES),
      (r) => assert.deepEqual(lines(r.read('prices.tsv')).map((line) => line.split('\t')), PRICES),
    ],
    gotchaNeeds: ['pdfplumber'],
    async gotcha(lab) {
      const [command] = terminalFor('pdf-to-csv').commands;
      const r = await lab.run('python', command.code, { dir: lab.folder({ 'report.pdf': await pricesUnruled() }), needs: command.needs });
      assert.deepEqual([r.exit, r.stderr, r.read('report.csv')], [0, '', '']);
    },
  },

  'pdf-to-jpg-png': {
    files: async () => ({ 'report.pdf': await pdfWithWidths([200, 300]) }),
    checks: [
      (r) => {
        assert.deepEqual(r.list(), ['page-1.jpg', 'page-1.png', 'page-2.jpg', 'page-2.png', 'report.pdf']);
        const second = decodePng(r.bytes('page-2.png'));
        assert.deepEqual([second.width, second.height], [600, 800]);
        assert.ok(near(second.at(60, 740), [0, 0, 0]) && near(second.at(400, 100), [255, 255, 255]));
        assert.deepEqual(jpegSize(r.bytes('page-1.jpg')), [400, 800]);
      },
      (r) => {
        assert.deepEqual(r.list(), ['page-001.png', 'page-002.png', 'report.pdf']);
        const second = decodePng(r.bytes('page-002.png'));
        assert.deepEqual([second.width, second.height], [600, 800]);
        assert.ok(near(second.at(60, 740), [0, 0, 0]) && near(second.at(400, 100), [255, 255, 255]));
      },
    ],
    gotchaNeeds: ['poppler'],
    async gotcha(lab) {
      const first = async (count) => {
        const dir = lab.folder({ 'report.pdf': await pdfWithWidths(Array.from({ length: count }, () => 50)) });
        return (await lab.run('bash', 'pdftoppm -r 20 -png report.pdf page; ls page-*', { dir })).stdout.split('\n')[0];
      };
      assert.deepEqual([await first(9), await first(10)], ['page-1.png', 'page-01.png']);
    },
  },

  'qr-code-generator': {
    files: {},
    checks: [
      (r) => {
        assert.equal(readQr(decodePng(r.bytes('menu.png'))), 'https://example.com/menu');
        assert.equal(readQr(rasterizeQrSvg(r.read('menu.svg'))), 'https://example.com/menu');
      },
      (r) => assert.deepEqual(parseWifi(readQr(decodePng(r.bytes('wifi.png')))), { T: 'WPA', S: 'Cafe; Guests', P: 'mocha:12"oz' }),
    ],
    gotcha() {
      assert.equal(parseWifi('WIFI:T:WPA;S:Cafe;P:mocha;12;;').P, 'mocha', 'read up to the first bare semicolon');
      assert.equal(parseWifi('WIFI:T:WPA;S:Cafe;P:mocha\\;12;;').P, 'mocha;12');
    },
  },

  'regex-tester': {
    files: { 'server.log': 'upload started\n2026-01-03 ERROR disk full, last ok 2026-01-02 WARN caf\u00e9\n2026-01-04 error lower case\n' },
    checks: [
      (r) => assert.deepEqual(lines(r.stdout), ['2:2026-01-03', '2:2026-01-02', '3:2026-01-04']),
      (r) => assert.deepEqual(lines(r.stdout), ['2026-01-03  ERROR', '2026-01-02  WARN']),
      (r) => assert.deepEqual(lines(r.stdout), [
        "15 2026-01-03 ERROR {'day': '2026-01-03', 'level': 'ERROR'}",
        "51 2026-01-02 WARN {'day': '2026-01-02', 'level': 'WARN'}",
      ]),
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'server.log': 'upload\n2026\n' });
      const r = await lab.run('bash', "grep -noE '\\d' server.log", { dir });
      assert.equal(r.stdout, '1:d\n');
      const ps = await lab.run('powershell', "@(Select-String -Path server.log -Pattern 'UPLOAD').Count", { dir });
      assert.equal(ps.stdout.trim(), '1', 'Select-String ignores case');
    },
  },

  'sort-lines': {
    files: {
      'names.txt': 'pear\napple\nfig\n',
      'scores.csv': crlf('name,score', 'Priya,9', 'Omar,100', 'Zo\u00eb,72'),
    },
    checks: [
      (r) => {
        assert.equal(r.read('names-sorted.txt'), 'apple\nfig\npear\n');
        assert.deepEqual(r.csv('scores-sorted.csv'), [['name', 'score'], ['Omar', '100'], ['Zo\u00eb', '72'], ['Priya', '9']]);
      },
      ...[0, 1].map(() => ({
        files: { 'scores.csv': crlf('name,score', '"Smith, John",9', 'Omar,100', 'Zo\u00eb,72') },
        verify: (r) => assert.deepEqual(r.csv('scores-sorted.csv'), [['name', 'score'], ['Omar', '100'], ['Zo\u00eb', '72'], ['Smith, John', '9']]),
      })),
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'scores.csv': 'name,score\nzed,9\nada,100\n' });
      const r = await lab.run('bash', 'sort scores.csv; echo --; tail -n +2 scores.csv | sort -t, -k2,2', { dir });
      assert.equal(r.stdout, 'ada,100\nname,score\nzed,9\n--\nada,100\nzed,9\n');
      const ps = await lab.run('powershell', '(Import-Csv scores.csv | Sort-Object score).score -join " "', { dir });
      assert.equal(ps.stdout.trim(), '100 9');
    },
  },

  'split-csv': {
    files: {
      'orders.csv': crlf('order_id,customer', ...Array.from({ length: 2500 }, (_, i) =>
        `${String(i + 1).padStart(5, '0')},${i % 2 ? '"Smith, John"' : 'Zo\u00eb'}`)),
    },
    checks: [0, 1, 2].map((n) => ({
      // Only the bash version counts lines; give the others a cell with a line break.
      files: n && {
        'orders.csv': crlf('order_id,customer', ...Array.from({ length: 2500 }, (_, i) =>
          `${String(i + 1).padStart(5, '0')},${i === 999 ? '"Smith,\nJohn"' : 'Zo\u00eb'}`)),
      },
      verify: (r) => {
        const parts = r.list().filter((name) => name.startsWith('orders-part-'));
        assert.deepEqual(parts, ['orders-part-01.csv', 'orders-part-02.csv', 'orders-part-03.csv']);
        const tables = parts.map((name) => r.csv(name));
        assert.deepEqual(tables.map((rows) => rows.length), [1001, 1001, 501]);
        for (const rows of tables) assert.deepEqual(rows[0], ['order_id', 'customer']);
        assert.deepEqual(tables.map((rows) => rows[1][0]), ['00001', '01001', '02001']);
        assert.equal(tables[0][1000][1], n ? 'Smith,\nJohn' : 'Smith, John');
        assert.equal(tables[2][500][0], '02500');
      },
    })),
    async gotcha(lab) {
      const dir = lab.folder({ 'orders.csv': '1,"12 High St\nReno"\n2,ok\n' });
      const r = await lab.run('bash', 'split -l 1 orders.csv part-; cat part-aa', { dir });
      assert.equal(r.stdout, '1,"12 High St\n', 'the quoted cell is cut in half');
    },
  },

  'sql-formatter': {
    files: { 'query.sql': QUERY },
    checks: [
      async (r) => {
        const pretty = r.read('pretty.sql');
        assert.match(pretty, /^SELECT id,\n +name/);
        assert.match(pretty, /\nWHERE active = 1\n +AND name <> 'from {2}-- here'\n/);
        assert.deepEqual(await sqlite(bench, `${USERS}${pretty}\n`), [[2, 'Ada'], [1, 'Zo\u00eb']]);
      },
      async (r) => {
        const small = r.read('query.min.sql').trim();
        assert.equal(small, "select id, name from users where active = 1 and name <> 'from  -- here' order by name;");
        assert.deepEqual(await sqlite(bench, `${USERS}${small}\n`), [[2, 'Ada'], [1, 'Zo\u00eb']]);
      },
    ],
    async gotcha(lab) {
      const query = 'select id from users -- only the active ones\nwhere active = 1\n';
      const r = await lab.run('bash', "tr '\\n' ' ' < query.sql", { dir: lab.folder({ 'query.sql': query }) });
      assert.deepEqual(await sqlite(lab, `${USERS}${query}`), [[1], [2]]);
      assert.deepEqual(await sqlite(lab, `${USERS}${r.stdout}`), [[1], [2], [3]], 'the WHERE clause is now a comment');
    },
  },

  'bank-statement-to-csv': {
    files: async () => ({ 'statement.pdf': await statementPdf() }),
    checks: [
      (r) => assert.deepEqual(r.csv('transactions.csv'), STATEMENT_ROWS),
      (r) => assert.deepEqual(
        lines(r.read('transactions.tsv')).map((line) => line.split('\t')),
        STATEMENT_ROWS.map((row) => row.filter(Boolean))
      ),
    ],
    gotchaNeeds: ['poppler'],
    async gotcha(lab) {
      const dir = lab.folder({ 'statement.pdf': await statementPdf() });
      const r = await lab.run('bash', terminalFor('bank-statement-to-csv').commands[1].code, { dir });
      const third = lines(r.read('transactions.tsv')).map((line) => line.split('\t')[2]);
      assert.deepEqual(third, ['4.50', '2,100.00', '1,200.00'], 'money out and money in share a column');
    },
  },

  'text-case-converter': {
    files: { 'columns.txt': 'customerID\norder_date\nShip To\nXMLParser 2\n' },
    checks: [
      (r) => assert.deepEqual(lines(r.stdout), [
        'CUSTOMERID', 'ORDER_DATE', 'SHIP TO', 'XMLPARSER 2', 'customer_id', 'order_date', 'ship_to', 'xmlparser_2',
      ]),
      {
        files: { 'columns.txt': 'HELLO big WORLD\ncaf\u00e9 cr\u00e8me\n' },
        verify: (r) => assert.deepEqual(lines(r.stdout), ['Hello Big World', 'Caf\u00e9 Cr\u00e8me']),
      },
      {
        files: { 'columns.txt': 'customerID\norder_date\nShip To\nXMLParser caf\u00e9\n' },
        verify: (r) => assert.deepEqual(lines(r.stdout), [
          'customer_id', 'customer-id', 'customerId', 'Customer Id',
          'order_date', 'order-date', 'orderDate', 'Order Date',
          'ship_to', 'ship-to', 'shipTo', 'Ship To',
          'xml_parser_caf\u00e9', 'xml-parser-caf\u00e9', 'xmlParserCaf\u00e9', 'Xml Parser Caf\u00e9',
        ]),
      },
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'word.txt': 'caf\u00e9\n' });
      assert.equal((await lab.run('bash', "tr '[:lower:]' '[:upper:]' < word.txt", { dir })).stdout, 'CAF\u00e9\n');
      assert.equal((await lab.run('python', 'print("don\\u2019t".title())', { dir })).stdout, 'Don\u2019T\n');
      const ps = await lab.run('powershell', "(Get-Culture).TextInfo.ToTitleCase('HELLO big')", { dir });
      assert.equal(ps.stdout.trim(), 'HELLO Big');
    },
  },

  'text-diff': {
    files: { 'draft.txt': 'Dear Zo\u00eb,\nthe quick fox\nBye\n', 'final.txt': 'Dear Zo\u00eb,\nthe slow fox\nBye\n' },
    checks: [
      { exit: 1, verify: (r) => assert.match(r.stdout, /\n Dear Zo\u00eb,\n-the quick fox\n\+the slow fox\n Bye\n$/) },
      { exit: 1, verify: (r) => assert.match(r.stdout, /\nDear Zo\u00eb,\nthe \[-quick-\]\{\+slow\+\} fox\nBye\n$/) },
      (r) => {
        const page = r.read('changes.html');
        assert.match(page, /charset=utf-8/);
        assert.match(page, /<th[^>]*>draft\.txt<\/th>/);
        assert.match(page, /class="diff_(sub|chg|add)"/);
        assert.match(page.replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, ''), /the quick fox/);
      },
    ],
    async gotcha(lab) {
      const dir = lab.folder({ 'a.txt': 'one\r\ntwo\r\n', 'b.txt': 'one\ntwo\n' });
      const plain = await lab.run('bash', 'diff a.txt b.txt', { dir });
      assert.equal(lines(plain.stdout).filter((line) => /^[<>]/.test(line)).length, 4, 'every line is reported');
      const stripped = await lab.run('bash', 'diff --strip-trailing-cr a.txt b.txt', { dir });
      assert.deepEqual([stripped.exit, stripped.stdout], [0, '']);
      const loose = lab.folder({ 'a.txt': 'one  two\n', 'b.txt': 'One two\n' });
      assert.equal((await lab.run('bash', 'diff -i -b a.txt b.txt', { dir: loose })).stdout, '');
    },
  },

  'transpose-csv': {
    files: { 'survey.csv': crlf('name,"city, state",score', 'Zo\u00eb,Reno,0042', 'Omar,Lima') },
    checks: [
      (r) => assert.deepEqual(r.csv('survey-flipped.csv'), [['name', 'Zo\u00eb', 'Omar'], ['city, state', 'Reno', 'Lima'], ['score', '0042', '']]),
      {
        files: { 'survey.csv': crlf('name,city,score', 'Zo\u00eb,Reno,0042', 'Omar,Lima') },
        verify: (r) => assert.equal(r.bytes('survey-flipped.csv').toString(), 'name,Zo\u00eb,Omar\ncity,Reno,Lima\nscore,0042,\n'),
      },
    ],
    async gotcha(lab) {
      const r = await lab.run('python', 'print(list(zip(*[["name", "score"], ["Ada", "9"], ["Omar"]])))', { dir: lab.folder() });
      assert.equal(r.stdout, "[('name', 'Ada', 'Omar')]\n", 'the score column is gone');
    },
  },

  'unix-timestamp-converter': {
    files: {},
    checks: [
      (r) => {
        const [date, stamp, now] = lines(r.stdout);
        assert.deepEqual([date, stamp], ['2026-01-01 00:00:00 UTC', '1767225600']);
        assertNow(now);
      },
      (r) => {
        const [date, stamp, now] = lines(r.stdout);
        assert.deepEqual([date, stamp], ['2026-01-01 00:00:00Z', '1767225600']);
        assertNow(now);
      },
      (r) => {
        const [date, stamp, now] = lines(r.stdout);
        assert.deepEqual([date, stamp], ['2026-01-01T00:00:00+00:00', '1767225600']);
        assertNow(now);
      },
    ],
    async gotcha(lab) {
      // A fixed-offset zone name that both Windows and Linux understand.
      const env = { TZ: 'CST6CDT' };
      const r = await lab.run('python', 'from datetime import datetime\nprint(int(datetime(2026, 1, 1).timestamp()))', { dir: lab.folder(), env });
      assert.equal(r.stdout, `${1767225600 + 6 * 3600}\n`);
      if (machine.windowsPowerShell) {
        const code = `$now = Get-Date
[Math]::Round([double](Get-Date $now -UFormat %s) - ([DateTimeOffset]$now).ToUnixTimeSeconds() - [TimeZoneInfo]::Local.GetUtcOffset($now).TotalSeconds)`;
        const ps = await lab.run('powershell', code, { dir: lab.folder(), edition: '5.1' });
        assert.ok(Math.abs(Number(ps.stdout)) <= 1, 'off by exactly the distance from UTC');
      }
    },
  },

  'url-encode-decode': {
    files: {},
    checks: [
      async (r) => {
        assert.equal(r.stdout, 'tea%20%26%20cake%2024%2F7tea & cake');
        const accents = terminalFor('url-encode-decode').commands[0].code
          .replace('tea & cake 24/7', '100% caf\u00e9').replace('tea%20%26%20cake', 'caf%C3%A9');
        assert.equal((await bench.run('bash', accents, { dir: bench.folder() })).stdout, '100%25%20caf%C3%A9caf\u00e9');
      },
      (r) => assert.deepEqual(lines(r.stdout), ['tea%20%26%20cake%2024%2F7', 'tea & cake']),
      (r) => assert.deepEqual(lines(r.stdout), ['tea%20%26%20cake%2024%2F7', 'tea & cake', 'tea & cake']),
    ],
    async gotcha(lab) {
      const r = await lab.run('python', 'from urllib.parse import quote\nprint(quote("24/7"), quote("24/7", safe=""))', { dir: lab.folder() });
      assert.equal(r.stdout, '24/7 24%2F7\n');
    },
  },

  'uuid-generator': {
    files: {},
    checks: [
      (r) => assertUuids(lines(r.stdout), 4, 10),
      {
        ps7: true,
        unavailable: async (lab) => {
          const r = await lab.run('powershell', "[bool][guid].GetMethod('CreateVersion7', [type[]]@())", { dir: lab.folder() });
          return r.stdout.trim() === 'True' ? null : 'needs PowerShell 7.5 or newer';
        },
        verify: (r) => {
          const ids = lines(r.stdout);
          assertUuids(ids, 7, 10);
          const made = parseInt(ids[0].replace(/-/g, '').slice(0, 12), 16);
          assert.ok(Math.abs(made - Date.now()) < 120_000, 'starts with the time');
        },
      },
      (r) => {
        const ids = lines(r.stdout);
        assertUuids(ids.slice(0, 10), 4, 10);
        const url = Buffer.from('6ba7b8119dad11d180b400c04fd430c8', 'hex');
        const hash = createHash('sha1').update(url).update('https://example.com/menu').digest('hex');
        assertUuids([ids[10]], 5, 1);
        assert.equal(ids[10].slice(0, 13), `${hash.slice(0, 8)}-${hash.slice(8, 12)}`);
      },
    ],
    async gotcha(lab) {
      const r = await lab.run('python', `import datetime, uuid
one = uuid.uuid1()
print(f"{one.node:012x}")
print(f"{uuid.getnode():012x}")
print((one.time - 0x01b21dd213814000) // 10**7)`, { dir: lab.folder() });
      const [node, own, seconds] = lines(r.stdout);
      // Linux may start up to two hours back, so it never uses a moment twice.
      assertNow(seconds, 3 * 3600);
      const cards = Object.values(networkInterfaces()).flat().map((card) => card.mac.replace(/:/g, ''));
      const random = parseInt(node.slice(0, 2), 16) & 1;
      assert.ok(cards.includes(node) || node === own || random, 'a real network card, or a made-up address marked as one');
    },
  },

  'word-character-counter': {
    files: { 'essay.txt': ESSAY },
    checks: [
      (r) => assert.deepEqual(lines(r.stdout).map((line) => parseInt(line, 10)), [16, [...ESSAY].length, 4, 1]),
      (r) => {
        const [words, characters] = r.stdout.match(/\d+/g).map(Number);
        assert.deepEqual([words, characters], [16, ESSAY.length]);
      },
      (r) => assert.deepEqual(lines(r.stdout), [
        'words 16', `characters ${ESSAY.length}`, `without spaces ${ESSAY.replace(/\s/g, '').length}`, 'sentences 4', 'minutes to read 1',
      ]),
    ],
    async gotcha(lab) {
      const r = await lab.run('bash', "printf '\\303\\251' | wc -c; printf '\\303\\251' | wc -m; printf '\\360\\237\\230\\200' | wc -c", { dir: lab.folder() });
      assert.deepEqual(lines(r.stdout).map(Number), [2, 1, 4]);
      const ps = await lab.run('powershell', '(Get-Content essay.txt | Measure-Object -Character).Characters', { dir: lab.folder({ 'essay.txt': 'ab\ncd\n' }) });
      assert.equal(ps.stdout.trim(), '4', 'without -Raw the line breaks are not counted');
    },
  },

  'word-frequency-counter': {
    files: { 'essay.txt': '"The caf\u00e9," she said. THE tea, the TEA; don\u2019t! 2026 well-known\r\n' },
    checks: [
      (r) => {
        const counts = Object.fromEntries(lines(r.stdout).map((line) => line.trim().split(' ').reverse()));
        assert.deepEqual([counts.the, counts.tea, counts['caf\u00e9'], counts.said, counts['2026'], counts.well], ['3', '2', '1', '1', '1', '1']);
        assert.match(r.stdout, /^ *3 the\n *2 tea\n/);
        for (const line of lines(r.stdout)) assert.match(line, /^ *\d+ \S+$/, 'every line has a word on it');
      },
      (r) => {
        const rows = lines(r.stdout.trim()).slice(2).map((line) => line.trim().split(/\s+/));
        assert.deepEqual(rows.slice(0, 2), [['3', 'the'], ['2', 'tea']]);
        assert.deepEqual(rows.slice(2).map((row) => row[1]).sort(), ['2026', 'caf\u00e9', 'don\u2019t', 'said', 'she', 'well-known']);
      },
      (r) => assert.deepEqual(lines(r.stdout), ['3 the', '2 tea', '1 caf\u00e9', '1 she', '1 said', '1 don\u2019t', '1 2026', '1 well-known']),
    ],
    async gotcha(lab) {
      const r = await lab.run('bash', "tr -cs A-Za-z '\\n' < essay.txt", { dir: lab.folder({ 'essay.txt': 'caf\u00e9 na\u00efve\n' }) });
      assert.deepEqual(lines(r.stdout), ['caf', 'na', 've']);
    },
  },

  'xlsx-to-csv': {
    files: async () => ({ 'orders.xlsx': await ordersWorkbook() }),
    checks: [
      (r) => {
        assert.deepEqual(r.list(), ['Notes.csv', 'Orders.csv', 'orders.xlsx'].sort());
        assert.deepEqual(r.csv('Orders.csv'), [
          ['order_id', 'customer', 'qty', 'placed', 'zip', 'total'],
          ['0042', 'Smith, John', '12', '2026-08-15 00:00:00', '501', '24'],
          ['0043', 'Zo\u00eb', '', '2026-08-16 00:00:00', '89501', '0'],
        ]);
        assert.deepEqual(r.csv('Notes.csv'), [['note'], ['caf\u00e9']]);
      },
      (r) => {
        const rows = r.csv('orders.csv');
        assert.deepEqual(rows.map((row) => row.slice(0, 3)), [['order_id', 'customer', 'qty'], ['0042', 'Smith, John', '12'], ['0043', 'Zo\u00eb', '']]);
        assert.match(rows[1][3], /^2026-08-15/);
        assert.equal(rows[1][5], '24');
      },
    ],
    gotchaNeeds: ['pandas', 'openpyxl'],
    async gotcha(lab) {
      const dir = lab.folder({ 'orders.xlsx': await ordersWorkbook() });
      const r = await lab.run('python', `import pandas as pd
from openpyxl import load_workbook
print(load_workbook("orders.xlsx")["Orders"]["F2"].value)
print(pd.read_excel("orders.xlsx")["qty"].tolist()[0])`, { dir, needs: ['pandas'] });
      assert.deepEqual(lines(r.stdout), ['=C2*2', '12.0']);
    },
  },

  'xlsx-to-json': {
    files: async () => ({ 'orders.xlsx': await ordersWorkbook() }),
    checks: [
      (r) => assert.deepEqual(r.json('orders.json'), {
        Orders: [
          { order_id: '0042', customer: 'Smith, John', qty: 12, placed: '2026-08-15T00:00:00', zip: 501, total: 24 },
          { order_id: '0043', customer: 'Zo\u00eb', qty: null, placed: '2026-08-16T00:00:00', zip: 89501, total: 0 },
        ],
        Notes: [{ note: 'caf\u00e9' }],
      }),
      (r) => {
        const rows = r.json('orders.json');
        assert.deepEqual(rows.map((row) => [row.customer, row.qty, row.total]), [['Smith, John', 12, 24], ['Zo\u00eb', null, 0]]);
        assert.match(rows[0].placed, /^2026-08-15T00:00:00/);
      },
    ],
    gotchaNeeds: ['openpyxl'],
    async gotcha(lab) {
      const dir = lab.folder({ 'orders.xlsx': await ordersWorkbook() });
      const r = await lab.run('python', `from openpyxl import load_workbook
cell = load_workbook("orders.xlsx")["Orders"]["E2"]
print(cell.value, cell.number_format)`, { dir, needs: ['openpyxl'] });
      assert.equal(r.stdout, '501 00000\n');
    },
  },

  'xml-to-json': {
    files: {
      'orders.xml': '<?xml version="1.0" encoding="utf-8"?>\n<orders shop="Zo\u00eb\'s">\n  <item id="5">Mug</item>\n  <item>00501</item>\n  <note/>\n  <total>8</total>\n</orders>\n',
    },
    checks: [
      (r) => assert.deepEqual(r.json('orders.json'), { orders: { ...XML_ORDERS, note: null } }),
      { ps7: true, verify: (r) => assert.deepEqual(r.json('orders.json'), { orders: { ...XML_ORDERS, note: null } }) },
      (r) => assert.deepEqual(JSON.parse(r.stdout), { orders: { ...XML_ORDERS, note: '' } }),
    ],
    gotchaNeeds: ['xmltodict'],
    async gotcha(lab) {
      const r = await lab.run('python', `import json, xmltodict
two, one = "<o><item>a</item><item>b</item></o>", "<o><item>a</item></o>"
print(json.dumps([xmltodict.parse(two), xmltodict.parse(one), xmltodict.parse(one, force_list=("item",))]))`, { dir: lab.folder(), needs: ['xmltodict'] });
      assert.deepEqual(JSON.parse(r.stdout), [{ o: { item: ['a', 'b'] } }, { o: { item: 'a' } }, { o: { item: ['a'] } }]);
    },
  },

  'yaml-to-json': {
    files: { 'config.yaml': 'name: Zo\u00eb\r\ncountry: NO\r\nversion: 1.10\r\nport: 8080\r\nsince: 2026-01-01\r\nroles:\r\n  - admin\r\n  - editor\r\n' },
    checks: [
      (r) => assert.deepEqual(r.json('config.json'), {
        name: 'Zo\u00eb', country: false, version: 1.1, port: 8080, since: '2026-01-01', roles: ['admin', 'editor'],
      }),
      (r) => assert.deepEqual(r.json('config.json'), {
        name: 'Zo\u00eb', country: 'NO', version: '1.10', port: '8080', since: '2026-01-01', roles: ['admin', 'editor'],
      }),
    ],
    gotchaNeeds: ['pyyaml'],
    async gotcha(lab) {
      const r = await lab.run('python', `import json, yaml
print(json.dumps(yaml.safe_load("[NO, 1.10, 0123, 'NO']")))
print(list(yaml.safe_load_all("a: 1\\n---\\nb: 2\\n")))
try:
    json.dumps(yaml.safe_load("2026-01-01"))
except TypeError:
    print("no type for dates")`, { dir: lab.folder(), needs: ['pyyaml'] });
      assert.deepEqual(lines(r.stdout), ['[false, 1.1, 83, "NO"]', "[{'a': 1}, {'b': 2}]", 'no type for dates']);
    },
  },
};

/* ---------- helpers the checks use ---------- */

const XML_ORDERS = { '@shop': "Zo\u00eb's", item: [{ '@id': '5', '#text': 'Mug' }, '00501'], total: '8' };

const assertNow = (seconds, within = 120) => assert.ok(Math.abs(Number(seconds) - Date.now() / 1000) < within, `${seconds} is about now`);

function assertUuids(ids, version, count) {
  assert.equal(new Set(ids).size, count);
  for (const id of ids) assert.match(id, new RegExp(`^[0-9a-f]{8}-[0-9a-f]{4}-${version}[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`));
}

/** The photo, turned the right way up and 1200 on its longer side: red on top. */
function uprightPhoto(jpeg) {
  const photo = decodeJpeg(jpeg);
  assert.deepEqual([photo.width, photo.height], [600, 1200]);
  assert.ok(near(photo.at(300, 100), RED), 'red half on top');
  assert.ok(near(photo.at(300, 1100), BLUE), 'blue half below');
  assert.ok(jpeg.length < PHOTO_JPEG.length);
}

/** Every cell of the first sheet: strings, numbers, or { formula }. */
async function sheetCells(xlsx) {
  const ExcelJS = require('exceljs');
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(xlsx);
  const rows = [];
  book.worksheets[0].eachRow((row) => rows.push(row.values.slice(1).map((value) =>
    (value && typeof value === 'object' && 'formula' in value ? { formula: value.formula } : value))));
  return rows;
}

/** Width and height from the image properties box of a HEIC file. */
function heicSize(heic) {
  const at = heic.indexOf('ispe', 0, 'latin1');
  return [heic.readUInt32BE(at + 8), heic.readUInt32BE(at + 12)];
}

/** A small red HEIC photo that says when it was taken. */
async function heicWithDate(lab) {
  const dir = lab.folder();
  const r = await lab.run('python', `from PIL import Image
from pillow_heif import register_heif_opener
register_heif_opener()
photo = Image.new("RGB", (64, 64), (220, 30, 30))
exif = Image.Exif()
exif[0x0132] = "2026:08:15 09:30:00"
photo.save("photo.heic", exif=exif.tobytes())`, { dir, needs: ['pillow-heif'] });
  assert.equal(r.stderr, '');
  return r.bytes('photo.heic');
}

/** What a phone would read in this picture of a QR code. */
function readQr({ width, height, data }) {
  const found = jsQR(data, width, height);
  assert.ok(found, 'the picture holds a readable QR code');
  return Buffer.from(found.binaryData).toString('utf8');
}

/** Draws the M/H/V path that qrcode writes for --factory=svg-path. */
function rasterizeQrSvg(svg) {
  const size = Number(svg.match(/viewBox="0 0 ([\d.]+)/)[1]);
  const squares = [...svg.match(/ d="([^"]+)"/)[1].matchAll(/M([\d.]+),([\d.]+)H([\d.]+)V([\d.]+)/g)].map((m) => m.slice(1).map(Number));
  const unit = Math.min(...squares.map(([x1, , x2]) => x2 - x1));
  const scale = 4 / unit;
  const width = Math.round(size * scale);
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  for (const [x1, y1, x2, y2] of squares) {
    for (let y = Math.round(y1 * scale); y < Math.round(y2 * scale); y += 1) {
      for (let x = Math.round(x1 * scale); x < Math.round(x2 * scale); x += 1) data.fill(0, (y * width + x) * 4, (y * width + x) * 4 + 3);
    }
  }
  return { width, height: width, data };
}

/** Reads a WIFI: code the way a phone does: a backslash protects what follows. */
function parseWifi(text) {
  const fields = {};
  for (const [, key, value] of text.slice('WIFI:'.length).matchAll(/([A-Z]):((?:\\.|[^\\;])*);/g)) {
    fields[key] ??= value.replace(/\\(.)/g, '$1');
  }
  return fields;
}

/* ---------- the tests ---------- */

const KNOWN_NEEDS = new Set([...Object.keys(PIP_PACKAGES), 'poppler', 'git', 'python3']);
const SHELLS = { bash: machine.bash, powershell: machine.pwsh, python: machine.python };

describe('terminal modules', () => {
  it('cover every tool, and nothing that is not a tool', () => {
    const slugs = TOOLS.map((tool) => tool.slug).sort();
    assert.deepEqual(Object.keys(TERMINAL_BY_SLUG).sort(), slugs);
    assert.equal(terminalFor('no-such-tool'), null);
  });

  it('have a check for every command and every gotcha', () => {
    assert.deepEqual(Object.keys(CASES).sort(), Object.keys(TERMINAL_BY_SLUG).sort());
    for (const [slug, entry] of Object.entries(TERMINAL_BY_SLUG)) {
      assert.equal(CASES[slug].checks.length, entry.commands.length, `${slug}: one check per command`);
      assert.equal(Boolean(CASES[slug].gotcha), Boolean(entry.gotcha), `${slug}: a gotcha has to be shown to happen`);
    }
  });

  it('are well formed and plainly written', () => {
    for (const [slug, entry] of Object.entries(TERMINAL_BY_SLUG)) {
      assert.ok(entry.commands.length >= 1 && entry.commands.length <= 3, slug);
      for (const [i, command] of entry.commands.entries()) {
        const where = `${slug} #${i + 1}`;
        assert.ok(command.shell in SHELLS, where);
        for (const need of command.needs) assert.ok(KNOWN_NEEDS.has(need), `${where}: unknown need ${need}`);
        assert.match(command.code, /^[\x20-\x7e\n]+$/, `${where}: code is plain ASCII, so it pastes anywhere`);
        // The shell on a Mac does not take comments on a pasted line.
        if (command.shell === 'bash') assert.doesNotMatch(command.code, /(^|\s)#/m, `${where}: no comments`);
        for (const line of command.code.split('\n')) assert.ok(line.length <= 90, `${where}: too long: ${line}`);
        const check = CASES[slug].checks[i];
        if (check.ps7) assert.match(command.note, /PowerShell 7/, `${where}: say which PowerShell it needs`);
        if (check.windowsOnly) assert.match(command.note, /Windows only/, where);
      }
      for (const text of [entry.intro, entry.gotcha, ...entry.commands.map((command) => command.note)].filter(Boolean)) {
        assert.doesNotMatch(text, /\u2014|\w'\w|!(\s|$)/, `${slug}: ${text}`);
        assert.deepEqual(findCopyTells(`<p>${text.replace(/</g, '&lt;')}</p>`), []);
      }
    }
  });
});

describe('terminal commands do what they say', { concurrency: 8 }, () => {
  for (const [slug, entry] of Object.entries(TERMINAL_BY_SLUG)) {
    const testCase = CASES[slug];
    if (!testCase) continue;

    entry.commands.forEach((command, i) => {
      const given = testCase.checks[i];
      const check = typeof given === 'function' ? { verify: given } : given;
      const editions = [''];
      if (command.shell === 'powershell' && machine.windowsPowerShell && !check.ps7) editions.push('5.1');

      for (const edition of editions) {
        it(`${slug} #${i + 1} ${command.shell}${edition && ` ${edition}`}`, async (t) => {
          if (!SHELLS[command.shell]) return t.skip(`${command.shell} is not on this machine`);
          if (check.windowsOnly && !isWindows) return t.skip('runs on Windows only');
          const reason = missingReason(machine, command.needs) ?? (await check.unavailable?.(bench));
          if (reason) return t.skip(reason);

          const files = check.files || testCase.files;
          const dir = bench.folder(typeof files === 'function' ? await files(bench) : files);
          const result = await bench.run(command.shell, command.code, { dir, needs: command.needs, edition });
          assert.equal(result.stderr, '', 'nothing on stderr');
          assert.equal(result.exit, check.exit ?? 0, 'exit code');
          await check.verify(result);
        });
      }
    });

    if (entry.gotcha) {
      it(`${slug} gotcha really happens`, async (t) => {
        const reason = missingReason(machine, testCase.gotchaNeeds ?? []);
        if (reason) return t.skip(reason);
        await testCase.gotcha(bench);
      });
    }
  }
});
