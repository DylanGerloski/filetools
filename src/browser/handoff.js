// Carries files from one page of the site to the next without them leaving
// the browser. The sending page parks them in IndexedDB, the receiving page
// takes them out and deletes them in the same transaction. Anything nobody
// collected within ten minutes is deleted on the next visit.

const DB = 'filetools-handoff';
const STORE = 'files';
const MAX_AGE_MS = 10 * 60 * 1000;
export const HANDOFF_HASH = '#handoff';

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function finished(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** Park these files and go to the tool at `url`. */
export async function sendTo(url, files) {
  // Plain bytes, because Safari will not store a File from a private window.
  const packed = await Promise.all(files.map(async (f) => ({ name: f.name, type: f.type, bytes: await f.arrayBuffer() })));
  const db = await open();
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).put({ at: Date.now(), files: packed }, 'parcel');
  await finished(tx);
  db.close();
  window.location.href = `${url}${HANDOFF_HASH}`;
}

/** @returns {Promise<File[]>} whatever the last page sent, once. */
export async function collect() {
  const arriving = window.location.hash === HANDOFF_HASH;
  let parcel = null;
  try {
    const db = await open();
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const req = store.get('parcel');
    req.onsuccess = () => {
      parcel = req.result || null;
      if (parcel && (arriving || Date.now() - parcel.at > MAX_AGE_MS)) store.delete('parcel');
    };
    await finished(tx);
    db.close();
  } catch {
    return []; // private windows in some browsers have no IndexedDB
  }
  if (!arriving) return [];
  // Drop the hash so a reload or a bookmark does not look for a parcel again.
  history.replaceState(null, '', window.location.pathname + window.location.search);
  if (!parcel || Date.now() - parcel.at > MAX_AGE_MS) return [];
  return parcel.files.map((f) => new File([f.bytes], f.name, { type: f.type }));
}
