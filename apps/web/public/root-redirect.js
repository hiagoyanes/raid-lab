// Root entry redirect: preserves legacy #s= simulation links and routes by preferred locale.
(function () {
  var locale = 'pt';
  try {
    var raw = window.localStorage.getItem('raidlab_prefs_v1');
    var parsed = raw ? JSON.parse(raw) : null;
    if (parsed && (parsed.locale === 'pt' || parsed.locale === 'en')) {
      locale = parsed.locale;
    } else if (navigator.language && !navigator.language.toLowerCase().startsWith('pt')) {
      locale = 'en';
    }
  } catch {
    if (typeof navigator !== 'undefined' && navigator.language && !navigator.language.toLowerCase().startsWith('pt')) {
      locale = 'en';
    }
  }
  var hash = window.location.hash || '';
  if (hash.indexOf('#s=') === 0 || hash.indexOf('#l=') === 0) {
    window.location.replace('/' + locale + '/raids' + hash);
    return;
  }
  window.location.replace('/' + locale + '/');
})();
