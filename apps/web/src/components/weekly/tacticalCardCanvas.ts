// Client-side HTML5 Canvas renderer for redesigned 1080x1920 vertical phone WhatsApp / Stories cards.
import { getPokemonArtworkUrls } from '@raid-lab/data';
import type { PokemonType } from '@raid-lab/engine/types';
import { TYPE_META } from '@raid-lab/ui';
import { drawImageContain, drawMapPinIcon, drawPokemonGoBadge, loadCanvasImage } from './cardImageLoader';
import type { StudioBossKind, StudioComputedCounter } from './studioBosses';

export interface TacticalCardPayload {
  eventTitle: string;
  bossId: string;
  bossDex?: number;
  bossName: string;
  bossTypes: PokemonType[];
  bossKind: StudioBossKind;
  tierLabel: string;
  catchCp20Text: string;
  catchCp25Text: string | null;
  doubleWeakTypes: PokemonType[];
  weakTypes: PokemonType[];
  megaXlText: string;
  megaXlId: string | null;
  megaXlDex?: number;
  tacticalRule: string;
  meetingAddress: string;
  communityFooter: string;
  communityLogoDataUrl: string | null;
  settingsSummary: string;
  counters: StudioComputedCounter[];
  locale: 'pt' | 'en';
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 3 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function typeIconUrl(tp: PokemonType): string {
  return `/assets/go/types/${tp.toLowerCase()}.webp`;
}

/** Renders the redesigned 1080x1920 phone-format card onto an HTMLCanvasElement. */
export async function renderTacticalCardCanvas(payload: TacticalCardPayload): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isMax = payload.bossKind === 'dynamax' || payload.bossKind === 'gigantamax';
  const accentColor = isMax ? '#EC4899' : (TYPE_META[payload.bossTypes[0]]?.color ?? '#0E7C6B');
  const secondaryColor = isMax
    ? '#7C3AED'
    : (TYPE_META[payload.bossTypes[1] ?? payload.bossTypes[0]]?.color ?? '#0369A1');

  // Preload all needed images in parallel (CORS-safe with local /sprites/ fallback)
  const uniqueTypes = new Set<PokemonType>([
    ...payload.bossTypes,
    ...payload.doubleWeakTypes,
    ...payload.weakTypes,
    ...payload.counters.map((c) => c.fastMoveType),
    ...payload.counters.map((c) => c.chargedMoveType),
  ]);

  const [bossImg, megaImg, communityLogoImg, counterImgs, typeEntries] = await Promise.all([
    loadCanvasImage(getPokemonArtworkUrls(payload.bossId, payload.bossDex)),
    payload.megaXlId
      ? loadCanvasImage(getPokemonArtworkUrls(payload.megaXlId, payload.megaXlDex))
      : Promise.resolve(null),
    payload.communityLogoDataUrl ? loadCanvasImage([payload.communityLogoDataUrl]) : Promise.resolve(null),
    Promise.all(payload.counters.map((c) => loadCanvasImage(getPokemonArtworkUrls(c.pokemonId, c.dex)))),
    Promise.all([...uniqueTypes].map(async (tp) => [tp, await loadCanvasImage([typeIconUrl(tp)])] as const)),
  ]);
  const typeImgMap = new Map<PokemonType, HTMLImageElement | null>(typeEntries);

  // 1. Atmospheric dark backdrop tinted by Boss type / Dynamax magenta
  ctx.fillStyle = '#091015';
  ctx.fillRect(0, 0, W, H);

  const topWash = ctx.createLinearGradient(0, 0, W, 720);
  topWash.addColorStop(0, `${accentColor}44`);
  topWash.addColorStop(0.55, `${secondaryColor}26`);
  topWash.addColorStop(1, 'rgba(9, 16, 21, 0)');
  ctx.fillStyle = topWash;
  ctx.fillRect(0, 0, W, 720);

