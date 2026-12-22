// The list under a tool that puts several files together: each file with
// buttons to move it up, move it down, or leave it out.

function humanSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const BUTTONS = [['up', '↑', 'Move', ' up'], ['down', '↓', 'Move', ' down'], ['remove', '×', 'Remove', '']];

/**
 * @param {File[]} files in order.
 * @param {(files: File[]) => void} onChange gets the new order. It has already
 *   been drawn by then.
 * @returns {HTMLUListElement}
 */
export function fileList(files, onChange) {
  const list = document.createElement('ul');
  list.className = 'file-list';

  function change(i, action) {
    const next = files.slice();
    const [moved] = next.splice(i, 1);
    const to = i + { up: -1, down: 1, remove: 0 }[action];
    if (action !== 'remove') next.splice(to, 0, moved);
    files = next;
    draw();
    // The button that was pressed is gone, so put the keyboard back where it was.
    const row = list.children[Math.min(to, files.length - 1)];
    const again = row && (row.querySelector(`[data-action="${action}"]:not(:disabled)`) || row.querySelector('button:not(:disabled)'));
    if (again) again.focus();
    onChange(files);
  }

  function draw() {
    list.replaceChildren(...files.map((file, i) => {
      const row = document.createElement('li');
      row.className = 'file-row';
      const name = Object.assign(document.createElement('span'), { className: 'file-name', textContent: file.name });
      const size = Object.assign(document.createElement('span'), { className: 'file-meta', textContent: humanSize(file.size) });
      const actions = Object.assign(document.createElement('span'), { className: 'file-actions' });
      for (const [action, sign, before, after] of BUTTONS) {
        const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'btn-icon', textContent: sign });
        btn.dataset.action = action;
        btn.setAttribute('aria-label', `${before} ${file.name}${after}`);
        btn.disabled = (action === 'up' && i === 0) || (action === 'down' && i === files.length - 1);
        btn.addEventListener('click', () => change(i, action));
        actions.append(btn);
      }
      row.append(name, size, actions);
      return row;
    }));
  }
  draw();
  return list;
}
