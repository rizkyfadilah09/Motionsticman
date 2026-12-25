import type { SceneProp } from '../types/reel';

const INK = '#221c22';

export function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: SceneProp,
  W: number,
  H: number,
  t: number
) {
  const baseX = prop.x * W;
  const baseY = prop.y * H;

  let dx = 0;
  let dy = 0;
  let rot = 0;
  let sc = prop.scale || 1;

  switch (prop.animation) {
    case 'float':
      dy = Math.sin(t * 2.4 + prop.x * 10) * 14;
      rot = Math.sin(t * 1.5 + prop.y * 8) * 0.06;
      break;
    case 'bounce':
      dy = -Math.abs(Math.sin(t * 4.2 + prop.x * 6)) * 26;
      break;
    case 'spin':
      rot = t * 0.85;
      break;
    case 'pulse':
      sc *= 1 + Math.sin(t * 4.0 + prop.x * 5) * 0.09;
      break;
    case 'wobble':
      rot = Math.sin(t * 4.8 + prop.y * 9) * 0.14;
      break;
    case 'rise':
      dy = -((t * 45 + prop.x * 120) % 70) + 35;
      break;
  }

  ctx.save();
  ctx.translate(baseX + dx, baseY + dy);
  ctx.rotate(rot);
  ctx.scale(sc, sc);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (prop.type) {
    case 'planet_saturn': {
      // Back ring
      ctx.save();
      ctx.rotate(-0.28);
      ctx.beginPath();
      ctx.ellipse(0, 0, 128, 34, 0, Math.PI, Math.PI * 2);
      ctx.lineWidth = 20;
      ctx.strokeStyle = '#FDE68A';
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.restore();

      // Planet sphere
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Cute stripes
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 64, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(-70, -24, 140, 22);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(-70, 16, 140, 20);
      ctx.restore();

      // Front ring
      ctx.save();
      ctx.rotate(-0.28);
      ctx.beginPath();
      ctx.ellipse(0, 0, 128, 34, 0, 0, Math.PI);
      ctx.lineWidth = 20;
      ctx.strokeStyle = '#FDE68A';
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'earth': {
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.fillStyle = '#0EA5E9';
      ctx.fill();
      ctx.save();
      ctx.clip();
      // Green continents
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(-28, -14, 34, 24, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(30, 22, 30, 22, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cute highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(-24, -36, 26, 12, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      break;
    }

    case 'moon': {
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.arc(-22, -16, 12, 0, Math.PI * 2);
      ctx.arc(20, 14, 15, 0, Math.PI * 2);
      ctx.arc(-8, 28, 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'sun': {
      for (let i = 0; i < 10; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 10);
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, -68);
        ctx.lineTo(-14, -98);
        ctx.lineTo(14, -98);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fillStyle = '#FDE047';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      break;
    }

    case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 64 : 28;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = '#FDE047';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      break;
    }

    case 'rocket': {
      // Flame
      const flick = 1 + Math.sin(t * 28) * 0.18;
      ctx.save();
      ctx.translate(0, 68);
      ctx.scale(1, flick);
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(0, 56);
      ctx.lineTo(24, 0);
      ctx.closePath();
      ctx.fillStyle = '#F97316';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.restore();

      // Side fins
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-34, 24);
      ctx.lineTo(-68, 72);
      ctx.lineTo(-28, 62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(34, 24);
      ctx.lineTo(68, 72);
      ctx.lineTo(28, 62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Body
      ctx.beginPath();
      ctx.moveTo(0, -96);
      ctx.quadraticCurveTo(44, -36, 38, 68);
      ctx.lineTo(-38, 68);
      ctx.quadraticCurveTo(-44, -36, 0, -96);
      ctx.closePath();
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.stroke();

      // Nose cone
      ctx.beginPath();
      ctx.moveTo(0, -96);
      ctx.quadraticCurveTo(22, -62, 26, -38);
      ctx.lineTo(-26, -38);
      ctx.quadraticCurveTo(-22, -62, 0, -96);
      ctx.closePath();
      ctx.fillStyle = '#EF4444';
      ctx.fill();
      ctx.stroke();

      // Window
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#38BDF8';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.stroke();
      break;
    }

    case 'atom': {
      const orbits = [0, Math.PI / 3, -Math.PI / 3];
      orbits.forEach((angle, idx) => {
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, 88, 32, 0, 0, Math.PI * 2);
        ctx.lineWidth = 7;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#06B6D4';
        ctx.stroke();

        // Orbiting electron
        const ea = t * 3.4 + idx * 2.1;
        const ex = Math.cos(ea) * 88;
        const ey = Math.sin(ea) * 32;
        ctx.beginPath();
        ctx.arc(ex, ey, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.restore();
      });

      // Nucleus
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#F43F5E';
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = INK;
      ctx.stroke();
      break;
    }

    case 'flask_bubbling': {
      // Rising fizzy bubbles above flask
      for (let i = 0; i < 4; i++) {
        const rise = (t * 60 + i * 28) % 95;
        const br = 8 + (i % 3) * 4;
        ctx.beginPath();
        ctx.arc(Math.sin(t * 4 + i) * 18, -72 - rise, br, 0, Math.PI * 2);
        ctx.fillStyle = '#6EE7B7';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }

      // Flask outline
      ctx.beginPath();
      ctx.moveTo(-24, -66);
      ctx.lineTo(24, -66);
      ctx.lineTo(24, -22);
      ctx.lineTo(74, 62);
      ctx.quadraticCurveTo(78, 76, 62, 76);
      ctx.lineTo(-62, 76);
      ctx.quadraticCurveTo(-78, 76, -74, 62);
      ctx.lineTo(-24, -22);
      ctx.closePath();
      ctx.fillStyle = '#E0F2FE';
      ctx.fill();

      // Glowing green liquid inside
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.moveTo(-80, 14);
      ctx.quadraticCurveTo(-30, 14 + Math.sin(t * 6) * 8, 0, 16);
      ctx.quadraticCurveTo(30, 18 - Math.sin(t * 6) * 8, 80, 14);
      ctx.lineTo(80, 90);
      ctx.lineTo(-80, 90);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(-24, -66);
      ctx.lineTo(24, -66);
      ctx.lineTo(24, -22);
      ctx.lineTo(74, 62);
      ctx.quadraticCurveTo(78, 76, 62, 76);
      ctx.lineTo(-62, 76);
      ctx.quadraticCurveTo(-78, 76, -74, 62);
      ctx.lineTo(-24, -22);
      ctx.closePath();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Rim
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-34, -76, 68, 16, 8);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'beaker': {
      ctx.fillStyle = '#E0F2FE';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(-52, -62, 104, 134, 14);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-56, -4, 112, 82);
      ctx.restore();
      ctx.stroke();
      // Measurement ticks
      ctx.lineWidth = 5;
      for (let i = -30; i <= 40; i += 24) {
        ctx.beginPath();
        ctx.moveTo(-48, i);
        ctx.lineTo(-20, i);
        ctx.stroke();
      }
      break;
    }

    case 'test_tube': {
      ctx.save();
      ctx.rotate(0.22);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(-22, -74, 44, 146, 22);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#EC4899';
      ctx.fillRect(-24, -6, 48, 84);
      ctx.restore();
      ctx.stroke();
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.roundRect(-28, -80, 56, 14, 7);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'dna': {
      const steps = 6;
      for (let i = 0; i < steps; i++) {
        const y = -68 + i * 26;
        const x1 = Math.sin(t * 3 + i * 0.9) * 38;
        const x2 = -x1;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x1, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#F43F5E';
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x2, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#0EA5E9';
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'microscope': {
      ctx.fillStyle = '#8B5CF6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      // Base
      ctx.beginPath();
      ctx.roundRect(-58, 52, 116, 24, 10);
      ctx.fill();
      ctx.stroke();
      // Arm
      ctx.beginPath();
      ctx.arc(14, 14, 48, -Math.PI * 0.65, Math.PI * 0.45);
      ctx.lineWidth = 22;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#C4B5FD';
      ctx.stroke();
      // Tube
      ctx.save();
      ctx.translate(-8, -28);
      ctx.rotate(-0.42);
      ctx.fillStyle = '#F8FAFC';
      ctx.lineWidth = 7;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.roundRect(-18, -56, 36, 92, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'telescope': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      // Tripod legs
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(-42, 76);
      ctx.moveTo(0, 12);
      ctx.lineTo(42, 76);
      ctx.moveTo(0, 12);
      ctx.lineTo(0, 76);
      ctx.stroke();
      // Scope barrel
      ctx.save();
      ctx.rotate(-0.35);
      ctx.fillStyle = '#6366F1';
      ctx.beginPath();
      ctx.roundRect(-72, -24, 146, 48, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.ellipse(74, 0, 10, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'magnifying_glass': {
      ctx.save();
      ctx.rotate(-0.4);
      // Handle
      ctx.fillStyle = '#92400E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(-14, 34, 28, 74, 12);
      ctx.fill();
      ctx.stroke();
      // Rim + lens
      ctx.beginPath();
      ctx.arc(0, -14, 56, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.78)';
      ctx.fill();
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#0EA5E9';
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      // Glint
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(-10, -24, 28, Math.PI * 1.1, Math.PI * 1.48);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'lightbulb': {
      // Glowing rays
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 8;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * 0.85 + i * 0.54;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 68, -16 + Math.sin(a) * 68);
        ctx.lineTo(Math.cos(a) * 92, -16 + Math.sin(a) * 92);
        ctx.stroke();
      }
      // Bulb
      ctx.beginPath();
      ctx.arc(0, -16, 52, Math.PI * 0.8, Math.PI * 2.2);
      ctx.lineTo(24, 42);
      ctx.lineTo(-24, 42);
      ctx.closePath();
      ctx.fillStyle = '#FDE047';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      // Base
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.roundRect(-24, 42, 48, 28, 8);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'volcano_mini': {
      // Smoke
      for (let i = 0; i < 3; i++) {
        const lift = (t * 40 + i * 32) % 85;
        ctx.beginPath();
        ctx.arc(Math.sin(t * 2 + i) * 14, -68 - lift, 22, 0, Math.PI * 2);
        ctx.fillStyle = '#E5E7EB';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-88, 66);
      ctx.lineTo(-32, -48);
      ctx.lineTo(32, -48);
      ctx.lineTo(88, 66);
      ctx.closePath();
      ctx.fillStyle = '#78350F';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      // Lava
      ctx.beginPath();
      ctx.moveTo(-32, -48);
      ctx.lineTo(32, -48);
      ctx.lineTo(42, -20);
      ctx.lineTo(12, -24);
      ctx.lineTo(0, 0);
      ctx.lineTo(-14, -26);
      ctx.lineTo(-42, -18);
      ctx.closePath();
      ctx.fillStyle = '#EF4444';
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cloud': {
      ctx.beginPath();
      ctx.arc(-44, 8, 30, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(-14, -18, 36, Math.PI * 0.9, Math.PI * 1.85);
      ctx.arc(28, -14, 34, Math.PI * 1.15, Math.PI * 2);
      ctx.arc(52, 10, 26, Math.PI * 1.45, Math.PI * 0.5);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      break;
    }

    case 'raindrop': {
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.quadraticCurveTo(54, 4, 46, 36);
      ctx.arc(0, 32, 46, 0, Math.PI);
      ctx.quadraticCurveTo(-54, 4, 0, -68);
      ctx.closePath();
      ctx.fillStyle = '#38BDF8';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(-18, 18, 9, 20, -0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lightning': {
      ctx.beginPath();
      ctx.moveTo(14, -74);
      ctx.lineTo(-36, 4);
      ctx.lineTo(-2, 4);
      ctx.lineTo(-22, 74);
      ctx.lineTo(42, -12);
      ctx.lineTo(8, -12);
      ctx.closePath();
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      break;
    }

    case 'rainbow': {
      const cols = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#8B5CF6'];
      cols.forEach((col, i) => {
        ctx.beginPath();
        ctx.arc(0, 42, 98 - i * 11, Math.PI, 0, false);
        ctx.lineWidth = 12;
        ctx.strokeStyle = col;
        ctx.stroke();
      });
      // Outer crisp ink arc
      ctx.beginPath();
      ctx.arc(0, 42, 105, Math.PI, 0, false);
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      break;
    }

    case 'heart': {
      const beat = 1 + Math.sin(t * 7.5) * 0.08;
      ctx.scale(beat, beat);
      ctx.beginPath();
      ctx.moveTo(0, 56);
      ctx.bezierCurveTo(-84, 8, -74, -68, -28, -64);
      ctx.bezierCurveTo(-6, -62, 0, -40, 0, -34);
      ctx.bezierCurveTo(0, -40, 6, -62, 28, -64);
      ctx.bezierCurveTo(74, -68, 84, 8, 0, 56);
      ctx.closePath();
      ctx.fillStyle = '#F43F5E';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      break;
    }

    case 'leaf': {
      ctx.beginPath();
      ctx.moveTo(0, 66);
      ctx.quadraticCurveTo(-72, 12, -24, -62);
      ctx.quadraticCurveTo(0, -82, 24, -62);
      ctx.quadraticCurveTo(72, 12, 0, 66);
      ctx.closePath();
      ctx.fillStyle = '#22C55E';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 60);
      ctx.lineTo(0, -52);
      ctx.lineWidth = 5;
      ctx.stroke();
      break;
    }

    case 'seed': {
      ctx.fillStyle = '#84CC16';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(0, 40);
      ctx.lineTo(0, -14);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-28, -22, 30, 16, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(28, -22, 30, 16, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.ellipse(0, 46, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'magnet': {
      ctx.lineWidth = 34;
      ctx.lineCap = 'butt';
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.arc(0, -12, 46, Math.PI, 0, true);
      ctx.moveTo(-46, -12);
      ctx.lineTo(-46, -54);
      ctx.moveTo(46, -12);
      ctx.lineTo(46, -54);
      ctx.stroke();
      ctx.lineWidth = 20;
      ctx.strokeStyle = '#EF4444';
      ctx.stroke();
      // Tips
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.fillRect(-62, -60, 32, 24);
      ctx.strokeRect(-62, -60, 32, 24);
      ctx.fillRect(30, -60, 32, 24);
      ctx.strokeRect(30, -60, 32, 24);
      break;
    }

    case 'battery': {
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(-42, -52, 84, 114, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(-34, -8, 68, 62);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-18, -68, 36, 18);
      ctx.strokeRect(-18, -68, 36, 18);
      break;
    }

    case 'thermometer': {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(-20, -76, 40, 114, 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, 44, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const mercuryH = 42 + Math.sin(t * 2.5) * 26;
      ctx.fillRect(-9, 32 - mercuryH, 18, mercuryH);
      break;
    }

    case 'apple': {
      ctx.beginPath();
      ctx.arc(0, 8, 52, 0, Math.PI * 2);
      ctx.fillStyle = '#EF4444';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(22, -48, 22, 11, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'fish': {
      // Tail
      ctx.beginPath();
      ctx.moveTo(-48, 0);
      ctx.lineTo(-84, -34);
      ctx.lineTo(-84, 34);
      ctx.closePath();
      ctx.fillStyle = '#FB923C';
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = INK;
      ctx.stroke();
      // Body
      ctx.beginPath();
      ctx.ellipse(0, 0, 56, 36, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#F97316';
      ctx.fill();
      ctx.stroke();
      // Eye
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(28, -8, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(31, -8, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'book': {
      ctx.fillStyle = '#3B82F6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(-56, -48, 112, 98, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(-38, -32, 76, 66);
      ctx.strokeRect(-38, -32, 76, 66);
      break;
    }

    case 'clock': {
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#F59E0B';
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(t * 2) * 34, Math.sin(t * 2) * 34);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -40);
      ctx.lineWidth = 7;
      ctx.stroke();
      break;
    }

    case 'gear': {
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const r = i % 2 === 0 ? 64 : 46;
        const a = (i * Math.PI) / 8;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'bubble': {
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0284C7';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-14, -14, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fill();
      break;
    }

    case 'snowflake': {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 10;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, -56);
        ctx.lineTo(0, 56);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#38BDF8';
      ctx.fill();
      break;
    }

    case 'penguin': {
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 6, 46, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 14, 30, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-12, -16);
      ctx.lineTo(12, -16);
      ctx.lineTo(0, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  // Optional crisp tiny label directly below prop
  if (prop.label && prop.label.trim()) {
    ctx.rotate(-rot);
    ctx.font = '800 28px "Poppins", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.strokeText(prop.label, 0, 108);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(prop.label, 0, 108);
  }

  ctx.restore();
}