  // Subtle decorative pokéball arc in top-right
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(920, 290, 220, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(920, 290, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 2. Top Brand Bar: Pokémon GO Logo (left) + Community Logo (right)
  drawPokemonGoBadge(ctx, 56, 44);

  if (communityLogoImg) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    drawRoundedRect(ctx, W - 284, 44, 228, 92, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawImageContain(ctx, communityLogoImg, W - 270, 54, 200, 72);
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    drawRoundedRect(ctx, W - 246, 58, 190, 56, 28);
    ctx.fill();
    ctx.fillStyle = '#E8F3F4';
    ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RaidLab', W - 151, 86);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  // Event Title Banner Pill
  ctx.fillStyle = isMax ? '#BE185D' : '#0E7C6B';
  drawRoundedRect(ctx, 56, 156, W - 112, 58, 29);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(truncateText(ctx, payload.eventTitle.toUpperCase(), W - 160), W / 2, 194);
  ctx.textAlign = 'left';

  // 3. Hero Boss Card (with large Boss Pokémon Artwork + Catch CP + Type Weakness Icons)
  const heroTop = 236;
  const heroH = 368;
  ctx.fillStyle = 'rgba(17, 28, 34, 0.92)';
  drawRoundedRect(ctx, 56, heroTop, W - 112, heroH, 32);
  ctx.fill();
  ctx.strokeStyle = `${accentColor}66`;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Radial glow behind Boss Artwork on the right
  const bossGlow = ctx.createRadialGradient(840, heroTop + 184, 24, 840, heroTop + 184, 175);
  bossGlow.addColorStop(0, `${accentColor}66`);
  bossGlow.addColorStop(1, 'rgba(17, 28, 34, 0)');
  ctx.fillStyle = bossGlow;
  ctx.beginPath();
  ctx.arc(840, heroTop + 184, 175, 0, Math.PI * 2);
  ctx.fill();

  if (bossImg) {
    drawImageContain(ctx, bossImg, 682, heroTop + 26, 316, 316);
  }

  // Tier / Dynamax pill
  ctx.fillStyle = isMax ? 'rgba(236, 72, 153, 0.22)' : 'rgba(45, 212, 191, 0.16)';
  drawRoundedRect(ctx, 92, heroTop + 30, 290, 38, 19);
  ctx.fill();
  ctx.fillStyle = isMax ? '#F9A8D4' : '#5EEAD4';
  ctx.font = '800 20px "JetBrains Mono", monospace';
  ctx.fillText(truncateText(ctx, payload.tierLabel.toUpperCase(), 262), 112, heroTop + 56);

  // Boss Name
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(truncateText(ctx, payload.bossName, 565), 92, heroTop + 128);

  // Boss Types (icons)
  let typeX = 92;
  for (const tp of payload.bossTypes) {
    const tImg = typeImgMap.get(tp);
    if (tImg) ctx.drawImage(tImg, typeX, heroTop + 146, 34, 34);
    typeX += 44;
  }

  // Catch CP (100% IV)
  ctx.fillStyle = '#96B1B4';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(payload.locale === 'pt' ? 'PC DE CAPTURA' : 'CATCH CP', 92, heroTop + 216);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 24px "JetBrains Mono", monospace';
  ctx.fillText(payload.catchCp20Text, 92, heroTop + 248);
  if (payload.catchCp25Text) {
    ctx.fillStyle = '#93C5FD';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(payload.catchCp25Text, 92, heroTop + 278);
  }

  // Weaknesses with real circular Type icons
  const weakY = heroTop + 318;
  let wx = 92;
  ctx.fillStyle = '#96B1B4';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  const weakLabel = payload.locale === 'pt' ? 'FRAQUEZAS:' : 'WEAK TO:';
  ctx.fillText(weakLabel, wx, weakY + 18);
  wx += ctx.measureText(weakLabel).width + 14;

  const drawWeakGroup = (types: PokemonType[], badge: string, bg: string) => {
    if (types.length === 0) return;
    ctx.fillStyle = bg;
    drawRoundedRect(ctx, wx, weakY - 4, 68, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(badge, wx + 34, weakY + 18);
    ctx.textAlign = 'left';
    wx += 76;
    for (const tp of types.slice(0, 5)) {
      const tImg = typeImgMap.get(tp);
      if (tImg) ctx.drawImage(tImg, wx, weakY - 4, 32, 32);
      wx += 38;
    }
    wx += 10;
  };
  drawWeakGroup(payload.doubleWeakTypes, '2.56×', '#BE123C');
  drawWeakGroup(payload.weakTypes, '1.6×', '#B45309');

  // 4. Visual 2-Column Counters Grid (with Pokémon Images & Move Type Icons)
  const gridHeaderY = 648;
  ctx.fillStyle = '#E8F3F4';
  ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
  const countersTitle =
    payload.locale === 'pt' ? `TOP ${payload.counters.length} COUNTERS` : `TOP ${payload.counters.length} COUNTERS`;
  ctx.fillText(countersTitle, 64, gridHeaderY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#96B1B4';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(truncateText(ctx, payload.settingsSummary, 560), W - 64, gridHeaderY);
  ctx.textAlign = 'left';

  const count = payload.counters.length;
  const rows = Math.ceil(count / 2);
  const gridTop = 672;
  const colGap = 20;
  const rowGap = count > 6 ? 16 : 22;
  const cardW = (W - 112 - colGap) / 2;
  const cardH = count > 6 ? 174 : 230;

  payload.counters.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = 56 + col * (cardW + colGap);
    const cy = gridTop + row * (cardH + rowGap);
    const cTypeColor = TYPE_META[c.primaryType]?.color ?? '#0EA5E9';

    // Card tile
    ctx.fillStyle = 'rgba(20, 33, 40, 0.94)';
    drawRoundedRect(ctx, cx, cy, cardW, cardH, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Left type accent bar
    ctx.fillStyle = cTypeColor;
    drawRoundedRect(ctx, cx, cy + 18, 7, cardH - 36, 4);
    ctx.fill();

    // Rank pill
    ctx.fillStyle = idx === 0 ? '#F59E0B' : idx <= 2 ? '#0E7C6B' : '#334155';
    drawRoundedRect(ctx, cx + 18, cy + 16, 48, 28, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`#${c.rank}`, cx + 42, cy + 36);
    ctx.textAlign = 'left';

    // Counter Pokémon Image
    const spriteSize = count > 6 ? 96 : 122;
    const spriteY = cy + Math.round((cardH - spriteSize) / 2) + 10;
    const cImg = counterImgs[idx];
    if (cImg) {
      drawImageContain(ctx, cImg, cx + 18, spriteY, spriteSize, spriteSize);
    }

    // Text block on right of sprite
    const tx = cx + 26 + spriteSize;
    const maxTw = cardW - (tx - cx) - 18;
    const badgeTag = c.isMega ? 'MEGA' : c.isGmax ? 'G-MAX' : c.isShadow ? 'SHADOW' : '';
    if (badgeTag) {
      ctx.fillStyle = c.isMega || c.isGmax ? '#BE185D' : '#6D28D9';
      drawRoundedRect(ctx, tx, cy + 16, 86, 26, 9);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(badgeTag, tx + 43, cy + 34);
      ctx.textAlign = 'left';
    }

    const nameY = cy + (badgeTag ? 72 : 58);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${count > 6 ? 25 : 28}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(truncateText(ctx, c.name, maxTw), tx, nameY);

    // Fast Move with type icon
    const fastY = nameY + (count > 6 ? 32 : 42);
    const fastIcon = typeImgMap.get(c.fastMoveType);
    if (fastIcon) ctx.drawImage(fastIcon, tx, fastY - 19, 24, 24);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 ${count > 6 ? 20 : 22}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(truncateText(ctx, c.fastMove, maxTw - 32), tx + 32, fastY);

    // Charged Move with type icon
    const chargedY = fastY + (count > 6 ? 32 : 40);
    const chargedIcon = typeImgMap.get(c.chargedMoveType);
    if (chargedIcon) ctx.drawImage(chargedIcon, tx, chargedY - 19, 24, 24);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 ${count > 6 ? 20 : 22}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(truncateText(ctx, c.chargedMove, maxTw - 32), tx + 32, chargedY);
  });

  // 5. Simplified Bottom Info Strip (Mega XL / Tip + Meeting Address)
  let bottomY = gridTop + rows * (cardH + rowGap) + 12;
  const tipH = 128;
  ctx.fillStyle = 'rgba(20, 33, 40, 0.94)';
  drawRoundedRect(ctx, 56, bottomY, W - 112, tipH, 24);
  ctx.fill();
  ctx.strokeStyle = isMax ? 'rgba(236, 72, 153, 0.45)' : 'rgba(190, 24, 93, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  let tipTextX = 86;
  if (!isMax && megaImg) {
    drawImageContain(ctx, megaImg, 76, bottomY + 16, 96, 96);
    tipTextX = 190;
  }

  ctx.fillStyle = '#F472B6';
  ctx.font = '800 21px "JetBrains Mono", monospace';
  const tipTitle = isMax
    ? payload.locale === 'pt'
      ? 'DICA TÁTICA MAX'
      : 'MAX BATTLE TIP'
    : `${payload.locale === 'pt' ? 'MEGA P/ DOCE GG' : 'MEGA FOR CANDY XL'}: ${payload.megaXlText}`;
  ctx.fillText(truncateText(ctx, tipTitle, W - tipTextX - 76), tipTextX, bottomY + 46);

  ctx.fillStyle = '#E8F3F4';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(truncateText(ctx, payload.tacticalRule, W - tipTextX - 76), tipTextX, bottomY + 92);

  bottomY += tipH + 18;

  // Optional Meeting Address Banner
  if (payload.meetingAddress.trim()) {
    const addrH = 82;
    ctx.fillStyle = 'rgba(14, 124, 107, 0.24)';
    drawRoundedRect(ctx, 56, bottomY, W - 112, addrH, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    drawMapPinIcon(ctx, 102, bottomY + 40, 18, '#2DD4BF');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(truncateText(ctx, payload.meetingAddress.trim(), W - 196), 136, bottomY + 50);
  }

  // 6. Clean Footer
  ctx.fillStyle = '#96B1B4';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${payload.communityFooter}  ·  raid-lab.pages.dev`, W / 2, H - 44);
  ctx.textAlign = 'left';

  return canvas;
}

/** Renders the card and returns a PNG data URL for live preview. */
export async function renderTacticalCardDataUrl(payload: TacticalCardPayload): Promise<string | null> {
  const canvas = await renderTacticalCardCanvas(payload);
  if (!canvas) return null;
  try {
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

/** Renders and triggers browser download of the 1080x1920 PNG card. */
export async function downloadTacticalCardPng(payload: TacticalCardPayload): Promise<void> {
  const dataUrl = await renderTacticalCardDataUrl(payload);
  if (!dataUrl) return;
  const link = document.createElement('a');
  const slug = payload.bossName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  link.download = `raidlab-${slug || 'card'}.png`;
  link.href = dataUrl;
  link.click();
}
