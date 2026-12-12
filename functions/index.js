// Cloudflare Pages only invokes this file for the root. Browsers inherit fragments.
export function onRequestGet({ request }) {
  const url = new URL(request.url);
  const languages = (request.headers.get('Accept-Language') || '')
    .toLowerCase()
    .split(',')
    .map((item) => {
      const [lang, q = '1'] = item.trim().split(/;\s*q=/);
      return { locale: lang.split('-')[0], weight: Number(q) };
    })
    .filter((x) => ['pt', 'en'].includes(x.locale) && x.weight > 0 && x.weight <= 1)
    .sort((a, b) => b.weight - a.weight);
  url.pathname = languages[0]?.locale === 'en' ? '/en/' : '/pt/';
  return new Response(null, {
    status: 302,
    headers: { Location: url.href, Vary: 'Accept-Language', 'Cache-Control': 'no-store' },
  });
}
