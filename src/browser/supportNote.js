// The one line under a finished result.

/** @param {Element} after gets the note as its last child. */
export function appendSupportNote(after) {
  const note = document.createElement('p');
  note.className = 'support-note';
  note.innerHTML = 'That ran on your computer, not mine. If it saved you some time, you can chip in on '
    + '<a href="https://www.paypal.com/donate/?business=BFB6PNMNNCWZ6&amp;no_recurring=0&amp;currency_code=USD" target="_blank" rel="noopener noreferrer">PayPal</a>, '
    + '<a href="https://ko-fi.com/flavaa" target="_blank" rel="noopener noreferrer">Ko-fi</a> or '
    + '<a href="https://buymeacoffee.com/dylanger254" target="_blank" rel="noopener noreferrer">Buy Me a Coffee</a>.';
  after.append(note);
}
