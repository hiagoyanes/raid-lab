// Apply stored theme preference before paint and wire portal theme toggle buttons with accessible state/labels.
(function () {
  function syncToggleButtons(dark) {
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      var nextLabel = dark ? btn.getAttribute('data-label-light') : btn.getAttribute('data-label-dark');
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      if (nextLabel) {
        btn.setAttribute('aria-label', nextLabel);
        btn.setAttribute('title', nextLabel);
      }
    }
  }

  function applyTheme(dark) {
    document.documentElement.classList.toggle('dark', dark);
    syncToggleButtons(dark);
  }

  try {
    var raw = window.localStorage.getItem('raidlab_prefs_v1');
    var parsed = raw ? JSON.parse(raw) : null;
    var dark =
      parsed && typeof parsed.darkMode === 'boolean'
        ? parsed.darkMode
        : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(Boolean(dark));
  } catch {
    applyTheme(Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches));
  }

  document.addEventListener('DOMContentLoaded', function () {
    syncToggleButtons(document.documentElement.classList.contains('dark'));
  });

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-theme-toggle]') : null;
    if (!btn) return;
    var nextDark = !document.documentElement.classList.contains('dark');
    applyTheme(nextDark);
    try {
      var prevRaw = window.localStorage.getItem('raidlab_prefs_v1');
      var prev = prevRaw ? JSON.parse(prevRaw) : {};
      var nextPrefs = prev && typeof prev === 'object' ? prev : {};
      nextPrefs.darkMode = nextDark;
      window.localStorage.setItem('raidlab_prefs_v1', JSON.stringify(nextPrefs));
    } catch {
      // Ignore blocked storage.
    }
  });
})();
