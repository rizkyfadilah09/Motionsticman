import type { EnvTheme } from '../types/reel';

const INK = '#221c22';

function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  tint = '#FFFFFF',
  stroke = INK
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(-55, 10, 38, Math.PI * 0.5, Math.PI * 1.5);
  ctx.arc(-18, -22, 46, Math.PI * 0.9, Math.PI * 1.85);
  ctx.arc(32, -16, 42, Math.PI * 1.15, Math.PI * 1.98);
  ctx.arc(62, 12, 34, Math.PI * 1.45, Math.PI * 0.5);
  ctx.closePath();
  ctx.fillStyle = tint;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function drawSunDisk(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  // Warm glow halo
  const glow = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 2.2);
  glow.addColorStop(0, 'rgba(254, 240, 138, 0.7)');
  glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Rotating cartoon rays
  ctx.save();
  ctx.rotate(t * 0.25);
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(0, -r - 12);
    ctx.lineTo(-14, -r - 44);
    ctx.lineTo(14, -r - 44);
    ctx.closePath();
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = '#FDE047';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Cute smiling sun face
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.08, 6.5, 0, Math.PI * 2);
  ctx.arc(r * 0.28, -r * 0.08, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, r * 0.06, r * 0.28, 0.2, Math.PI - 0.2);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawHills(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  backColor: string,
  frontColor: string,
  yBase = 0.62
) {
  // Back rolling hill
  ctx.beginPath();
  ctx.moveTo(-60, H + 40);
  ctx.lineTo(-60, H * (yBase - 0.04));
  ctx.quadraticCurveTo(W * 0.25, H * (yBase - 0.14), W * 0.52, H * (yBase - 0.02));
  ctx.quadraticCurveTo(W * 0.8, H * (yBase - 0.13), W + 60, H * (yBase - 0.02));
  ctx.lineTo(W + 60, H + 40);
  ctx.closePath();
  ctx.fillStyle = backColor;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Front ground hill
  ctx.beginPath();
  ctx.moveTo(-60, H + 40);
  ctx.lineTo(-60, H * (yBase + 0.02));
  ctx.quadraticCurveTo(W * 0.32, H * (yBase - 0.04), W * 0.68, H * (yBase + 0.02));
  ctx.quadraticCurveTo(W * 0.9, H * (yBase + 0.04), W + 60, H * yBase);
  ctx.lineTo(W + 60, H + 40);
  ctx.closePath();
  ctx.fillStyle = frontColor;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function drawFlowers(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  const spots = [
    { x: 0.14, y: 0.66, c: '#F43F5E' },
    { x: 0.84, y: 0.67, c: '#FACC15' },
    { x: 0.25, y: 0.77, c: '#EC4899' },
    { x: 0.76, y: 0.8, c: '#FB923C' },
    { x: 0.18, y: 0.86, c: '#A855F7' },
  ];
  spots.forEach((f, idx) => {
    const sway = Math.sin(t * 2.2 + idx) * 6;
    const fx = W * f.x;
    const fy = H * f.y;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.quadraticCurveTo(sway * 0.5, 10, sway, -8);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#15803D';
    ctx.stroke();

    ctx.translate(sway, -10);
    for (let p = 0; p < 5; p++) {
      const a = (p * Math.PI * 2) / 5 + t * 0.2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 12, Math.sin(a) * 12, 9, 0, Math.PI * 2);
      ctx.fillStyle = f.c;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#FEF08A';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  });
}

export function drawEnvironment(
  ctx: CanvasRenderingContext2D,
  theme: EnvTheme,
  W: number,
  H: number,
  t: number
) {
  ctx.save();

  switch (theme) {
    case 'sunny_sky': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0EA5E9');
      g.addColorStop(0.58, '#BAE6FD');
      g.addColorStop(1, '#4ADE80');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      drawSunDisk(ctx, W * 0.82, H * 0.14, 72, t);
      drawCloud(ctx, ((t * 28 + 180) % (W + 300)) - 150, H * 0.18, 1.05);
      drawCloud(ctx, ((t * 18 + 640) % (W + 300)) - 150, H * 0.28, 0.85);
      drawHills(ctx, W, H, '#4ADE80', '#22C55E', 0.62);
      drawFlowers(ctx, W, H, t);
      break;
    }

    case 'rainbow_meadow': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#38BDF8');
      g.addColorStop(0.5, '#FEF08A');
      g.addColorStop(1, '#86EFAC');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Giant cheerful background rainbow arc
      const colors = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#8B5CF6'];
      ctx.save();
      ctx.globalAlpha = 0.7;
      colors.forEach((col, i) => {
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.63, 470 - i * 32, Math.PI, 0, false);
        ctx.lineWidth = 30;
        ctx.strokeStyle = col;
        ctx.stroke();
      });
      ctx.restore();

      drawCloud(ctx, ((t * 22 + 90) % (W + 260)) - 130, H * 0.17, 1.0);
      drawCloud(ctx, ((t * 16 + 760) % (W + 260)) - 130, H * 0.24, 0.85);
      drawHills(ctx, W, H, '#4ADE80', '#16A34A', 0.62);
      drawFlowers(ctx, W, H, t);
      break;
    }

    case 'ocean': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#38BDF8');
      g.addColorStop(0.45, '#BAE6FD');
      g.addColorStop(0.46, '#0284C7');
      g.addColorStop(1, '#0369A1');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      drawSunDisk(ctx, W * 0.2, H * 0.14, 62, t);
      drawCloud(ctx, ((t * 20 + 480) % (W + 260)) - 130, H * 0.16, 0.95);

      // Animated wave layers
      const waves = [
        { y: 0.49, amp: 18, freq: 0.011, speed: 2.0, col: '#0EA5E9' },
        { y: 0.55, amp: 22, freq: 0.013, speed: -2.4, col: '#0284C7' },
        { y: 0.62, amp: 14, freq: 0.01, speed: 1.6, col: '#0369A1' },
      ];
      waves.forEach((wv) => {
        ctx.beginPath();
        ctx.moveTo(-80, H + 80);
        for (let x = -80; x <= W + 80; x += 28) {
          const y = H * wv.y + Math.sin(x * wv.freq + t * wv.speed) * wv.amp;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W + 80, H + 80);
        ctx.closePath();
        ctx.fillStyle = wv.col;
        ctx.fill();
        ctx.lineWidth = 7;
        ctx.strokeStyle = INK;
        ctx.stroke();
      });

      // Rising ocean bubbles
      for (let i = 0; i < 12; i++) {
        const bx = ((i * 113 + 70) % (W - 80)) + 40;
        const by = H * 0.95 - ((t * (42 + (i % 4) * 14) + i * 90) % (H * 0.42));
        const br = 8 + (i % 4) * 5;
        ctx.beginPath();
        ctx.arc(bx + Math.sin(t * 2 + i) * 10, by, br, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.stroke();
      }

      // Friendly wooden raft / platform for stickman ground anchor
      ctx.save();
      ctx.translate(W * 0.5, H * 0.635 + Math.sin(t * 2.2) * 8);
      ctx.fillStyle = '#D97706';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(-340, -18, 680, 56, 20);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'space': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0F172A');
      g.addColorStop(0.5, '#1E1B4B');
      g.addColorStop(1, '#3B0764');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Soft colorful nebula clouds
      const neb = ctx.createRadialGradient(W * 0.25, H * 0.28, 30, W * 0.25, H * 0.28, 360);
      neb.addColorStop(0, 'rgba(56, 189, 248, 0.26)');
      neb.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = neb;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      const neb2 = ctx.createRadialGradient(W * 0.78, H * 0.42, 30, W * 0.78, H * 0.42, 340);
      neb2.addColorStop(0, 'rgba(236, 72, 153, 0.22)');
      neb2.addColorStop(1, 'rgba(236, 72, 153, 0)');
      ctx.fillStyle = neb2;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Twinkling stars
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 197 + 43) % (W + 40)) - 20;
        const sy = ((i * 131 + 77) % (H * 0.72));
        const pulse = 0.55 + Math.sin(t * 3 + i * 1.7) * 0.45;
        const sr = 2.5 + (i % 4) * 2.2 * pulse;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fillStyle = i % 5 === 0 ? '#FEF08A' : i % 7 === 0 ? '#7DD3FC' : '#FFFFFF';
        ctx.fill();
      }

      // Moon surface curve at bottom
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 1.18, H * 0.59, Math.PI, 0, false);
      ctx.fillStyle = '#CBD5E1';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Moon craters
      const craters = [
        { x: 0.24, y: 0.69, rx: 46, ry: 18 },
        { x: 0.76, y: 0.73, rx: 60, ry: 22 },
        { x: 0.5, y: 0.84, rx: 72, ry: 26 },
      ];
      craters.forEach((cr) => {
        ctx.beginPath();
        ctx.ellipse(W * cr.x, H * cr.y, cr.rx, cr.ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#94A3B8';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#64748B';
        ctx.stroke();
      });
      break;
    }

    case 'lab': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#FEF9C3');
      g.addColorStop(0.55, '#E0F2FE');
      g.addColorStop(1, '#CBD5E1');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Subtle playful grid tiles on lab wall
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.14)';
      ctx.lineWidth = 3;
      for (let x = 0; x < W; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H * 0.62);
        ctx.stroke();
      }
      for (let y = 0; y < H * 0.62; y += 90) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Chalkboard on back wall
      ctx.fillStyle = '#0F766E';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.roundRect(W * 0.12, H * 0.15, W * 0.76, H * 0.25, 18);
      ctx.fill();
      ctx.stroke();

      // Inner dark outline on chalkboard
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.stroke();

      // Doodles on chalkboard
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.ellipse(W * 0.28, H * 0.27, 56, 22, 0.4 + t * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(W * 0.28, H * 0.27, 56, 22, -0.4 + t * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '700 34px "Poppins", sans-serif';
      ctx.fillText('E = mc²', W * 0.56, H * 0.26);
      ctx.fillText('H₂O', W * 0.6, H * 0.34);
      ctx.restore();

      // Lab bench floor
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-80, H * 0.61, W + 160, H * 0.45);
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-80, H * 0.61);
      ctx.lineTo(W + 80, H * 0.61);
      ctx.stroke();

      // Bench strip
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-80, H * 0.61, W + 160, 26);
      ctx.strokeRect(-80, H * 0.61, W + 160, 26);

      // Decorative floating colored bubbles
      const bColors = ['#F43F5E', '#10B981', '#FACC15', '#3B82F6', '#A855F7'];
      for (let i = 0; i < 8; i++) {
        const bx = W * (0.14 + (i * 0.11));
        const by = H * 0.55 - ((t * (38 + i * 7) + i * 50) % 280);
        ctx.beginPath();
        ctx.arc(bx + Math.sin(t * 2 + i) * 12, by, 10 + (i % 3) * 5, 0, Math.PI * 2);
        ctx.fillStyle = bColors[i % bColors.length] + '66';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
      break;
    }

    case 'volcano': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#F59E0B');
      g.addColorStop(0.42, '#FED7AA');
      g.addColorStop(0.65, '#FB923C');
      g.addColorStop(1, '#EA580C');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Big smoking volcano mountain in background
      ctx.beginPath();
      ctx.moveTo(W * 0.04, H * 0.65);
      ctx.lineTo(W * 0.36, H * 0.24);
      ctx.lineTo(W * 0.64, H * 0.24);
      ctx.lineTo(W * 0.96, H * 0.65);
      ctx.closePath();
      ctx.fillStyle = '#78350F';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Lava cap
      ctx.beginPath();
      ctx.moveTo(W * 0.36, H * 0.24);
      ctx.lineTo(W * 0.64, H * 0.24);
      ctx.lineTo(W * 0.68, H * 0.32);
      ctx.lineTo(W * 0.56, H * 0.30);
      ctx.lineTo(W * 0.50, H * 0.38);
      ctx.lineTo(W * 0.42, H * 0.31);
      ctx.lineTo(W * 0.32, H * 0.33);
      ctx.closePath();
      ctx.fillStyle = '#EF4444';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Animated smoke puffs rising
      for (let i = 0; i < 4; i++) {
        const lift = ((t * 45 + i * 70) % 240);
        const r = 34 + (lift / 240) * 42;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - lift / 250) * 0.85;
        ctx.beginPath();
        ctx.arc(W * 0.5 + Math.sin(t * 1.8 + i) * 38, H * 0.22 - lift, r, 0, Math.PI * 2);
        ctx.fillStyle = '#E5E7EB';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.restore();
      }

      drawHills(ctx, W, H, '#D97706', '#B45309', 0.62);
      break;
    }

    case 'forest': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#38BDF8');
      g.addColorStop(0.55, '#BBF7D0');
      g.addColorStop(1, '#15803D');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Sunbeams
      ctx.save();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
      for (let i = 0; i < 3; i++) {
        const sx = W * (0.2 + i * 0.28);
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + 90, 0);
        ctx.lineTo(sx - 120, H * 0.65);
        ctx.lineTo(sx - 210, H * 0.65);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Cute background cartoon trees
      const trees = [
        { x: 0.14, y: 0.62, s: 1.05, c: '#16A34A' },
        { x: 0.86, y: 0.61, s: 1.15, c: '#15803D' },
        { x: 0.5, y: 0.6, s: 0.85, c: '#22C55E' },
      ];
      trees.forEach((tr) => {
        ctx.save();
        ctx.translate(W * tr.x, H * tr.y);
        ctx.scale(tr.s, tr.s);
        ctx.fillStyle = '#92400E';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8;
        ctx.fillRect(-24, -180, 48, 190);
        ctx.strokeRect(-24, -180, 48, 190);

        ctx.fillStyle = tr.c;
        ctx.beginPath();
        ctx.arc(0, -240, 100, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      drawHills(ctx, W, H, '#4ADE80', '#16A34A', 0.62);
      drawFlowers(ctx, W, H, t);
      break;
    }

    case 'weather': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#3B82F6');
      g.addColorStop(0.56, '#DBEAFE');
      g.addColorStop(1, '#22C55E');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      drawCloud(ctx, W * 0.25 + Math.sin(t) * 18, H * 0.17, 1.3, '#E2E8F0');
      drawCloud(ctx, W * 0.72 + Math.cos(t * 0.9) * 16, H * 0.21, 1.15, '#CBD5E1');

      // Animated raindrops falling cheerfully
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (let i = 0; i < 18; i++) {
        const rx = ((i * 97 + 30) % W);
        const ry = ((t * 420 + i * 110) % (H * 0.65));
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 10, ry + 34);
        ctx.stroke();
      }

      drawHills(ctx, W, H, '#4ADE80', '#16A34A', 0.62);
      break;
    }

    case 'human_body': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#FECDD3');
      g.addColorStop(0.55, '#FB7185');
      g.addColorStop(1, '#BE123C');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Soft bouncing red blood cells in background
      for (let i = 0; i < 10; i++) {
        const bx = ((i * 145 + t * (45 + (i % 3) * 18)) % (W + 180)) - 90;
        const by = H * (0.14 + (i % 5) * 0.11) + Math.sin(t * 2.5 + i) * 16;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(t * 0.5 + i);
        ctx.beginPath();
        ctx.ellipse(0, 0, 44, 28, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#F43F5E';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FDA4AF';
        ctx.fill();
        ctx.restore();
      }

      drawHills(ctx, W, H, '#FB7185', '#E11D48', 0.62);
      break;
    }

    case 'garden_underground': {
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.45);
      g.addColorStop(0, '#38BDF8');
      g.addColorStop(1, '#BAE6FD');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H * 0.55);

      drawSunDisk(ctx, W * 0.8, H * 0.14, 58, t);
      drawCloud(ctx, ((t * 22 + 220) % (W + 260)) - 130, H * 0.18, 0.88);

      // Rich soil layers cross-section
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-80, H * 0.44, W + 160, H * 0.6);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-80, H * 0.68, W + 160, H * 0.36);

      // Grass stripe
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.fillRect(-80, H * 0.41, W + 160, 56);
      ctx.strokeRect(-80, H * 0.41, W + 160, 56);

      // Cute pebbles inside soil
      const pebbles = [
        { x: 0.18, y: 0.72, r: 22 },
        { x: 0.82, y: 0.67, r: 28 },
        { x: 0.32, y: 0.85, r: 18 },
        { x: 0.7, y: 0.82, r: 24 },
      ];
      pebbles.forEach((p) => {
        ctx.beginPath();
        ctx.ellipse(W * p.x, H * p.y, p.r * 1.3, p.r * 0.8, 0.2, 0, Math.PI * 2);
        ctx.fillStyle = '#B45309';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.stroke();
      });
      break;
    }

    case 'desert_dinosaurs': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#FDE047');
      g.addColorStop(0.56, '#FDBA74');
      g.addColorStop(1, '#D97706');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      drawSunDisk(ctx, W * 0.18, H * 0.14, 68, t);
      drawHills(ctx, W, H, '#F59E0B', '#D97706', 0.62);

      // Cute cartoon cactus
      ctx.save();
      ctx.translate(W * 0.84, H * 0.62);
      ctx.fillStyle = '#16A34A';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(-24, -180, 48, 190, 24);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-72, -130, 52, 34, 16);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-72, -172, 32, 70, 16);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'polar_ice': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0284C7');
      g.addColorStop(0.5, '#BAE6FD');
      g.addColorStop(1, '#F8FAFC');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Soft aurora ribbon
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 42;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, H * 0.18);
      ctx.bezierCurveTo(W * 0.3, H * (0.1 + Math.sin(t) * 0.04), W * 0.65, H * 0.25, W, H * 0.14);
      ctx.stroke();
      ctx.restore();

      // Gentle falling snow
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 89 + Math.sin(t + i) * 32) % W + W) % W;
        const sy = (t * (55 + (i % 4) * 18) + i * 70) % (H * 0.8);
        ctx.beginPath();
        ctx.arc(sx, sy, 5 + (i % 3) * 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fill();
      }

      // Iceberg mountains
      ctx.beginPath();
      ctx.moveTo(W * 0.08, H * 0.62);
      ctx.lineTo(W * 0.28, H * 0.36);
      ctx.lineTo(W * 0.48, H * 0.62);
      ctx.closePath();
      ctx.fillStyle = '#E0F2FE';
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = INK;
      ctx.stroke();

      drawHills(ctx, W, H, '#E0F2FE', '#F8FAFC', 0.62);
      break;
    }

    case 'city_street': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#38BDF8');
      g.addColorStop(0.58, '#E0F2FE');
      g.addColorStop(1, '#94A3B8');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      drawSunDisk(ctx, W * 0.82, H * 0.14, 58, t);
      drawCloud(ctx, ((t * 24 + 120) % (W + 280)) - 140, H * 0.18, 0.9);

      // Cheerful colorful city buildings
      const buildings = [
        { x: 0.04, w: 0.2, h: 0.28, c: '#FDE68A' },
        { x: 0.24, w: 0.18, h: 0.36, c: '#BAE6FD' },
        { x: 0.42, w: 0.22, h: 0.31, c: '#FBCFE8' },
        { x: 0.64, w: 0.18, h: 0.38, c: '#A7F3D0' },
        { x: 0.82, w: 0.18, h: 0.26, c: '#DDD6FE' },
      ];
      buildings.forEach((b) => {
        ctx.fillStyle = b.c;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 7;
        ctx.fillRect(W * b.x, H * (0.62 - b.h), W * b.w, H * b.h + 20);
        ctx.strokeRect(W * b.x, H * (0.62 - b.h), W * b.w, H * b.h + 20);
      });

      // Sidewalk & road
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-80, H * 0.61, W + 160, 56);
      ctx.strokeRect(-80, H * 0.61, W + 160, 56);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-80, H * 0.64, W + 160, H * 0.4);
      // Dashed road stripes
      ctx.fillStyle = '#FACC15';
      for (let i = 0; i < 6; i++) {
        const sx = ((i * 220 - t * 60) % (W + 220) + (W + 220)) % (W + 220) - 110;
        ctx.fillRect(sx, H * 0.77, 110, 18);
      }
      break;
    }

    case 'kitchen_science': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#FEF3C7');
      g.addColorStop(0.6, '#FFEDD5');
      g.addColorStop(1, '#FED7AA');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Warm checkerboard backsplash tiles
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 12; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.62)' : 'rgba(251,191,36,0.18)';
          ctx.fillRect(c * 100, H * 0.1 + r * 92, 100, 92);
        }
      }

      // Cozy rising steam wisps
      for (let i = 0; i < 4; i++) {
        const lift = (t * 48 + i * 65) % 200;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 0.5 - lift / 400);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(W * (0.28 + i * 0.14) + Math.sin(t * 2 + i) * 16, H * 0.56 - lift, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Kitchen countertop
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.fillRect(-80, H * 0.61, W + 160, H * 0.42);
      ctx.strokeRect(-80, H * 0.61, W + 160, 34);
      ctx.fillStyle = '#F97316';
      ctx.fillRect(-80, H * 0.61, W + 160, 34);
      ctx.strokeRect(-80, H * 0.61, W + 160, 34);
      break;
    }

    case 'river_water_cycle': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0EA5E9');
      g.addColorStop(0.54, '#BAE6FD');
      g.addColorStop(1, '#22C55E');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      drawSunDisk(ctx, W * 0.18, H * 0.14, 58, t);
      drawCloud(ctx, W * 0.72 + Math.sin(t * 0.8) * 20, H * 0.16, 1.05);

      // Snow-capped mountains
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(W * 0.12, H * 0.62);
      ctx.lineTo(W * 0.36, H * 0.34);
      ctx.lineTo(W * 0.6, H * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(W * 0.36, H * 0.34);
      ctx.lineTo(W * 0.44, H * 0.43);
      ctx.lineTo(W * 0.36, H * 0.40);
      ctx.lineTo(W * 0.28, H * 0.43);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawHills(ctx, W, H, '#4ADE80', '#16A34A', 0.62);

      // Flowing winding blue river
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.moveTo(W * 0.36, H * 0.62);
      ctx.quadraticCurveTo(W * 0.56, H * 0.72, W * 0.44, H * 0.84);
      ctx.quadraticCurveTo(W * 0.32, H * 0.96, W * 0.56, H + 40);
      ctx.lineTo(W * 0.78, H + 40);
      ctx.quadraticCurveTo(W * 0.58, H * 0.92, W * 0.64, H * 0.8);
      ctx.quadraticCurveTo(W * 0.72, H * 0.69, W * 0.5, H * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'outer_solar_system': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#090D24');
      g.addColorStop(0.55, '#1E1B4B');
      g.addColorStop(1, '#312E81');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Subtle golden orbital arcs sweeping across backdrop
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.22)';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 16]);
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 1.15, H * (0.48 + i * 0.14), Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
      }
      ctx.restore();

      // Twinkling colorful stars
      for (let i = 0; i < 48; i++) {
        const sx = (i * 179 + 37) % W;
        const sy = (i * 119 + 51) % (H * 0.86);
        const r = 2.5 + (i % 4) * (1.2 + Math.sin(t * 2.8 + i) * 0.8);
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = i % 6 === 0 ? '#FDE047' : i % 4 === 0 ? '#7DD3FC' : '#FFFFFF';
        ctx.fill();
      }

      // Floating glowing platform rim for characters
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(W * 0.1, H * 0.615, W * 0.8, 52, 26);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'microscopic_world': {
      const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 60, W * 0.5, H * 0.45, H * 0.65);
      g.addColorStop(0, '#99F6E4');
      g.addColorStop(0.5, '#14B8A6');
      g.addColorStop(1, '#0F766E');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Cute floating microscopic cells/organelles
      for (let i = 0; i < 12; i++) {
        const mx = (i * 163 + 80 + Math.sin(t * 1.4 + i) * 28) % W;
        const my = (i * 149 + 90 + Math.cos(t * 1.1 + i) * 26) % (H * 0.72);
        const mr = 24 + (i % 3) * 16;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(254,240,138,0.28)';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.stroke();
      }

      drawHills(ctx, W, H, '#2DD4BF', '#0D9488', 0.62);
      break;
    }

    case 'music_sound_waves': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#6366F1');
      g.addColorStop(0.55, '#EC4899');
      g.addColorStop(1, '#F59E0B');
      ctx.fillStyle = g;
      ctx.fillRect(-80, -80, W + 160, H + 160);

      // Playful dancing equalizer bars behind characters
      const barColors = ['#FDE047', '#38BDF8', '#4ADE80', '#FFFFFF'];
      for (let i = 0; i < 11; i++) {
        const bh = 70 + Math.abs(Math.sin(t * 4.5 + i * 0.7)) * 180;
        ctx.fillStyle = barColors[i % barColors.length] + '99';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(65 + i * 88, H * 0.62 - bh, 58, bh + 12, 16);
        ctx.fill();
        ctx.stroke();
      }

      // Stage floor
      ctx.fillStyle = '#312E81';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.fillRect(-80, H * 0.615, W + 160, H * 0.42);
      ctx.strokeRect(-80, H * 0.615, W + 160, H * 0.42);
      break;
    }
  }

  ctx.restore();
}

