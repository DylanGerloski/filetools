// Turns a text file's bytes into text. Nearly everything is UTF-8 now, but
// Excel's "Unicode Text" is UTF-16, and its plain "CSV" is the old Windows
// alphabet, where reading é as UTF-8 gives a black diamond.

/** @param {Uint8Array} bytes @returns {string} */
export function decodeText(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** @param {Blob} file */
export async function readText(file) {
  return decodeText(new Uint8Array(await file.arrayBuffer()));
}
