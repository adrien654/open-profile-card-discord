// Light/dark theme shared by the password page and the dashboard (same switch as the portfolio).
// Loaded synchronously in <head> so the page never flashes the wrong theme.
(() => {
  const root = document.documentElement;
  const saved = (() => { try { return localStorage.getItem('theme'); } catch { return null; } })();
  root.dataset.i18n = 'wait'; // the page appears once it is in the right language (i18n.js), or after 1.5 s
  setTimeout(() => { delete root.dataset.i18n; }, 1500);
  root.dataset.theme = saved === 'light' ? 'light' : 'dark';
  const sync = (btn) => {
    const dark = root.dataset.theme === 'dark';
    btn.setAttribute('aria-pressed', String(dark));
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  };
  const SUN = '<svg class="theme-sun" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>';
  const MOON = '<svg class="theme-moon" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M20.8 15.2A9 9 0 0 1 8.8 3.2a9 9 0 1 0 12 12Z"/></svg>';
  document.addEventListener('DOMContentLoaded', () => {
    for (const btn of document.querySelectorAll('.theme-toggle')) {
      btn.innerHTML = `${SUN}${MOON}<span class="theme-thumb" aria-hidden="true"></span>`;
      sync(btn);
      btn.addEventListener('click', () => {
        root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('theme', root.dataset.theme); } catch {}
        document.querySelectorAll('.theme-toggle').forEach(sync);
      });
    }
  });
})();
