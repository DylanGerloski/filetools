import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { realPageJsWeightBytes, realPageJsWeightKbLabel } from '../src/jsWeight.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BROWSER_DIR = path.join(__dirname, '..', 'src', 'browser');

const gzip = (file) => zlib.gzipSync(fs.readFileSync(path.join(BROWSER_DIR, file))).length;

test('it counts the scripts every page has, the tool\'s own, and what those import', () => {
  const uuid = realPageJsWeightBytes({ clientEntry: 'uuidGenerator', customPanelMode: true });
  const named = ['site.client.js', 'filter.client.js', 'receive.client.js', 'handoff.js', 'uuidGenerator.client.js'].reduce((sum, f) => sum + gzip(f), 0);
  assert.ok(uuid > named, `${uuid} should be more than the ${named} bytes of the scripts alone`);
  assert.ok(uuid < named + 12 * 1024);
});

test('a tool with a worker that starts with the page has the worker counted', () => {
  const page = (clientEntry) => realPageJsWeightBytes({ clientEntry, customPanelMode: true }) - gzip(`${clientEntry}.client.js`);
  assert.ok(page('regexTester') >= gzip('regexTester.worker.js'));
});

test('realPageJsWeightBytes() never silently includes a Worker for a custom-panel tool that does not declare one', () => {
  // Regression guard: EAGER_WORKER_BY_CLIENT is keyed by clientEntry, so a
  // typo or a copy-paste of another tool's clientEntry must not silently
  // pull in an unrelated Worker file.
  const withoutWorker = realPageJsWeightBytes({ clientEntry: 'uuidGenerator', customPanelMode: true });
  const withWorker = realPageJsWeightBytes({ clientEntry: 'regexTester', customPanelMode: true });
  assert.notEqual(withoutWorker, withWorker);
});

test('realPageJsWeightBytes() adds a proFeature\'s own always-loaded client script on top of the base weight', () => {
  const withoutProFeature = realPageJsWeightBytes({ clientEntry: 'csvDiff' });
  const withProFeature = realPageJsWeightBytes({ clientEntry: 'csvDiff', proFeature: { clientEntry: 'compareCsvPro' } });
  const proFeatureAlone = gzip('compareCsvPro.client.js');
  assert.ok(withProFeature >= withoutProFeature + proFeatureAlone);
});

test('realPageJsWeightBytes() ignores a tool with no proFeature field at all (the common case)', () => {
  assert.equal(realPageJsWeightBytes({ clientEntry: 'csvDiff' }), realPageJsWeightBytes({ clientEntry: 'csvDiff', proFeature: undefined }));
});

test('realPageJsWeightKbLabel() rounds to the nearest whole KB with a trailing " KB"', () => {
  const bytes = realPageJsWeightBytes({ clientEntry: 'base64' });
  assert.equal(realPageJsWeightKbLabel({ clientEntry: 'base64' }), `${Math.round(bytes / 1024)} KB`);
});

test('the real computed weight for every speed-as-a-feature clientEntry is a small, plausible figure (sanity bound, not a hardcoded expectation)', () => {
  // Guards against a future refactor silently pulling in something huge
  // (e.g. a vendor library) without anyone noticing the "speed as a
  // feature" claim had gone false -- not a precise pin, since the real
  // bytes legitimately drift as tool code changes. Deliberately keyed by
  // clientEntry, not by which folder currently claims a tool (folder
  // assignment drifts independently -- see toolPage.js's own comment on
  // Phase 3(a)'s PR description naming 11 tools when only 7 actually lived
  // in that folder).
  const speedFeatureClients = [
    { clientEntry: 'base64' }, { clientEntry: 'urlEncode' }, { clientEntry: 'htmlEntity' },
    { clientEntry: 'hashGenerator' }, { clientEntry: 'sqlFormatter' },
    { clientEntry: 'flattenJson' }, { clientEntry: 'jsonMinifyBeautify' }, { clientEntry: 'jsonToCsv' },
    { clientEntry: 'jsonToYaml' }, { clientEntry: 'xmlToJson' }, { clientEntry: 'yamlToJson' },
    { clientEntry: 'csvToJson' }, { clientEntry: 'csvToSqlInsert' }, { clientEntry: 'csvToXlsx' },
    { clientEntry: 'htmlTableToCsv' }, { clientEntry: 'csvMerge' }, { clientEntry: 'splitCsv' },
    { clientEntry: 'transposeCsv' }, { clientEntry: 'xlsxToCsv' }, { clientEntry: 'xlsxToJson' },
    { clientEntry: 'csvDiff', proFeature: { clientEntry: 'compareCsvPro' } },
    { clientEntry: 'pdfImageExtract' }, { clientEntry: 'imagesToPdf' }, { clientEntry: 'pdfPages' },
    { clientEntry: 'pdfTables' }, { clientEntry: 'pdfToImages' }, { clientEntry: 'statementToCsv' },
    { clientEntry: 'dedupeLines' }, { clientEntry: 'sortLines' }, { clientEntry: 'textCaseConverter' },
    { clientEntry: 'wordFrequency' },
    { clientEntry: 'uuidGenerator', customPanelMode: true },
    { clientEntry: 'regexTester', customPanelMode: true },
  ];
  for (const tool of speedFeatureClients) {
    const bytes = realPageJsWeightBytes(tool);
    assert.ok(bytes > 500, `${tool.clientEntry}: ${bytes} bytes looks too small to be real`);
    assert.ok(bytes < 50 * 1024, `${tool.clientEntry}: ${bytes} bytes is no longer a "speed as a feature" figure`);
  }
});
