// Runs on every page: the day/night switch, the live lock line, and the
// service worker that makes "works offline" true.

// --- Day shift / night shift -------------------------------------------------

const root = document.documentElement;
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>';

const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches);

const actions = document.querySelector('.header-actions');
if (actions) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'theme-toggle';
  const paint = () => {
    const next = isDark() ? 'Day shift' : 'Night shift';
    btn.innerHTML = `${isDark() ? SUN : MOON}<span>${next}</span>`;
    btn.setAttribute('aria-label', `${next}: switch to ${isDark() ? 'light' : 'dark'} colors`);
  };
  btn.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch { /* private window */ }
    paint();
  });
  systemDark.addEventListener('change', paint);
  paint();
  actions.appendChild(btn);
}

// --- The lock line -----------------------------------------------------------
// Counts, with the browser's own Performance API, every request this page has
// made to another site since the visitor first handed it something.

const lockLine = document.querySelector('[data-lock-line]');
if (lockLine && 'PerformanceObserver' in window) {
  let since = null;
  let others = 0;
  const count = document.createElement('span');
  count.className = 'lock-count';
  const paint = () => {
    count.textContent = `${others} request${others === 1 ? '' : 's'} to any other site since you started.`;
  };
  new PerformanceObserver((list) => {
    if (since === null) return;
    for (const e of list.getEntries()) {
      if (e.startTime >= since && /^https?:/.test(e.name) && new URL(e.name).origin !== window.location.origin) others += 1;
    }
    paint();
  }).observe({ type: 'resource', buffered: false });

  const start = () => {
    if (since !== null) return;
    since = performance.now();
    paint();
    lockLine.prepend(count);
  };
  ['drop', 'paste', 'change', 'input'].forEach((evt) => document.addEventListener(evt, (e) => {
    if (e.target && e.target.closest && e.target.closest('.quickopen-dialog, .window-filter-slot')) return;
    start();
  }, { capture: true }));
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('.dz-sample, .bench-try')) start();
  }, { capture: true });
  document.addEventListener('filetools:handoff', start);
}

// --- Copy buttons ------------------------------------------------------------
// Commands on the tool pages. No button is drawn where copying is impossible.

if (navigator.clipboard) {
  document.querySelectorAll('pre[data-copy]').forEach((pre) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = 'Copy';
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent);
        btn.textContent = 'Copied';
      } catch {
        btn.textContent = 'Select and copy it yourself';
      }
      setTimeout(() => { btn.textContent = 'Copy'; }, 1800);
    });
    pre.previousElementSibling.append(btn);
  });
}

// --- Offline -----------------------------------------------------------------

if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => { /* the site works without it */ });
    const slot = document.querySelector('[data-offline-kit]');
    const later = window.requestIdleCallback || ((run) => setTimeout(run, 1000));
    const thrifty = navigator.connection && navigator.connection.saveData;
    if (navigator.onLine && (slot || !thrifty)) {
      later(async () => {
        try {
          const kit = await import('./offlineKit.js');
          if (slot) kit.offerOfflineKit(slot);
          await kit.keepThisPage();
        } catch { /* offline support is an extra */ }
      }, { timeout: 5000 });
    }
  });
}
