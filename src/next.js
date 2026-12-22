'use strict';

/**
 * What people usually do with a tool's result. The tool page turns these into
 * "Send the result straight on" buttons, and the rail into plain links.
 */

const { toolBySlug } = require('./tools/index.js');
const { url } = require('./site.js');

/** Each tool as the next step in a sentence that starts "Send it on to...". */
const AS_STEP = {
  'base64-encode-decode': 'Encode it as Base64',
  'compare-csv': 'Compare it with another CSV',
  'csv-to-json': 'Turn it into JSON',
  'csv-to-sql-insert': 'Turn it into SQL',
  'csv-to-xlsx': 'Make it an Excel file',
  'file-type-identifier': 'Find out what it is',
  'flatten-json': 'Flatten it',
  'image-resize-compress': 'Make it smaller',
  'jpg-png-to-pdf': 'Put it in a PDF',
  'json-diff': 'Compare it with other JSON',
  'json-minify-beautify': 'Format it',
  'json-to-csv': 'Make it a CSV',
  'json-to-yaml': 'Turn it into YAML',
  'merge-csv': 'Merge it with more CSVs',
  'merge-pdf': 'Merge it with more PDFs',
  'pdf-to-jpg-png': 'Turn the pages into images',
  'remove-duplicate-lines': 'Remove duplicate rows',
  'rotate-pdf': 'Rotate its pages',
  'sort-lines': 'Sort it',
  'split-csv': 'Split it into smaller files',
  'split-pdf': 'Take pages out of it',
  'sql-formatter': 'Format it',
  'text-diff': 'Compare it with another text',
  'word-character-counter': 'Count its words',
};

const NEXT = {
  'bank-statement-to-csv': ['sort-lines', 'merge-csv', 'csv-to-xlsx', 'csv-to-json'],
  'base64-encode-decode': ['file-type-identifier', 'text-diff'],
  'compare-csv': ['sort-lines', 'csv-to-xlsx'],
  'csv-to-json': ['json-minify-beautify', 'json-to-yaml'],
  'csv-to-sql-insert': ['sql-formatter', 'text-diff'],
  'extract-images-from-pdf': ['jpg-png-to-pdf', 'image-resize-compress'],
  'flatten-json': ['json-to-csv', 'json-minify-beautify', 'json-to-yaml'],
  'heic-to-jpg-png': ['jpg-png-to-pdf', 'image-resize-compress'],
  'html-entity-encode-decode': ['text-diff', 'word-character-counter'],
  'html-table-to-csv': ['sort-lines', 'remove-duplicate-lines', 'csv-to-xlsx', 'csv-to-json'],
  'image-resize-compress': ['jpg-png-to-pdf', 'base64-encode-decode'],
  'jpg-png-to-pdf': ['merge-pdf', 'rotate-pdf'],
  'json-minify-beautify': ['json-to-csv', 'json-to-yaml', 'json-diff', 'flatten-json'],
  'json-to-csv': ['sort-lines', 'remove-duplicate-lines', 'csv-to-xlsx', 'csv-to-sql-insert'],
  'json-to-yaml': ['text-diff'],
  'merge-csv': ['remove-duplicate-lines', 'sort-lines', 'csv-to-xlsx', 'csv-to-json'],
  'merge-pdf': ['rotate-pdf', 'split-pdf', 'pdf-to-jpg-png'],
  'pdf-to-csv': ['sort-lines', 'merge-csv', 'csv-to-xlsx', 'csv-to-json'],
  'pdf-to-jpg-png': ['image-resize-compress'],
  'remove-duplicate-lines': ['sort-lines', 'csv-to-xlsx', 'csv-to-json'],
  'rotate-pdf': ['merge-pdf', 'split-pdf', 'pdf-to-jpg-png'],
  'sort-lines': ['remove-duplicate-lines', 'split-csv', 'csv-to-xlsx', 'csv-to-json'],
  'split-pdf': ['merge-pdf', 'rotate-pdf', 'pdf-to-jpg-png'],
  'sql-formatter': ['text-diff'],
  'text-case-converter': ['word-character-counter', 'text-diff'],
  'transpose-csv': ['sort-lines', 'csv-to-xlsx', 'csv-to-json'],
  'url-encode-decode': ['text-diff'],
  'word-frequency-counter': ['sort-lines', 'csv-to-xlsx'],
  'xlsx-to-csv': ['sort-lines', 'remove-duplicate-lines', 'csv-to-json', 'csv-to-sql-insert'],
  'xlsx-to-json': ['json-minify-beautify', 'flatten-json', 'json-to-yaml'],
  'xml-to-json': ['json-to-csv', 'flatten-json', 'json-to-yaml'],
  'yaml-to-json': ['json-to-csv', 'json-diff', 'json-minify-beautify'],
};

/**
 * @param {string} slug
 * @returns {{slug:string, step:string, url:string, accept:string, multiple:boolean}[]}
 */
function nextFor(slug) {
  return (NEXT[slug] || []).map(toolBySlug).filter(Boolean).map((t) => ({
    slug: t.slug,
    step: AS_STEP[t.slug],
    url: url(`${t.category}/${t.slug}/`),
    accept: t.accepts,
    multiple: !!t.multiple,
  }));
}

module.exports = { AS_STEP, NEXT, nextFor };
