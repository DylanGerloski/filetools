// Working without a connection. Every page keeps what it needs once it has
// loaded, and the how-this-works page can save the whole toolbox at once.

const LIST = '/offline-kit.json';

function mb(bytes) { return `${(bytes / 1048576).toFixed(1)} MB`; }

async function readKit() {
  await navigator.serviceWorker.ready;
  return (await fetch(LIST, { cache: 'no-cache' })).json();
}

/** Saves one file as the current version has it, past any older copy the browser still holds. */
async function save(kit, cache, file) {
  const response = await fetch(`${file}?v=${kit.cache.split('-')[1]}`);
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  await cache.put(file, response);
}

/**
 * Saves this page and everything it may load later, so that "turn off your
 * Wi-Fi, it still works" is true the first time somebody opens a tool.
 */
export async function keepThisPage() {
  const kit = await readKit();
  const cache = await caches.open(kit.cache);
  // A note of which version was saved. After an update the old copies are still
  // there (see sw.js), and they must not end up mixed with new ones.
  const note = `/kept${window.location.pathname}`;
  const saved = await cache.match(note);
  if (!saved || (await saved.text()) !== kit.cache) {
    await Promise.all([LIST, ...(kit.pages[window.location.pathname] || []).map((i) => kit.files[i])].map((file) => save(kit, cache, file)));
    await cache.put(note, new Response(kit.cache));
  }
  document.documentElement.dataset.kept = 'true';
}

export async function offerOfflineKit(slot) {
  const kit = await readKit();
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn-primary';
  button.textContent = `Save all of it (${mb(kit.bytes)})`;
  const status = document.createElement('span');
  status.className = 'kit-status';
  status.setAttribute('role', 'status');
  slot.append(button, status);

  button.addEventListener('click', async () => {
    button.disabled = true;
    const cache = await caches.open(kit.cache);
    const waiting = [...kit.files];
    let done = 0;
    try {
      await Promise.all(Array.from({ length: 6 }, async () => {
        while (waiting.length) {
          const file = waiting.shift();
          await save(kit, cache, file);
          done += 1;
          status.textContent = `${done} of ${kit.files.length} files`;
        }
      }));
      status.textContent = 'Saved. You can turn off your connection and every tool still opens.';
      button.remove();
    } catch {
      status.textContent = `Stopped at ${done} of ${kit.files.length} files. Check your connection and try again.`;
      button.disabled = false;
    }
  });
}
