/**
 * Works out what a file (or a pasted string) really is from its bytes, the
 * way the Unix `file` command does, and explains how it knows.
 *
 * Pure: bytes in, a plain description out. No DOM, no network, no clock
 * except the `now` a caller passes in. Runs in the browser (the home page and
 * /data/file-type-identifier/), in Node at build time (the example on the home
 * page is a real run of this function) and in the unit tests.
 */

import { decodeJwt } from './jwtDecode.mjs';

const HEAD_BYTES = 65536;

// ---------------------------------------------------------------------------
// Small byte helpers
// ---------------------------------------------------------------------------

const hexToBytes = (hex) => hex.split(' ').map((h) => (h === '??' ? null : parseInt(h, 16)));

function matchesAt(bytes, offset, pattern) {
  if (offset + pattern.length > bytes.length) return false;
  return pattern.every((want, i) => want === null || bytes[offset + i] === want);
}

function ascii(bytes, start, length) {
  let out = '';
  for (let i = start; i < Math.min(bytes.length, start + length); i += 1) out += String.fromCharCode(bytes[i]);
  return out;
}

const u16be = (b, o) => (b[o] << 8) | b[o + 1];
const u16le = (b, o) => b[o] | (b[o + 1] << 8);
const u24le = (b, o) => b[o] | (b[o + 1] << 8) | (b[o + 2] << 16);
const u32be = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const u32le = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

