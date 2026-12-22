'use strict';

/**
 * Copies the exact browser-ready files this site depends on out of
 * node_modules into vendor/, alongside each library's own LICENSE file.
 * Nothing here is fetched at request time -- this only runs at build time,
 * on this machine, so every tool page can load pdf-lib/pdf.js from the
 * site's own origin instead of a CDN. That is a real build constraint (see
 * src/browser/pdfPages.client.js's header), not a style choice: a
 * CDN-loaded script would break the "turn off your Wi-Fi" claim this site
 * makes on every tool page.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const VENDOR = path.join(ROOT, 'vendor');

function copy(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

function copyVendor() {
  // Start clean, so a library that was dropped does not stay behind.
  fs.rmSync(VENDOR, { recursive: true, force: true });
  const nm = path.join(ROOT, 'node_modules');

  // pdf-lib -- MIT (verified: node_modules/pdf-lib/LICENSE.md). ESM build
  // (not the UMD pdf-lib.min.js) so the browser client can `import()` it
  // directly by URL, same mechanism used for pdfjs-dist below.
  copy(
    path.join(nm, 'pdf-lib', 'dist', 'pdf-lib.esm.min.js'),
    path.join(VENDOR, 'pdf-lib', 'pdf-lib.esm.min.js')
  );
  copy(
    path.join(nm, 'pdf-lib', 'LICENSE.md'),
    path.join(VENDOR, 'pdf-lib', 'LICENSE.md')
  );

  // pdfjs-dist -- Apache-2.0 (verified: node_modules/pdfjs-dist/LICENSE)
  copy(
    path.join(nm, 'pdfjs-dist', 'build', 'pdf.min.mjs'),
    path.join(VENDOR, 'pdfjs-dist', 'pdf.min.mjs')
  );
  copy(
    path.join(nm, 'pdfjs-dist', 'build', 'pdf.worker.min.mjs'),
    path.join(VENDOR, 'pdfjs-dist', 'pdf.worker.min.mjs')
  );
  copy(
    path.join(nm, 'pdfjs-dist', 'LICENSE'),
    path.join(VENDOR, 'pdfjs-dist', 'LICENSE')
  );

  // exceljs -- MIT (verified: node_modules/exceljs/LICENSE). Its own
  // pre-built browser bundle (the "browser" field in its package.json) --
  // a UMD/browserify build, not ESM, hence xlsxToJson.client.js loading it
  // via a classic <script> tag rather than import() like pdf-lib/pdf.js
  // above (see that file's header comment for why).
  copy(
    path.join(nm, 'exceljs', 'dist', 'exceljs.min.js'),
    path.join(VENDOR, 'exceljs', 'exceljs.min.js')
  );
  copy(
    path.join(nm, 'exceljs', 'LICENSE'),
    path.join(VENDOR, 'exceljs', 'LICENSE')
  );

  // fflate -- MIT (verified: node_modules/fflate/LICENSE). Self-contained
  // ESM build with zero further imports (esm/browser.js), same reasoning
  // as pdf-lib/pdfjs-dist above: self-hosted so every tool keeps working
  // with Wi-Fi off, never a CDN. Copied to two filenames because two
  // independently-built tools (xlsx-to-csv, split-csv) each import it
  // under a different relative name -- see xlsxToCsv.client.js and
  // splitCsv.client.js.
  copy(
    path.join(nm, 'fflate', 'esm', 'browser.js'),
    path.join(VENDOR, 'fflate', 'fflate.esm.js')
  );
  copy(
    path.join(nm, 'fflate', 'esm', 'browser.js'),
    path.join(VENDOR, 'fflate', 'browser.js')
  );
  copy(
    path.join(nm, 'fflate', 'LICENSE'),
    path.join(VENDOR, 'fflate', 'LICENSE')
  );

  // js-yaml -- MIT (verified: node_modules/js-yaml/LICENSE). Its own
  // dist/js-yaml.mjs is a real, self-contained ES module with named
  // exports and zero further imports of its own, so it's loaded with plain
  // import() the same way pdf-lib/pdfjs-dist are above -- see
  // ../src/browser/yamlToJson.client.js's header for why this is a real
  // ESM build rather than a UMD one like exceljs.
  copy(
    path.join(nm, 'js-yaml', 'dist', 'js-yaml.mjs'),
    path.join(VENDOR, 'js-yaml', 'js-yaml.mjs')
  );
  copy(
    path.join(nm, 'js-yaml', 'LICENSE'),
    path.join(VENDOR, 'js-yaml', 'LICENSE')
  );

  // heic2any -- MIT (verified: node_modules/heic2any/LICENSE.md). Its own
  // published bundle is a UMD build (sets `window.heic2any`, no `export`
  // statement) -- same reasoning as exceljs above, loaded via a classic
  // <script> tag rather than import(). Zero runtime dependencies of its
  // own; the actual HEIC decode (libheif compiled to WASM) is embedded
  // directly in this one file and run from a Worker built from a Blob URL
  // at call time -- no separate .wasm file to vendor, and no CDN fetch, so
  // "turn off your Wi-Fi and this page still works" holds here too.
  copy(
    path.join(nm, 'heic2any', 'dist', 'heic2any.min.js'),
    path.join(VENDOR, 'heic2any', 'heic2any.min.js')
  );
  copy(
    path.join(nm, 'heic2any', 'LICENSE.md'),
    path.join(VENDOR, 'heic2any', 'LICENSE.md')
  );

  // qrcode-generator -- MIT (verified: node_modules/qrcode-generator/
  // package.json's own `license` field, plus the MIT header comment
  // embedded directly in dist/qrcode.mjs itself, copied verbatim below --
  // this package ships no separate top-level LICENSE file to also copy,
  // unlike every other entry above). Self-contained ESM build with zero
  // further imports of its own. Only the core encoder is vendored --
  // qrcode_UTF8.mjs (the library's optional UTF-8 stringToBytes override)
  // is NOT vendored; src/pure/qrCodeGenerator.mjs implements that same
  // conversion itself (real, unit-tested UTF-8 byte encoding), both
  // because it needs to be unit-testable without a browser and because
  // this package's own package.json `exports` field does not expose that
  // subpath for a Node-side import (verified: importing it throws
  // ERR_PACKAGE_PATH_NOT_EXPORTED).
  copy(
    path.join(nm, 'qrcode-generator', 'dist', 'qrcode.mjs'),
    path.join(VENDOR, 'qrcode-generator', 'qrcode.mjs')
  );

  console.log('vendor/ populated from node_modules (pdf-lib, pdfjs-dist, exceljs, fflate, js-yaml, heic2any, qrcode-generator).');
}

if (require.main === module) {
  copyVendor();
}

module.exports = { copyVendor, VENDOR };
