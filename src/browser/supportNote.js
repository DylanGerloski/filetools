// The one line under a finished result.

/** @param {Element} after gets the note as its last child. */
export function appendSupportNote(after) {
  const note = document.createElement('p');
  note.className = 'support-note';
  note.innerHTML = 'That ran on your computer, not mine. If it saved you some time, you can buy me a coffee on '
    + '<a href="https://ko-fi.com/flavaa" target="_blank" rel="noopener noreferrer">Ko-fi</a> or '
    + '<a href="https://buymeacoffee.com/dylanger254" target="_blank" rel="noopener noreferrer">Buy Me a Coffee</a>.';
  after.append(note);
}