/** 1234 -> "1.2 KB". Decimal units, the way every file manager's label reads. */
export function formatBytes(n) {
  if (n < 1000) return `${n} byte${n === 1 ? '' : 's'}`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = n / 1000;
  let i = 0;
  while (v >= 999.95 && i < units.length - 1) { v /= 1000; i += 1; }
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[i]}`;
}

const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

// ---------------------------------------------------------------------------
// What to do next, per kind of thing. Slugs are checked against the real tool
// registry by test/identify.test.mjs, so a renamed tool cannot leave a dead
// button here.
// ---------------------------------------------------------------------------

const NEXT = {
  pdf: [
    ['merge-pdf', 'Join it with other PDFs'],
    ['split-pdf', 'Pull pages out of it'],
    ['rotate-pdf', 'Turn sideways pages upright'],
    ['pdf-to-csv', 'Get its tables into a spreadsheet'],
    ['pdf-to-jpg-png', 'Turn the pages into images'],
    ['extract-images-from-pdf', 'Take the pictures out'],
    ['bank-statement-to-csv', 'Read it as a bank statement'],
  ],
  heic: [['heic-to-jpg-png', 'Convert it to a JPG or PNG']],
  raster: [
    ['image-resize-compress', 'Resize it or make it smaller'],
    ['jpg-png-to-pdf', 'Put it in a PDF'],
  ],
  webp: [['image-resize-compress', 'Resize it, or save it as JPG or PNG']],
  xlsx: [
    ['xlsx-to-csv', 'Save every sheet as CSV'],
    ['xlsx-to-json', 'Turn the rows into JSON'],
  ],
  csv: [
    ['csv-to-json', 'Turn the rows into JSON'],
    ['csv-to-xlsx', 'Make it a real Excel workbook'],
    ['sort-lines', 'Sort it by a column'],
    ['remove-duplicate-lines', 'Remove duplicate rows'],
    ['csv-to-sql-insert', 'Write SQL INSERT statements'],
    ['transpose-csv', 'Swap rows and columns'],
    ['split-csv', 'Cut it into smaller files'],
  ],
  json: [
    ['json-minify-beautify', 'Make it readable'],
    ['json-to-csv', 'Turn it into a CSV'],
    ['flatten-json', 'Flatten the nesting'],
    ['json-to-yaml', 'Convert it to YAML'],
  ],
  jsonBroken: [['json-minify-beautify', 'See exactly where it breaks']],
  xml: [['xml-to-json', 'Convert it to JSON']],
  html: [
    ['html-table-to-csv', 'Pull its tables into CSV'],
    ['html-entity-encode-decode', 'Escape or unescape it'],
  ],
  yaml: [['yaml-to-json', 'Convert it to JSON']],
  sql: [['sql-formatter', 'Lay it out so you can read it']],
  jwt: [['jwt-decoder', 'Read its claims']],
  base64: [['base64-encode-decode', 'Decode it']],
  urlEncoded: [['url-encode-decode', 'Decode it']],
  url: [
    ['qr-code-generator', 'Make a QR code of it'],
    ['url-encode-decode', 'Encode it for a query string'],
  ],
  entities: [['html-entity-encode-decode', 'Decode it']],
  timestamp: [['unix-timestamp-converter', 'Open it in the converter']],
  uuid: [['uuid-generator', 'Make more of these']],
  hash: [['hash-generator', 'Hash something to compare it with']],
  list: [
    ['sort-lines', 'Sort the lines'],
    ['remove-duplicate-lines', 'Remove the duplicates'],
    ['word-frequency-counter', 'Count what repeats'],
  ],
  text: [
    ['word-character-counter', 'Count words and characters'],
    ['text-case-converter', 'Change its case'],
    ['text-diff', 'Compare it with another version'],
    ['word-frequency-counter', 'See which words repeat'],
  ],
  any: [['hash-generator', 'Get its SHA-256 fingerprint']],
};

// ---------------------------------------------------------------------------
// File signatures. One table, used both to detect and to render the reference
// list on the identifier page, so the page can never claim a signature the
// code does not check.
// ---------------------------------------------------------------------------

/**
 * [id, plain name, offset, hex pattern ('??' = any byte), usual extensions,
 *  how a person would say it, NEXT key, group]
 */
const RAW_SIGNATURES = [
  ['pdf', 'PDF document', 0, '25 50 44 46 2D', ['pdf'], 'It opens with the characters %PDF-, which every PDF does.', 'pdf', 'Documents'],
  ['png', 'PNG image', 0, '89 50 4E 47 0D 0A 1A 0A', ['png'], 'Byte one is 0x89, then PNG, then a line ending chosen to break loudly if a text transfer mangles the file.', 'raster', 'Images'],
  ['jpeg', 'JPEG image', 0, 'FF D8 FF', ['jpg', 'jpeg', 'jfif'], 'FF D8 is the JPEG “start of image” marker.', 'raster', 'Images'],
  ['gif', 'GIF image', 0, '47 49 46 38 ?? 61', ['gif'], 'It spells GIF8, then a 7 or a 9 for the version, then a.', 'any', 'Images'],
  ['webp', 'WebP image', 0, '52 49 46 46 ?? ?? ?? ?? 57 45 42 50', ['webp'], 'A RIFF container (the first four bytes) that says WEBP eight bytes in.', 'webp', 'Images'],
  ['bmp', 'BMP image', 0, '42 4D', ['bmp', 'dib'], 'It starts with BM, for bitmap.', 'any', 'Images'],
  ['tiff-le', 'TIFF image', 0, '49 49 2A 00', ['tif', 'tiff', 'dng', 'cr2', 'nef', 'arw'], 'II means Intel byte order, and 42 is the TIFF magic number. An early version of the spec says it was chosen for its “deep philosophical significance”.', 'any', 'Images'],
  ['tiff-be', 'TIFF image', 0, '4D 4D 00 2A', ['tif', 'tiff', 'nef', 'dng'], 'MM means Motorola byte order, then 42, the TIFF magic number.', 'any', 'Images'],
  ['ico', 'Windows icon', 0, '00 00 01 00', ['ico'], 'Two zero bytes, then a 1, which means icon.', 'any', 'Images'],
  ['psd', 'Photoshop document', 0, '38 42 50 53', ['psd', 'psb'], 'It spells 8BPS.', 'any', 'Images'],
  ['zip', 'ZIP archive', 0, '50 4B 03 04', ['zip'], 'PK are the initials of Phil Katz, who wrote the ZIP format.', 'any', 'Archives'],
  ['zip-empty', 'empty ZIP archive', 0, '50 4B 05 06', ['zip'], 'PK, then the end-of-archive marker right away: a ZIP with nothing in it.', 'any', 'Archives'],
  ['gzip', 'gzip archive', 0, '1F 8B', ['gz', 'tgz', 'gzip'], '1F 8B is the gzip marker.', 'any', 'Archives'],
  ['7z', '7-Zip archive', 0, '37 7A BC AF 27 1C', ['7z'], 'It spells 7z, then four bytes nobody would type by accident.', 'any', 'Archives'],
  ['rar', 'RAR archive', 0, '52 61 72 21 1A 07', ['rar'], 'It spells Rar! and then a control character.', 'any', 'Archives'],
  ['bzip2', 'bzip2 archive', 0, '42 5A 68', ['bz2'], 'It spells BZh.', 'any', 'Archives'],
  ['xz', 'xz archive', 0, 'FD 37 7A 58 5A 00', ['xz'], 'FD, then 7zXZ.', 'any', 'Archives'],
  ['zstd', 'Zstandard archive', 0, '28 B5 2F FD', ['zst'], '28 B5 2F FD is the Zstandard frame marker.', 'any', 'Archives'],
  ['tar', 'tar archive', 257, '75 73 74 61 72', ['tar'], 'The word ustar sits 257 bytes in, after the first file’s name and permissions.', 'any', 'Archives'],
  ['ole', 'old-format Office file', 0, 'D0 CF 11 E0 A1 B1 1A E1', ['doc', 'xls', 'ppt', 'msi', 'msg'], 'Read the hex aloud: D0CF11E0 spells DOCFILE0.', 'any', 'Documents'],
  ['rtf', 'Rich Text document', 0, '7B 5C 72 74 66', ['rtf'], 'It opens with {\\rtf.', 'any', 'Documents'],
  ['ps', 'PostScript document', 0, '25 21 50 53', ['ps', 'eps', 'ai'], 'It opens with %!PS.', 'any', 'Documents'],
  ['sqlite', 'SQLite database', 0, '53 51 4C 69 74 65 20 66 6F 72 6D 61 74 20 33 00', ['sqlite', 'sqlite3', 'db'], 'It says so in plain English: SQLite format 3.', 'any', 'Data'],
  ['parquet', 'Apache Parquet table', 0, '50 41 52 31', ['parquet'], 'It spells PAR1, at the start and again at the very end.', 'any', 'Data'],
  ['mp3', 'MP3 audio', 0, '49 44 33', ['mp3'], 'It starts with ID3, the tag that holds the song’s title and artist.', 'any', 'Audio and video'],
  ['mp3-raw', 'MP3 audio', 0, 'FF FB', ['mp3'], 'FF FB is an MPEG audio frame starting, with no title tag in front of it.', 'any', 'Audio and video'],
  ['wav', 'WAV audio', 0, '52 49 46 46 ?? ?? ?? ?? 57 41 56 45', ['wav'], 'A RIFF container that says WAVE eight bytes in.', 'any', 'Audio and video'],
  ['avi', 'AVI video', 0, '52 49 46 46 ?? ?? ?? ?? 41 56 49 20', ['avi'], 'A RIFF container that says AVI eight bytes in.', 'any', 'Audio and video'],
  ['flac', 'FLAC audio', 0, '66 4C 61 43', ['flac'], 'It spells fLaC.', 'any', 'Audio and video'],
  ['ogg', 'Ogg audio or video', 0, '4F 67 67 53', ['ogg', 'oga', 'ogv', 'opus'], 'It spells OggS.', 'any', 'Audio and video'],
  ['mkv', 'Matroska or WebM video', 0, '1A 45 DF A3', ['mkv', 'webm', 'mka'], '1A 45 DF A3 is the EBML header that Matroska and WebM share.', 'any', 'Audio and video'],
  ['exe', 'Windows program', 0, '4D 5A', ['exe', 'dll', 'sys', 'scr'], 'MZ are the initials of Mark Zbikowski, who designed the format at Microsoft.', 'any', 'Programs'],
  ['elf', 'Linux program', 0, '7F 45 4C 46', ['', 'so', 'o', 'elf', 'bin'], 'Byte 7F, then ELF.', 'any', 'Programs'],
  ['macho', 'macOS program', 0, 'CF FA ED FE', ['', 'dylib', 'o'], 'FEEDFACF, stored backwards.', 'any', 'Programs'],
  ['class', 'Java class or macOS universal program', 0, 'CA FE BA BE', ['class', ''], 'CAFEBABE. Java and the Mac’s universal programs ended up with the same four bytes.', 'any', 'Programs'],
  ['wasm', 'WebAssembly module', 0, '00 61 73 6D', ['wasm'], 'A zero byte, then asm.', 'any', 'Programs'],
  ['woff2', 'WOFF2 web font', 0, '77 4F 46 32', ['woff2'], 'It spells wOF2.', 'any', 'Fonts'],
  ['woff', 'WOFF web font', 0, '77 4F 46 46', ['woff'], 'It spells wOFF.', 'any', 'Fonts'],
  ['otf', 'OpenType font', 0, '4F 54 54 4F', ['otf'], 'It spells OTTO.', 'any', 'Fonts'],
  ['ttf', 'TrueType font', 0, '00 01 00 00 00', ['ttf'], 'It starts with version 1.0, written as a four-byte number.', 'any', 'Fonts'],
];

export const SIGNATURES = RAW_SIGNATURES.map(([id, label, offset, hex, ext, evidence, next, group]) => ({
  id, label, offset, hex, pattern: hexToBytes(hex), ext, evidence, next, group,
}));

// ---------------------------------------------------------------------------
// Containers: a ZIP that is really a Word file, an ftyp box that is really a
// HEIC photo.
// ---------------------------------------------------------------------------

/** File names stored in a ZIP, from its local headers and (if we have the end of the file) its central directory. */
export function zipEntryNames(head, tail) {
  const names = new Set();
  let o = 0;
  while (o + 30 <= head.length && u32le(head, o) === 0x04034b50 && names.size < 200) {
    const nameLen = u16le(head, o + 26);
    const extraLen = u16le(head, o + 28);
    const size = u32le(head, o + 18);
    names.add(ascii(head, o + 30, nameLen));
    // Bit 3 set means the size comes after the data, so the next header cannot be found from here.
    if (u16le(head, o + 6) & 8) break;
    o += 30 + nameLen + extraLen + size;
  }
  for (const buf of [tail, head]) {
    if (!buf) continue;
    for (let i = 0; i + 46 <= buf.length && names.size < 500; i += 1) {
      if (buf[i] !== 0x50 || u32le(buf, i) !== 0x02014b50) continue;
      const nameLen = u16le(buf, i + 28);
      if (nameLen && nameLen < 512) names.add(ascii(buf, i + 46, nameLen));
      i += 45 + nameLen;
    }
  }
  return [...names].filter(Boolean);
}

function identifyZip(head, tail) {
  const names = zipEntryNames(head, tail);
  const has = (prefix) => names.some((n) => n.startsWith(prefix));
  const pk = 'PK at the start makes it a ZIP. Inside, ';
  const sheets = names.filter((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).length;
  if (has('xl/')) {
    return { id: 'xlsx', label: 'Excel workbook', ext: ['xlsx', 'xlsm', 'xltx'], next: 'xlsx', evidence: `${pk}there is a folder named xl/, so it is an Excel workbook. Every modern Office file is a ZIP in disguise.`, facts: sheets ? [['Sheets', String(sheets)]] : [] };
  }
  if (has('word/')) return { id: 'docx', label: 'Word document', ext: ['docx', 'docm', 'dotx'], next: 'any', evidence: `${pk}there is a folder named word/, so it is a Word document. Rename a copy to .zip and you can open it and look around.` };
  if (has('ppt/')) {
    const slides = names.filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length;
    return { id: 'pptx', label: 'PowerPoint presentation', ext: ['pptx', 'pptm', 'potx'], next: 'any', evidence: `${pk}there is a folder named ppt/, so it is a PowerPoint presentation.`, facts: slides ? [['Slides', String(slides)]] : [] };
  }
  const mimetype = names[0] === 'mimetype' ? ascii(head, 38, 60) : '';
  if (mimetype.startsWith('application/epub+zip')) return { id: 'epub', label: 'EPUB book', ext: ['epub'], next: 'any', evidence: `${pk}the first file says application/epub+zip, so it is an e-book.` };
  if (mimetype.startsWith('application/vnd.oasis.opendocument')) {
    const kind = mimetype.includes('spreadsheet') ? ['ods', 'OpenDocument spreadsheet'] : mimetype.includes('presentation') ? ['odp', 'OpenDocument presentation'] : ['odt', 'OpenDocument text'];
    return { id: kind[0], label: kind[1], ext: [kind[0]], next: 'any', evidence: `${pk}the first file names the OpenDocument format, which LibreOffice uses.` };
  }
  if (names.includes('AndroidManifest.xml')) return { id: 'apk', label: 'Android app', ext: ['apk'], next: 'any', evidence: `${pk}there is an AndroidManifest.xml, so it is an Android app.` };
  if (has('META-INF/MANIFEST.MF')) return { id: 'jar', label: 'Java archive', ext: ['jar', 'war'], next: 'any', evidence: `${pk}there is a Java manifest.` };
  const files = names.filter((n) => !n.endsWith('/')).length;
  return { id: 'zip', label: 'ZIP archive', ext: ['zip'], next: 'any', evidence: 'PK are the initials of Phil Katz, who wrote the ZIP format.', facts: files ? [['Files inside', tail || head.length < HEAD_BYTES ? String(files) : `at least ${files}`]] : [] };
}

const FTYP_BRANDS = [
  [/^(heic|heix|hevc|hevx|heim|heis)$/, 'heic', 'HEIC photo', ['heic', 'heif'], 'heic', 'iPhones save photos this way.'],
  [/^(avif|avis)$/, 'avif', 'AVIF image', ['avif'], 'any', 'AVIF is the AV1 video codec used for still pictures.'],
  [/^(mif1|msf1)$/, 'heif', 'HEIF photo', ['heic', 'heif'], 'heic', 'HEIF is the family that iPhone HEIC photos belong to.'],
  [/^qt/, 'mov', 'QuickTime video', ['mov', 'qt'], 'any', 'This is what an iPhone or a Mac records.'],
  [/^M4A/, 'm4a', 'M4A audio', ['m4a'], 'any', 'Audio in an MP4 wrapper.'],
  [/./, 'mp4', 'MP4 video', ['mp4', 'm4v'], 'any', 'The MP4 family marks itself this way.'],
];

function identifyFtyp(head) {
  if (ascii(head, 4, 4) !== 'ftyp') return null;
  const brand = ascii(head, 8, 4);
  if (!/^[\w -]{4}$/.test(brand)) return null;
  const row = FTYP_BRANDS.find(([re]) => re.test(brand));
  const [, id, label, ext, next, tail] = row;
  return {
    id, label, ext, next, evidence: `Four bytes in, it says ftyp, and then names its type: “${brand.trim()}”. ${tail}`,
    marks: [{ start: 4, end: 12 }],
  };
}

// ---------------------------------------------------------------------------
// Facts we can read straight out of a header
// ---------------------------------------------------------------------------

function jpegSize(b) {
  let o = 2;
  while (o + 9 < b.length) {
    if (b[o] !== 0xff) { o += 1; continue; }
    const marker = b[o + 1];
    if (marker === 0xff) { o += 1; continue; }
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) return [u16be(b, o + 7), u16be(b, o + 5)];
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { o += 2; continue; }
    o += 2 + u16be(b, o + 2);
  }
  return null;
}

function webpSize(b) {
  const kind = ascii(b, 12, 4);
  if (kind === 'VP8X' && b.length > 30) return [u24le(b, 24) + 1, u24le(b, 27) + 1];
  if (kind === 'VP8 ' && b.length > 30) return [u16le(b, 26) & 0x3fff, u16le(b, 28) & 0x3fff];
  if (kind === 'VP8L' && b.length > 25) {
    const bits = u32le(b, 21);
    return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
  }
  return null;
}

function headerFacts(id, b) {
  const dims = (wh) => (wh && wh[0] && wh[1] ? [['Dimensions', `${wh[0].toLocaleString('en-US')} × ${wh[1].toLocaleString('en-US')} pixels`]] : []);
  if (id === 'pdf') {
    const m = /^%PDF-(\d\.\d)/.exec(ascii(b, 0, 10));
    return m ? [['Version', m[1]]] : [];
  }
  if (id === 'png' && b.length > 25) {
    const alpha = { 4: 'Yes', 6: 'Yes' }[b[25]] || 'No alpha channel';
    return [...dims([u32be(b, 16), u32be(b, 20)]), ['Transparency', alpha]];
  }
  if (id === 'gif' && b.length > 9) return dims([u16le(b, 6), u16le(b, 8)]);
  if (id === 'jpeg') return dims(jpegSize(b));
  if (id === 'webp') return dims(webpSize(b));
  if (id === 'bmp' && b.length > 26) return dims([u32le(b, 18), Math.abs(u32le(b, 22) | 0)]);
  if (id === 'gzip' && b.length > 10 && (b[3] & 8)) {
    const end = b.indexOf(0, 10);
    if (end > 10 && !(b[3] & 4)) return [['Original name', ascii(b, 10, Math.min(end - 10, 120))]];
  }
  if (id === 'exe' && b.length > 0x40) {
    const pe = u32le(b, 0x3c);
    if (pe + 6 < b.length && ascii(b, pe, 2) === 'PE') {
      const machine = { 0x8664: '64-bit (x64)', 0x14c: '32-bit (x86)', 0xaa64: '64-bit (ARM)' }[u16le(b, pe + 4)];
      return machine ? [['Built for', machine]] : [];
    }
  }
  if (id === 'elf' && b.length > 20) {
    const arch = { 0x3e: 'x64', 0x03: 'x86', 0xb7: 'ARM64', 0x28: 'ARM', 0xf3: 'RISC-V' }[b[5] === 1 ? u16le(b, 18) : u16be(b, 18)];
    return [['Built for', `${b[4] === 2 ? '64-bit' : '32-bit'}${arch ? ` ${arch}` : ''}`]];
  }
  return [];
}

// ---------------------------------------------------------------------------
// Text: decode it, then work out what kind of text it is
// ---------------------------------------------------------------------------

function decodeText(bytes, isWhole) {
  if (matchesAt(bytes, 0, [0xef, 0xbb, 0xbf])) return { text: new TextDecoder('utf-8').decode(bytes.subarray(3)), encoding: 'UTF-8 with a byte-order mark', bom: 3 };
  if (matchesAt(bytes, 0, [0xff, 0xfe])) return { text: new TextDecoder('utf-16le').decode(bytes.subarray(2)), encoding: 'UTF-16 (little-endian)', bom: 2 };
  if (matchesAt(bytes, 0, [0xfe, 0xff])) return { text: new TextDecoder('utf-16be').decode(bytes.subarray(2)), encoding: 'UTF-16 (big-endian)', bom: 2 };
  let control = 0;
  const n = Math.min(bytes.length, 8192);
  for (let i = 0; i < n; i += 1) {
    const c = bytes[i];
    if (c === 0) return null;
    if (c < 32 && c !== 9 && c !== 10 && c !== 13 && c !== 12 && c !== 27) control += 1;
  }
  if (control > n * 0.02) return null;
  // The cut at the end of a partial read can land inside a multi-byte
  // character; drop up to three trailing bytes before calling it invalid.
  for (let drop = 0; drop <= (isWhole ? 0 : 3); drop += 1) {
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, bytes.length - drop));
      const plain = bytes.every((c) => c < 128);
      return { text, encoding: plain ? 'ASCII' : 'UTF-8', bom: 0 };
    } catch { /* try a shorter slice */ }
  }
  return { text: new TextDecoder('windows-1252').decode(bytes), encoding: 'Windows-1252 (an older Western encoding)', bom: 0 };
}

const HASH_BY_LENGTH = {
  32: ['MD5', 'Fine for spotting a corrupted download, not for security.'],
  40: ['SHA-1', 'Git commit ids look exactly like this too.'],
  56: ['SHA-224', ''],
  64: ['SHA-256', 'The one most download pages publish.'],
  96: ['SHA-384', ''],
  128: ['SHA-512', ''],
};

const UUID_RE = /^\{?([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f])([0-9a-f]{3})-([0-9a-f]{4})-([0-9a-f]{12})\}?$/i;

function utcLabel(ms) {
  return `${new Date(ms).toISOString().replace('T', ' ').replace(/\.\d+Z$/, '')} UTC`;
}

function uuidFacts(m) {
  const version = parseInt(m[3], 16);
  const facts = [['Version', String(version)]];
  if (version === 7) {
    const ms = parseInt(m[1] + m[2], 16);
    facts.push(['Made on', utcLabel(ms)]);
  } else if (version === 1) {
    const ts = (BigInt(`0x${m[4]}`) << 48n) | (BigInt(`0x${m[2]}`) << 32n) | BigInt(`0x${m[1]}`);
    const ms = Number(ts / 10000n) - 12219292800000;
    if (ms > 0 && ms < 8.64e15) facts.push(['Made on', utcLabel(ms)]);
  }
  return { version, facts };
}

const UUID_NOTE = {
  1: 'Version 1 is built from a clock and a network address, so it can say when it was made.',
  4: 'Version 4 is random. Nothing can be read back out of it.',
  5: 'Version 5 is a hash of a name, so the same name always gives the same id.',
  7: 'Version 7 starts with a timestamp, which is why databases like sorting by it.',
};

const RELATIVE_UNITS = [[31557600000, 'year'], [2629800000, 'month'], [86400000, 'day'], [3600000, 'hour'], [60000, 'minute']];

function relative(ms, now) {
  const diff = ms - now;
  const abs = Math.abs(diff);
  for (const [size, name] of RELATIVE_UNITS) {
    if (abs >= size) {
      const n = Math.round(abs / size);
      return diff < 0 ? `${plural(n, name)} ago` : `in ${plural(n, name)}`;
    }
  }
  return 'about now';
}

function bytesFromBase64(str) {
  const clean = str.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  if (clean.length % 4 === 1) return null;
  try {
    const bin = atob(clean + '='.repeat((4 - (clean.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

/**
 * A single short token someone pasted: an id, a hash, a token, a timestamp.
 * @returns {object|null}
 */
function identifySnippet(raw, now, depth) {
  const s = raw.trim();
  if (!s || /\s/.test(s) || s.length > 200000) return null;
  const at = raw.indexOf(s);
  const mark = (start, end) => ({ start: at + start, end: at + end });

  const uuid = UUID_RE.exec(s);
  if (uuid) {
    const { version, facts } = uuidFacts(uuid);
    const start = s.startsWith('{') ? 15 : 14;
    return {
      id: 'uuid', label: `UUID, version ${version}`, next: 'uuid', confidence: 'certain', facts,
      evidence: `Five groups of 8, 4, 4, 4 and 12 hex digits. The first digit of the third group is the version. ${UUID_NOTE[version] || ''}`.trim(),
      marks: [mark(start, start + 1)],
    };
  }

  const jwtParts = s.split('.');
  if (jwtParts.length === 3 && /^[\w-]+$/.test(jwtParts[0]) && /^[\w-]+$/.test(jwtParts[1]) && s.startsWith('ey')) {
    const decoded = decodeJwt(s, now);
    if (decoded && decoded.ok !== false && decoded.header) {
      const facts = [];
      if (decoded.header.alg) facts.push(['Signed with', String(decoded.header.alg)]);
      const exp = decoded.payload && Number(decoded.payload.exp);
      if (exp) facts.push([exp * 1000 < now ? 'Expired' : 'Expires', `${utcLabel(exp * 1000)} (${relative(exp * 1000, now)})`]);
      const a = jwtParts[0].length;
      const b = a + 1 + jwtParts[1].length;
      return {
        id: 'jwt', label: 'JSON Web Token', next: 'jwt', confidence: 'certain', facts,
        evidence: 'Three chunks joined by two dots, and it starts with eyJ, which is what {" looks like in Base64. The middle chunk is readable by anyone, so treat it like a postcard, not a sealed letter.',
        marks: [mark(0, 3), mark(a, a + 1), mark(b, b + 1)],
      };
    }
  }

  const dataUri = /^data:([\w.+-]+\/[\w.+-]+)?((?:;[\w-]+=[\w-]+)*)(;base64)?,/.exec(s);
  if (dataUri) {
    return {
      id: 'data-uri', label: 'data: URI', next: 'base64', confidence: 'certain',
      facts: dataUri[1] ? [['Holds', dataUri[1]]] : [],
      evidence: 'It starts with data:, so the whole file is packed into the link itself instead of living at an address.',
      marks: [mark(0, dataUri[0].length)],
    };
  }

  if (/^-?\d{9,19}$/.test(s)) {
    const n = Number(s);
    const digits = s.replace('-', '').length;
    const [unit, div] = digits <= 11 ? ['seconds', 0.001] : digits <= 14 ? ['milliseconds', 1] : digits <= 17 ? ['microseconds', 1000] : ['nanoseconds', 1000000];
    const ms = n / div;
    if (ms > 0 && ms < 7258118400000) {
      return {
        id: 'timestamp', label: 'Unix timestamp', next: 'timestamp', confidence: 'likely',
        facts: [['Counts', unit], ['Means', utcLabel(ms)], ['Which is', relative(ms, now)]],
        evidence: `${digits} digits is the right length for ${unit} counted since midnight UTC on January 1, 1970.`,
        marks: [mark(0, s.length)],
      };
    }
  }

  const bcrypt = /^\$2[aby]\$(\d\d)\$[./A-Za-z0-9]{53}$/.exec(s);
  if (bcrypt) {
    return {
      id: 'bcrypt', label: 'bcrypt password hash', next: 'any', confidence: 'certain',
      facts: [['Work factor', `${Number(bcrypt[1])} (${plural(2 ** Number(bcrypt[1]), 'round')})`]],
      evidence: 'The $2 at the front names bcrypt, and the next number says how slow it is on purpose. It cannot be turned back into the password.',
      marks: [mark(0, 7)],
    };
  }

  if (/^[0-9a-f]+$/i.test(s) && HASH_BY_LENGTH[s.length]) {
    const [name, note] = HASH_BY_LENGTH[s.length];
    return {
      id: 'hash', label: `${name} hash, by its length`, next: 'hash', confidence: 'likely',
      facts: [['Length', `${s.length} hex digits, ${s.length * 4} bits`]],
      evidence: `Only hex digits, and exactly ${s.length} of them, which is how long ${name} is. ${note} A hash only goes one way: it cannot be decoded, only matched.`.replace('  ', ' '),
      marks: [mark(0, s.length)],
    };
  }

  if (/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(s)) {
    const encoded = /%[0-9a-f]{2}/i.test(s);
    let host = '';
    try { host = new URL(s).host; } catch { /* leave it out */ }
    const colon = s.indexOf('://');
    return {
      id: encoded ? 'url-encoded' : 'url', label: encoded ? 'web address with encoded parts' : 'web address',
      next: encoded ? 'urlEncoded' : 'url', confidence: 'certain', facts: host ? [['Goes to', host]] : [],
      evidence: encoded ? 'It has :// near the front, and the %-and-two-digits bits are characters a link is not allowed to contain.' : 'It has :// near the front, with a name in front of it.',
      marks: [mark(0, colon + 3)],
    };
  }

  if (/%[0-9a-f]{2}/i.test(s) && /^[\w%.~!*'();:@&=+$,/?#[\]-]+$/.test(s)) {
    const i = s.search(/%[0-9a-f]{2}/i);
    return {
      id: 'url-encoded', label: 'percent-encoded text', next: 'urlEncoded', confidence: 'certain', facts: [],
      evidence: 'A percent sign followed by two hex digits is how a link carries characters it is not allowed to contain. %20 is a space.',
      marks: [mark(i, i + 3)],
    };
  }

  // Base64 last: ordinary words are also valid Base64, so it has to earn it.
  const b64 = s.replace(/=+$/, '');
  const looksEncoded = b64.length >= 12 && /^[A-Za-z0-9+/_-]+$/.test(b64)
    && /[a-z]/.test(b64) && /[A-Z]/.test(b64) && (/\d/.test(b64) || /[+/_-]/.test(b64) || s.endsWith('='));
  if (looksEncoded && depth === 0) {
    const inner = bytesFromBase64(s);
    if (inner && inner.length) {
      const what = identify({ head: inner, size: inner.length, now }, depth + 1);
      if (what.id !== 'unknown' && what.id !== 'empty') {
        const peek = what.preview ? what.preview.slice(0, 80) : '';
        return {
          id: 'base64', label: 'Base64 text', next: 'base64', confidence: 'likely',
          facts: [['Unpacks to', `${what.label}, ${formatBytes(inner.length)}`], ...(peek ? [['Begins', peek]] : [])],
          evidence: 'Letters, digits and nothing else, in a mix nobody types. That is Base64: any data, rewritten with 64 safe characters so it survives being pasted.',
          marks: s.endsWith('=') ? [mark(b64.length, s.length)] : [mark(0, Math.min(4, s.length))],
          inner: { id: what.id, label: what.label, next: what.nextKey },
        };
      }
    }
  }
  return null;
}

/** Split one delimited line, honouring double quotes. Enough to count columns. */
function splitDelimited(line, d) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i += 1; } else if (c === '"') quoted = false; else cur += c;
    } else if (c === '"' && cur === '') quoted = true;
    else if (c === d) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out;
}

/** Lines that belong to one quoted cell put back together. */
function records(lines) {
  const out = [];
  let open = false;
  for (const line of lines) {
    if (open) out[out.length - 1] += `\n${line}`; else out.push(line);
    if ((line.split('"').length - 1) % 2) open = !open;
  }
  return open ? lines : out; // a quote with no partner is only a quote
}

// The comma is tried last. In 01.01.2026;1,50;2,75 it is a decimal mark.
const DELIMITERS = [[';', 'semicolons'], ['\t', 'tabs'], ['|', 'pipes'], [',', 'commas']];

function detectDelimited(lines) {
  const sample = lines.filter((l) => l.trim()).slice(0, 40);
  if (sample.length < 2) return null;
  let best = null;
  for (const [d, name] of DELIMITERS) {
    const counts = sample.map((l) => splitDelimited(l, d).length);
    const cols = counts[0];
    if (cols < 2) continue;
    const agree = counts.filter((c) => c === cols).length / counts.length;
    if (agree < 0.8) continue;
    // Prose has commas too. Two columns of long sentences is not a table.
    const cells = sample.flatMap((l) => splitDelimited(l, d));
    const wordy = cells.filter((c) => c.trim().split(/\s+/).length > 7).length / cells.length;
    if (cols < 4 && wordy > 0.3) continue;
    if (!best || (cols > best.cols && agree > best.agree)) best = { d, name, cols, agree, header: splitDelimited(sample[0], d) };
  }
  return best;
}

function jsonErrorPosition(err, text) {
  const line = /line (\d+) column (\d+)/.exec(err.message);
  if (line) return `line ${line[1]}, column ${line[2]}`;
  const pos = /position (\d+)/.exec(err.message);
  if (pos) {
    const before = text.slice(0, Number(pos[1]));
    const row = before.split('\n').length;
    return `line ${row}, column ${before.length - before.lastIndexOf('\n')}`;
  }
  return null;
}

function identifyText(text, isWhole, now) {
  const trimmed = text.trim();
  const lead = text.length - text.trimStart().length;
  const lines = text.split(/\r\n|\n|\r/);
  const filled = lines.filter((l) => l.trim()).length;
  const lineFact = isWhole ? [['Lines', filled.toLocaleString('en-US')]] : [];
  const mark = (start, end) => ({ start: lead + start, end: lead + end });

  // JSON, or JSON with a mistake in it
  if (/^[[{]/.test(trimmed)) {
    if (isWhole) {
      try {
        const v = JSON.parse(trimmed);
        const facts = Array.isArray(v)
          ? [['Holds', plural(v.length, v.length && typeof v[0] === 'object' && v[0] !== null ? 'record' : 'item')]]
          : [['Holds', plural(Object.keys(v).length, 'top-level key')]];
        const first = Array.isArray(v) ? v.find((r) => r && typeof r === 'object' && !Array.isArray(r)) : v;
        if (first) facts.push(['Keys', Object.keys(first).slice(0, 5).join(', ') + (Object.keys(first).length > 5 ? ', …' : '')]);
        return { id: 'json', label: 'JSON', next: 'json', confidence: 'certain', facts, ext: ['json', 'geojson', 'webmanifest', 'map', 'ipynb'], evidence: `It opens with ${trimmed[0]}, closes with ${trimmed.slice(-1)}, and every bracket and quote in between adds up. The whole thing was parsed to be sure.`, marks: [mark(0, 1), mark(trimmed.length - 1, trimmed.length)] };
      } catch (err) {
        const jsonl = trimmed.split(/\r?\n/).filter(Boolean);
        if (jsonl.length > 1 && jsonl.slice(0, 20).every((l) => { try { JSON.parse(l); return true; } catch { return false; } })) {
          return { id: 'jsonl', label: 'JSON Lines', next: 'list', confidence: 'certain', facts: [['Records', jsonl.length.toLocaleString('en-US')]], ext: ['jsonl', 'ndjson', 'json', 'log'], evidence: 'Every line is a complete piece of JSON on its own. Logs and data exports are often written like this so a program can read one record at a time.', marks: [mark(0, 1)] };
        }
        if (/^[[{]\s*(["{[\]}]|-?\d|true|false|null)/.test(trimmed)) {
          const where = jsonErrorPosition(err, trimmed);
          return { id: 'json-broken', label: 'JSON with a mistake in it', next: 'jsonBroken', confidence: 'likely', facts: where ? [['First problem', where]] : [], ext: ['json'], evidence: 'It opens like JSON, but it does not parse. The usual suspects are a trailing comma, single quotes, or a bracket that never closes.', marks: [mark(0, 1)] };
        }
      }
    } else if (/^[[{]\s*["{[\]}]/.test(trimmed)) {
      return { id: 'json', label: 'JSON', next: 'json', confidence: 'likely', facts: [], ext: ['json'], evidence: `It opens with ${trimmed[0]} and quoted keys. The file is large, so only the first part was read.`, marks: [mark(0, 1)] };
    }
  }

  // Markup
  if (/^<\?xml\b/i.test(trimmed)) {
    const svg = /<svg[\s>]/i.test(trimmed.slice(0, 2000));
    return svg
      ? { id: 'svg', label: 'SVG image', next: 'xml', confidence: 'certain', facts: lineFact, ext: ['svg'], evidence: 'An XML file whose first real tag is <svg>. It is a picture written as text, so any text editor can change it.', marks: [mark(0, 5)] }
      : { id: 'xml', label: 'XML', next: 'xml', confidence: 'certain', facts: lineFact, ext: ['xml', 'rss', 'atom', 'xsd', 'kml', 'gpx', 'plist'], evidence: 'The first line announces it: <?xml.', marks: [mark(0, 5)] };
  }
  if (/^<svg[\s>]/i.test(trimmed)) return { id: 'svg', label: 'SVG image', next: 'xml', confidence: 'certain', facts: lineFact, ext: ['svg'], evidence: 'It starts with an <svg> tag. It is a picture written as text, so any text editor can change it.', marks: [mark(0, 4)] };
  if (/^(<!--[\s\S]*?-->\s*)?<(!doctype html|html|head|body|table|div|p|ul|section|main|h[1-6])\b/i.test(trimmed)) {
    const tables = (trimmed.match(/<table\b/gi) || []).length;
    return { id: 'html', label: 'HTML', next: 'html', confidence: 'certain', facts: tables ? [['Tables inside', String(tables)]] : lineFact, ext: ['html', 'htm', 'xhtml'], evidence: 'It starts with an HTML tag.', marks: [mark(0, Math.max(1, trimmed.indexOf('>') + 1))] };
  }
  if (/^<([A-Za-z_][\w:.-]*)(\s[^>]*)?>/.test(trimmed) && /<\/[A-Za-z_][\w:.-]*>\s*$/.test(isWhole ? trimmed : `${trimmed}</x>`)) {
    return { id: 'xml', label: 'XML', next: 'xml', confidence: 'likely', facts: lineFact, ext: ['xml'], evidence: 'It opens and closes with matching tags, and they are not HTML’s.', marks: [mark(0, trimmed.indexOf('>') + 1)] };
  }

  // SQL
  const sql = /^(?:--[^\n]*\n\s*)*(select|insert\s+into|update|create\s+(?:table|view|index|database|or\s+replace)|delete\s+from|alter\s+table|drop\s+table|with\s+\w+\s+as\s*\()\b/i.exec(trimmed);
  // "Select a color from the list" is English. A table is never called "the".
  const english = /\b(from|update|into)\s+(the|this|that|these|those|your|my|our|all|here|there|an|a\s+(?!where|join|left|right|inner|full|cross|order|group|limit|union|as\b))\b/i;
  if (sql && !english.test(trimmed) && /\b(from|values|set|table|view|index|as|where|database)\b/i.test(trimmed)) {
    const start = sql[0].length - sql[1].length;
    return { id: 'sql', label: 'SQL', next: 'sql', confidence: 'likely', facts: lineFact, ext: ['sql'], evidence: `It starts with ${sql[1].toUpperCase().replace(/\s+/g, ' ')}, a SQL command.`, marks: [mark(start, start + sql[1].length)] };
  }

  // YAML front matter and key: value files, before CSV because a YAML list can carry commas
  const yamlish = lines.filter((l) => l.trim() && !l.trim().startsWith('#')).slice(0, 40);
  const yamlHits = yamlish.filter((l) => /^\s*(- )?[\w."'-]+:(\s|$)/.test(l) || /^\s*- \S/.test(l)).length;
  if (yamlish.length >= 2 && yamlHits / yamlish.length > 0.8 && yamlish.some((l) => /^\s*(- )?[\w."'-]+:(\s|$)/.test(l))) {
    const colon = trimmed.indexOf(':');
    return { id: 'yaml', label: 'YAML', next: 'yaml', confidence: 'likely', facts: lineFact, ext: ['yaml', 'yml'], evidence: 'Line after line of name, colon, value, with indentation doing the job brackets do in JSON.', marks: [mark(colon, colon + 1)] };
  }

  // Delimited tables
  const rowsOfText = records(lines);
  const table = detectDelimited(rowsOfText);
  if (table) {
    const tsv = table.d === '\t';
    const rows = rowsOfText.filter((l) => l.trim()).length - 1;
    const firstRow = lines.findIndex((l) => l.trim());
    const rowStart = lines.slice(0, firstRow).reduce((n, l) => n + l.length + 1, 0);
    const marks = [];
    for (let i = 0, quoted = false; i < lines[firstRow].length && marks.length < 24; i += 1) {
      if (lines[firstRow][i] === '"') quoted = !quoted;
      else if (!quoted && lines[firstRow][i] === table.d) marks.push({ start: rowStart + i, end: rowStart + i + 1 });
    }
    return {
      id: tsv ? 'tsv' : 'csv', label: tsv ? 'tab-separated table (TSV)' : table.d === ',' ? 'CSV table' : `CSV table, split by ${table.name}`,
      next: 'csv', confidence: 'likely', ext: tsv ? ['tsv', 'tab', 'txt'] : ['csv', 'txt'],
      facts: [...(isWhole ? [['Rows', `${rows.toLocaleString('en-US')} under the header`]] : []), ['Columns', String(table.cols)], ['First row', table.header.map((h) => h.trim()).slice(0, 5).join(', ') + (table.cols > 5 ? ', …' : '')]],
      evidence: `Each line splits into the same number of pieces at its ${table.name}. That is all a CSV is: no fonts, no formulas, just text and ${table.name}.`,
      marks,
      delimiter: table.d,
    };
  }

  const entity = /&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]{1,30});/i.exec(trimmed);
  if (entity) {
    return { id: 'entities', label: 'text with HTML entities', next: 'entities', confidence: 'likely', facts: lineFact, evidence: `${entity[0]} is a character spelled out so a web page will not mistake it for markup.`, marks: [mark(entity.index, entity.index + entity[0].length)] };
  }

  if (/^#!/.test(trimmed)) {
    const first = trimmed.split('\n')[0];
    return { id: 'script', label: 'script', next: 'list', confidence: 'certain', facts: [['Runs with', first.slice(2).trim().slice(0, 60)], ...lineFact], evidence: 'The #! on the first line tells the computer which program should run it.', marks: [mark(0, 2)] };
  }

  const words = (trimmed.match(/\S+/g) || []).length;
  const avgWords = filled ? words / filled : 0;
  const sentences = lines.filter((l) => /[.,;:!?]["’”')]?\s*$/.test(l)).length;
  if (filled >= 3 && avgWords < 6 && sentences / filled < 0.4) {
    return { id: 'list', label: 'list, one item per line', next: 'list', confidence: 'guess', facts: [['Lines', filled.toLocaleString('en-US')]], ext: ['txt', 'log', 'text', 'md', 'csv'], evidence: 'Short lines, one after another, with nothing splitting them into columns.', marks: [] };
  }
  return { id: 'text', label: 'plain text', next: 'text', confidence: 'guess', facts: [['Words', words.toLocaleString('en-US')], ...lineFact], ext: ['txt', 'text', 'md', 'log', 'markdown'], evidence: 'Every byte is a readable character, and nothing in it follows the rules of a stricter format.', marks: [] };
}

// ---------------------------------------------------------------------------
// The one entry point
// ---------------------------------------------------------------------------

function extensionOf(name) {
  const m = /\.([a-z0-9]{1,12})$/i.exec(name || '');
  return m ? m[1].toLowerCase() : null;
}

/** "a PNG image", "an MP4 video", but just "plain text" and "JSON". */
function withArticle(label) {
  if (/(text|audio|audio or video|JSON|JSON Lines|mistake in it|XML|HTML|YAML|SQL|entities)$/.test(label)) return label;
  return `${/^([aeiou]|MP\d|SVG)/i.test(label) ? 'an' : 'a'} ${label}`;
}

function nextSteps(key) {
  return (NEXT[key] || NEXT.any).map(([slug, why]) => ({ slug, why }));
}

/**
 * @param {{head: Uint8Array, tail?: Uint8Array, name?: string, size?: number, now?: number}} input
 *   `head` is the start of the file (all of it when it is small), `tail` the
 *   last stretch when the file is bigger than `head`, `size` the real length.
 * @returns {{id:string, label:string, confidence:'certain'|'likely'|'guess'|'none',
 *   evidence:string, facts:Array<[string,string]>, marks:Array<{start:number,end:number}>,
 *   warning:string|null, tools:Array<{slug:string, why:string}>, preview?:string}}
 *   `marks` are byte ranges in `head` that gave it away.
 */
export function identify(input, depth = 0) {
  const { head, tail, name = '', now = Date.now() } = input;
  const size = input.size === undefined ? head.length : input.size;
  const isWhole = head.length >= size;
  const base = { facts: [], marks: [], warning: null, confidence: 'certain' };

  if (!head.length) {
    return { ...base, id: 'empty', label: 'empty file', evidence: 'There are no bytes in it at all. If you expected something here, the download or the save probably did not finish.', tools: [], nextKey: 'any' };
  }

  let found = identifyFtyp(head);
  if (!found) {
    const sig = SIGNATURES.find((s) => matchesAt(head, s.offset, s.pattern) && plausible(s.id, head));
    if (sig) {
      found = sig.id === 'zip'
        ? identifyZip(head, tail)
        : { id: sig.id, label: sig.label, ext: sig.ext, next: sig.next, evidence: sig.evidence };
      found.facts = found.facts || headerFacts(sig.id, head);
      found.marks = [{ start: sig.offset, end: sig.offset + sig.pattern.length }];
      if (sig.id === 'webp' || sig.id === 'wav' || sig.id === 'avi') found.marks = [{ start: 0, end: 4 }, { start: 8, end: 12 }];
    }
  }

  let decoded = null;
  if (!found) {
    decoded = decodeText(head, isWhole);
    if (decoded) {
      const body = decoded.text;
      found = (isWhole && identifySnippet(body, now, depth)) || identifyText(body, isWhole, now);
      // Marks are counted in characters; turn them into byte positions.
      const utf16 = decoded.encoding.startsWith('UTF-16');
      const enc = new TextEncoder();
      const toByte = (i) => decoded.bom + (utf16 ? i * 2 : enc.encode(body.slice(0, i)).length);
      if (decoded.encoding.startsWith('Windows')) found.marks = found.marks.map((m) => ({ start: m.start, end: m.end }));
      else found.marks = found.marks.filter((m) => m.start < 4096).map((m) => ({ start: toByte(m.start), end: toByte(m.end) }));
      if (decoded.encoding !== 'ASCII') found.facts = [...found.facts, ['Encoding', decoded.encoding]];
      found.preview = body.trim().slice(0, 200);
    }
  }

  if (!found) {
    return {
      ...base, id: 'unknown', confidence: 'none', label: 'something I don’t recognize', nextKey: 'any',
      evidence: 'It is binary data, and its first bytes match nothing on the list. It could be encrypted, compressed, or a format I haven’t met yet.',
      tools: nextSteps('any'),
    };
  }

  let warning = null;
  const ext = extensionOf(name);
  if (ext && found.ext && !found.ext.includes(ext) && depth === 0) {
    const real = found.ext.find(Boolean);
    const known = SIGNATURES.some((s) => s.ext.includes(ext)) || /^(csv|tsv|json|xml|yaml|yml|html?|xlsx|docx|pptx|txt|heic|avif|mp4|svg|sql)$/.test(ext);
    if (known) {
      const programs = ['exe', 'elf', 'macho', 'class'];
      warning = programs.includes(found.id)
        ? `Careful: this is named .${ext}, but it is ${withArticle(found.label)}. Do not open it unless you know exactly where it came from.`
        : `It is named .${ext}, but inside it is ${withArticle(found.label)}.${real ? ` Renaming it to .${real} will probably make other programs open it properly.` : ''}`;
    }
  }

  const nextKey = found.next || 'any';
  const tools = nextSteps(nextKey);
  return {
    ...base,
    id: found.id,
    label: found.label,
    confidence: found.confidence || 'certain',
    evidence: found.evidence,
    facts: [...(found.facts || [])],
    marks: found.marks || [],
    warning,
    tools,
    nextKey,
    ...(found.preview ? { preview: found.preview } : {}),
    ...(found.inner ? { inner: found.inner } : {}),
    ...(found.delimiter ? { delimiter: found.delimiter } : {}),
  };
}

/** Two-byte signatures match by accident too easily, so ask for one more thing. */
function plausible(id, b) {
  if (id === 'bmp') return b.length > 26 && b[6] === 0 && b[7] === 0 && b[8] === 0 && b[9] === 0;
  if (id === 'exe') return b.length > 0x40 && !decodeText(b.subarray(0, 256), false);
  if (id === 'gzip') return b.length > 2 && b[2] === 8;
  if (id === 'bzip2') return b.length > 9 && b[3] >= 0x31 && b[3] <= 0x39 && b[4] === 0x31 && b[5] === 0x41;
  if (id === 'mp3') return b.length > 10 && b[3] < 10;
  if (id === 'ico') return b.length > 6 && b[4] > 0 && b[5] === 0;
  // These begin with ordinary letters, so a list that starts with OTTO would match.
  if (id === 'otf' || id === 'ogg') return b[4] === 0;
  if (id === 'flac') return (b[4] & 0x7f) === 0;
  return true;
}

/** How much of a file to read before calling identify(). */
export const READ = { head: HEAD_BYTES, wholeUpTo: 5 * 1024 * 1024, tail: HEAD_BYTES };

export const ALL_NEXT_SLUGS = [...new Set(Object.values(NEXT).flat().map(([slug]) => slug))];

/**
 * The first `count` bytes as display cells: two hex digits plus the character
 * a person would recognize, with the give-away bytes flagged.
 * @returns {Array<{hex:string, ch:string, on:boolean}>}
 */
export function byteCells(head, marks, count) {
  const cells = [];
  for (let i = 0; i < Math.min(count, head.length); i += 1) {
    const v = head[i];
    const ch = v === 0x20 ? '␠' : v === 0x0a ? '↵' : v === 0x0d ? '←' : v === 0x09 ? '⇥' : v > 0x20 && v < 0x7f ? String.fromCharCode(v) : '·';
    cells.push({ hex: v.toString(16).toUpperCase().padStart(2, '0'), ch, on: marks.some((m) => i >= m.start && i < m.end) });
  }
  return cells;
}
