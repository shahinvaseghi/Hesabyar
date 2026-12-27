// Run before the first paint; Telegram's theme takes precedence over the OS.
(() => {
  const tg = window.Telegram?.WebApp;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  function syncTheme() {
    const scheme = tg?.colorScheme;
    const dark = scheme === 'dark' || (scheme !== 'light' && system.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const background = dark ? '#101827' : '#f5f7fc';
    const surface = dark ? '#192437' : '#ffffff';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
    for (const [method, color] of [['setHeaderColor', background], ['setBackgroundColor', background], ['setBottomBarColor', surface]]) {
      try { tg?.[method]?.(color); } catch { /* Older clients may not support chrome colors. */ }
    }
  }
  syncTheme();
  tg?.onEvent?.('themeChanged', syncTheme);
  system.addEventListener?.('change', syncTheme);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncTheme(); });
})();
