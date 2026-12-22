// Does a file satisfy an <input accept="..."> list? Used for what is dropped
// here and for what is about to be sent to another tool.

/**
 * @param {File} file
 * @param {string[]} accept patterns: ".csv", "text/csv" or "image/*". Empty
 *   means anything goes.
 */
export function matchesAccept(file, accept) {
  if (!accept.length) return true;
  return accept.some((pattern) => {
    // Extensions too: some systems report an empty or odd type for a file.
    if (pattern.startsWith('.')) return file.name.toLowerCase().endsWith(pattern.toLowerCase());
    if (pattern.endsWith('/*')) return file.type.startsWith(pattern.slice(0, -1));
    return file.type.split(';')[0] === pattern;
  });
}

export function acceptList(text) {
  return (text || '').split(',').map((s) => s.trim()).filter(Boolean);
}
