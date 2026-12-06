// Pure client-side HTML5 Canvas renderer for 1080x1920 vertical WhatsApp / Stories / Campfire tactical cards.

export interface TacticalCardCounterRow {
  rank: number;
  name: string;
  fastMove: string;
  chargedMove: string;
  edps: string;
  ttw: string;
  isShadow: boolean;
  isMega: boolean;
}

export interface TacticalCardPayload {
  eventTitle: string;
  bossName: string;
  tierLabel: string;
  passVerdictLabel: string;
  weaknessLine: string;
  megaXlText: string;
  tacticalRule: string;
  searchString: string;
  communityFooter: string;
  settingsSummary: string;
  counters: TacticalCardCounterRow[];
  locale: 'pt' | 'en';
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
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

/** Render a vertical 1080x1920 GO-Tactile Clean PNG card and trigger browser download. */
export function downloadTacticalCardPng(payload: TacticalCardPayload): void {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background canvas (GO-Tactile Clean Dark)
  ctx.fillStyle = '#0B1315';
  ctx.fillRect(0, 0, W, H);
  const wash = ctx.createLinearGradient(0, 0, 0, 480);
  wash.addColorStop(0, 'rgba(14, 124, 107, 0.28)');
  wash.addColorStop(1, 'rgba(11, 19, 21, 0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, 480);

  // Header Event Pill
  ctx.fillStyle = '#0E7C6B';
  drawRoundedRect(ctx, 64, 58, 952, 64, 32);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(truncateText(ctx, payload.eventTitle.toUpperCase(), 880), W / 2, 100);

  // Boss Title Card
  ctx.textAlign = 'left';
  ctx.fillStyle = '#111C1F';
  drawRoundedRect(ctx, 64, 146, 952, 238, 28);
  ctx.fill();
  ctx.strokeStyle = '#23383D';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#2DD4BF';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(`${payload.tierLabel}  ·  ${payload.passVerdictLabel}`, 104, 198);

  ctx.fillStyle = '#E8F3F4';
  ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(truncateText(ctx, payload.bossName, 870), 104, 266);

  ctx.fillStyle = '#96B1B4';
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(truncateText(ctx, payload.weaknessLine, 870), 104, 316);

  ctx.fillStyle = '#6EE7B7';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(truncateText(ctx, payload.settingsSummary, 870), 104, 358);

  // Top Counters Table Card
  const rowCount = payload.counters.length;
  const rowHeight = rowCount > 8 ? 82 : 96;
  const tableTop = 412;
  const tableHeight = 76 + rowCount * rowHeight + 24;

  ctx.fillStyle = '#111C1F';
  drawRoundedRect(ctx, 64, tableTop, 952, tableHeight, 28);
  ctx.fill();
  ctx.strokeStyle = '#23383D';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#96B1B4';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  const hdrTitle = payload.locale === 'pt' ? `TOP ${rowCount} COUNTERS` : `TOP ${rowCount} COUNTERS`;
  ctx.fillText(hdrTitle, 104, tableTop + 50);
  ctx.textAlign = 'right';
  ctx.fillText('eDPS  /  TTW', 976, tableTop + 50);
  ctx.textAlign = 'left';

  payload.counters.forEach((c, idx) => {
    const y = tableTop + 76 + idx * rowHeight;
    if (idx % 2 === 0) {
      ctx.fillStyle = '#17262A';
      drawRoundedRect(ctx, 88, y, 904, rowHeight - 10, 16);
      ctx.fill();
    }

    // Rank
    ctx.fillStyle = idx === 0 ? '#FBBF24' : idx <= 2 ? '#2DD4BF' : '#96B1B4';
    ctx.font = '800 30px "JetBrains Mono", monospace';
    ctx.fillText(`#${c.rank}`, 108, y + (rowHeight - 10) / 2 + 10);

    // Name + Moves
    ctx.fillStyle = '#E8F3F4';
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    const tag = c.isMega ? ' [MEGA]' : c.isShadow ? ' [SHADOW]' : '';
    ctx.fillText(truncateText(ctx, `${c.name}${tag}`, 540), 186, y + 34);

    ctx.fillStyle = '#96B1B4';
    ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(truncateText(ctx, `${c.fastMove} + ${c.chargedMove}`, 540), 186, y + 66);

    // eDPS + TTW
    ctx.textAlign = 'right';
    ctx.fillStyle = '#2DD4BF';
    ctx.font = '800 30px "JetBrains Mono", monospace';
    ctx.fillText(c.edps, 968, y + 36);

    ctx.fillStyle = '#96B1B4';
    ctx.font = '600 21px "JetBrains Mono", monospace';
    ctx.fillText(c.ttw, 968, y + 66);
    ctx.textAlign = 'left';
  });

  // Mega XL + 1-Line Tactical Rule Box
  const infoTop = Math.min(1440, tableTop + tableHeight + 28);
  ctx.fillStyle = '#17262A';
  drawRoundedRect(ctx, 64, infoTop, 952, 166, 24);
  ctx.fill();
  ctx.strokeStyle = '#BE185D';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#F472B6';
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  const megaLabel = payload.locale === 'pt' ? 'MEGA PARA DOCE GG:' : 'MEGA FOR CANDY XL:';
  ctx.fillText(megaLabel, 100, infoTop + 48);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(truncateText(ctx, payload.megaXlText, 580), 390, infoTop + 48);

  ctx.fillStyle = '#E8F3F4';
  ctx.font = '600 25px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(truncateText(ctx, payload.tacticalRule, 880), 100, infoTop + 114);

  // Search String Box
  const strTop = infoTop + 190;
  ctx.fillStyle = '#111C1F';
  drawRoundedRect(ctx, 64, strTop, 952, 128, 22);
  ctx.fill();
  ctx.strokeStyle = '#0E7C6B';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#96B1B4';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  const strLabel = payload.locale === 'pt' ? 'STRING DE BUSCA NO JOGO:' : 'IN-GAME SEARCH STRING:';
  ctx.fillText(strLabel, 100, strTop + 42);

  ctx.fillStyle = '#2DD4BF';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(truncateText(ctx, payload.searchString, 880), 100, strTop + 92);

  // Footer
  ctx.fillStyle = '#96B1B4';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${payload.communityFooter}  ·  raid-lab.pages.dev`, W / 2, H - 48);

  const link = document.createElement('a');
  const slug = payload.bossName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  link.download = `raidlab-${slug || 'card'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
