import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  OPS, parsePipe, formatPipe, runPipe, parseDelimited, toFile, describe as say,
} from '../src/pure/pipeline.mjs';

const table = (text, name = 'in') => ({ name, kind: 'table', rows: parseDelimited(text) });
const PEOPLE = 'name,city,amount\nAda,Oslo,10.10\nBo,Rome,"1,200.20"\nada,Oslo,10.10\nCy,,-3\n';

/** Runs a line on some streams and gives back the one result, or its error. */
function go(line, ...streams) {
  const run = runPipe(streams.length ? streams : [table(PEOPLE)], parsePipe(line), { yaml: { dump: (v) => `yaml:${JSON.stringify(v)}` } });
  if (run.error) return run.error;
  return run.stages.at(-1).streams;
}
const rows = (line, ...streams) => go(line, ...streams)[0].rows;
const text = (line, ...streams) => toFile(go(line, ...streams)[0]).text;
const errorOf = (line, ...streams) => { try { return go(line, ...streams).message; } catch (e) { return e.message; } };

test('parseDelimited reads quotes, line breaks in quotes, CRLF, a BOM and other delimiters', () => {
  assert.deepEqual(parseDelimited('\ufeffa,b\r\n"x, y","he said ""hi"""\r\n"two\nlines",\r\n\r\n'), [['a', 'b'], ['x, y', 'he said "hi"'], ['two\nlines', '']]);
  assert.deepEqual(parseDelimited('a;b\n1,5;2', ';'), [['a', 'b'], ['1,5', '2']]);
  assert.deepEqual(parseDelimited('a,b'), [['a', 'b']]);
  assert.deepEqual(parseDelimited('"open'), [['open']]);
  assert.deepEqual(parseDelimited(''), []);
});

test('sort recognises money, blanks go last both ways, and equal rows keep their order', () => {
  assert.deepEqual(rows('sort --by amount').map((r) => r[0]), ['name', 'Cy', 'Ada', 'ada', 'Bo']);
  assert.deepEqual(rows('sort --by city --desc').map((r) => r[1]), ['city', 'Rome', 'Oslo', 'Oslo', '']);
});

test('sort puts item 9 before item 10', () => {
  assert.deepEqual(rows('sort', table('id\nitem 10\nitem 9\nItem 1')).flat(), ['id', 'Item 1', 'item 9', 'item 10']);
});

test('sort works out day and month from the data, and says so when it cannot', () => {
  assert.deepEqual(rows('sort', table('d\n12/31/2025\n01/15/2026\n02/01/2025')).flat(), ['d', '02/01/2025', '12/31/2025', '01/15/2026']);
  assert.deepEqual(rows('sort', table('d\n31/12/2025\n15/01/2026\n01/02/2025')).flat(), ['d', '01/02/2025', '31/12/2025', '15/01/2026']);
  const run = runPipe([table('d\n02/01/2025\n01/02/2025')], parsePipe('sort'));
  assert.match(run.stages[0].notes[0], /--as mdy or --as dmy/);
  assert.deepEqual(rows('sort --as dmy', table('d\n02/01/2025\n01/02/2024')).flat(), ['d', '01/02/2024', '02/01/2025']);
});

test('dedupe ignores capitals unless asked, and can judge by one column', () => {
  assert.equal(rows('dedupe').length, 4);
  assert.equal(rows('dedupe --case').length, 5);
  assert.deepEqual(rows('dedupe --by city').map((r) => r[0]), ['name', 'Ada', 'Bo', 'Cy']);
});

test('filter: contains, one column, the whole value, above and below, not, and a pattern', () => {
  assert.equal(rows('filter oslo').length, 3);
  assert.equal(rows('filter a --in name').length, 3);
  assert.equal(rows('filter "Os" --in city --exact').length, 1);
  assert.deepEqual(rows('filter --in amount --above 11').map((r) => r[0]), ['name', 'Bo']);
  assert.deepEqual(rows('filter --in amount --below 0').map((r) => r[0]), ['name', 'Cy']);
  assert.deepEqual(rows('filter oslo --not').map((r) => r[0]), ['name', 'Bo', 'Cy']);
  assert.deepEqual(rows('filter "^A" --case --regex --in name').map((r) => r[0]), ['name', 'Ada']);
});

test('sum is exact, groups with --by, and counts what it had to leave out', () => {
  assert.deepEqual(rows('sum amount'), [['amount'], ['1217.40']]);
  assert.deepEqual(rows('sum amount --by city'), [['city', 'amount'], ['Oslo', '20.20'], ['Rome', '1200.20'], ['', '-3']]);
  assert.deepEqual(rows('sum x', table('x\n0.1\n0.2')), [['x'], ['0.3']]);
  assert.deepEqual(rows('sum x', table('x\n-0.05\n0.02')), [['x'], ['-0.03']]);
  assert.match(runPipe([table('x\n1\nn/a')], parsePipe('sum x')).stages[0].notes[0], /1 cell in "x" was not a number/);
});

