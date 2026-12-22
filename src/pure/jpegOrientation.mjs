// A phone saves an upright photo as sideways pixels plus a note saying "turn
// me". The note is the EXIF orientation tag, a number from 1 to 8. A PDF knows
// nothing of EXIF, so whoever puts the photo on a page has to do the turning.

/** @returns {{tiff:DataView, at:number, little:boolean}|null} where the tag's value sits. */
function findTag(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let at = 2;
  while (at + 4 <= b.length && b[at] === 0xff && b[at + 1] !== 0xda) {
    const size = view.getUint16(at + 2);
    const isExif = b[at + 1] === 0xe1 && size >= 16 && at + 2 + size <= b.length && view.getUint32(at + 4) === 0x45786966;
    if (isExif) return findInTiff(new DataView(b.buffer, b.byteOffset + at + 10, size - 8));
    at += 2 + size;
  }
  return null;
}

function findInTiff(tiff) {
  const little = tiff.getUint16(0) === 0x4949;
  const dir = tiff.getUint32(4, little);
  if (dir + 2 > tiff.byteLength) return null;
  const entries = tiff.getUint16(dir, little);
  for (let i = 0; i < entries; i += 1) {
    const at = dir + 2 + i * 12;
    if (at + 12 > tiff.byteLength) return null;
    if (tiff.getUint16(at, little) === 0x0112) return { tiff, at: at + 8, little };
  }
  return null;
}

/** @param {Uint8Array} b a JPEG. @returns {number} 1 to 8. 1 means "already upright", or no tag. */
export function jpegOrientation(b) {
  const tag = findTag(b);
  const value = tag ? tag.tiff.getUint16(tag.at, tag.little) : 1;
  return value >= 1 && value <= 8 ? value : 1;
}

/**
 * Makes the note say "already upright", in place. Most PDF readers ignore it,
 * but some do not, and would turn the photo a second time.
 * @param {Uint8Array} b
 */
export function clearJpegOrientation(b) {
  const tag = findTag(b);
  if (tag) tag.tiff.setUint16(tag.at, 1, tag.little);
}

/**
 * Where to draw a w by h picture so that it comes out upright.
 *
 * @param {number} orientation 1 to 8.
 * @returns {{pageWidth:number, pageHeight:number, x:number, y:number,
 *   width:number, height:number, turn:number}} `turn` is in degrees,
 *   anticlockwise about (x, y), with y counted upwards as a PDF does. A
 *   negative width is a mirror image.
 */
export function uprightPlacement(orientation, w, h) {
  const flat = { pageWidth: w, pageHeight: h, width: w, height: h };
  const onSide = { ...flat, pageWidth: h, pageHeight: w };
  switch (orientation) {
    case 2: return { ...flat, x: w, y: 0, width: -w, turn: 0 };
    case 3: return { ...flat, x: w, y: h, turn: 180 };
    case 4: return { ...flat, x: 0, y: h, height: -h, turn: 0 };
    case 5: return { ...onSide, x: h, y: w, width: -w, turn: 90 };
    case 6: return { ...onSide, x: 0, y: w, turn: -90 };
    case 7: return { ...onSide, x: 0, y: 0, width: -w, turn: -90 };
    case 8: return { ...onSide, x: h, y: 0, turn: 90 };
    default: return { ...flat, x: 0, y: 0, turn: 0 };
  }
}
