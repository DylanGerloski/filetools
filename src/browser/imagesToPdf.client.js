// JPG/PNG-to-PDF processor. Dynamically imported by ./dropzone.client.js
// (routed by #tool's data-client="imagesToPdf") on first file selection, or
// warmed on pointerenter/focus -- same lazy-load reasoning as
// ./pdfPages.client.js.
//
// pdf-lib (MIT) is self-hosted from this same origin (vendor/, copied from
// node_modules at build time by scripts/copy-vendor.js) -- never a CDN, so
// "turn off your Wi-Fi and this page still works" stays true.

import { appendSupportNote } from './supportNote.js';
import { reportBatchProgress } from './batchProgress.js';

const PDFLibPromise = import('../vendor/pdf-lib/pdf-lib.esm.min.js');

// A PDF point is defined at 72 per inch. Treating 1 image pixel as 1 point
// (i.e. IMAGE_DPI 72) means a modern phone/camera photo -- routinely
// 3000-4000px on a side -- becomes a physically oversized page (a 4032x3024
// photo would be ~56x42in). 144 is the same reverse-direction precedent
// ./pdfToImages.client.js's own EXPORT_SCALE already uses for PDF page ->
// image rendering, applied here the other way (image pixels -> PDF points)
// so a page printed at actual size looks right on typical print/screen
// output instead of building a page the size of a banner.
const IMAGE_DPI = 144;
const POINTS_PER_PIXEL = 72 / IMAGE_DPI;

import { downloadBlob } from './download.js';
import { fileList } from './fileList.js';
import { clearJpegOrientation, jpegOrientation, uprightPlacement } from '../pure/jpegOrientation.mjs';

/**
 * @param {File} file
 * @returns {boolean} true for a PNG, by MIME type first (what a real
 *   browser file picker/drop reliably sets) and the file extension as a
 *   fallback (a synthetic File from some other source, e.g. a test, might
 *   not carry a MIME type at all) -- anything not PNG is treated as JPEG,
 *   since `accepts` on this tool's own registration already restricts the
 *   dropzone to just these two formats.
 */
function isPng(file) {
  if (file.type === 'image/png') return true;
  if (file.type === 'image/jpeg') return false;
  return /\.png$/i.test(file.name);
}

/**
 * @param {import('pdf-lib').PDFDocument} doc
 * @param {File} file
 * @returns {Promise<{image:import('pdf-lib').PDFImage, orientation:number}>}
 *   throws a visitor-facing Error naming the specific file for a corrupt or
 *   mislabeled image.
 */
async function embedImage(doc, file, PDFLib) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    if (isPng(file)) return { image: await doc.embedPng(bytes), orientation: 1 };
    const orientation = jpegOrientation(bytes);
    clearJpegOrientation(bytes);
    return { image: await doc.embedJpg(bytes), orientation };
  } catch (err) {
    throw new Error(`"${file.name}" doesn’t look like a valid ${isPng(file) ? 'PNG' : 'JPG'}.`);
  }
}

/**
 * @param {{files:File[], resultEl:Element, setState:Function, setStatus:Function}} ctx
 */
export async function run(ctx) {
  const { resultEl, setState, setStatus, keep } = ctx;
  let { files } = ctx;
  const PDFLib = await PDFLibPromise;
  const images = () => `${files.length} image${files.length === 1 ? '' : 's'}`;

  const convertBtn = document.createElement('button');
  convertBtn.type = 'button';
  convertBtn.className = 'btn-primary';
  convertBtn.textContent = 'Convert to PDF';
  convertBtn.addEventListener('click', async () => {
    setState('working');
    setStatus('Converting on this device…');
    try {
      const doc = await PDFLib.PDFDocument.create();
      // Thirty full-size photos take about 13 seconds, so say how far it is.
      let done = 0;
      for (const file of files) {
        done += 1;
        if (files.length > 1) reportBatchProgress(ctx, 'Converting', done, files.length, 'image');
        const { image, orientation } = await embedImage(doc, file, PDFLib);
        const {
          pageWidth, pageHeight, x, y, width, height, turn,
        } = uprightPlacement(orientation, image.width * POINTS_PER_PIXEL, image.height * POINTS_PER_PIXEL);
        doc.addPage([pageWidth, pageHeight]).drawImage(image, {
          x, y, width, height, rotate: PDFLib.degrees(turn),
        });
      }
      const bytes = await doc.save();
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'converted.pdf');
      setState('done');
      setStatus(`Converted ${images()} into one PDF. Your download has started.`, 'success');
      appendSupportNote(resultEl);
    } catch (err) {
      setState('error');
      setStatus(err.message || 'Could not convert those images.', 'error');
    }
  });

  function describe() {
    setState('idle');
    setStatus(files.length === 1 ? 'One image ready. Add more, or convert it.' : `${images()} ready. Put them in order, add more, or convert them.`);
  }

  resultEl.replaceChildren(fileList(files, (order) => {
    files = order;
    if (files.length) describe();
    keep(files);
  }), convertBtn);
  resultEl.hidden = false;
  describe();
}
