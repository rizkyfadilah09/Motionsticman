import type { ReelProject, ReelScene, TimedSceneSpan } from '../types/reel';
import { drawCaptionOverlay, drawKineticTag, findActiveSpan } from './captionEngine';
import { drawScienceDiagram } from './diagramRenderer';
import { drawEnvironment } from './envRenderer';
import { drawCustomIllustration } from './illustrationRenderer';
import { drawProp } from './propRenderer';
import { drawInteractionFx, drawStickCharacter } from './stickRenderer';

export const VIRTUAL_W = 1080;
export const VIRTUAL_H = 1920;

export interface RenderOptions {
  showSafeArea?: boolean;
  speechLevel?: number;
}

function drawImpactBurst(
  ctx: CanvasRenderingContext2D,
  progress: number, // 0..1
  accentColor: string,
  W: number,
  H: number
) {
  if (progress <= 0 || progress >= 1) return;

  ctx.save();
  // Brief white cartoon flash
  if (progress < 0.28) {
    ctx.fillStyle = `rgba(255, 255, 255, ${(1 - progress / 0.28) * 0.42})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Comic star burst ring around center-upper focal zone
  const cx = W * 0.5;
  const cy = H * 0.42;
  const rInner = 60 + progress * 240;
  const rOuter = rInner + 55 * (1 - progress * 0.55);
  const rays = 12;

  ctx.translate(cx, cy);
  ctx.rotate(progress * 0.35);
  ctx.globalAlpha = Math.max(0, 1 - progress);
  ctx.fillStyle = accentColor || '#FACC15';
  ctx.strokeStyle = '#221c22';
  ctx.lineWidth = 7;

  ctx.beginPath();
  for (let i = 0; i < rays * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i * Math.PI) / rays;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawSceneContent(
  ctx: CanvasRenderingContext2D,
  scene: ReelScene,
  localTime: number,
  globalTime: number,
  speechLevel: number
) {
  const dur = Math.max(0.6, scene.audioDuration || scene.duration || 4);
  const p = Math.max(0, Math.min(1, localTime / dur));

  // Smooth camera motion + handheld organic drift
  let camZoom = 1.03;
  let camX = 0;
  let camY = 0;

  switch (scene.cameraMove) {
    case 'push_in':
      camZoom = 1.0 + p * 0.085;
      break;
    case 'pull_out':
      camZoom = 1.09 - p * 0.075;
      break;
    case 'pan_left':
      camZoom = 1.07;
      camX = 28 - p * 56;
      break;
    case 'pan_right':
      camZoom = 1.07;
      camX = -28 + p * 56;
      break;
    case 'bounce_zoom':
      camZoom = 1.02 + Math.sin(p * Math.PI) * 0.085 + Math.sin(localTime * 5) * 0.012;
      break;
    case 'float':
      camZoom = 1.045;
      camY = Math.sin(localTime * 1.9) * 14;
      break;
  }

  // Gentle handheld drift (constant life!)
  camX += Math.sin(globalTime * 1.7) * 6;
  camY += Math.cos(globalTime * 1.3) * 5;

  // Impact shake
  let impactProgress = 0;
  if (scene.impactAt && scene.impactAt > 0) {
    const impactTime = scene.impactAt * dur;
    const delta = localTime - impactTime;
    if (delta >= 0 && delta < 0.45) {
      impactProgress = delta / 0.45;
      const shake = (1 - impactProgress) * 20;
      camX += Math.sin(delta * 92) * shake;
      camY += Math.cos(delta * 78) * shake * 0.7;
    }
  }

  ctx.save();
  ctx.translate(VIRTUAL_W / 2 + camX, VIRTUAL_H / 2 + camY);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-VIRTUAL_W / 2, -VIRTUAL_H / 2);

  // Layer 1: Vibrant Cartoon Environment (18 diverse worlds)
  drawEnvironment(ctx, scene.env, VIRTUAL_W, VIRTUAL_H, globalTime);

  const hasCustomArt = Boolean(scene.illustrationSvg && scene.illustrationSvg.trim().length > 40);
  const hasDiagram = Boolean(scene.diagram && scene.diagram !== 'none');

  // Layer 2: Animated Science Explainer Diagram (12 moving diagrams)
  if (hasDiagram) {
    drawScienceDiagram(ctx, scene.diagram, VIRTUAL_W, VIRTUAL_H, globalTime);
  }

  // Layer 2B: Bespoke non-template cartoon illustration of the EXACT literal subject spoken!
  if (hasCustomArt) {
    const mainChar = scene.characters[0];
    let heroX = VIRTUAL_W * 0.5;
    let heroY = VIRTUAL_H * 0.325;
    let heroSize = 510;

    if (hasDiagram) {
      // Keep both diagram & literal subject sticker clearly visible side-by-side
      heroX = mainChar && mainChar.x < 0.48 ? VIRTUAL_W * 0.79 : VIRTUAL_W * 0.21;
      heroY = VIRTUAL_H * 0.45;
      heroSize = 290;
    } else if (scene.characters.length === 1 && mainChar) {
      if (mainChar.x < 0.48) {
        heroX = VIRTUAL_W * 0.59;
        heroY = VIRTUAL_H * 0.355;
        heroSize = 520;
      } else if (mainChar.x > 0.52) {
        heroX = VIRTUAL_W * 0.41;
        heroY = VIRTUAL_H * 0.355;
        heroSize = 520;
      } else {
        heroX = VIRTUAL_W * 0.5;
        heroY = VIRTUAL_H * 0.315;
        heroSize = 480;
      }
    }

    drawCustomIllustration(ctx, scene.illustrationSvg, {
      x: heroX,
      y: heroY,
      size: heroSize,
      localTime,
      globalTime,
      accentColor: scene.accentColor,
    });
  }

  // Layer 3: Educational Props (skip generic clutter when bespoke hero illustration dominates)
  if (!hasCustomArt || hasDiagram) {
    scene.props.forEach((prop) => {
      drawProp(ctx, prop, VIRTUAL_W, VIRTUAL_H, globalTime);
    });
  } else {
    // Allow at most 1 subtle accent prop in the opposite upper corner if any
    scene.props.slice(0, 1).forEach((prop) => {
      drawProp(ctx, { ...prop, scale: Math.min(0.75, prop.scale || 0.75) }, VIRTUAL_W, VIRTUAL_H, globalTime);
    });
  }

  // Layer 4: Expressive Stick Characters + 2-character interaction bursts
  scene.characters.forEach((char) => {
    drawStickCharacter(ctx, char, VIRTUAL_W, VIRTUAL_H, globalTime, speechLevel);
  });
  drawInteractionFx(ctx, scene.interaction, scene.characters, VIRTUAL_W, VIRTUAL_H, globalTime);

  ctx.restore();

  // Layer 4: Impact Burst / Flash
  if (impactProgress > 0) {
    drawImpactBurst(ctx, impactProgress, scene.accentColor, VIRTUAL_W, VIRTUAL_H);
  }

  // Layer 5: Formal Kinetic Science Tag
  if (scene.kineticTag && scene.kineticTag.trim()) {
    drawKineticTag(ctx, scene.kineticTag, scene.accentColor, localTime, dur, VIRTUAL_W);
  }
}

function drawSafeAreaGuide(ctx: CanvasRenderingContext2D) {
  ctx.save();
  // Instagram/Reels safe area (x: 100..980, y: 220..1500)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 12]);
  ctx.strokeRect(100, 220, 880, 1280);

  // Caption band guide (y: 1250..1460)
  ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
  ctx.fillRect(100, 1250, 880, 210);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
  ctx.strokeRect(100, 1250, 880, 210);

  ctx.setLineDash([]);
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillText('Area Aman (9:16)', 120, 260);
  ctx.fillStyle = '#FEF08A';
  ctx.fillText('Zona Takarir (Captions)', 120, 1290);
  ctx.restore();
}

/**
 * Renders one complete frame of the reel at `globalTime` seconds onto `targetCanvas`.
 * Supports whip transitions with horizontal smear, vignette, kinetic tags, and 1-2 word captions.
 */
export function renderReelFrame(
  ctx: CanvasRenderingContext2D,
  project: ReelProject,
  spans: TimedSceneSpan[],
  globalTime: number,
  options: RenderOptions = {}
) {
  const activeSpan = findActiveSpan(spans, globalTime);
  if (!activeSpan) {
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
    return;
  }

  const localTime = Math.max(0, globalTime - activeSpan.start);
  const sceneDur = Math.max(0.6, activeSpan.end - activeSpan.start);
  const speechLevel = options.speechLevel ?? 0;

  // Check whip transition into this scene or out of this scene
  const WHIP_DUR = 0.24;
  const prevSpan = activeSpan.index > 0 ? spans[activeSpan.index - 1] : null;
  const isEnteringWhip = prevSpan && prevSpan.scene.transition === 'whip' && localTime < WHIP_DUR;
  const isExitingWhip =
    activeSpan.index < spans.length - 1 &&
    activeSpan.scene.transition === 'whip' &&
    sceneDur - localTime < WHIP_DUR;

  ctx.save();
  ctx.clearRect(0, 0, VIRTUAL_W, VIRTUAL_H);

  if (isEnteringWhip || isExitingWhip) {
    let shiftX = 0;
    let blurAmount = 0;
    if (isEnteringWhip) {
      const k = localTime / WHIP_DUR; // 0..1
      shiftX = Math.pow(1 - k, 2) * VIRTUAL_W * 0.42;
      blurAmount = (1 - k) * 18;
    } else if (isExitingWhip) {
      const k = 1 - (sceneDur - localTime) / WHIP_DUR; // 0..1
      shiftX = -Math.pow(k, 2) * VIRTUAL_W * 0.42;
      blurAmount = k * 18;
    }

    // Horizontal motion smear illusion (works identically in all browsers without heavy filter lag)
    ctx.save();
    ctx.translate(shiftX, 0);
    drawSceneContent(ctx, activeSpan.scene, localTime, globalTime, speechLevel);
    ctx.restore();

    if (blurAmount > 2) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.translate(shiftX - blurAmount * 2.2, 0);
      drawSceneContent(ctx, activeSpan.scene, localTime, globalTime, speechLevel);
      ctx.restore();

      // Speed whip streaks
      ctx.save();
      ctx.globalAlpha = Math.min(0.45, blurAmount / 24);
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 10; i++) {
        const sy = 160 + i * 170;
        ctx.fillRect(0, sy, VIRTUAL_W, 8 + (i % 3) * 6);
      }
      ctx.restore();
    }
  } else {
    drawSceneContent(ctx, activeSpan.scene, localTime, globalTime, speechLevel);
  }

  // Subtle cartoon vignette (gentle edge framing)
  const vig = ctx.createRadialGradient(
    VIRTUAL_W / 2,
    VIRTUAL_H / 2,
    VIRTUAL_W * 0.45,
    VIRTUAL_W / 2,
    VIRTUAL_H / 2,
    VIRTUAL_H * 0.68
  );
  vig.addColorStop(0, 'rgba(34, 28, 34, 0)');
  vig.addColorStop(1, 'rgba(34, 28, 34, 0.2)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

  // Layer 6: Poppins Bold 1-2 word lowercase captions
  if (project.showCaptions) {
    drawCaptionOverlay(ctx, activeSpan.scene, localTime, VIRTUAL_W, VIRTUAL_H);
  }

  // Subtle copyright watermark on video frames
  ctx.save();
  ctx.globalAlpha = 0.78;
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(34, 28, 34, 0.72)';
  ctx.lineWidth = 7;
  ctx.strokeText('© Rizky Fadilah', VIRTUAL_W / 2, VIRTUAL_H - 110);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('© Rizky Fadilah', VIRTUAL_W / 2, VIRTUAL_H - 110);
  ctx.restore();

  // Optional editor safe-area overlay
  if (options.showSafeArea) {
    drawSafeAreaGuide(ctx);
  }

  ctx.restore();
}

/**
 * Helper to generate a thumbnail preview data URL for a single scene.
 */
export function renderSceneThumbnail(scene: ReelScene, width = 180, height = 320): string {
  const canvas = document.createElement('canvas');
  canvas.width = VIRTUAL_W;
  canvas.height = VIRTUAL_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  drawSceneContent(ctx, scene, 0.9, 1.2, 0.2);

  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const octx = out.getContext('2d');
  if (!octx) return '';
  octx.drawImage(canvas, 0, 0, width, height);
  return out.toDataURL('image/jpeg', 0.82);
}
