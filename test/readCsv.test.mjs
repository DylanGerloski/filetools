import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectSeparator, outputSeparator, parseCsv, separatorHint, splitRecords } from '../src/pure/readCsv.mjs';
import { decodeText } from '../src/pure/decodeText.mjs';
import { rowsToCsv } from '../src/pure/csv.mjs';

test('the separator is worked out from the rows', () => {
  for (const [text, separator] of [
    ['a,b\n1,2', ','],
    ['name;price\nTea;1,50\nRum;12,00', ';'],
    ['a\tb\n"x, y"\t2', '\t'],
    ['id|name\n1|Ada', '|'],
    ['name,tags\nA,x;y;z\nB,x', ','], // semicolons inside a cell
    ['name;note\n"Smith; Jo";"a, b"', ';'],
    ['a,b,c\n1,2\n1,2,3', ','], // ragged, and still commas
    ['just one column\nanother; odd line\nthird', ','],
    ['sep=;\na;b', ';'],
    ['', ','], [null, ','],
  ]) assert.equal(detectSeparator(text), separator, JSON.stringify(text));
});

test('what a semicolon Excel wrote is read, and written back the same way', () => {
  const text = '\ufeffsep=;\r\nname;price\r\n"Tea; green";1,50\r\n';
  assert.deepEqual(parseCsv(text), [['name', 'price'], ['Tea; green', '1,50']]);
  assert.equal(outputSeparator(text), ';');
  assert.equal(rowsToCsv(parseCsv(text), ';'), 'name;price\r\n"Tea; green";"1,50"\r\n');
  assert.equal(outputSeparator('a\tb\n1\t2'), ',');
});

test('blank lines, trailing separators and unclosed quotes', () => {
  assert.deepEqual(parseCsv('a,b\n\n1,\n'), [['a', 'b'], [''], ['1', '']]);
  assert.deepEqual(parseCsv('a,b,'), [['a', 'b', '']]);
  assert.deepEqual(parseCsv('a,"b\nc'), [['a', 'b\nc']]);
});

test('splitRecords keeps rows as they were written', () => {
  assert.deepEqual(splitRecords('a,"x\r\ny"\r\nb,z\r\n'), ['a,"x\ny"', 'b,z']);
  assert.deepEqual(splitRecords('6" nail\n"Hello" she said\n"open\nend'), ['6" nail', '"Hello" she said', '"open', 'end']);
  assert.deepEqual(splitRecords('a\n\n\nb'), ['a', '', '', 'b']);
  assert.deepEqual(splitRecords(''), []);
});

test('decodeText reads the four ways a CSV leaves Excel', () => {
  const words = 'café, naïve, 10 €';
  assert.equal(decodeText(Buffer.from(words, 'utf8')), words);
  assert.equal(decodeText(Buffer.from(`\ufeff${words}`, 'utf8')), words);
  assert.equal(decodeText(Buffer.from(`\ufeff${words}`, 'utf16le')), words);
  assert.equal(decodeText(Buffer.from('caf\xe9, na\xefve, 10 \x80', 'latin1')), words);
});

test('a long file is still read quickly', () => {
  const text = 'id,name,note\n'.concat('1,Ada,"a ""quoted"" note"\n'.repeat(200000));
  const start = Date.now();
  assert.equal(parseCsv(text).length, 200001);
  assert.ok(Date.now() - start < 3000);
});

test('decimal commas never win over the separator the file really has', () => {
  assert.equal(detectSeparator('Datum;Preis, EUR;Menge, kg\n01.01.2026;1,50;2,75\n'), ';');
  assert.equal(detectSeparator('1,50;2,75\n3,10;4,25\n'), ';');
  assert.equal(detectSeparator('1,50\t2,75\n3,10\t4,25\n'), '\t');
});

test('semicolons inside quoted text do not take over a comma file', () => {
  assert.equal(detectSeparator('"a;b",1\n"c;d",2\n'), ',');
  assert.equal(detectSeparator('name,"x;y"\nAda,"p;q"\n'), ',');
});

test('a sep= line is not one of the rows', () => {
  assert.deepEqual(splitRecords('sep=;\nb;1\na;2\n'), ['b;1', 'a;2']);
  assert.equal(separatorHint('\ufeffsep=;\r\nb;1\r\n'), 'sep=;');
  assert.equal(separatorHint('sep,x\n'), '');
});
