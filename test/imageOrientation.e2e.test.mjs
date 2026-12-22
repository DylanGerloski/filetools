// Phones store an upright photo as sideways pixels plus a note. The PDF page
// has to come out upright, with the right corner in the right place.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import { useSite, download } from './helpers/site.mjs';

const site = useSite();

/** Puts an EXIF block that holds only the orientation right after the JPEG's first two bytes. */
function withOrientation(jpeg, value) {
  const tiff = Buffer.from([0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, value, 0, 0, 0, 0, 0, 0]);
  const body = Buffer.concat([Buffer.from('Exif\0\0'), tiff]);
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), head, body, jpeg.subarray(2)]);
}

test('all eight orientations come out the way the browser itself shows them', async () => {
  const page = await site.open('pdf/jpg-png-to-pdf/');
  // Four corners, four colors, so any turn or mirror image shows.
  const plain = Buffer.from(await page.evaluate(async () => {
    const c = new OffscreenCanvas(240, 160);
    const g = c.getContext('2d');
    [['red', 0, 0], ['lime', 120, 0], ['blue', 0, 80], ['white', 120, 80]].forEach(([color, x, y]) => { g.fillStyle = color; g.fillRect(x, y, 120, 80); });
    return Array.from(new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.95 })).arrayBuffer()));
  }));
  const photos = [1, 2, 3, 4, 5, 6, 7, 8].map((v) => ({ name: `${v}.jpg`, mimeType: 'image/jpeg', buffer: withOrientation(plain, v) }));
  await page.setInputFiles('#file-input', photos);
  await page.waitForFunction(() => /8 images ready/.test(document.querySelector('.dz-status').textContent));
  const pdf = await download(page, () => page.getByRole('button', { name: 'Convert to PDF' }).click());
  const sizes = (await PDFDocument.load(pdf.bytes)).getPages().map((p) => [p.getWidth(), p.getHeight()]);
  assert.deepEqual(sizes, [[120, 80], [120, 80], [120, 80], [120, 80], [80, 120], [80, 120], [80, 120], [80, 120]]);

  const corners = await page.evaluate(async ({ pdfBytes, images }) => {
    const pdfjs = await import('/vendor/pdfjs-dist/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs-dist/pdf.worker.min.mjs';
    const doc = await pdfjs.getDocument({ data: new Uint8Array(pdfBytes) }).promise;
    const read = (g, w, h) => [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]
      .map(([x, y]) => Array.from(g.getImageData(w * x, h * y, 1, 1).data.slice(0, 3), (v) => (v > 127 ? 1 : 0)).join('')).join(' ');
    const out = [];
    for (let i = 0; i < images.length; i += 1) {
      const p = await doc.getPage(i + 1);
      const viewport = p.getViewport({ scale: 1 });
      const a = document.createElement('canvas');
      a.width = viewport.width; a.height = viewport.height;
      await p.render({ canvasContext: a.getContext('2d'), viewport }).promise;
      const bmp = await createImageBitmap(new Blob([new Uint8Array(images[i])], { type: 'image/jpeg' }));
      const b = document.createElement('canvas');
      b.width = bmp.width; b.height = bmp.height;
      b.getContext('2d').drawImage(bmp, 0, 0);
      out.push([read(a.getContext('2d'), a.width, a.height), read(b.getContext('2d'), b.width, b.height)]);
    }
    return out;
  }, { pdfBytes: [...pdf.bytes], images: photos.map((p) => [...p.buffer]) });
  corners.forEach(([inPdf, inBrowser], i) => assert.equal(inPdf, inBrowser, `orientation ${i + 1}`));
  assert.equal(new Set(corners.map(([c]) => c)).size, 8);
});

test('a photo inside somebody else’s PDF is not turned by its own note', async () => {
  const page = await site.open('pdf/pdf-to-jpg-png/');
  const plain = Buffer.from(await page.evaluate(async () => {
    const c = new OffscreenCanvas(200, 100);
    const g = c.getContext('2d');
    g.fillStyle = 'white'; g.fillRect(0, 0, 200, 100);
    g.fillStyle = 'red'; g.fillRect(0, 0, 100, 100);
    return Array.from(new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg' })).arrayBuffer()));
  }));
  const doc = await PDFDocument.create();
  const image = await doc.embedJpg(new Uint8Array(withOrientation(plain, 3)));
  doc.addPage([200, 100]).drawImage(image, { x: 0, y: 0, width: 200, height: 100 });
  await page.setInputFiles('#file-input', { name: 'theirs.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) });
  await page.getByRole('button', { name: 'Convert to images' }).waitFor();
  const file = await download(page, () => page.getByRole('button', { name: 'Convert to images' }).click());
  assert.equal(file.name, 'theirs-page-1.jpg');
  const leftIsRed = await page.evaluate(async (bytes) => {
    const bmp = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
    const g = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
    g.drawImage(bmp, 0, 0);
    const [r, green] = g.getImageData(bmp.width / 4, bmp.height / 2, 1, 1).data;
    return r > 200 && green < 80;
  }, [...file.bytes]);
  assert.ok(leftIsRed, file.name);
});