test('columns, drop and rename follow the names, in the order given', () => {
  assert.deepEqual(rows('columns amount,name')[1], ['10.10', 'Ada']);
  assert.deepEqual(rows('columns "a, b" c', table('"a, b",x,c\n1,2,3'))[1], ['1', '3']);
  assert.deepEqual(rows('drop city')[0], ['name', 'amount']);
  assert.deepEqual(rows('rename NAME "Full name"')[0], ['Full name', 'city', 'amount']);
  assert.match(errorOf('drop name,city,amount'), /every column/);
});

test('merge lines tables up by column name and says what was missing', () => {
  const run = runPipe([table('a,b\n1,2', 'one'), table('b,c\n3,4', 'two')], parsePipe('merge'));
  assert.deepEqual(run.stages[0].streams[0].rows, [['a', 'b', 'c'], ['1', '2', ''], ['', '3', '4']]);
  assert.equal(run.stages[0].notes.length, 2);
});

test('split makes one file per value, with safe and different names', () => {
  const parts = go('split --by k', table('k,v\na/b,1\na?b,2\n../x,3\n,4', 'data'));
  assert.deepEqual(parts.map((p) => p.name), ['data-a-b', 'data-a-b-2', 'data-x', 'data-blank']);
  assert.equal(go('split 2').length, 2);
  assert.deepEqual(go('split 2')[1].rows[0], ['name', 'city', 'amount']);
});

test('count, case, trim, replace, head, tail and transpose', () => {
  assert.deepEqual(rows('count --by city').slice(0, 2), [['city', 'count'], ['Oslo', '2']]);
  assert.equal(rows('case upper --in name')[1][0], 'ADA');
  assert.deepEqual(rows('trim', table('a\n" \u00a0x "')), [['a'], ['x']]);
  assert.equal(rows('replace "." "$&," --in amount')[1][2], '10$&,10');
  assert.equal(rows('replace "o(\\w)" "[$1]" --regex --in city')[1][1], '[s]lo');
  assert.deepEqual([rows('head 1').length, rows('tail 1')[1][0], rows('head').length], [2, 'Cy', 5]);
  assert.deepEqual(rows('transpose', table('a,b\n1,2')), [['a', '1'], ['b', '2']]);
});

test('JSON becomes rows, and a list inside an object is pointed out', () => {
  const json = { name: 'j', kind: 'json', value: { data: { items: [{ a: { b: 1 } }, { c: 2 }] }, list: [1] } };
  assert.deepEqual(rows('pick data.items | sort --by c', json)[0], ['a.b', 'c']);
  assert.match(errorOf('sort', json), /pick list/);
  assert.match(errorOf('pick nope', json), /You can pick: data, list/);
  assert.match(errorOf('pick constructor', json), /There is no "constructor"/);
});

test('every way of finishing writes what it says', () => {
  const small = table('id,note\n1,a|b\n2,=1+1', 't');
  assert.equal(text('to-csv', small), "id,note\r\n1,a|b\r\n2,'=1+1\r\n");
  assert.equal(text('to-csv --semicolon', small), "id;note\r\n1;a|b\r\n2;'=1+1\r\n");
  assert.equal(text('to-json --compact', small), '[{"id":"1","note":"a|b"},{"id":"2","note":"=1+1"}]');
  assert.equal(text('to-json --lines', small).split('\n').length, 3);
  assert.equal(text('to-markdown', small).split('\n')[2], '| 1 | a\\|b |');
  assert.match(text('to-sql --table my_t --for postgres', small), /INSERT INTO "my_t"/);
  assert.match(text('to-yaml', small), /^yaml:/);
  assert.equal(text('columns id | to-text', small), '1\n2\n');
  assert.deepEqual(go('to-xlsx', small)[0].rows[0], ['id', 'note']);
  assert.match(errorOf('to-csv | sort', small), /already finished as \.csv/);
});

test('plain lines stay lines', () => {
  const lines = { name: 'l', kind: 'lines', lines: ['b', 'a', 'B'] };
  assert.equal(text('dedupe | sort', lines), 'a\nb\n');
  assert.equal(say(go('head 2', lines)[0]), '2 lines');
});

test('a line survives being read and written again, for every step', () => {
  for (const line of ['merge | dedupe --by "e mail" | sort --by city --desc | to-xlsx', 'replace "a \\"b\\" | c" ""', 'filter "--not" --in x', 'columns "a, b" c', 'filter --in amount --above 100', 'rename a "it\'s"', 'split 10 | to-csv --semicolon']) {
    assert.deepEqual(parsePipe(formatPipe(parsePipe(line))), parsePipe(line), line);
  }
  for (const op of OPS) assert.ok(op.does && op.label && op.group, op.name);
});

