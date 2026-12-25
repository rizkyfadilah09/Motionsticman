import type { BubbleType, InteractionType, StickCharacter } from '../types/reel';

const INK = '#221c22';

/**
 * Draws a charming stick-figure character with:
 * - Big expressive white head + thick #221c22 comic outline
 * - Vibrant colorful shirt & shoes
 * - Animated arms/legs across 18 kid-friendly poses
 * - 13 dynamic facial expressions + blinking + live voice-amplitude mouth sync
 * - Comic reaction bubbles (!, ?, idea, star, music, heart)
 * - 11 cute science & adventure hats/accessories
 */
export function drawStickCharacter(
  ctx: CanvasRenderingContext2D,
  char: StickCharacter,
  W: number,
  H: number,
  t: number,
  speechLevel: number
) {
  const groundX = char.x * W;
  const groundY = char.y * H;
  const s = (char.scale || 1) * 1.12;
  const dir = char.facing === 'left' ? -1 : 1;

  // Lively breathing / bounce / run idle animation
  const isJump = char.pose === 'jump' || char.pose === 'cheer' || char.pose === 'celebrate';
  const isWalk = char.pose === 'walk' || char.pose === 'run';
  const bounce = isJump
    ? -Math.abs(Math.sin(t * 6.0 + char.x * 5)) * 42
    : isWalk
      ? -Math.abs(Math.sin(t * (char.pose === 'run' ? 9.5 : 6.4))) * (char.pose === 'run' ? 24 : 14)
      : Math.sin(t * 3.1 + char.x * 7) * 6;

  // Soft contact shadow on ground
  ctx.save();
  ctx.translate(groundX, groundY + 12);
  const shadowScale = Math.max(0.55, 1 + bounce / 120);
  ctx.scale(shadowScale * s, shadowScale * s);
  ctx.beginPath();
  ctx.ellipse(0, 0, 56, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(34, 28, 34, 0.22)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(groundX, groundY + bounce);
  ctx.scale(s * dir, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const hipY = -78;
  const shoulderY = -168;
  const headY = -246;
  const headR = 64;

  // ─── LEGS ────────────────────────────────────────────────────────────────
  let leftFoot = { x: -24, y: 0 };
  let rightFoot = { x: 24, y: 0 };

  if (isWalk) {
    const freq = char.pose === 'run' ? 9.5 : 6.4;
    const stride = Math.sin(t * freq) * (char.pose === 'run' ? 46 : 34);
    leftFoot = { x: stride, y: Math.min(0, -Math.cos(t * freq) * 16) };
    rightFoot = { x: -stride, y: Math.min(0, Math.cos(t * freq) * 16) };
  } else if (isJump) {
    leftFoot = { x: -34, y: -14 };
    rightFoot = { x: 34, y: -14 };
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(-12, hipY);
  ctx.lineTo(leftFoot.x, leftFoot.y - 6);
  ctx.moveTo(12, hipY);
  ctx.lineTo(rightFoot.x, rightFoot.y - 6);
  ctx.stroke();

  // Colorful shoes
  [leftFoot, rightFoot].forEach((foot) => {
    ctx.beginPath();
    ctx.ellipse(foot.x + 8, foot.y - 2, 22, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = char.shoeColor || '#F59E0B';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = INK;
    ctx.stroke();
  });

  // ─── COLORFUL TORSO / SHIRT ──────────────────────────────────────────────
  ctx.beginPath();
  ctx.moveTo(-36, shoulderY + 6);
  ctx.quadraticCurveTo(0, shoulderY - 10, 36, shoulderY + 6);
  ctx.lineTo(42, hipY + 12);
  ctx.quadraticCurveTo(0, hipY + 26, -42, hipY + 12);
  ctx.closePath();
  ctx.fillStyle = char.shirtColor || '#0EA5E9';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-16, shoulderY + 18);
  ctx.lineTo(-18, hipY - 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();

  // ─── ARMS (18 expressive poses!) ─────────────────────────────────────────
  const waggle = Math.sin(t * 5.2) * 18;
  let lElbow = { x: -58, y: -134 };
  let lHand = { x: -64, y: -88 };
  let rElbow = { x: 58, y: -134 };
  let rHand = { x: 64, y: -88 };

  switch (char.pose) {
    case 'wave':
      rElbow = { x: 66, y: -190 };
      rHand = { x: 78 + waggle, y: -252 };
      lElbow = { x: -54, y: -128 };
      lHand = { x: -46, y: -86 };
      break;
    case 'point_up':
    case 'look_up':
      rElbow = { x: 62, y: -198 };
      rHand = { x: 58, y: -278 + Math.sin(t * 4) * 8 };
      lElbow = { x: -52, y: -126 };
      lHand = { x: -44, y: -84 };
      break;
    case 'point_right':
    case 'point_at_friend':
      rElbow = { x: 68, y: -162 };
      rHand = { x: 120 + Math.sin(t * 4.5) * 8, y: -168 };
      lElbow = { x: -52, y: -130 };
      lHand = { x: -42, y: -86 };
      break;
    case 'high_five':
      rElbow = { x: 62, y: -206 };
      rHand = { x: 108 + Math.sin(t * 6) * 8, y: -242 };
      lElbow = { x: -52, y: -128 };
      lHand = { x: -44, y: -84 };
      break;
    case 'cheer':
    case 'jump':
    case 'celebrate':
      lElbow = { x: -64, y: -206 };
      lHand = { x: -84 + waggle * 0.5, y: -264 };
      rElbow = { x: 64, y: -206 };
      rHand = { x: 84 - waggle * 0.5, y: -264 };
      break;
    case 'think':
      rElbow = { x: 58, y: -158 };
      rHand = { x: 24, y: -198 };
      lElbow = { x: -54, y: -130 };
      lHand = { x: -24, y: -102 };
      break;
    case 'shrug':
      lElbow = { x: -68, y: -140 };
      lHand = { x: -94, y: -172 + waggle * 0.35 };
      rElbow = { x: 68, y: -140 };
      rHand = { x: 94, y: -172 + waggle * 0.35 };
      break;
    case 'salute':
      rElbow = { x: 66, y: -202 };
      rHand = { x: 38, y: -268 };
      lElbow = { x: -50, y: -126 };
      lHand = { x: -44, y: -84 };
      break;
    case 'listen':
      rElbow = { x: 64, y: -192 };
      rHand = { x: 56, y: -236 };
      lElbow = { x: -52, y: -126 };
      lHand = { x: -42, y: -86 };
      break;
    case 'explain':
      lElbow = { x: -66, y: -152 };
      lHand = { x: -94, y: -180 + waggle * 0.6 };
      rElbow = { x: 66, y: -152 };
      rHand = { x: 94, y: -176 - waggle * 0.6 };
      break;
    case 'hold':
      rElbow = { x: 64, y: -146 };
      rHand = { x: 98, y: -140 };
      lElbow = { x: 38, y: -132 };
      lHand = { x: 82, y: -134 };
      break;
    case 'walk':
    case 'run':
      lElbow = { x: -48, y: -134 };
      lHand = { x: -48 - waggle * 1.25, y: -92 };
      rElbow = { x: 48, y: -134 };
      rHand = { x: 48 + waggle * 1.25, y: -92 };
      break;
    case 'surprised':
      lElbow = { x: -72, y: -186 };
      lHand = { x: -88, y: -228 };
      rElbow = { x: 72, y: -186 };
      rHand = { x: 88, y: -228 };
      break;
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-34, shoulderY + 12);
  ctx.lineTo(lElbow.x, lElbow.y);
  ctx.lineTo(lHand.x, lHand.y);
  ctx.moveTo(34, shoulderY + 12);
  ctx.lineTo(rElbow.x, rElbow.y);
  ctx.lineTo(rHand.x, rHand.y);
  ctx.stroke();

  [lHand, rHand].forEach((hand) => {
    ctx.beginPath();
    ctx.arc(hand.x, hand.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();
  });

  // ─── BIG WHITE HEAD ──────────────────────────────────────────────────────
  const headTilt =
    char.pose === 'look_up'
      ? -0.14
      : char.expression === 'confused'
        ? 0.12
        : Math.sin(t * 2.1 + char.x * 5) * 0.05;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(headTilt);

  if (char.hat === 'astronaut') {
    ctx.beginPath();
    ctx.arc(0, 0, headR + 22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, headR, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(251, 113, 133, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-34, 14, 12, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(34, 14, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const blinkPhase = (t + char.x * 4) % 3.6;
  const isBlinking =
    blinkPhase > 3.42 &&
    char.expression !== 'shocked' &&
    char.expression !== 'amazed' &&
    char.expression !== 'excited';

  const eyeOffsetX = 18;
  const eyeY = -6;
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;

  if (isBlinking || char.expression === 'sleepy') {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-eyeOffsetX - 9, eyeY);
    ctx.lineTo(-eyeOffsetX + 9, eyeY);
    ctx.moveTo(eyeOffsetX - 9, eyeY);
    ctx.lineTo(eyeOffsetX + 9, eyeY);
    ctx.stroke();
  } else if (char.expression === 'wink') {
    ctx.beginPath();
    ctx.arc(-eyeOffsetX + 4, eyeY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(eyeOffsetX + 4, eyeY + 3, 10, Math.PI, 0, false);
    ctx.stroke();
  } else if (char.expression === 'laugh' || char.expression === 'excited') {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(-eyeOffsetX, eyeY + 4, 10, Math.PI, 0, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeOffsetX, eyeY + 4, 10, Math.PI, 0, false);
    ctx.stroke();
  } else {
    const rEye =
      char.expression === 'shocked' || char.expression === 'amazed' || char.expression === 'idea'
        ? 10
        : 7.5;
    ctx.beginPath();
    ctx.arc(-eyeOffsetX + 4, eyeY, rEye, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX + 4, eyeY, rEye, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-eyeOffsetX + 6, eyeY - 3, 2.8, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX + 6, eyeY - 3, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive eyebrows
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  if (char.expression === 'curious' || char.expression === 'thinking' || char.expression === 'confused') {
    ctx.beginPath();
    ctx.moveTo(-26, -24);
    ctx.lineTo(-8, -22);
    ctx.moveTo(10, -28);
    ctx.lineTo(30, -34);
    ctx.stroke();
  } else if (char.expression === 'determined') {
    ctx.beginPath();
    ctx.moveTo(-26, -28);
    ctx.lineTo(-6, -20);
    ctx.moveTo(28, -28);
    ctx.lineTo(8, -20);
    ctx.stroke();
  } else if (char.expression === 'shocked' || char.expression === 'amazed' || char.expression === 'idea') {
    ctx.beginPath();
    ctx.arc(-14, -26, 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(20, -26, 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Mouth synced to voice amplitude
  const mouthOpen = char.speaking ? Math.min(1, speechLevel * 1.65) : 0;
  ctx.save();
  ctx.translate(4, 24);
  if (mouthOpen > 0.14) {
    const h = 6 + mouthOpen * 16;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#E11D48';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else if (char.expression === 'shocked' || char.expression === 'amazed' || char.expression === 'idea') {
    ctx.beginPath();
    ctx.arc(0, 2, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#E11D48';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else if (char.expression === 'thinking' || char.expression === 'curious' || char.expression === 'confused') {
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.quadraticCurveTo(0, -4, 14, 4);
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, -6, 18, 0.25, Math.PI - 0.25);
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.restore();

  drawHat(ctx, char.hat, headR, char.shirtColor);
  ctx.restore(); // head
  ctx.restore(); // character (unflipped for crisp upright comic bubble!)

  // Floating upright comic reaction bubble
  if (char.bubble && char.bubble !== 'none') {
    drawReactionBubble(ctx, char.bubble, groundX + dir * 78 * s, groundY + bounce - 315 * s, t);
  }
}

function drawReactionBubble(
  ctx: CanvasRenderingContext2D,
  bubble: BubbleType,
  x: number,
  y: number,
  t: number
) {
  const bob = Math.sin(t * 4.5) * 8;
  ctx.save();
  ctx.translate(x, y + bob);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const glyph =
    bubble === 'exclaim'
      ? '!'
      : bubble === 'question'
        ? '?'
        : bubble === 'idea'
          ? '💡'
          : bubble === 'star'
            ? '★'
            : bubble === 'music'
              ? '♪'
              : '♥';
  const color =
    bubble === 'exclaim'
      ? '#EF4444'
      : bubble === 'question'
        ? '#0284C7'
        : bubble === 'star'
          ? '#F59E0B'
          : bubble === 'music'
            ? '#8B5CF6'
            : '#EC4899';

  ctx.font = '800 36px "Poppins", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(glyph, 0, 2);
  ctx.restore();
}

/**
 * Draws celebratory sparks or comic interaction FX between two characters.
 */
export function drawInteractionFx(
  ctx: CanvasRenderingContext2D,
  interaction: InteractionType | undefined,
  chars: StickCharacter[],
  W: number,
  H: number,
  t: number
) {
  if (!interaction || interaction === 'none' || chars.length < 2) return;
  const mx = ((chars[0].x + chars[1].x) / 2) * W;
  const my = ((chars[0].y + chars[1].y) / 2) * H - 270;

  ctx.save();
  ctx.translate(mx, my);

  if (interaction === 'high_five' || interaction === 'celebrate') {
    const pulse = 0.8 + Math.abs(Math.sin(t * 7)) * 0.45;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const r = i % 2 === 0 ? 48 : 20;
      const a = (i * Math.PI) / 6 + t * 1.4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (interaction === 'debate') {
    // Little energetic spark lines between debating friends
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 18, -14 + Math.sin(t * 8 + i) * 6);
      ctx.lineTo(i * 18, 14 + Math.sin(t * 8 + i) * 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHat(
  ctx: CanvasRenderingContext2D,
  hat: StickCharacter['hat'],
  R: number,
  shirtColor: string
) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;

  switch (hat) {
    case 'scientist_hair': {
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(-R + 8, -22);
      ctx.lineTo(-R - 22, -48);
      ctx.lineTo(-34, -R - 2);
      ctx.lineTo(-10, -R - 32);
      ctx.lineTo(14, -R - 6);
      ctx.lineTo(42, -R - 28);
      ctx.lineTo(R + 18, -36);
      ctx.lineTo(R - 4, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'goggles': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(-R, -44, R * 2, 14);
      ctx.strokeRect(-R, -44, R * 2, 14);
      [-20, 22].forEach((gx) => {
        ctx.beginPath();
        ctx.arc(gx, -36, 18, 0, Math.PI * 2);
        ctx.fillStyle = '#38BDF8';
        ctx.fill();
        ctx.stroke();
      });
      break;
    }

    case 'glasses': {
      ctx.fillStyle = 'rgba(186,230,253,0.45)';
      [-14, 22].forEach((gx) => {
        ctx.beginPath();
        ctx.arc(gx, -6, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(3, -6);
      ctx.lineTo(5, -6);
      ctx.stroke();
      break;
    }

    case 'cap': {
      ctx.fillStyle = shirtColor || '#EF4444';
      ctx.beginPath();
      ctx.arc(0, -18, R - 2, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(0, -24, R + 24, 16, 8);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'explorer': {
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.ellipse(0, -34, R + 22, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -38, R * 0.68, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'bow': {
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.ellipse(-28, -R + 2, 22, 14, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(12, -R + 2, 22, 14, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-8, -R + 2, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#F472B6';
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'headband': {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.roundRect(-R + 2, -38, R * 2 - 4, 16, 6);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'crown': {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-36, -R + 8);
      ctx.lineTo(-42, -R - 34);
      ctx.lineTo(-14, -R - 14);
      ctx.lineTo(0, -R - 42);
      ctx.lineTo(14, -R - 14);
      ctx.lineTo(42, -R - 34);
      ctx.lineTo(36, -R + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'wizard': {
      ctx.fillStyle = '#6366F1';
      ctx.beginPath();
      ctx.ellipse(0, -34, R + 18, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-38, -36);
      ctx.lineTo(4, -R - 72);
      ctx.lineTo(38, -36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(0, -R - 22, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    default:
      break;
  }
}
