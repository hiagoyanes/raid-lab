// CSP-safe local file reader, CORS-safe canvas image loader, and vector badge drawers for Card PNG Studio.

const ALLOWED_LOGO_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']);
const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const imageCache = new Map<string, HTMLImageElement | null>();

export function validateCommunityLogoFile(file: File): { ok: true } | { ok: false; reason: 'type' | 'size' } {
  if (!ALLOWED_LOGO_TYPES.has(file.type)) return { ok: false, reason: 'type' };
  if (file.size > MAX_LOGO_BYTES) return { ok: false, reason: 'size' };
  return { ok: true };
}

/** Reads an uploaded file as a CSP-safe data: URL (never blob:). */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
      } else {
        reject(new Error('Invalid image data URL'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

function loadSingleImage(url: string, timeoutMs: number): Promise<HTMLImageElement | null> {
  if (imageCache.has(url)) return Promise.resolve(imageCache.get(url) ?? null);
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      imageCache.set(url, result);
      resolve(result);
    };
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    if (/^https?:\/\//i.test(url)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = url;
  });
}

/** Tries candidate URLs in order and returns the first loaded HTMLImageElement (same-origin safe). */
export async function loadCanvasImage(urls: string[], timeoutMs = 4500): Promise<HTMLImageElement | null> {
  for (const url of urls) {
    if (!url) continue;
    const loaded = await loadSingleImage(url, timeoutMs);
    if (loaded) return loaded;
  }
  return null;
}

/** Draw an image aspect-fitted inside a target box. */
export function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  maxW: number,
  maxH: number
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.min(maxW / iw, maxH / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, x + (maxW - dw) / 2, y + (maxH - dh) / 2, dw, dh);
}

/** Standalone fan-project signature. */
export function drawRaidLabBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.font = '800 54px "Plus Jakarta Sans",system-ui,sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#70E3CE';
  ctx.fillText('RaidLab', x, y + 8);
  ctx.restore();
}

/** Draws a crisp vector map-pin icon for the meeting location strip. */
export function drawMapPinIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.3, r * 0.72, Math.PI, 0, false);
  ctx.quadraticCurveTo(cx + r * 0.72, cy + r * 0.35, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.72, cy + r * 0.35, cx - r * 0.72, cy - r * 0.3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0B1217';
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.3, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
