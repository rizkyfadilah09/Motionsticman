import type { ReelScene } from '../types/reel';

const ALLOWED_TAGS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'polygon',
  'polyline',
  'line',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'text',
  'tspan',
]);

const FORBIDDEN_ATTR_PREFIX = /^on/i;

/**
 * Strictly sanitizes AI-generated cartoon SVG markup so it is safe to decode
 * as a data:image/svg+xml image and draw onto the 2D canvas without tainting exports.
 */
export function sanitizeCartoonSvg(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw.trim();

  // Strip code fences if accidentally included
  s = s.replace(/^```(?:svg|xml)?\s*/i, '').replace(/\s*```$/i, '').trim();

  // Extract the <svg ...>...</svg> block
  const match = s.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return '';
  s = match[0];

  // Remove dangerous elements completely
  s = s.replace(/<(script|foreignObject|iframe|object|embed|style|link|meta|image|feImage)[\s\S]*?<\/\1>/gi, '');
  s = s.replace(/<(script|foreignObject|iframe|object|embed|style|link|meta|image|feImage)[^>]*\/?>/gi, '');

  // Always repair/normalize the mandatory SVG XML namespace BEFORE DOMParser runs
  // (so previously saved SVGs missing "http://" still parse & render properly!)
  s = s.replace(/\sxmlns\s*=\s*["'][^"']*["']/gi, '');
  s = s.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');

  // Use DOMParser in browser for strict tag/attribute allowlisting
  if (typeof DOMParser !== 'undefined') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(s, 'image/svg+xml');
      if (doc.querySelector('parsererror')) return '';
      const root = doc.documentElement;
      if (!root || root.tagName.toLowerCase() !== 'svg') return '';

      const cleanNode = (node: Element) => {
        const tag = node.tagName.toLowerCase();
        if (!ALLOWED_TAGS.has(tag)) {
          node.remove();
          return;
        }
        // Strip unsafe attributes
        Array.from(node.attributes).forEach((attr) => {
          const name = attr.name;
          const val = attr.value || '';
          if (FORBIDDEN_ATTR_PREFIX.test(name)) {
            node.removeAttribute(name);
            return;
          }
          if (name.toLowerCase() === 'xmlns') {
            return;
          }
          if (/href$/i.test(name) && !/^#[a-zA-Z0-9_-]+$/.test(val.trim())) {
            node.removeAttribute(name);
            return;
          }
          if (/url\s*\(/i.test(val) && !/^url\(#([a-zA-Z0-9_-]+)\)$/.test(val.trim())) {
            node.removeAttribute(name);
            return;
          }
          if (/javascript:|data:|https?:\/\//i.test(val)) {
            node.removeAttribute(name);
            return;
          }
        });

        Array.from(node.children).forEach((child) => cleanNode(child));
      };

      cleanNode(root);
      root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      if (!root.getAttribute('viewBox')) {
        root.setAttribute('viewBox', '0 0 320 320');
      }
      root.setAttribute('width', '320');
      root.setAttribute('height', '320');

      const serialized = new XMLSerializer().serializeToString(root);
      return serialized.length > 40 ? serialized : '';
    } catch {
      return '';
    }
  }

  return s;
}

const imageCache = new Map<string, HTMLImageElement>();
const loadingKeys = new Set<string>();
const readyListeners = new Set<() => void>();

export function subscribeIllustrationReady(cb: () => void): () => void {
  readyListeners.add(cb);
  return () => {
    readyListeners.delete(cb);
  };
}

function notifyListeners() {
  readyListeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  });
}

function svgToDataUrl(svgMarkup: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
}

function getOrLoadImage(rawSvg: string): HTMLImageElement | null {
  const clean = sanitizeCartoonSvg(rawSvg);
  if (!clean) return null;

  const existing = imageCache.get(clean);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return existing;
  }

  if (!loadingKeys.has(clean)) {
    loadingKeys.add(clean);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      imageCache.set(clean, img);
      loadingKeys.delete(clean);
      notifyListeners();
    };
    img.onerror = () => {
      loadingKeys.delete(clean);
    };
    img.src = svgToDataUrl(clean);
  }

  return existing && existing.complete && existing.naturalWidth > 0 ? existing : null;
}

/**
 * Pre-decodes all scene custom SVG illustrations in parallel so preview playback
 * and MediaRecorder video export render them crisply from frame 0.
 */
export async function preloadSceneIllustrations(scenes: ReelScene[]): Promise<void> {
  const tasks = scenes
    .map((s) => sanitizeCartoonSvg(s.illustrationSvg))
    .filter(Boolean)
    .map((clean) => {
      const cached = imageCache.get(clean);
      if (cached && cached.complete && cached.naturalWidth > 0) {
        return Promise.resolve();
      }
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          imageCache.set(clean, img);
          loadingKeys.delete(clean);
          resolve();
        };
        img.onerror = () => {
          loadingKeys.delete(clean);
          resolve();
        };
        img.src = svgToDataUrl(clean);
      });
    });
  await Promise.all(tasks);
}

export interface DrawIllustrationOptions {
  x: number; // pixel center X
  y: number; // pixel center Y
  size: number; // pixel width/height box
  localTime: number;
  globalTime: number;
  accentColor?: string;
}

/**
 * Draws the scene's bespoke thick-outlined cartoon SVG illustration directly onto the
 * canvas with lively sticker pop-in, subtle breathing bounce, and crisp comic framing.
 */
export function drawCustomIllustration(
  ctx: CanvasRenderingContext2D,
  svgMarkup: string | undefined,
  opts: DrawIllustrationOptions
): boolean {
  if (!svgMarkup) return false;
  const img = getOrLoadImage(svgMarkup);
  if (!img) return false;

  const { x, y, size, localTime, globalTime } = opts;

  // Snappy cartoon sticker pop-in during first 0.34s of each scene
  const enterT = Math.min(1, Math.max(0, localTime / 0.34));
  const overshoot =
    enterT < 1
      ? 1 - Math.pow(1 - enterT, 3) + Math.sin(enterT * Math.PI) * 0.14
      : 1;

  // Gentle organic breathing & float motion so the subject always feels alive!
  const floatY = Math.sin(globalTime * 2.5 + x * 0.01) * 14;
  const tilt = Math.sin(globalTime * 1.9 + y * 0.01) * 0.045;
  const breathe = 1 + Math.sin(globalTime * 3.1) * 0.025;
  const drawSize = size * overshoot * breathe;

  ctx.save();
  ctx.translate(x, y + floatY);
  ctx.rotate(tilt);

  // Soft translucent white sticker backing disk for strong figure-ground contrast on busy worlds
  ctx.save();
  ctx.globalAlpha = 0.22 * Math.min(1, enterT * 1.4);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, drawSize * 0.51, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gentle drop shadow under the cartoon sticker
  ctx.save();
  ctx.shadowColor = 'rgba(34, 28, 34, 0.24)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 12;
  ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
  ctx.restore();

  ctx.restore();
  return true;
}
