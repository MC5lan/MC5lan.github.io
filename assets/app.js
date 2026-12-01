/* 主题切换 + 一点点渐进增强。整站唯一的 JS，约 1 KB。 */
(() => {
  const KEY = 'mc5lan:theme';
  const root = document.documentElement;
  const btn = document.getElementById('theme-toggle');

  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;
  } catch (_) { /* 隐私模式下忽略 */ }

  const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)');

  const isDark = () =>
    root.dataset.theme ? root.dataset.theme === 'dark' : prefersDark().matches;

  const sync = () => {
    if (!btn) return;
    btn.textContent = isDark() ? '☀' : '◐';
    btn.setAttribute('aria-pressed', String(isDark()));
    btn.setAttribute('aria-label', isDark() ? '切换到浅色' : '切换到深色');
  };

  if (btn) {
    btn.addEventListener('click', () => {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      try { localStorage.setItem(KEY, root.dataset.theme); } catch (_) {}
      sync();
    });
  }

  prefersDark().addEventListener('change', sync);
  sync();
})();
