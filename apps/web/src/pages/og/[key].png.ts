import sharp from 'sharp';
import { TRANSLATIONS } from '@raid-lab/i18n';
import snapshot from '@raid-lab/data/live-events.json';
import { buildStudioBossOptions } from '../../components/weekly/studioBosses';
export function getStaticPaths() {
  return (['pt', 'en'] as const).flatMap((locale) => {
    const bosses = buildStudioBossOptions(snapshot, locale);
    return [
      { name: TRANSLATIONS[locale].weekly.planTitle, key: 'week' },
      ...bosses.map((b) => ({ name: b.name, key: b.kind + '-' + b.id })),
    ].map((b) => ({
      params: { key: locale + '-' + b.key },
      props: { title: b.name, subtitle: TRANSLATIONS[locale].field.brief },
    }));
  });
}
export async function GET({ props }: { props: { title: string; subtitle: string } }) {
  const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#0e1a1c"/><circle cx="1040" cy="100" r="260" stroke="#18474a" stroke-width="72" fill="none"/><g font-family="sans-serif" font-weight="bold"><text x="78" y="128" fill="#64f3d0" font-size="46">RaidLab</text><text x="78" y="334" fill="#fff" font-size="' +
    Math.min(76, Math.floor(1660 / props.title.length)) +
    '">' +
    escape(props.title) +
    '</text><text x="78" y="480" fill="#78d7ff" font-size="38">' +
    escape(props.subtitle) +
    '</text></g></svg>';
  return new Response(new Uint8Array(await sharp(Buffer.from(svg)).png().toBuffer()), {
    headers: { 'Content-Type': 'image/png' },
  });
}
