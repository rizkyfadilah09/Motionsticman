import type { ReelScene, TimedSceneSpan, WordTiming } from '../types/reel';

/**
 * Cleans narration text for captions following the stick-figure skill rules:
 * - Lowercase, 1-2 words at a time
 * - No em dashes or extra punctuation
 * - KEEPS decimal commas, thousand dots inside numbers, and % signs intact (e.g. "5,7", "5.729.876", "3,5%")
 */
export function cleanCaptionWord(raw: string): string {
  // Replace em/en dashes with space first
  let s = raw.replace(/[—–]/g, ' ').trim();
  // Remove leading/trailing punctuation EXCEPT %
  s = s.replace(/^[^\p{L}\p{N}%]+|[^\p{L}\p{N}%]+$/gu, '');
  // Keep commas/dots ONLY when surrounded by digits (e.g. 5,7 or 1.000)
  s = s.replace(/[^\p{L}\p{N}%.,\s-]/gu, '');
  // Remove commas/dots not sandwiched between digits
  s = s.replace(/(?<!\d)[.,]|[.,](?!\d)/g, '');
  return s.toLowerCase().trim();
}

export interface CaptionChunk {
  text: string;
  start: number;
  end: number;
}

/**
 * Computes evenly distributed or weighted word timings for a scene narration
 * so captions animate smoothly word-by-word synced to real audio duration.
 */
