// Lets a text box take a file as well: a button above it, and dropping onto
// it. Two files dropped together fill two boxes.

import { decodeText } from '../pure/decodeText.mjs';

const MAX_BYTES = 10 * 1024 * 1024;

async function readText(file) {
  if (file.size > MAX_BYTES) throw new Error(`${file.name} is over 10 MB, which is more than this page can compare without freezing.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const utf16 = (bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff);
  if (!utf16 && bytes.subarray(0, 8192).includes(0)) throw new Error(`${file.name} is not a text file.`);
  return decodeText(bytes);
}

/**
 * @param {HTMLTextAreaElement[]} boxes in reading order.
 * @param {{accept?:string, onError:(message:string)=>void}} opts
 * @returns {HTMLElement[]} one "Open a file" button per box, to place yourself.
 */
export function openInto(boxes, { accept = '', onError }) {
  async function fill(start, files) {
    try {
      for (let i = 0; i < Math.min(files.length, boxes.length); i += 1) {
        const box = boxes[(start + i) % boxes.length];
        box.value = await readText(files[i]);
        box.dispatchEvent(new Event('input', { bubbles: true }));
      }
    } catch (err) {
      onError(err.message);
    }
  }
  return boxes.map((box, i) => {
    box.addEventListener('dragover', (e) => { e.preventDefault(); box.dataset.drag = 'true'; });
    box.addEventListener('dragleave', () => { delete box.dataset.drag; });
    box.addEventListener('drop', (e) => {
      delete box.dataset.drag;
      const files = Array.from(e.dataTransfer.files);
      if (!files.length) return; // dragged text: let the browser insert it
      e.preventDefault();
      // Two at once mean "compare these", whichever box they land on.
      fill(files.length > 1 ? 0 : i, files);
    });
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.className = 'sr-only';
    input.setAttribute('aria-label', `Open a file as ${box.getAttribute('aria-label') || 'text'}`);
    input.addEventListener('change', () => { fill(i, Array.from(input.files)); input.value = ''; });
    const button = document.createElement('label');
    button.className = 'open-file';
    button.append('Open a file', input);
    return button;
  });
}
