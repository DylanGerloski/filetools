/**
 * Small, awkward fixture files and the shell runner behind
 * test/terminal.test.mjs. Binary fixtures are built here in code (PNG, PDF,
 * XLSX) so that what each one contains can be read next to what it tests.
 */

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { deflateSync, gunzipSync, inflateSync } from 'node:zlib';

const require = createRequire(import.meta.url);
const { PDFDocument, StandardFonts, degrees } = require('pdf-lib');
const ExcelJS = require('exceljs');

export const isWindows = process.platform === 'win32';

/* ---------- where the programs are ---------- */

/** pip name -> the name Python imports it by. */
export const PIP_PACKAGES = {
  img2pdf: 'img2pdf',
  lxml: 'lxml',
  openpyxl: 'openpyxl',
  pandas: 'pandas',
  pdfplumber: 'pdfplumber',
  pillow: 'PIL',
  'pillow-heif': 'pillow_heif',
  pypdf: 'pypdf',
  pypdfium2: 'pypdfium2',
  pyyaml: 'yaml',
  qrcode: 'qrcode',
  sqlparse: 'sqlparse',
  xmltodict: 'xmltodict',
};

/** Runs a program to completion. Never throws for a non-zero exit. */
export function execute(file, args, options = {}) {
  return new Promise((resolve) => {
    execFile(
      file,
      args,
      { encoding: 'buffer', timeout: 50_000, maxBuffer: 32 * 1024 * 1024, windowsHide: true, ...options },
      (error, stdout, stderr) => {
        resolve({
          missing: error?.code === 'ENOENT',
          exit: error ? (typeof error.code === 'number' ? error.code : -1) : 0,
          stdout: stdout.toString('utf8').replace(/\r\n/g, '\n'),
          stderr: stderr.toString('utf8').replace(/\r\n/g, '\n'),
        });
      }
    );
  });
}

async function firstWorking(candidates, args) {
  for (const candidate of candidates) {
    if (!candidate) continue;
    const result = await execute(candidate, args);
    if (!result.missing && result.exit === 0) return candidate;
  }
  return null;
}

/** The folder holding Poppler's tools. Xpdf ships programs with the same
 *  names and different options, so the version text has to say Poppler. */
async function findPoppler() {
  const exe = isWindows ? 'pdftotext.exe' : 'pdftotext';
  for (const dir of (process.env.PATH || process.env.Path || '').split(path.delimiter)) {
    if (!dir || !existsSync(path.join(dir, exe))) continue;
    const { stdout, stderr } = await execute(path.join(dir, exe), ['-v']);
    if (/poppler/i.test(stdout + stderr)) return dir;
  }
  return null;
}

/**
 * Finds every shell and package once. TERMINAL_VENV_PYTHON names a Python
 * that has the pip packages; without it, the ordinary Python is asked what it
 * has, and commands whose packages are missing are skipped by name.
 */
export async function findMachine() {
  const bash = await firstWorking(
    isWindows ? [process.env.TERMINAL_BASH, 'C:/Program Files/Git/bin/bash.exe'] : ['bash'],
    ['-c', 'exit 0']
  );
  const version = ['-NoProfile', '-Command', 'exit 0'];
  const [pwsh, windowsPowerShell, python, poppler, git] = await Promise.all([
    firstWorking(['pwsh'], version),
    isWindows ? firstWorking(['powershell'], version) : null,
    firstWorking(isWindows ? ['python'] : ['python3', 'python'], ['--version']),
    findPoppler(),
    firstWorking(['git'], ['--version']),
  ]);
  const packagePython = process.env.TERMINAL_VENV_PYTHON || python;
  const have = new Set();
  if (python) have.add('python3');
  if (poppler) have.add('poppler');
  if (git) have.add('git');
  if (packagePython) {
    const probe =
      'import importlib.util as u, sys; print(" ".join(n for n in sys.argv[1:] if u.find_spec(n)))';
    const { stdout } = await execute(packagePython, ['-c', probe, ...Object.values(PIP_PACKAGES)]);
    const importable = new Set(stdout.trim().split(/\s+/));
    for (const [pip, module] of Object.entries(PIP_PACKAGES)) if (importable.has(module)) have.add(pip);
  }
  return { bash, pwsh, windowsPowerShell, python, packagePython, poppler, have };
}

/** @returns {string|null} why a command with these needs cannot run here. */
export function missingReason(machine, needs) {
  const missing = needs.filter((need) => !machine.have.has(need));
  if (!missing.length) return null;
  const pip = missing.filter((need) => need in PIP_PACKAGES);
  const parts = [];
  if (pip.length) {
    parts.push(
      `needs ${pip.join(', ')}: set TERMINAL_VENV_PYTHON to a Python where "pip install ${pip.join(' ')}" has been run`
    );
  }
  for (const need of missing) if (!(need in PIP_PACKAGES)) parts.push(`needs ${need}, which is not on this machine`);
  return parts.join('; ');
}

