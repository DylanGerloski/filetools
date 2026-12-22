// How every tool here opens a PDF with pdf.js, and what it says when it can't.

export const PDF_OPTIONS = {
  isEvalSupported: false,
  // The browser's own JPEG decoder obeys a phone's "turn me" note inside a
  // photo. A PDF already says how each photo is placed, so it would be turned
  // twice.
  isImageDecoderSupported: false,
};

/** @returns {string} why pdf.js could not open this file. */
export function whyNotOpened(err, file) {
  return err && err.name === 'PasswordException'
    ? `"${file.name}" needs a password to open. Save a copy without the password, then try again.`
    : `"${file.name}" doesn’t look like a valid PDF.`;
}
