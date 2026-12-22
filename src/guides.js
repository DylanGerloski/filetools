'use strict';

/**
 * The reference part of a tool page: the thing somebody came to look up, for
 * the tools where that exists. Values that can be worked out are worked out
 * here, so a table can never disagree with the tool above it.
 */

const crypto = require('node:crypto');
const yaml = require('js-yaml');
const { escapeHtml } = require('./shell.js');

const code = (text) => `<code>${escapeHtml(text)}</code>`;
const table = (head, rows) => `<div class="table-scroll" tabindex="0"><table>
          <thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
          <tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('\n          ')}</tbody>
        </table></div>`;

const utc = (seconds) => new Date(seconds * 1000).toLocaleString('en-US', {
  timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
}).replace(' at ', ', ');

const TIMESTAMPS = [
  [0, 'Where the count starts. A date in 1970 usually means a zero or a missing value.'],
  [1000000000, 'One billion seconds.'],
  [1234567890, 'The one people had parties for.'],
  [1700000000, ''],
  [1735689600, 'The start of 2025.'],
  [1767225600, 'The start of 2026.'],
  [1798761600, 'The start of 2027.'],
  [2000000000, 'Two billion seconds.'],
  [2147483647, 'The largest a signed 32-bit number can hold. One second later is the 2038 problem.'],
];

/** The part of a file's Base64 that its first bytes settle, whatever follows. */
const base64Start = (bytes) => bytes.toString('base64').slice(0, Math.floor((bytes.length * 8) / 6));
const KNOWN_STARTS = [
  ['{"a', 'JSON. Every JWT starts like this too.', 3], // whatever letter comes next
  [Buffer.from('89504e470d0a1a0a', 'hex'), 'A PNG image'],
  [Buffer.from('ffd8ff', 'hex'), 'A JPG image'],
  ['GIF8', 'A GIF image'],
  ['<svg', 'An SVG image'],
  ['%PDF-', 'A PDF'],
  [Buffer.from('504b0304', 'hex'), 'A ZIP, or a Word or Excel file'],
  ['-----BEGIN ', 'A certificate or a key. Be careful who sees it.'],
  ['<?xml', 'XML'],
  ['http', 'A web address'],
];

const HASHED = [['Nothing at all, an empty file', ''], ['The word hello', 'hello']];
const digest = (name, text) => crypto.createHash(name).update(text).digest('hex');

const YAML_SURPRISES = [
  ['1.10', 'Version numbers lose their zero.'],
  ['0123', 'Codes lose their leading zero. PyYAML even reads this one as 83.'],
  ['1e3', 'Scientific notation. PyYAML leaves it as text.'],
  ['0x1F', 'A hexadecimal number.'],
  ['2026-01-01', 'A date stays text. PyYAML makes it a date.'],
  ['yes', 'Still text here. PyYAML reads it as true.'],
  ['NO', 'The same, read as false. That is how Norway once lost its country code.'],
  ['~', 'A tilde, or nothing after the colon, is null.'],
  ['"1.10"', 'Quotes keep anything as it is.'],
];