test('mistakes are named, with the step they are in', () => {
  const fail = (line) => { try { parsePipe(line); } catch (e) { return [e.index, e.message]; } return null; };
  assert.deepEqual(fail('merge | grep x'), [1, 'There is no step called "grep". Did you mean filter?']);
  assert.equal(fail('sort |')[0], 1);
  assert.match(fail('sort --foo')[1], /has no option --foo\. It has: --by/);
  assert.match(fail('sort --by')[1], /needs something after it/);
  assert.match(fail('head 1 2')[1], /does not know what to do with "2"/);
  assert.match(fail('filter "x')[1], /no partner/);
  assert.match(errorOf('sort --by town'), /There is no column called "town". This table has: name, city, amount/);
  assert.match(errorOf('head 0'), /whole number/);
});

test('inputs are never changed, and an unchanged start is not run twice', () => {
  const input = table(PEOPLE);
  const copy = structuredClone(input);
  const first = runPipe([input], parsePipe('trim | sort --by name | drop city'));
  assert.deepEqual(input, copy);
  const inputs = first.inputs;
  const second = runPipe(inputs, parsePipe('trim | sort --by name | drop amount'), {}, first);
  assert.equal(second.stages[1], first.stages[1]);
  assert.notEqual(second.stages[2], first.stages[2]);
});

const semicolons = (text) => ({ ...table(text), decimalComma: true });

test('decimal commas are read as decimals, and sums are written the same way', () => {
  assert.deepEqual(rows('sum kg', table('kg\n"0,500"\n"1,250"\n')), [['kg'], ['1,750']]);
  assert.deepEqual(rows('sum kg', semicolons('kg\n1.200\n2.300\n')), [['kg'], ['3500']]);
  assert.deepEqual(rows('sum eur', semicolons('eur;x\n1.234,50 €;a\n-0,50 €;b\n')), [['eur'], ['1234,00']]);
  assert.deepEqual(rows('sort --by kg', table('kg\n"10,5"\n"9,75"\n')).slice(1), [['9,75'], ['10,5']]);
  assert.deepEqual(rows('filter --in kg --above 9,8', semicolons('kg;x\n10,5;a\n9,75;b\n')).slice(1), [['10,5', 'a']]);
});

test('thousands separators still mean thousands where the file uses points', () => {
  assert.deepEqual(rows('sum n', table('n\n"1,250"\n"2,000"\n')), [['n'], ['3250']]);
  assert.deepEqual(rows('sum n', table('n\n"1,250"\n2.5\n')), [['n'], ['1252.5']]);
});

test('dates with a time, a short year or a month name sort as dates', () => {
  const order = (...values) => rows('sort', { name: 'in', kind: 'table', rows: [['d'], ...values.map((v) => [v])] }).slice(1).flat();
  assert.deepEqual(order('25/12/2026 14:00', '25/12/2026 09:00'), ['25/12/2026 09:00', '25/12/2026 14:00']);
  assert.deepEqual(order('12/31/25 1:00 PM', '12/31/25 11:30 AM', '1/2/24'), ['1/2/24', '12/31/25 11:30 AM', '12/31/25 1:00 PM']);
  assert.deepEqual(order('Mar 5, 2026', 'Jan 31, 2026', '14 February 2026'), ['Jan 31, 2026', '14 February 2026', 'Mar 5, 2026']);
});

test('version numbers are not dates', () => {
  assert.deepEqual(rows('sort', table('v\n1.10.3\n1.2.10\n')).slice(1), [['1.2.10'], ['1.10.3']]);
});

test('ids too long for JavaScript numbers still sort by every digit', () => {
  assert.deepEqual(rows('sort', table('id\n12345678901234567892\n12345678901234567890\n12345678901234567891\n')).slice(1).flat(), ['12345678901234567890', '12345678901234567891', '12345678901234567892']);
});

test('dedupe looks at cells past the last header too', () => {
  assert.equal(rows('dedupe', table('a,b\n1,2,x\n1,2,y\n1,2,x\n')).length, 3);
});

test('trim removes the characters that take up no room', () => {
  assert.deepEqual(rows('trim', table('a\n\u200b Ada\u00a0\ufeff\n'))[1], ['Ada']);
});

test('merge keeps two columns of the same name, and semicolons in a header stay text', () => {
  assert.deepEqual(rows('merge', table('Name,Phone,Phone\nA,1,2\n', 'x'), table('Name,"a;b"\nB,3\n', 'y')), [['Name', 'Phone', 'Phone', 'a;b'], ['A', '1', '2', ''], ['B', '', '', '3']]);
});

test('a table of 200,000 rows can be added up and turned on its side', () => {
  const big = { name: 'in', kind: 'table', rows: [['n'], ...Array.from({ length: 200000 }, () => ['1'])] };
  assert.deepEqual(rows('sum n', big), [['n'], ['200000']]);
  assert.equal(rows('transpose', big)[0].length, 200001);
});

test('a step that breaks says so instead of leaving the last result in place', () => {
  const broken = { name: 'in', kind: 'table', rows: [['a'], [null]] };
  const run = runPipe([broken], parsePipe('trim'));
  assert.equal(run.error.index, 0);
  assert.match(run.error.message, /failed on your data/);
});
