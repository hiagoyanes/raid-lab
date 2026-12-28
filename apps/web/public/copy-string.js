// Zero-JS CSP-safe 1-click copy handler for static Astro pages (Weekly Search Strings).
document.addEventListener('click', function (event) {
  var target = event.target;
  if (!target || typeof target.closest !== 'function') return;
  var btn = target.closest('[data-copy-text]');
  if (!btn) return;
  var text = btn.getAttribute('data-copy-text');
  if (!text || !navigator.clipboard) return;
  var original = btn.dataset.originalLabel || btn.textContent;
  btn.dataset.originalLabel = original;
  var copiedLabel = btn.getAttribute('data-copied-label') || original;
  navigator.clipboard
    .writeText(text)
    .then(function () {
      if (btn._copyResetTimer) window.clearTimeout(btn._copyResetTimer);
      btn.textContent = copiedLabel;
      btn._copyResetTimer = window.setTimeout(function () {
        btn.textContent = original;
        btn._copyResetTimer = 0;
      }, 1800);
    })
    .catch(function () {});
});
