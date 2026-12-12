// Zero-JS CSP-safe image fallback handler for static Astro pages (ADR-008).
document.addEventListener(
  'error',
  function (event) {
    var img = event.target;
    if (!img || img.tagName !== 'IMG' || !img.dataset || !img.dataset.fallbackUrls) return;
    var queue = img.dataset.fallbackUrls.split('|').filter(Boolean);
    while(queue[0] && queue[0]===img.getAttribute('src'))queue.shift();
    if (queue.length === 0) {
      delete img.dataset.fallbackUrls;
      img.dispatchEvent(new CustomEvent('raidlab:image-error',{bubbles:true}));
      img.removeAttribute('srcset');
      img.src='/favicon.svg';
      return;
    }
    var next = queue.shift();
    img.dataset.fallbackUrls = queue.join('|');
    if (next && img.getAttribute('src') !== next) {
      img.setAttribute('src', next);
    }
  },
  true
);