const GUIDES = {
  'unix-timestamp-converter': [
    {
      h: 'Timestamps people look up',
      html: table(['Timestamp', 'Date in UTC', 'Good to know'], TIMESTAMPS.map(([n, note]) => [code(n), utc(n), note])),
    },
    {
      h: 'Convert a Unix timestamp in Excel, SQL or code',
      html: `<p>Each of these turns ${code('1735689600')} into ${utc(1735689600)}. If your number has 13 digits it is in milliseconds, so divide it by 1,000 first.</p>
        ${table(['Where', 'What to write'], [
    ['Excel', `${code('=A1/86400+DATE(1970,1,1)')} and format the cell as a date`],
    ['Google Sheets', code('=EPOCHTODATE(A1)')],
    ['JavaScript', code('new Date(1735689600 * 1000)')],
    ['Python', code('datetime.fromtimestamp(1735689600, tz=timezone.utc)')],
    ['MySQL', `${code('FROM_UNIXTIME(1735689600)')}, in the time zone of your connection`],
    ['PostgreSQL', `${code('to_timestamp(1735689600)')}, shown in the time zone of your session`],
    ['SQL Server', code("DATEADD(SECOND, 1735689600, '1970-01-01')")],
    ['SQLite', code("datetime(1735689600, 'unixepoch')")],
    ['PHP', code("gmdate('Y-m-d H:i:s', 1735689600)")],
    ['Java', code('Instant.ofEpochSecond(1735689600)')],
    ['Go', code('time.Unix(1735689600, 0).UTC()')],
  ])}`,
    },
  ],
  'base64-encode-decode': [
    {
      h: 'Recognize a Base64 string by how it starts',
      html: `<p>The same first bytes always give the same first letters, so you can often tell what is inside before you decode it.</p>
        ${table(['It starts with', 'It is probably'], KNOWN_STARTS.map(([bytes, what, letters]) => [code(base64Start(Buffer.from(bytes)).slice(0, letters)), what]))}`,
    },
  ],
  'hash-generator': [
    {
      h: 'Hashes worth recognizing',
      html: `<p>If you see one of the first three, something hashed nothing at all. For a download or an upload, that usually means it failed. In a cloud service’s logs it is often just a request with no body.</p>
        ${table(['What was hashed', 'Kind', 'Hash'], HASHED.flatMap(([what, text]) => [['md5', 'MD5'], ['sha1', 'SHA-1'], ['sha256', 'SHA-256']].map(([name, label]) => [what, label, code(digest(name, text))])))}`,
    },
  ],
  'jwt-decoder': [
    {
      h: 'What the short names in a JWT mean',
      html: table(['Name', 'Stands for', 'What it tells you'], [
        ['alg', 'algorithm', 'How the token was signed. <code>HS256</code> uses one shared secret, <code>RS256</code> a private and a public key.'],
        ['kid', 'key id', 'Which key signed it, when the issuer has several.'],
        ['iss', 'issuer', 'Who made the token.'],
        ['sub', 'subject', 'Who it is about, usually a user id.'],
        ['aud', 'audience', 'Which service it is meant for. Any other service should turn it away.'],
        ['exp', 'expires', 'After this moment it is no longer valid.'],
        ['nbf', 'not before', 'Before this moment it is not valid yet.'],
        ['iat', 'issued at', 'When it was made.'],
        ['jti', 'token id', 'A name for this one token, so it can be used once or canceled.'],
      ].map(([a, b, c]) => [code(a), b, c])),
    },
  ],
  'regex-tester': [
    {
      h: 'Patterns to start from',
      html: `<p>Copy one, try it on your own text above, and tighten it where you need to.</p>
        ${table(['To find', 'Pattern'], [
    ['A date like 2026-03-15', code('\\b\\d{4}-\\d{2}-\\d{2}\\b')],
    ['Most email addresses', code('[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+')],
    ['A web address', code('https?:\\/\\/[^\\s"<>]+')],
    ['A number, with or without decimals', code('-?\\d+(\\.\\d+)?')],
    ['Anything between double quotes', code('"([^"]*)"')],
    ['Spaces at the end of a line (with the m flag)', code('[ \\t]+$')],
    ['The same word twice in a row (with the i flag)', code('\\b(\\w+)\\s+\\1\\b')],
    ['A color such as #1c4896', code('#[0-9a-fA-F]{6}\\b')],
  ])}`,
    },
  ],
  'uuid-generator': [
    {
      h: 'How to read a UUID',
      html: `<p>In ${code('0190a5c4-7e1b-7cc3-98a1-3f6b2d0c4e5f')}, look at the first digit of the third group. It is a 7, so this is version 7. A 4 there means it is random, a 1 means it was made from the time.</p>
        <p>The first digit of the fourth group is 8, 9, a or b in every UUID made today. A c or d there means an old Microsoft GUID. All zeros and all f’s are allowed too, as special values.</p>`,
    },
  ],
  'url-encode-decode': [
    {
      h: 'Codes you see most in links',
      html: table(['Character', 'In a link', 'What it does there if you leave it as it is'], [
        [' ', 'Ends the link in most programs'],
        ['&', 'Starts the next value'],
        ['=', 'Separates a name from its value'],
        ['?', 'Starts the list of values'],
        ['#', 'Everything after it never reaches the server'],
        ['+', 'Is read as a space in form data'],
        ['/', 'Starts the next part of the path'],
        [':', 'Separates https from the rest'],
        ['@', 'Separates a user name from the site'],
        ['%', 'Starts a code like these'],
      ].map(([ch, why]) => [ch === ' ' ? 'space' : code(ch), code(encodeURIComponent(ch)), why])),
    },
  ],
  'html-entity-encode-decode': [
    {
      h: 'Entities people look up',
      html: table(['Character', 'By name', 'By number'], [
        ['&', 'amp'], ['<', 'lt'], ['>', 'gt'], ['"', 'quot'], ['\u00a0', 'nbsp'], ['©', 'copy'], ['®', 'reg'], ['™', 'trade'],
        ['€', 'euro'], ['£', 'pound'], ['°', 'deg'], ['×', 'times'], ['…', 'hellip'], ['→', 'rarr'],
      ].map(([ch, name]) => [ch === '\u00a0' ? 'a space that doesn’t break' : escapeHtml(ch), code(`&${name};`), code(`&#${ch.codePointAt(0)};`)])),
    },
  ],
  'yaml-to-json': [
    {
      h: 'What YAML does to your values',
      html: `<p>All of these happen without a warning. The middle column is what this page gives you. Programs that follow the older YAML rules, such as Python’s PyYAML, read some of them differently.</p>
        ${table(['You write', 'It becomes', 'Good to know'], YAML_SURPRISES.map(([value, note]) => [code(value), code(JSON.stringify(yaml.load(value, { schema: yaml.CORE_SCHEMA }))), note]))}`,
    },
  ],
  'json-diff': [
    {
      h: 'What counts as a difference',
      html: table(['Left', 'Right', 'Result'], [
        ['{"a":1,"b":2}', '{"b":2,"a":1}', 'The same. Key order doesn’t matter.'],
        ['1', '1.0', 'The same number.'],
        ['1', '"1"', 'Changed. One is a number, the other is text.'],
        ['null', '(not there)', 'Added or removed. Missing is not the same as null.'],
        ['[1,2]', '[2,1]', 'Changed. The order of a list matters.'],
        ['"Tea"', '"tea"', 'Changed. Capitals count.'],
      ].map(([a, b, c]) => [code(a), b.startsWith('(') ? 'not there' : code(b), c])),
    },
  ],
  'text-diff': [
    {
      h: 'Which comparison do you need?',
      html: table(['You have', 'Use'], [
        ['Two versions of a text, some code or a settings file', 'This page'],
        ['Two CSV files', '<a href="/data/compare-csv/">Compare CSV</a>, which matches rows by an id and shows the changed cells'],
        ['Two pieces of JSON', '<a href="/data/json-diff/">Compare JSON</a>, which ignores the order of the keys'],
        ['Two files that should be identical', '<a href="/data/hash-generator/">Hash Generator</a>. If the SHA-256 is the same, the files are the same.'],
        ['Two Excel workbooks', '<a href="/data/xlsx-to-csv/">Excel to CSV</a> for each, then Compare CSV'],
      ]),
    },
  ],
  'merge-csv': [
    {
      h: 'How to merge CSV files in Excel itself',
      html: `<ol>
          <li>Put all the CSV files in one folder with nothing else in it.</li>
          <li>In Excel for Windows, open Data, then Get Data, From File, From Folder, and pick the folder.</li>
          <li>Open the Combine menu, choose Combine &amp; Load, and click OK.</li>
        </ol>
        <p>It’s worth the setup if you do this every month with the same folder. Excel takes the list of columns from the first file, so a column that only turns up in a later file is left out without a word. Here you keep all of them.</p>`,
    },
  ],
  'split-csv': [
    {
      h: 'How many rows should each file have?',
      html: `<p>That depends on where they are going.</p>
        ${table(['Going into', 'What it takes'], [
    ['Excel', '1,048,576 rows on one sheet. It opens a longer file but drops the rest.'],
    ['Google Sheets', '20 million cells in one spreadsheet. With 20 columns, that is 1,000,000 rows.'],
    ['A form that imports contacts or products', 'Look for the limit on its import page and stay a little under it.'],
    ['An email', 'Most providers stop at about 20 to 25 MB for all attachments together.'],
  ])}`,
    },
  ],
  'sort-lines': [
    {
      h: 'How to sort a CSV in Excel without breaking it',
      html: `<ol>
          <li>Click one cell in the column. Don’t select the whole column, or Excel may offer to sort that column alone and leave the others where they were.</li>
          <li>Open Data and choose Sort A to Z, or Sort for more than one column.</li>
          <li>Save it as CSV UTF-8.</li>
        </ol>
        <p>Watch for ids that start with a zero and for long numbers. Excel changes both as soon as it opens the file. Sorting here leaves every value as it was.</p>`,
    },
  ],
  'transpose-csv': [
    {
      h: 'How to swap rows and columns in Excel or Google Sheets',
      html: `<p>In Excel, copy the cells, click an empty one, then choose Paste, Transpose. In Google Sheets it’s Edit, Paste special, Transposed.</p>
        <p>To keep the turned table up to date with the original, use a formula in either one: ${code('=TRANSPOSE(A1:D10)')}</p>
        <div class="terminal-item"><h3>In Python, with pandas</h3>
        <pre tabindex="0" data-copy><code>import pandas as pd
table = pd.read_csv('in.csv', header=None, dtype=str, keep_default_na=False)
table.T.to_csv('out.csv', header=False, index=False)</code></pre></div>`,
    },
  ],
  'xlsx-to-csv': [
    {
      h: 'How to convert XLSX to CSV in Excel itself',
      html: `<ol>
          <li>Open the sheet you want. Excel only saves the one you are looking at.</li>
          <li>Choose File, then Save As, or Save a Copy.</li>
          <li>Pick <b>CSV UTF-8 (Comma delimited)</b>. The plain “CSV” further down can lose accents and symbols.</li>
        </ol>
        <p>Excel writes what a cell shows, so a price shown as 3 is saved as 3 even if it is really 2.95. In some countries it also uses semicolons between the values. This page writes the real value, uses commas, and does every sheet at once.</p>`,
    },
  ],
  'csv-to-sql-insert': [
    {
      h: 'What changes from one database to the next',
      html: `${table(['Database', 'Names', 'Special cases'], [
        ['MySQL', code('`order_date`'), 'A backslash in the text is doubled.'],
        ['PostgreSQL', code('"order_date"'), 'Nothing special.'],
        ['SQL Server', code('[order_date]'), `At most 1,000 rows in one INSERT, so longer data is cut into several. Text with accents gets an ${code('N')} in front.`],
        ['Oracle', code('"order_date"'), 'One INSERT for each row, because older versions don’t accept more. A name in quotes has to match the capitals of your table, and Oracle stores names in capitals unless you quoted them.'],
      ])}
        <p>For hundreds of thousands of rows, load the CSV directly. It is many times faster: ${code('LOAD DATA')} in MySQL, ${code('COPY')} in PostgreSQL, ${code('BULK INSERT')} in SQL Server and SQL*Loader in Oracle.</p>`,
    },
  ],
  'flatten-json': [
    {
      h: 'Before and after',
      html: `<p>One order from a shop’s API:</p>
        <pre tabindex="0"><code>${escapeHtml('{"id": 7, "customer": {"name": "Ada", "address": {"city": "Oslo"}}, "items": [{"sku": "A1"}, {"sku": "B2"}]}')}</code></pre>
        <p>The same order as one row, which is what you get when it’s in a list, inside ${code('[ ]')}:</p>
        ${table(['id', 'customer.name', 'customer.address.city', 'items.0.sku', 'items.1.sku'].map(escapeHtml), [['7', 'Ada', 'Oslo', 'A1', 'B2']])}
        <p>In Python, ${code('pandas.json_normalize(data)')} does the objects but leaves the lists as they are.</p>`,
    },
  ],
  'heic-to-jpg-png': [
    {
      h: 'Stop your iPhone from making HEIC files',
      html: `<p>In Settings, open Camera, then Formats, and choose Most Compatible. New photos are saved as JPG from then on. They take up about twice the space, and the ones you already have stay HEIC.</p>`,
    },
  ],
  'word-character-counter': [
    {
      h: 'Limits people count for',
      html: table(['For', 'Characters'], [
        ['A post on X', '280'],
        ['One text message (SMS)', '160, or 70 once there is an emoji in it'],
        ['An Instagram caption', '2,200'],
        ['A LinkedIn post', '3,000'],
        ['A YouTube title', '100'],
        ['A page title in Google', 'About 60 before it is cut off'],
        ['A description in Google', 'About 155 before it is cut off'],
      ]),
    },
  ],
};

/** @returns {{h:string, html:string}[]} */
const guideFor = (slug) => GUIDES[slug] || [];

module.exports = { guideFor, GUIDES };
