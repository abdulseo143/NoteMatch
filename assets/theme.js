/* Light and dark theme. Follows the device until the visitor presses the button, then remembers their choice in this browser.
   Loaded in the head so the page never flashes the wrong theme. */
(function () {
  const KEY = 'notematch-theme', root = document.documentElement, device = matchMedia('(prefers-color-scheme: dark)');
  const saved = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  function paint() {
    const dark = (saved() || root.dataset.pick || (device.matches ? 'dark' : 'light')) === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    const b = document.getElementById('theme'), text = 'Switch to ' + (dark ? 'light' : 'dark') + ' theme';
    if (b) { b.hidden = false; b.setAttribute('aria-label', text); b.title = text; }
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = dark ? '#0b1a15' : '#ffffff';
  }
  paint();
  device.addEventListener('change', paint);
  addEventListener('storage', paint); // another tab changed it
  document.addEventListener('DOMContentLoaded', () => {
    paint();
    document.getElementById('theme').addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.pick = next; // still works for this page when storage is blocked
      try { localStorage.setItem(KEY, next); } catch (e) { /* storage blocked */ }
      paint();
    });
  });
})();