export function computeWordTimings(narration: string, duration: number): WordTiming[] {
  const tokens = narration
    .replace(/[—–]/g, ' ')
    .split(/\s+/)
    .map((t) => cleanCaptionWord(t))
    .filter(Boolean);

  if (tokens.length === 0) return [];

  const padStart = 0.08;
  const padEnd = Math.min(0.25, duration * 0.08);
  const usable = Math.max(0.5, duration - padStart - padEnd);

  // Weight slightly by word length and punctuation pauses
  const weights = tokens.map((w) => {
    const base = Math.max(2, Math.min(12, w.length));
    return base * 0.65 + 2.5;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  let cursor = padStart;
  return tokens.map((word, idx) => {
    const share = (weights[idx] / totalWeight) * usable;
    const start = cursor;
    const end = cursor + share;
    cursor = end;
    return { word, start, end };
  });
}

/**
 * Groups word timings into punchy 1 to 2 word caption chunks per skill spec.
 */
export function buildCaptionChunks(scene: ReelScene): CaptionChunk[] {
  const timings =
    scene.wordTimings && scene.wordTimings.length > 0
      ? scene.wordTimings
      : computeWordTimings(scene.narration, scene.duration);

  if (timings.length === 0) return [];

  const chunks: CaptionChunk[] = [];
  let i = 0;
  while (i < timings.length) {
    const first = timings[i];
    const next = timings[i + 1];
    // Pair short words into 2-word captions; long words (10+ chars) stand alone
    if (next && first.word.length + next.word.length <= 13) {
      chunks.push({
        text: `${first.word} ${next.word}`,
        start: first.start,
        end: next.end,
      });
      i += 2;
    } else {
      chunks.push({
        text: first.word,
        start: first.start,
        end: first.end,
      });
      i += 1;
    }
  }
  return chunks;
}

/**
 * Computes sentence-aligned scene spans (analogous to tools/spans.py T(i), TE(i)).
 */
export function computeTimelineSpans(scenes: ReelScene[]): {
  spans: TimedSceneSpan[];
  totalDuration: number;
} {
  let cursor = 0;
  const spans: TimedSceneSpan[] = scenes.map((scene, index) => {
    const alignedDur =
      typeof scene.start === 'number' &&
      typeof scene.end === 'number' &&
      scene.end > scene.start
        ? scene.end - scene.start
        : 0;
    const dur = Math.max(0.6, scene.audioDuration || alignedDur || scene.duration || 4.0);
    const start = cursor;
    const end = start + dur;
    cursor = end;
    return { scene, index, start, end };
  });
  return { spans, totalDuration: cursor };
}

export function findActiveSpan(
  spans: TimedSceneSpan[],
  time: number
): TimedSceneSpan | null {
  if (spans.length === 0) return null;
  const clamped = Math.max(0, time);
  for (let i = 0; i < spans.length; i++) {
    if (clamped < spans[i].end) return spans[i];
  }
  return spans[spans.length - 1];
}

/**
 * Renders the Poppins Bold 1-2 word lowercase caption ~70% down on 1080x1920 virtual canvas.
 */
export function drawCaptionOverlay(
  ctx: CanvasRenderingContext2D,
  scene: ReelScene,
  localTime: number,
  W: number,
  H: number
) {
  const chunks = buildCaptionChunks(scene);
  const active = chunks.find((c) => localTime >= c.start && localTime <= c.end);
  if (!active) return;

  const progress = Math.max(0, Math.min(1, (localTime - active.start) / Math.max(0.12, active.end - active.start)));
  // Snappy pop-in scale in the first 12% of the caption chunk
  const popScale = progress < 0.16 ? 0.84 + Math.sin((progress / 0.16) * (Math.PI / 2)) * 0.2 : 1.0;

  const cy = H * 0.725; // ~1392px on 1920 height
  ctx.save();
  ctx.translate(W / 2, cy);
  ctx.scale(popScale, popScale);

  ctx.font = '800 84px "Poppins", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  // Soft drop shadow for extra readability on bright backgrounds
  ctx.save();
  ctx.translate(0, 10);
  ctx.strokeStyle = 'rgba(34, 28, 34, 0.35)';
  ctx.lineWidth = 22;
  ctx.strokeText(active.text, 0, 0);
  ctx.restore();

  // Thick comic ink outline
  ctx.strokeStyle = '#221c22';
  ctx.lineWidth = 20;
  ctx.strokeText(active.text, 0, 0);

  // Pure white fill
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(active.text, 0, 0);

  ctx.restore();
}

/**
 * Draws the formal kinetic science tag (e.g. "100°C", "H₂O", "365 hari") near the top safe area.
 */
export function drawKineticTag(
  ctx: CanvasRenderingContext2D,
  tag: string,
  accentColor: string,
  localTime: number,
  duration: number,
  W: number
) {
  const clean = tag.replace(/[—–]/g, '').trim();
  if (!clean) return;

  const enter = Math.min(1, localTime / 0.28);
  const exit = localTime > duration - 0.3 ? Math.max(0, (duration - localTime) / 0.3) : 1;
  const eased = 1 - Math.pow(1 - enter, 3);
  const scale = (0.65 + 0.35 * eased) * (0.85 + 0.15 * exit);
  const alpha = Math.min(eased, exit);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(W / 2, 275 + Math.sin(localTime * 3.2) * 5);
  ctx.scale(scale, scale);

  ctx.font = '800 44px "Poppins", system-ui, sans-serif';
  const textWidth = ctx.measureText(clean).width;
  const padX = 42;
  const boxW = Math.max(180, textWidth + padX * 2);
  const boxH = 84;
  const rx = -boxW / 2;
  const ry = -boxH / 2;

  // Hard cartoon shadow
  ctx.fillStyle = '#221c22';
  roundRect(ctx, rx + 7, ry + 8, boxW, boxH, 24);
  ctx.fill();

  // Vibrant badge body
  ctx.fillStyle = accentColor || '#FACC15';
  roundRect(ctx, rx, ry, boxW, boxH, 24);
  ctx.fill();

  ctx.lineWidth = 8;
  ctx.strokeStyle = '#221c22';
  ctx.stroke();

  // Choose dark or white ink based on perceived luminance
  ctx.fillStyle = isLightHex(accentColor) ? '#221c22' : '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clean, 0, 3);

  ctx.restore();
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function isLightHex(hex: string): boolean {
  const c = (hex || '#FACC15').replace('#', '');
  if (c.length !== 6) return true;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
}
