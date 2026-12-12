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
  const home = /^\/(pt|en)\/?$/.exec(location.pathname);
  if (home) locale = home[1];
  var hash = window.location.hash || '';
  if (/^#[sl]=/.test(hash)) {
    window.location.replace('/' + locale + '/raids' + location.search + hash);
    return;
  }
  if (!home) window.location.replace('/' + locale + '/' + location.search);
})();
