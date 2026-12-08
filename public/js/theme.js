/* =====================================================
   ===== THÈME GLOBAL (dark mode) =====
   À charger sur TOUTES les pages.
   Applique la classe .dark au <html> dès le chargement.
   ===================================================== */
(function () {
  const html = document.documentElement;
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const savedDark = localStorage.getItem('rally_dark_mode');
  const savedAuto = localStorage.getItem('rally_auto_theme') === 'true';

  function resolveTheme() {
    if (savedAuto) return mediaQuery.matches;
    if (savedDark === 'true') return true;
    if (savedDark === 'false') return false;
    return mediaQuery.matches;
  }

  function applyTheme(isDark) {
    html.classList.toggle('dark', isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0F0A1A' : '#FF007F');
  }

  applyTheme(resolveTheme());

  // Réagit aux changements système (si auto)
  mediaQuery.addEventListener('change', () => {
    if (savedAuto) applyTheme(mediaQuery.matches);
  });
})();