/* ---------- running a command ---------- */

const posix = (file) => file.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (_, drive) => `/${drive.toLowerCase()}`);

/**
 * A temp folder plus everything needed to run commands in fresh folders
 * inside it.
 */
export function createBench(machine) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'filetools-terminal-'));
  const bin = path.join(root, 'bin');
  mkdirSync(bin);
  // The commands say python3. On Windows that name opens the Microsoft Store.
  // Where it is the real name, a script called python3 would only call itself.
  if (machine.python !== 'python3') writeFileSync(path.join(bin, 'python3'), '#!/bin/sh\nexec "$TERMINAL_PYTHON" "$@"\n', { mode: 0o755 });

  let count = 0;
  const env = { ...process.env };
  for (const name of Object.keys(env)) if (/^(PYTHON|GIT_)/i.test(name)) delete env[name];
  Object.assign(env, {
    LANG: 'C.UTF-8',
    LC_ALL: 'C.UTF-8',
    NO_COLOR: '1',
    PYTHONIOENCODING: 'utf-8',
    PYTHONDONTWRITEBYTECODE: '1',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: path.join(root, 'no-such-gitconfig'),
    TERMINAL_PYTHON: machine.python ? machine.python : '',
    TERMINAL_PATH: [
      posix(bin),
      machine.poppler && posix(machine.poppler),
      process.env.TERMINAL_VENV_PYTHON && posix(path.dirname(process.env.TERMINAL_VENV_PYTHON)),
    ].filter(Boolean).join(':'),
  });

  /** Makes a fresh folder holding the given files. */
  function folder(files = {}) {
    count += 1;
    const dir = path.join(root, `run-${count}`);
    mkdirSync(dir);
    for (const [name, content] of Object.entries(files)) writeFileSync(path.join(dir, name), content);
    return dir;
  }

  /**
   * @param {'bash'|'powershell'|'python'} shell
   * @param {string} code exactly as shown to the reader.
   * @param {{dir:string, needs?:string[], edition?:'5.1', env?:object}} options
   */
  async function run(shell, code, { dir, needs = [], edition, env: extra = {} }) {
    count += 1;
    const options = { cwd: dir, env: { ...env, ...extra } };
    const script = (ending, content) => {
      const file = path.join(root, `script-${count}.${ending}`);
      writeFileSync(file, content);
      return file;
    };
    let result;
    if (shell === 'bash') {
      const wrapper = 'export PATH="$TERMINAL_PATH:$PATH"; source "$0"';
      result = await execute(machine.bash, ['-c', wrapper, posix(script('sh', `${code}\n`))], options);
    } else if (shell === 'powershell') {
      const utf8 = '[Console]::OutputEncoding = New-Object Text.UTF8Encoding $false\n';
      const file = script('ps1', `\ufeff${utf8}${code}\n`);
      result = await execute(
        edition === '5.1' ? machine.windowsPowerShell : machine.pwsh,
        ['-NoProfile', ...(isWindows ? ['-ExecutionPolicy', 'Bypass'] : []), '-File', file],
        options
      );
    } else {
      const usesPip = needs.some((need) => need in PIP_PACKAGES);
      result = await execute(usesPip ? machine.packagePython : machine.python, [script('py', `${code}\n`)], options);
    }
    const bytes = (name) => readFileSync(path.join(dir, name));
    const read = (name) => bytes(name).toString('utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n');
    return {
      ...result,
      dir,
      bytes,
      read,
      json: (name) => JSON.parse(read(name)),
      csv: (name) => parseCsv(read(name)),
      list: () => readdirSync(dir).sort(),
    };
  }

  return { root, folder, run };
}

/**
 * A CSV reader written separately from the one the site uses, so that the
 * commands are not checked against the site's own idea of CSV.
 */
export function parseCsv(text) {
  const rows = [];
  const field = /("(?:[^"]|"")*"|[^,\r\n]*)(,|\r?\n|$)/y;
  let row = [];
  while (field.lastIndex < text.length || row.length) {
    const [, raw, end] = field.exec(text);
    row.push(raw.startsWith('"') ? raw.slice(1, -1).replace(/""/g, '"') : raw);
    if (end !== ',') {
      rows.push(row);
      row = [];
    }
    if (end === '') break;
  }
  return rows;
}

/* ---------- images ---------- */

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function pngChunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  let crc = 0xffffffff;
  for (const byte of body) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}

