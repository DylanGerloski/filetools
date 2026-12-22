// "Send it on": under a result, one button per tool that makes sense next.
// The file goes there directly, without a trip through the downloads folder.

import { captureFrom } from './download.js';
import { sendTo } from './handoff.js';
import { acceptList, matchesAccept } from './accepts.js';

/** A zip only wraps files for saving. The next tool wants what is inside. */
async function unwrap(files, accept) {
  if (files.length !== 1 || !/\.zip$/i.test(files[0].name) || matchesAccept(files[0], accept)) return files;
  const { unzipSync } = await import('../vendor/fflate/browser.js');
  const entries = unzipSync(new Uint8Array(await files[0].arrayBuffer()));
  return Object.entries(entries)
    .filter(([name]) => !name.endsWith('/'))
    .map(([name, bytes]) => new File([bytes], name.split('/').pop()));
}

/**
 * The button that makes the finished file. Usually the main one, but where
 * most people want to copy the text, that is the main button instead.
 */
function saveButton(resultEl) {
  const main = resultEl.querySelector('.btn-primary');
  if (!main || !/^(Copy|Copied|Couldn’t copy)/.test(main.textContent)) return main;
  return Array.from(resultEl.querySelectorAll('button')).find((b) => b.textContent.startsWith('Download')) || null;
}

function build(section, resultEl) {
  const box = document.createElement('div');
  box.className = 'pipe-on';
  const title = document.createElement('p');
  title.className = 'pipe-on-title';
  title.textContent = 'Send the result on';
  const list = document.createElement('div');
  list.className = 'pipe-on-list';
  const note = document.createElement('p');
  note.className = 'pipe-on-note';
  note.setAttribute('role', 'status');

  for (const next of JSON.parse(section.dataset.next)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pipe-on-btn';
    btn.textContent = next.step;
    btn.addEventListener('click', async () => {
      const save = saveButton(resultEl);
      if (!save || save.disabled) {
        note.textContent = 'There is nothing to send yet. Finish the step above first.';
        return;
      }
      const buttons = Array.from(list.children);
      buttons.forEach((b) => { b.disabled = true; });
      note.textContent = 'Taking it there…';
      try {
        const accept = acceptList(next.accept);
        const files = (await unwrap(await captureFrom(save), accept)).filter((f) => matchesAccept(f, accept));
        if (!files.length) note.textContent = 'The next tool cannot read this kind of file. Save it here instead.';
        else if (files.length > 1 && !next.multiple) note.textContent = `That makes ${files.length} files, and the next tool takes one at a time. Save them, then open the one you want.`;
        else { await sendTo(next.url, files); return; }
      } catch {
        note.textContent = 'Your browser would not pass the file along. Save it, then open it in the next tool.';
      }
      buttons.forEach((b) => { b.disabled = false; });
    });
    list.append(btn);
  }
  box.append(title, list, note);
  return box;
}

/**
 * Shows the buttons whenever the result area holds something to save.
 * @returns {() => void} stops watching and takes the buttons away.
 */
export function watchResult(section, resultEl) {
  if (!section.dataset.next) return () => {};
  let box = null;
  const update = () => {
    const ready = !resultEl.hidden && saveButton(resultEl);
    if (ready && !box) {
      box = build(section, resultEl);
      resultEl.after(box);
    }
    if (box) box.hidden = !ready;
  };
  const observer = new MutationObserver(update);
  observer.observe(resultEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  // Back from the next tool, Safari and Firefox show this page as it was left.
  const back = (e) => {
    if (!e.persisted || !box) return;
    box.querySelectorAll('.pipe-on-btn').forEach((b) => { b.disabled = false; });
    box.querySelector('.pipe-on-note').textContent = '';
  };
  window.addEventListener('pageshow', back);
  update();
  return () => {
    observer.disconnect();
    window.removeEventListener('pageshow', back);
    if (box) box.remove();
  };
}
