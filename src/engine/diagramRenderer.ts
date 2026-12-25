import type { DiagramType } from '../types/reel';

const INK = '#221c22';

function drawPanelCard(
  ctx: CanvasRenderingContext2D,
  W: number,
  yCenter: number,
  w = 780,
  h = 370,
  bg = 'rgba(255, 255, 255, 0.92)'
) {
  const x = (W - w) / 2;
  const y = yCenter - h / 2;

  // Hard comic shadow
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 12, w, h, 36);
  ctx.fill();

  // Crisp bright card backdrop so science diagrams are ALWAYS legible over any world!
  ctx.fillStyle = bg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 36);
  ctx.fill();
  ctx.stroke();

  return { x, y, w, h };
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 10
) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const head = width * 2.1;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(angle - 0.52), y2 - head * Math.sin(angle - 0.52));
  ctx.lineTo(x2 - head * Math.cos(angle + 0.52), y2 - head * Math.sin(angle + 0.52));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function labelText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color = INK, size = 26) {
  ctx.save();
  ctx.font = `800 ${size}px "Poppins", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/**
 * Renders 12 animated kid-friendly science explainer diagrams inside the safe upper stage zone.
 * Every diagram has constant living motion (flowing arrows, orbiting particles, pulsing waves).
 */
export function drawScienceDiagram(
  ctx: CanvasRenderingContext2D,
  diagram: DiagramType | undefined,
  W: number,
  H: number,
  t: number
) {
  if (!diagram || diagram === 'none') return;

  const cy = H * 0.315; // safely above stickman heads (~0.45..0.64) and below kinetic tag (~0.14)
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (diagram) {
    case 'water_cycle': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 800, 390, '#F0F9FF');
      // Sun top-left
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(x + 110, y + 95, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cloud top-right
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x + w - 210, y + 100, 42, 0, Math.PI * 2);
      ctx.arc(x + w - 160, y + 80, 48, 0, Math.PI * 2);
      ctx.arc(x + w - 105, y + 102, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blue lake bottom
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.roundRect(x + 48, y + h - 98, w - 96, 60, 22);
      ctx.fill();
      ctx.stroke();

      // Evaporation wavy rising arrows
      for (let i = 0; i < 3; i++) {
        const ax = x + 150 + i * 70;
        const shift = ((t * 50 + i * 24) % 45);
        drawArrow(ctx, ax, y + h - 125 - shift * 0.4, ax, y + 165 - shift * 0.3, '#F97316', 9);
      }
      labelText(ctx, 'MENGUAP', x + 220, y + h - 125, '#C2410C', 22);

      // Condensation arrow across top
      drawArrow(ctx, x + 310, y + 96, x + w - 285, y + 96, '#0284C7', 9);
      labelText(ctx, 'JADI AWAN', x + w / 2 - 15, y + 60, '#0369A1', 22);

      // Falling rain drops
      for (let i = 0; i < 4; i++) {
        const rx = x + w - 225 + i * 44;
        const ry = y + 165 + ((t * 140 + i * 32) % 90);
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.ellipse(rx, ry, 9, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
      labelText(ctx, 'HUJAN', x + w - 155, y + h - 125, '#0369A1', 22);
      break;
    }

    case 'light_prism': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 800, 360, '#0F172A');
      const px = x + w * 0.42;
      const py = y + h * 0.56;

      // Incoming white beam
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(x + 48, py + 18);
      ctx.lineTo(px - 22, py - 12);
      ctx.stroke();

      // Refracted rainbow rays fanning out!
      const cols = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'];
      cols.forEach((col, i) => {
        const spread = -75 + i * 30;
        const pulse = Math.sin(t * 5 - i * 0.6) * 6;
        ctx.strokeStyle = col;
        ctx.lineWidth = 13;
        ctx.beginPath();
        ctx.moveTo(px + 20, py - 12 + (i - 2.5) * 6);
        ctx.lineTo(x + w - 58, py + spread + pulse);
        ctx.stroke();
      });

      // Triangular glass prism
      ctx.fillStyle = 'rgba(186, 230, 253, 0.78)';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(px, py - 115);
      ctx.lineTo(px - 102, py + 86);
      ctx.lineTo(px + 102, py + 86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      labelText(ctx, 'CAHAYA PUTIH', x + 150, y + 66, '#FFFFFF', 22);
      labelText(ctx, '7 WARNA PELANGI', x + w - 185, y + 54, '#FDE047', 22);
      break;
    }

    case 'volcano_cross_section': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 800, 390, '#FFF7ED');
      // Volcano cone
      ctx.fillStyle = '#78350F';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x + 120, y + h - 48);
      ctx.lineTo(x + w / 2 - 65, y + 92);
      ctx.lineTo(x + w / 2 + 65, y + 92);
      ctx.lineTo(x + w - 120, y + h - 48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Magma conduit tube inside
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 28, y + 92);
      ctx.lineTo(x + w / 2 + 28, y + 92);
      ctx.lineTo(x + w / 2 + 48, y + h - 90);
      ctx.lineTo(x + w / 2 - 48, y + h - 90);
      ctx.closePath();
      ctx.fill();

      // Magma chamber at base
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 76, 130, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Animated rising gas bubbles & lava splatter
      for (let i = 0; i < 4; i++) {
        const rise = ((t * 95 + i * 50) % 210);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(x + w / 2 + Math.sin(t * 5 + i) * 18, y + h - 92 - rise, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lava spurts above crater
      for (let i = -1; i <= 1; i++) {
        const bounce = Math.abs(Math.sin(t * 6 + i)) * 34;
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(x + w / 2 + i * 48, y + 58 - bounce, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      labelText(ctx, 'MAGMA', x + w / 2, y + h - 74, '#FFFFFF', 22);
      labelText(ctx, 'LAVA', x + w - 155, y + 88, '#C2410C', 22);
      labelText(ctx, 'GAS', x + 155, y + 145, '#B45309', 22);
      drawArrow(ctx, x + 185, y + 230, x + w / 2 - 60, y + 155, '#F59E0B', 8);
      break;
    }

    case 'photosynthesis': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 800, 380, '#ECFDF5');
      // Big friendly green leaf center
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2 + 12, 130, 82, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 115, y + h / 2 + 32);
      ctx.lineTo(x + w / 2 + 110, y + h / 2 - 10);
      ctx.lineWidth = 6;
      ctx.stroke();

      // Sun rays in (top-left)
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(x + 110, y + 92, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawArrow(ctx, x + 158, y + 112, x + w / 2 - 102, y + h / 2 - 38, '#EAB308', 9);
      labelText(ctx, 'CAHAYA', x + 130, y + 172, '#A16207', 21);

      // CO2 arrow in (bottom-left)
      drawArrow(ctx, x + 110, y + h - 85, x + w / 2 - 108, y + h / 2 + 52, '#64748B', 9);
      labelText(ctx, 'CO₂ + H₂O', x + 145, y + h - 42, '#334155', 22);

      // O2 bubbles out (right)
      for (let i = 0; i < 3; i++) {
        const floatY = Math.sin(t * 4 + i * 2) * 14;
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(x + w - 125 - i * 32, y + 130 + i * 38 + floatY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
      drawArrow(ctx, x + w / 2 + 128, y + h / 2 - 6, x + w - 160, y + 148, '#0284C7', 9);
      labelText(ctx, 'OKSIGEN (O₂)', x + w - 140, y + h - 70, '#0369A1', 22);
      break;
    }

    case 'atom_orbit': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 760, 370, '#ECFEFF');
      const ox = x + w / 2;
      const oy = y + h / 2;
      const orbits = [0, Math.PI / 3, -Math.PI / 3];
      orbits.forEach((ang, idx) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, 175, 58, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#0891B2';
        ctx.lineWidth = 7;
        ctx.stroke();

        const ea = t * 3.6 + idx * 2.1;
        ctx.beginPath();
        ctx.arc(Math.cos(ea) * 175, Math.sin(ea) * 58, 17, 0, Math.PI * 2);
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.restore();
      });

      // Nucleus cluster
      const nucColors = ['#EF4444', '#3B82F6', '#EF4444', '#3B82F6'];
      nucColors.forEach((c, i) => {
        const a = (i * Math.PI) / 2 + t * 0.4;
        ctx.beginPath();
        ctx.arc(ox + Math.cos(a) * 18, oy + Math.sin(a) * 16, 22, 0, Math.PI * 2);
        ctx.fillStyle = c;
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.stroke();
      });

      labelText(ctx, 'INTI ATOM', ox, y + h - 42, '#0F172A', 22);
      labelText(ctx, 'ELEKTRON', x + w - 130, y + 54, '#CA8A04', 22);
      break;
    }

    case 'solar_orbit': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 800, 380, '#1E1B4B');
      const sx = x + w / 2;
      const sy = y + h / 2;

      // Orbit rings
      const planets = [
        { rx: 120, ry: 52, r: 16, col: '#94A3B8', sp: 2.2 },
        { rx: 205, ry: 88, r: 24, col: '#0EA5E9', sp: 1.4 },
        { rx: 300, ry: 128, r: 28, col: '#F59E0B', sp: 0.9 },
      ];
      planets.forEach((pl) => {
        ctx.beginPath();
        ctx.ellipse(sx, sy, pl.rx, pl.ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 10]);
        ctx.stroke();
        ctx.setLineDash([]);

        const a = t * pl.sp + pl.rx;
        const px = sx + Math.cos(a) * pl.rx;
        const py = sy + Math.sin(a) * pl.ry;
        ctx.beginPath();
        ctx.arc(px, py, pl.r, 0, Math.PI * 2);
        ctx.fillStyle = pl.col;
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      });

      // Glowing Sun
      ctx.beginPath();
      ctx.arc(sx, sy, 48, 0, Math.PI * 2);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#FDE68A';
      ctx.stroke();

      labelText(ctx, 'ORBIT PLANET', sx, y + 42, '#FEF08A', 22);
      break;
    }

    case 'sound_wave': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 800, 340, '#EEF2FF');
      // Speaker cone left
      ctx.fillStyle = '#6366F1';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x + 76, y + h / 2 - 36);
      ctx.lineTo(x + 128, y + h / 2 - 36);
      ctx.lineTo(x + 184, y + h / 2 - 86);
      ctx.lineTo(x + 184, y + h / 2 + 86);
      ctx.lineTo(x + 128, y + h / 2 + 36);
      ctx.lineTo(x + 76, y + h / 2 + 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Animated vibrant sound wave sine curve
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = 12;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const wx = x + 225 + i * 10.5;
        const amp = 78 * Math.sin((i / 48) * Math.PI);
        const wy = y + h / 2 + Math.sin(i * 0.48 - t * 10) * amp;
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();

      labelText(ctx, 'GELOMBANG GETARAN BUNYI', x + w / 2 + 40, y + h - 46, '#3730A3', 22);
      break;
    }

    case 'magnet_field': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 780, 360, '#FEF2F2');
      const mx = x + w / 2;
      const my = y + h / 2;

      // Flowing magnetic field arcs
      for (let k = 1; k <= 3; k++) {
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 6;
        ctx.setLineDash([14, 14]);
        ctx.lineDashOffset = -t * 70;
        ctx.beginPath();
        ctx.ellipse(mx, my, 120 + k * 62, 58 + k * 42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Bar magnet
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.fillRect(mx - 150, my - 46, 150, 92);
      ctx.strokeRect(mx - 150, my - 46, 150, 92);
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(mx, my - 46, 150, 92);
      ctx.strokeRect(mx, my - 46, 150, 92);

      labelText(ctx, 'U (N)', mx - 75, my + 2, '#FFFFFF', 32);
      labelText(ctx, 'S', mx + 75, my + 2, '#FFFFFF', 32);
      labelText(ctx, 'MEDAN MAGNET', mx, y + 48, '#991B1B', 22);
      break;
    }

    case 'convection_heat': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 780, 380, '#FFFBEB');
      // Container box
      ctx.fillStyle = '#DBEAFE';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(x + 120, y + 66, w - 240, h - 130, 22);
      ctx.fill();
      ctx.stroke();

      // Hot rising red arrows
      for (let i = 0; i < 2; i++) {
        const shift = (t * 60 + i * 30) % 40;
        drawArrow(
          ctx,
          x + w / 2 - 120 + i * 52,
          y + h - 98 - shift * 0.4,
          x + w / 2 - 120 + i * 52,
          y + 115 - shift * 0.3,
          '#EF4444',
          11
        );
      }
      // Cool sinking blue arrows
      for (let i = 0; i < 2; i++) {
        const shift = (t * 60 + i * 30) % 40;
        drawArrow(
          ctx,
          x + w / 2 + 72 + i * 52,
          y + 108 + shift * 0.4,
          x + w / 2 + 72 + i * 52,
          y + h - 106 + shift * 0.3,
          '#0284C7',
          11
        );
      }
      labelText(ctx, 'PANAS NAIK', x + w / 2 - 96, y + h - 34, '#DC2626', 22);
      labelText(ctx, 'DINGIN TURUN', x + w / 2 + 106, y + h - 34, '#0369A1', 22);
      break;
    }

    case 'food_chain': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 820, 340, '#F0FDF4');
      const nodes = [
        { cx: x + 130, label: 'MATAHARI', color: '#FACC15' },
        { cx: x + 315, label: 'TUMBUHAN', color: '#22C55E' },
        { cx: x + 505, label: 'PEMAKAN', color: '#FB923C' },
        { cx: x + 690, label: 'ELANG', color: '#6366F1' },
      ];
      nodes.forEach((n, idx) => {
        const pulse = 1 + Math.sin(t * 4 - idx * 0.9) * 0.08;
        ctx.save();
        ctx.translate(n.cx, y + h / 2 - 12);
        ctx.scale(pulse, pulse);
        ctx.beginPath();
        ctx.arc(0, 0, 56, 0, Math.PI * 2);
        ctx.fillStyle = n.color;
        ctx.fill();
        ctx.lineWidth = 7;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.restore();
        labelText(ctx, n.label, n.cx, y + h / 2 + 82, INK, 19);
        if (idx < nodes.length - 1) {
          drawArrow(ctx, n.cx + 62, y + h / 2 - 12, nodes[idx + 1].cx - 64, y + h / 2 - 12, '#0284C7', 9);
        }
      });
      labelText(ctx, 'ALIRAN ENERGI', x + w / 2, y + 44, '#15803D', 22);
      break;
    }

    case 'heart_circulation': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 780, 360, '#FFF1F2');
      const cx2 = x + w / 2;
      const cy2 = y + h / 2;
      // Loop path
      ctx.beginPath();
      ctx.ellipse(cx2, cy2, 230, 108, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#FDA4AF';
      ctx.lineWidth = 22;
      ctx.stroke();

      // Moving oxygen (red) & return (blue) particles
      for (let i = 0; i < 6; i++) {
        const a = t * 1.9 + (i * Math.PI * 2) / 6;
        const px = cx2 + Math.cos(a) * 230;
        const py = cy2 + Math.sin(a) * 108;
        ctx.beginPath();
        ctx.arc(px, py, 16, 0, Math.PI * 2);
        ctx.fillStyle = Math.sin(a) < 0 ? '#E11D48' : '#2563EB';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      }

      // Beating heart in center
      const beat = 1 + Math.sin(t * 7.8) * 0.12;
      ctx.save();
      ctx.translate(cx2, cy2);
      ctx.scale(beat, beat);
      ctx.beginPath();
      ctx.moveTo(0, 44);
      ctx.bezierCurveTo(-72, 2, -62, -56, -24, -52);
      ctx.bezierCurveTo(-4, -50, 0, -30, 0, -24);
      ctx.bezierCurveTo(0, -30, 4, -50, 24, -52);
      ctx.bezierCurveTo(62, -56, 72, 2, 0, 44);
      ctx.closePath();
      ctx.fillStyle = '#F43F5E';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.restore();

      labelText(ctx, 'DARAH BERSIH (O₂)', cx2, y + 40, '#BE123C', 21);
      labelText(ctx, 'KEMBALI KE PARU', cx2, y + h - 38, '#1D4ED8', 21);
      break;
    }

    case 'scale_comparison': {
      const { x, y, w, h } = drawPanelCard(ctx, W, cy, 780, 360, '#F8FAFC');
      const pivotX = x + w / 2;
      const pivotY = y + h * 0.56;
      const tilt = Math.sin(t * 2.2) * 0.16;

      // Stand triangle
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(pivotX - 58, y + h - 42);
      ctx.lineTo(pivotX + 58, y + h - 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tilting beam
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(tilt);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.roundRect(-240, -16, 480, 32, 16);
      ctx.fill();
      ctx.stroke();

      // Left heavy block
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-210, -108, 92, 92);
      ctx.strokeRect(-210, -108, 92, 92);
      // Right light sphere
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.arc(164, -58, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      labelText(ctx, 'PERBANDINGAN BERAT / UKURAN', pivotX, y + 48, '#0F172A', 22);
      break;
    }
  }

  ctx.restore();
}