/** @param {(x:number, y:number) => number[]} pixel RGB or RGBA for one pixel. */
export function makePng(width, height, pixel) {
  const channels = pixel(0, 0).length;
  const raw = [];
  for (let y = 0; y < height; y += 1) {
    raw.push(0);
    for (let x = 0; x < width; x += 1) raw.push(...pixel(x, y));
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = channels === 4 ? 6 : 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(Buffer.from(raw))),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Decodes the PNG kinds these commands write: grey, RGB, palette and RGBA. */
export function decodePng(buffer) {
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  const depth = buffer[24];
  const colour = buffer[25];
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colour];
  let palette = null;
  const parts = [];
  for (let at = 8; at < buffer.length; ) {
    const length = buffer.readUInt32BE(at);
    const type = buffer.toString('latin1', at + 4, at + 8);
    if (type === 'IDAT') parts.push(buffer.subarray(at + 8, at + 8 + length));
    if (type === 'PLTE') palette = buffer.subarray(at + 8, at + 8 + length);
    at += length + 12;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = Math.ceil((width * channels * depth) / 8);
  const step = Math.max(1, (channels * depth) / 8);
  const lines = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i += 1) {
      const left = i >= step ? lines[y * stride + i - step] : 0;
      const up = y ? lines[(y - 1) * stride + i] : 0;
      const corner = y && i >= step ? lines[(y - 1) * stride + i - step] : 0;
      const guess = left + up - corner;
      const [a, b, c] = [Math.abs(guess - left), Math.abs(guess - up), Math.abs(guess - corner)];
      const paeth = a <= b && a <= c ? left : b <= c ? up : corner;
      const add = [0, left, up, (left + up) >> 1, paeth][filter];
      lines[y * stride + i] = raw[y * (stride + 1) + 1 + i] + add;
    }
  }
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sample = (n) => {
        const bit = (x * channels + n) * depth;
        const byte = lines[y * stride + (bit >> 3)];
        return depth === 8 ? byte : (byte >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
      };
      const grey = depth === 8 ? 1 : 255 / ((1 << depth) - 1);
      let rgba;
      if (colour === 3) rgba = [0, 1, 2].map((n) => palette[sample(0) * 3 + n]);
      else if (channels < 3) rgba = [sample(0), sample(0), sample(0)].map((v) => v * grey);
      else rgba = [sample(0), sample(1), sample(2)];
      data.set([...rgba, channels === 4 ? sample(3) : 255], (y * width + x) * 4);
    }
  }
  return { width, height, data, at: (x, y) => Array.from(data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)) };
}

export function decodeJpeg(buffer) {
  const { width, height, data } = require('jpeg-js').decode(buffer, { useTArray: true });
  return { width, height, data, at: (x, y) => Array.from(data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)) };
}

/** Is this pixel roughly that colour? JPEG never gives it back exactly. */
export const near = (pixel, colour) => colour.every((value, i) => Math.abs(pixel[i] - value) < 24);

export const RED = [220, 30, 30];
export const BLUE = [30, 30, 220];

/** A 1600 x 800 JPEG: left half red, right half blue. */
export const PHOTO_JPEG = gunzipSync(
  Buffer.from(
    'H4sIAFmiKmsC/+3RSUwTURzH8fdm6WoL06GgxmgpUFqlxLaUKodKQUdpjLVFRXuyuHMDF9TEA+DaG+56kuJ+Q8XtoiiimHjAteAF3PUEimtMxilxuXhQ44Xk95/8T+9l8r75yEm5n6QHpQqJUEoIVT4iPyblxKDV6XUag16nNxoNaaLFLJpMYv6EiVmWQodraqHDWeApCfo9xZKvwFlaFZDmzotURtz+aCw6f2kwHAmlfkKNRqMoiDaz2RbyOr2hvx75KhE0rEVVylIrYQTKClTuJJOUd/J0ZMj3oQzL8Sq1Rnm0cqE9nTCUZRmO5XmOU063KOeEE3hTtiugEsMxtbU2w93Q3KLJKWvrMEd6BnM91XWNWl1m1thx4/Ns+XbH5CJvsW/a9JLymbOk2XMqgpULFi6qWrwkumz5ipWrVq+pWbtu/Yb6jZs2N23dtn3Hzl3x3Xv27tt/4OChw4nWo8eOnzh56vSZs+faz1+4eOnyteudN7pu3uq+fffe/QcPHyV7+waePH32/MXLV6/fDL19N/z+w8dPn7+kuihh6Y/5bZegdDEcx3LqVBdl6lMXBI7PdqlMgbA6Vita3Q2ajLLmlrYObY4nMmiuruvRZeYWDeQNpdJGyv4srPGfyn6G/erqI2NYquCxAplBuhLxKXf8SXsiTkb7dispw039TNx+ZLSvocaeuOLzfwULWMACFrCABSxgAQtYwAIWsIAFLGABC1jAAhawgAUsYAELWMACFrCABSxgAQtYwAIWsIAFLGABC1jAAhawgAUsYAELWMACFrCABSxgAQtYwAIWsIAFLGABC1jAAhawgAUsYAELWMACFrD8l02Te78BrczAu+9RAAA=',
    'base64'
  )
);

