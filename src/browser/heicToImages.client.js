// HEIC to JPG or PNG. ./heic.worker.js unpacks the photo, and the browser's
// own canvas writes the new file. Loaded by ./dropzone.client.js on first use.

import { appendSupportNote } from './supportNote.js';
import { reportBatchProgress } from './batchProgress.js';
import { downloadAll } from './download.js';

/** @returns {{read:(file:File)=>Promise<{width:number,height:number,pixels:Uint8ClampedArray}>, stop:Function}} */
function startReader() {
  const worker = new Worker(new URL('./heic.worker.js', import.meta.url), { type: 'module' });
  const waiting = new Map();
  let count = 0;
  let broken = null;
  worker.onmessage = ({ data }) => {
    const { resolve, reject } = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.error) reject(new Error(data.error)); else resolve(data);
  };
  worker.onerror = () => {
    broken = new Error('The tool’s code hasn’t finished downloading yet. Reconnect for a moment, then try again.');
    broken.forVisitor = true;
    waiting.forEach(({ reject }) => reject(broken));
    waiting.clear();
  };
  return {
    async read(file) {
      const bytes = await file.arrayBuffer();
      if (broken) throw broken;
      return new Promise((resolve, reject) => {
        count += 1;
        waiting.set(count, { resolve, reject });
        worker.postMessage({ id: count, bytes }, [bytes]);
      });
    },
    stop: () => worker.terminate(),
  };
}

async function convertOne(file, mimeType, reader) {
  let photo;
  try {
    photo = await reader.read(file);
  } catch (err) {
    throw err.forVisitor ? err : new Error(`"${file.name}" doesn’t look like a valid HEIC/HEIF photo.`);
  }
  const { width, height, pixels } = photo;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').putImageData(new ImageData(pixels, width, height), 0, 0);
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, mimeType, 0.92); });
  canvas.width = 0; // gives the memory back right away
  if (!blob) throw new Error(`"${file.name}" is too large for this browser to convert (${width} x ${height} pixels).`);
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * @param {{files:File[], resultEl:Element, setState:Function, setStatus:Function}} ctx
 */
export async function run(ctx) {
  const { files, resultEl, setState, setStatus } = ctx;

  resultEl.innerHTML = '';

  const formatRow = document.createElement('div');
  formatRow.innerHTML = `
    <div>
      <label><input type="radio" name="image-format" value="image/jpeg" checked> JPG</label><br>
      <label><input type="radio" name="image-format" value="image/png"> PNG</label>
    </div>`;
  resultEl.appendChild(formatRow);

  const convertBtn = document.createElement('button');
  convertBtn.type = 'button';
  convertBtn.className = 'btn-primary';
  convertBtn.style.marginTop = 'var(--space-4)';
  convertBtn.textContent = 'Convert';
  convertBtn.addEventListener('click', async () => {
    const mimeType = formatRow.querySelector('input[name="image-format"]:checked').value;
    const ext = mimeType === 'image/png' ? 'png' : 'jpg';
    setState('working');
    setStatus(`Converting ${files.length} photo${files.length === 1 ? '' : 's'} on this device…`);
    convertBtn.disabled = true;
    const reader = startReader();
    try {
      const entries = {};
      let done = 0;
      for (const file of files) {
        done += 1;
        if (files.length > 1) reportBatchProgress(ctx, 'Converting', done, files.length, 'photo');
        // eslint-disable-next-line no-await-in-loop -- sequential so the
        // status line's own count stays meaningful, and so a large batch
        // doesn't try to decode every photo's full-resolution bitmap in
        // memory at once (same reasoning as imagesToPdf.client.js's loop).
        const bytes = await convertOne(file, mimeType, reader);
        const baseName = file.name.replace(/\.(heic|heif)$/i, '');
        // IMG_1.heic and IMG_1.heif would otherwise end up under one name.
        let outName = `${baseName}.${ext}`;
        for (let n = 2; outName in entries; n += 1) outName = `${baseName} (${n}).${ext}`;
        entries[outName] = bytes;
      }
      const saved = await downloadAll(entries, 'converted-images.zip');
      setState('done');
      setStatus(files.length === 1 ? `Saved ${saved}.` : `Saved ${saved}, ${files.length} photos inside.`, 'success');
      appendSupportNote(resultEl);
    } catch (err) {
      setState('error');
      setStatus(err && err.message ? err.message : 'Could not convert those photos.', 'error');
    } finally {
      reader.stop();
      convertBtn.disabled = false;
    }
  });
  resultEl.appendChild(convertBtn);
  resultEl.hidden = false;
  setState('idle');
  setStatus(`${files.length} photo${files.length === 1 ? '' : 's'} ready. Pick a format, then convert.`);
}
