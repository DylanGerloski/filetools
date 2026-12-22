// How every tool here opens a PDF with pdf.js.

export const PDF_OPTIONS = {
  isEvalSupported: false,
  // The browser's own JPEG decoder obeys a phone's "turn me" note inside a
  // photo. A PDF already says how each photo is placed, so it would be turned
  // twice.
  isImageDecoderSupported: false,
};