/** Adds the tag a phone writes when it was held upright: orientation 6. */
export function withPhoneOrientation(jpeg, orientation = 6) {
  const exif = Buffer.from([
    0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // APP1, length 34, "Exif"
    0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, 0x00, 0x01, // big-endian TIFF, one entry
    0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, orientation, 0x00, 0x00, // tag 274
    0x00, 0x00, 0x00, 0x00,
  ]);
  return Buffer.concat([jpeg.subarray(0, 2), exif, jpeg.subarray(2)]);
}

/** A 60 x 40 logo: a red square on a fully transparent background. */
export const LOGO_PNG = makePng(60, 40, (x, y) =>
  x > 15 && x < 45 && y > 8 && y < 32 ? [...RED, 255] : [0, 0, 0, 0]
);

export const PLAIN_PNG = makePng(60, 40, (x) => (x < 30 ? RED : BLUE));

/* ---------- PDFs ---------- */

/** One blank page per number, each that many points wide, so a page can be
 *  recognised by its width after it has been moved around. */
export async function pdfWithWidths(widths, rotation = 0) {
  const pdf = await PDFDocument.create();
  for (const width of widths) {
    const page = pdf.addPage([width, 400]);
    page.drawRectangle({ x: 10, y: 10, width: 40, height: 40 });
    if (rotation) page.setRotation(degrees(rotation));
  }
  return Buffer.from(await pdf.save());
}

/** @returns {Promise<{width:number, height:number, rotation:number}[]>} */
export async function pdfPages(buffer) {
  const pdf = await PDFDocument.load(buffer);
  return pdf.getPages().map((page) => ({
    width: Math.round(page.getWidth()),
    height: Math.round(page.getHeight()),
    rotation: page.getRotation().angle,
  }));
}

/**
 * @param {{x:number, y:number, text:string, right?:boolean}[][]} pages text to
 *   place, y measured down from the top of a US Letter page.
 * @param {{lines?:number[][]}} [options] lines as [x1, y1, x2, y2].
 */
export async function pdfWithText(pages, { lines = [] } = {}) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const items of pages) {
    const page = pdf.addPage([612, 792]);
    for (const { x, y, text, right } of items) {
      const left = right ? x - font.widthOfTextAtSize(text, 10) : x;
      page.drawText(text, { x: left, y: 792 - y, size: 10, font });
    }
    for (const [x1, y1, x2, y2] of lines) {
      page.drawLine({ start: { x: x1, y: 792 - y1 }, end: { x: x2, y: 792 - y2 }, thickness: 1 });
    }
  }
  return Buffer.from(await pdf.save());
}

/** A page holding a photo and a logo with a transparent background, twice. */
export async function pdfWithImages() {
  const pdf = await PDFDocument.create();
  const photo = await pdf.embedJpg(PHOTO_JPEG);
  const logo = await pdf.embedPng(LOGO_PNG);
  for (let i = 0; i < 2; i += 1) {
    const page = pdf.addPage([600, 400]);
    if (i === 0) page.drawImage(photo, { x: 50, y: 50, width: 400, height: 200 });
    page.drawImage(logo, { x: 500, y: 350, width: 60, height: 40 });
  }
  return Buffer.from(await pdf.save());
}

/* ---------- spreadsheets ---------- */

export async function ordersWorkbook() {
  const book = new ExcelJS.Workbook();
  const orders = book.addWorksheet('Orders');
  orders.addRow(['order_id', 'customer', 'qty', 'placed', 'zip', 'total']);
  orders.addRow(['0042', 'Smith, John', 12, new Date(Date.UTC(2026, 7, 15)), 501]);
  orders.addRow(['0043', 'Zo\u00eb', null, new Date(Date.UTC(2026, 7, 16)), 89501]);
  orders.getCell('F2').value = { formula: 'C2*2', result: 24 };
  orders.getCell('F3').value = { formula: 'C3*2', result: 0 };
  for (const cell of ['D2', 'D3']) orders.getCell(cell).numFmt = 'yyyy-mm-dd';
  for (const cell of ['E2', 'E3']) orders.getCell(cell).numFmt = '00000';
  const notes = book.addWorksheet('Notes');
  notes.addRow(['note']);
  notes.addRow(['caf\u00e9']);
  const secret = book.addWorksheet('Secret');
  secret.state = 'hidden';
  secret.addRow(['hidden']);
  return Buffer.from(await book.xlsx.writeBuffer());
}
