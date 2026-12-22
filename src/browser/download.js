// The one place a result becomes a file. Saving hands it to the browser's own
// download. While a capture is on, the very same files go to the next tool
// instead, so nothing lands in the downloads folder on the way.

let caught = null;

/**
 * @param {Blob} blob
 * @param {string} filename
 */
export function downloadBlob(blob, filename) {
  if (caught) {
    caught.push(new File([blob], filename, { type: blob.type }));
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

const TYPES = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg' };

/**
 * Saves finished PDFs or pictures: one as itself, several as a zip, because a
 * browser blocks a page that starts a dozen downloads at once.
 * @param {Record<string, Uint8Array>} entries file name to contents.
 * @param {string} zipName used when there is more than one.
 * @returns {Promise<string>} the name it was saved under.
 */
export async function downloadAll(entries, zipName) {
  const names = Object.keys(entries);
  if (names.length === 1) {
    downloadBlob(new Blob([entries[names[0]]], { type: TYPES[names[0].split('.').pop()] }), names[0]);
    return names[0];
  }
  const { zipSync } = await import('../vendor/fflate/browser.js');
  // Level 0: these are compressed already.
  downloadBlob(new Blob([zipSync(entries, { level: 0 })], { type: 'application/zip' }), zipName);
  return zipName;
}

const QUIET_MS = 350;
const GIVE_UP_MS = 60000;

/**
 * Press a tool's own download button and keep what it makes. Some tools make
 * several files one after another, so this waits for a short silence.
 * @param {HTMLElement} button
 * @returns {Promise<File[]>} empty if nothing came out.
 */
export async function captureFrom(button) {
  const files = [];
  caught = files;
  try {
    button.click();
    const started = Date.now();
    let seen = 0;
    let last = started;
    while (Date.now() - started < GIVE_UP_MS) {
      await new Promise((r) => { setTimeout(r, 50); });
      if (files.length !== seen) { seen = files.length; last = Date.now(); }
      if (seen && Date.now() - last > QUIET_MS) break;
      if (!seen && !button.isConnected) break;
    }
  } finally {
    caught = null;
  }
  return files;
}
