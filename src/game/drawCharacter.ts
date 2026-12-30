import type { CharacterSpec } from './characters';
import { GROUND_Y, type DinoState } from './types';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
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

function drawLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  footX: number,
  footY: number,
  color: string,
  outline: string
): void {
  ctx.save();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 8.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(footX, footY - 3);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 4.8;
  ctx.stroke();

  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.roundRect(footX - 3.5, footY - 4, 10, 4.5, 2);
  ctx.fill();
  ctx.restore();
}

function drawDeadEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  outline: string
): void {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const arm = radius * 0.52;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - arm, cy - arm);
  ctx.lineTo(cx + arm, cy + arm);
  ctx.moveTo(cx + arm, cy - arm);
  ctx.lineTo(cx - arm, cy + arm);
  ctx.stroke();
  ctx.restore();
}

function drawDizzyStars(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  timeSec: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 2; i++) {
    const angle = timeSec * 4.2 + i * Math.PI;
    const sx = Math.cos(angle) * 14;
    const sy = Math.sin(angle) * 4.2;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let p = 0; p < 8; p++) {
      const r = p % 2 === 0 ? 4.4 : 1.9;
      const a = (p * Math.PI) / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawBackAccessory(
  ctx: CanvasRenderingContext2D,
  c: CharacterSpec,
  isDuck: boolean,
  timeSec: number
): void {
  const wave = Math.sin(timeSec * 11) * 3;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = c.outline;
  ctx.lineWidth = 2;

  if (c.accessory === 'scarf') {
    const nx = isDuck ? 6 : -6;
    const ny = isDuck ? -23 : -36;
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(nx, ny);
    ctx.quadraticCurveTo(nx - 16, ny - 2 + wave * 0.5, nx - 28, ny + 5 + wave);
    ctx.lineTo(nx - 24, ny + 12 + wave * 0.9);
    ctx.quadraticCurveTo(nx - 12, ny + 6, nx, ny + 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (c.accessory === 'ninja') {
    const nx = isDuck ? 12 : -4;
    const ny = isDuck ? -24 : -53;
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(nx, ny);
    ctx.quadraticCurveTo(nx - 16, ny - 5 + wave, nx - 29, ny + 1 + wave * 1.1);
    ctx.lineTo(nx - 27, ny + 6 + wave);
    ctx.quadraticCurveTo(nx - 14, ny + 2, nx, ny + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(nx - 2, ny + 3);
    ctx.quadraticCurveTo(nx - 12, ny + 8 - wave * 0.6, nx - 22, ny + 14 - wave * 0.7);
    ctx.lineTo(nx - 19, ny + 17 - wave * 0.6);
    ctx.quadraticCurveTo(nx - 10, ny + 11, nx - 2, ny + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (c.accessory === 'jetpack') {
    const bx = isDuck ? -10 : -18;
    const by = isDuck ? -31 : -39;
    // Animated exhaust flame
    const fl = 9 + Math.sin(timeSec * 36) * 4;
    ctx.fillStyle = c.accentAlt ?? '#fb923c';
    ctx.strokeStyle = 'rgba(154, 52, 18, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bx + 2, by + 18);
    ctx.lineTo(bx + 7, by + 18 + fl);
    ctx.lineTo(bx + 12, by + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(bx + 4.5, by + 18);
    ctx.lineTo(bx + 7, by + 18 + fl * 0.55);
    ctx.lineTo(bx + 9.5, by + 18);
    ctx.closePath();
    ctx.fill();
    // Tank
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 2;
    ctx.fillStyle = c.accent;
    roundRect(ctx, bx, by, 14, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx + 2, by + 7, 10, 4);
  } else if (c.accessory === 'wings_halo') {
    const flap = Math.sin(timeSec * 10) * 0.16;
    const wx = isDuck ? -4 : -10;
    const wy = isDuck ? -22 : -33;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(-0.2 + flap);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-18, -16, -28, -4);
    ctx.quadraticCurveTo(-19, 2, -23, 8);
    ctx.quadraticCurveTo(-13, 8, -14, 13);
    ctx.quadraticCurveTo(-4, 10, 2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (c.accessory === 'royal_crown') {
    const nx = isDuck ? 5 : -8;
    const ny = isDuck ? -21 : -37;
    ctx.fillStyle = c.accentAlt ?? '#e11d48';
    ctx.beginPath();
    ctx.moveTo(nx, ny);
    ctx.quadraticCurveTo(nx - 18, ny + 4 + wave * 0.4, nx - 30, ny + 18 + wave * 0.6);
    ctx.lineTo(nx - 22, ny + 25 + wave * 0.5);
    ctx.quadraticCurveTo(nx - 10, ny + 18, nx + 2, ny + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (c.accessory === 'spikes') {
    ctx.fillStyle = c.accent;
    const pts = isDuck
      ? [
          [-18, -22],
          [-10, -26],
          [-1, -27],
          [8, -26],
        ]
      : [
          [-22, -31],
          [-15, -35],
          [-11, -29],
          [-9, -39],
          [-6, -45],
        ];
    for (const [sx, sy] of pts) {
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy + 5);
      ctx.lineTo(sx - 1, sy - 4);
      ctx.lineTo(sx + 4, sy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHeadAccessory(
  ctx: CanvasRenderingContext2D,
  c: CharacterSpec,
  isDuck: boolean,
  timeSec: number,
  isDead: boolean
): void {
  const hx = isDuck ? 22 : 10;
  const hy = isDuck ? -28 : -58;
  const eyeX = isDuck ? 24 : 8;
  const eyeY = isDuck ? -22 : -51;

  ctx.save();
  ctx.strokeStyle = c.outline;
  ctx.lineWidth = 1.9;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (c.accessory) {
    case 'leaf': {
      const sway = Math.sin(timeSec * 5.2) * 0.14;
      ctx.save();
      ctx.translate(hx + 2, hy + 1);
      ctx.rotate(sway);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(0, -10, 4, -12);
      ctx.stroke();
      ctx.fillStyle = c.accentAlt ?? '#22c55e';
      ctx.beginPath();
      ctx.ellipse(-3, -10, 7, 3.8, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.ellipse(9, -11, 7.5, 4, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'scarf': {
      const nx = isDuck ? 10 : 6;
      const ny = isDuck ? -21 : -38;
      ctx.fillStyle = c.accent;
      roundRect(ctx, nx - 11, ny, 22, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.accentAlt ?? '#fef08a';
      ctx.fillRect(nx - 6, ny + 2, 12, 2);
      break;
    }

    case 'cat_ears': {
      ctx.fillStyle = c.body;
      [
        [hx - 9, hy + 2, -2],
        [hx + 5, hy + 2, 2],
      ].forEach(([ex, ey, tipShift]) => {
        ctx.beginPath();
        ctx.moveTo(ex - 5, ey + 2);
        ctx.lineTo(ex + tipShift, ey - 10);
        ctx.lineTo(ex + 5, ey + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.moveTo(ex - 2.5, ey);
        ctx.lineTo(ex + tipShift * 0.7, ey - 6);
        ctx.lineTo(ex + 2.5, ey);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c.body;
      });
      break;
    }

    case 'sunglasses': {
      if (!isDead) {
        ctx.fillStyle = c.accent;
        ctx.strokeStyle = c.outline;
        ctx.lineWidth = 1.6;
        // Temple arm
        ctx.beginPath();
        ctx.moveTo(hx - 12, eyeY - 1);
        ctx.lineTo(eyeX - 5, eyeY - 1);
        ctx.stroke();
        // Lens
        roundRect(ctx, eyeX - 6, eyeY - 4.5, 13, 8.5, 2.5);
        ctx.fill();
        ctx.stroke();
        // Diagonal glint
        ctx.strokeStyle = c.accentAlt ?? '#38bdf8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(eyeX - 3, eyeY + 2);
        ctx.lineTo(eyeX + 2, eyeY - 2.5);
        ctx.stroke();
      }
      break;
    }

    case 'bunny_ears': {
      const flop = Math.sin(timeSec * 6.5) * 0.08;
      [
        [-7, -0.18 + flop],
        [2, 0.08 - flop],
      ].forEach(([dx, rot]) => {
        ctx.save();
        ctx.translate(hx + dx, hy + 1);
        ctx.rotate(rot);
        ctx.fillStyle = c.body;
        ctx.beginPath();
        ctx.ellipse(0, -10, 4.4, 11.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c.accentAlt ?? '#f9a8d4';
        ctx.beginPath();
        ctx.ellipse(0, -9, 2.1, 7.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      break;
    }

    case 'cap': {
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(hx + 2, hy + 3, 13, Math.PI, 0, false);
      ctx.lineTo(hx - 20, hy + 5);
      ctx.lineTo(hx - 20, hy + 2);
      ctx.lineTo(hx - 11, hy + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Front badge
      ctx.fillStyle = c.accentAlt ?? '#ffffff';
      ctx.beginPath();
      ctx.arc(hx + 7, hy - 3, 3, 0, Math.PI * 2);
      ctx.fill();
      // Top button
      ctx.fillStyle = c.accentAlt ?? '#ffffff';
      ctx.beginPath();
      ctx.arc(hx + 2, hy - 10.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'chef': {
      ctx.fillStyle = c.accent;
      roundRect(ctx, hx - 9, hy - 4, 21, 7, 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx - 5, hy - 9, 6.5, 0, Math.PI * 2);
      ctx.arc(hx + 2, hy - 13, 7.5, 0, Math.PI * 2);
      ctx.arc(hx + 9, hy - 9, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.fillRect(hx - 7, hy - 12, 17, 9);
      ctx.fillStyle = c.accentAlt ?? '#ef4444';
      ctx.fillRect(hx - 8, hy - 1, 19, 2.5);
      break;
    }

    case 'ninja': {
      ctx.fillStyle = c.accent;
      roundRect(ctx, hx - 13, hy + 2, 29, 5.5, 2);
      ctx.fill();
      ctx.stroke();
      // Forehead plate
      ctx.fillStyle = '#e2e8f0';
      roundRect(ctx, hx + 6, hy + 2.5, 9, 4.5, 1.2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'crystal': {
      ctx.fillStyle = c.accent;
      const shards = [
        [-7, -11, -3, 2, -10, 2],
        [0, -16, 4, 2, -5, 2],
        [8, -11, 11, 2, 3, 2],
      ];
      shards.forEach(([tx, ty, bx1, by1, bx2, by2], idx) => {
        ctx.fillStyle = idx === 1 ? '#ffffff' : c.accentAlt ?? '#67e8f9';
        ctx.beginPath();
        ctx.moveTo(hx + tx, hy + ty);
        ctx.lineTo(hx + bx1, hy + by1);
        ctx.lineTo(hx + bx2, hy + by2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      break;
    }

    case 'pirate': {
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(hx - 14, hy + 5);
      ctx.quadraticCurveTo(hx + 2, hy - 11, hx + 16, hy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Skull coin badge
      ctx.fillStyle = c.accentAlt ?? '#fbbf24';
      ctx.beginPath();
      ctx.arc(hx + 5, hy + 0.5, 2.7, 0, Math.PI * 2);
      ctx.fill();
      // Eyepatch
      if (!isDead) {
        ctx.strokeStyle = c.outline;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(hx - 11, eyeY - 3);
        ctx.lineTo(eyeX + 5, eyeY + 1);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, 4.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'viking': {
      // Dome helm
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(hx + 2, hy + 4, 13, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      roundRect(ctx, hx - 12, hy + 1, 28, 4.5, 2);
      ctx.fill();
      ctx.stroke();
      // Curved horns
      ctx.fillStyle = c.accentAlt ?? '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(hx - 8, hy - 1);
      ctx.quadraticCurveTo(hx - 20, hy - 6, hx - 15, hy - 18);
      ctx.quadraticCurveTo(hx - 13, hy - 8, hx - 4, hy - 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx + 10, hy - 2);
      ctx.quadraticCurveTo(hx + 21, hy - 6, hx + 17, hy - 16);
      ctx.quadraticCurveTo(hx + 14, hy - 8, hx + 7, hy - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'visor': {
      // Metallic top crest
      ctx.fillStyle = c.bodyDark;
      roundRect(ctx, hx - 4, hy - 4, 14, 5, 2);
      ctx.fill();
      ctx.stroke();
      if (!isDead) {
        ctx.fillStyle = c.accentAlt ?? '#0e7490';
        roundRect(ctx, eyeX - 6, eyeY - 4, 17, 7.8, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c.accent;
        const scan = Math.sin(timeSec * 8) * 3;
        ctx.fillRect(eyeX - 3 + scan * 0.5, eyeY - 1.8, 10, 3.2);
      }
      break;
    }

    case 'antenna': {
      const pulse = 3.2 + Math.sin(timeSec * 12) * 0.8;
      [
        [hx - 4, hx - 11],
        [hx + 6, hx + 12],
      ].forEach(([bx, tx]) => {
        ctx.beginPath();
        ctx.moveTo(bx, hy + 1);
        ctx.lineTo(tx, hy - 14);
        ctx.stroke();
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(tx, hy - 15, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      break;
    }

    case 'wizard': {
      ctx.fillStyle = c.accentAlt ?? '#4c1d95';
      // Brim
      ctx.beginPath();
      ctx.ellipse(hx + 2, hy + 3, 18, 4.5, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cone
      ctx.beginPath();
      ctx.moveTo(hx - 11, hy + 2);
      ctx.quadraticCurveTo(hx - 2, hy - 18, hx - 14, hy - 28);
      ctx.quadraticCurveTo(hx + 4, hy - 18, hx + 13, hy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden star
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(hx + 1, hy - 8, 2.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'flame': {
      const flick = Math.sin(timeSec * 18) * 3;
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(hx - 11, hy + 2);
      ctx.quadraticCurveTo(hx - 10, hy - 12, hx - 2 + flick * 0.5, hy - 17);
      ctx.quadraticCurveTo(hx + 3, hy - 9, hx + 6 - flick * 0.4, hy - 20);
      ctx.quadraticCurveTo(hx + 12, hy - 11, hx + 13, hy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.accentAlt ?? '#fef08a';
      ctx.beginPath();
      ctx.moveTo(hx - 5, hy + 2);
      ctx.quadraticCurveTo(hx - 1, hy - 9, hx + 3 - flick * 0.3, hy - 13);
      ctx.quadraticCurveTo(hx + 8, hy - 6, hx + 8, hy + 2);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'wings_halo': {
      if (!isDead) {
        const hover = Math.sin(timeSec * 4.5) * 2;
        ctx.save();
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 4.4;
        ctx.beginPath();
        ctx.ellipse(hx + 2, hy - 11 + hover, 12, 3.6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'samurai': {
      ctx.fillStyle = c.accentAlt ?? '#1e293b';
      ctx.beginPath();
      ctx.arc(hx + 2, hy + 4, 13, Math.PI, 0, false);
      ctx.lineTo(hx + 16, hy + 5);
      ctx.lineTo(hx - 13, hy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden crescent maedate
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(hx + 2, hy - 1);
      ctx.quadraticCurveTo(hx - 12, hy - 14, hx - 9, hy - 22);
      ctx.quadraticCurveTo(hx - 4, hy - 12, hx + 2, hy - 7);
      ctx.quadraticCurveTo(hx + 8, hy - 12, hx + 13, hy - 22);
      ctx.quadraticCurveTo(hx + 16, hy - 14, hx + 2, hy - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'astronaut': {
      ctx.save();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
      ctx.strokeStyle = c.outline;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(hx + 2, hy + 10, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glass highlight
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(hx + 2, hy + 10, 14.5, -Math.PI * 0.78, -Math.PI * 0.42);
      ctx.stroke();
      // Orange neck ring
      ctx.strokeStyle = c.outline;
      ctx.lineWidth = 1.8;
      ctx.fillStyle = c.accentAlt ?? '#f97316';
      roundRect(ctx, hx - 12, hy + 20, 28, 5, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'tophat': {
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.ellipse(hx + 2, hy + 2, 16, 3.8, -0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, hx - 8, hy - 18, 20, 20, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.accentAlt ?? '#d97706';
      ctx.fillRect(hx - 7.5, hy - 4, 19, 4.5);
      break;
    }

    case 'prism_crown': {
      const hover = Math.sin(timeSec * 5) * 2;
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(hx - 11, hy + 3);
      ctx.lineTo(hx - 9, hy - 8);
      ctx.lineTo(hx - 2, hy - 2);
      ctx.lineTo(hx + 2, hy - 13);
      ctx.lineTo(hx + 7, hy - 2);
      ctx.lineTo(hx + 13, hy - 8);
      ctx.lineTo(hx + 13, hy + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Floating prism shard
      ctx.save();
      ctx.translate(hx + 2, hy - 22 + hover);
      ctx.fillStyle = c.accentAlt ?? '#f472b6';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(4.2, 0);
      ctx.lineTo(0, 5);
      ctx.lineTo(-4.2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'royal_crown': {
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(hx - 11, hy + 3);
      ctx.lineTo(hx - 13, hy - 11);
      ctx.lineTo(hx - 4, hy - 4);
      ctx.lineTo(hx + 2, hy - 14);
      ctx.lineTo(hx + 8, hy - 4);
      ctx.lineTo(hx + 15, hy - 11);
      ctx.lineTo(hx + 14, hy + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Center ruby jewel
      ctx.fillStyle = c.accentAlt ?? '#e11d48';
      ctx.beginPath();
      ctx.arc(hx + 2, hy - 2, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'spikes':
    case 'jetpack':
    case 'none':
    default:
      break;
  }

  ctx.restore();
}

export interface DrawCharacterOptions {
  showAuras?: boolean;
  /** Render centered around local origin (0, 0) instead of world coords (dino.x + 26, GROUND_Y + dino.y) */
  localOrigin?: boolean;
}

function drawDecorativePattern(
  ctx: CanvasRenderingContext2D,
  c: CharacterSpec,
  isDuck: boolean,
  timeSec: number
): void {
  const pattern = c.pattern;
  if (!pattern || pattern === 'none') return;

  const trim = c.trim ?? c.accent;
  const alt = c.accentAlt ?? c.belly;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (pattern === 'spots') {
    // Velvet Rose: pearl-gold teardrop spots & soft cheek shimmer
    const spots = isDuck
      ? [
          [-10, -21, 2.5],
          [-2, -23, 2.2],
          [5, -20, 2.1],
          [-20, -17, 1.8],
        ]
      : [
          [-7, -33, 2.6],
          [-9, -25, 2.1],
          [-2, -28, 2.2],
          [-20, -26, 2.0],
          [-14, -21, 1.8],
        ];
    for (let i = 0; i < spots.length; i++) {
      const [sx, sy, r] = spots[i];
      ctx.fillStyle = i % 2 === 0 ? trim : alt;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate gold belly seam
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    if (isDuck) {
      ctx.ellipse(2, -12, 13, 5, 0, 0.2, Math.PI - 0.2);
    } else {
      ctx.moveTo(0, -33);
      ctx.quadraticCurveTo(10, -28, 7.5, -16);
    }
    ctx.stroke();
  } else if (pattern === 'scales') {
    // Jade Porcelain: warm brass crescent scale filigree
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.9;
    const arcs = isDuck
      ? [
          [-12, -20],
          [-4, -21],
          [4, -19],
        ]
      : [
          [-8, -32],
          [-2, -31],
          [-10, -24],
          [-4, -23],
          [-18, -24],
        ];
    for (const [ax, ay] of arcs) {
      ctx.beginPath();
      ctx.arc(ax, ay, 3.2, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
    ctx.fillStyle = alt;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    if (isDuck) ctx.arc(16, -24, 1.8, 0, Math.PI * 2);
    else ctx.arc(-1, -54, 1.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (pattern === 'stripes') {
    // Sunset Opal: diagonal sunlit & rose-pearl decorative bands
    ctx.lineWidth = 2.6;
    if (isDuck) {
      ctx.strokeStyle = alt;
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(-9, -15);
      ctx.stroke();
      ctx.strokeStyle = trim;
      ctx.beginPath();
      ctx.moveTo(-5, -24);
      ctx.lineTo(0, -16);
      ctx.stroke();
      ctx.strokeStyle = alt;
      ctx.beginPath();
      ctx.moveTo(4, -23);
      ctx.lineTo(8, -16);
      ctx.stroke();
    } else {
      ctx.strokeStyle = alt;
      ctx.beginPath();
      ctx.moveTo(-12, -31);
      ctx.lineTo(-5, -28);
      ctx.stroke();
      ctx.strokeStyle = trim;
      ctx.beginPath();
      ctx.moveTo(-13, -24);
      ctx.lineTo(-4, -21);
      ctx.stroke();
      ctx.strokeStyle = alt;
      ctx.beginPath();
      ctx.moveTo(-25, -31);
      ctx.lineTo(-19, -24);
      ctx.stroke();
      ctx.strokeStyle = trim;
      ctx.beginPath();
      ctx.moveTo(-19, -25);
      ctx.lineTo(-14, -19);
      ctx.stroke();
    }
  } else if (pattern === 'gilded') {
    // Obsidian Gold: gleaming 24k gold collar, tail cuff & belly rim
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.1;
    if (isDuck) {
      ctx.beginPath();
      ctx.moveTo(-11, -18);
      ctx.lineTo(-2, -23);
      ctx.lineTo(7, -18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-26, -18);
      ctx.lineTo(-21, -12);
      ctx.stroke();
    } else {
      // Gold chevron sash
      ctx.beginPath();
      ctx.moveTo(-12, -31);
      ctx.lineTo(-3, -24);
      ctx.lineTo(6, -32);
      ctx.stroke();
      // Gold belly edge
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(13, -29, 8, -15);
      ctx.stroke();
      // Tail gold ring
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-23, -30);
      ctx.lineTo(-18, -22);
      ctx.stroke();
    }
    // Tiny diamond sparkle on head/cheek
    ctx.fillStyle = alt;
    const dx = isDuck ? 14 : 1;
    const dy = isDuck ? -22 : -47;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 3);
    ctx.lineTo(dx + 2.4, dy);
    ctx.lineTo(dx, dy + 3);
    ctx.lineTo(dx - 2.4, dy);
    ctx.closePath();
    ctx.fill();
  } else if (pattern === 'aurora') {
    // Royal Aurora: shimmering iridescent cyan-violet wave ribbon
    const shimmer = 0.7 + 0.3 * Math.sin(timeSec * 4.8);
    ctx.globalAlpha = shimmer;
    const grad = ctx.createLinearGradient(isDuck ? -22 : -24, -36, 12, -16);
    grad.addColorStop(0, alt);
    grad.addColorStop(0.55, trim);
    grad.addColorStop(1, '#ffffff');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (isDuck) {
      ctx.moveTo(-24, -17);
      ctx.quadraticCurveTo(-12, -25, -2, -19);
      ctx.quadraticCurveTo(6, -15, 11, -21);
    } else {
      ctx.moveTo(-26, -32);
      ctx.quadraticCurveTo(-16, -24, -8, -32);
      ctx.quadraticCurveTo(-2, -37, 4, -29);
    }
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    const px = isDuck ? -3 : -6;
    const py = isDuck ? -22 : -23;
    ctx.beginPath();
    ctx.arc(px, py, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(px - 6, py + 4, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  dino: DinoState,
  timeSec: number,
  character: CharacterSpec,
  options: DrawCharacterOptions = {}
): void {
  const isDead = dino.expression === 'dead';
  if (!isDead && dino.invulnTimer > 0 && Math.floor(timeSec * 18) % 2 === 0) {
    return;
  }

  const baseFeetX = options.localOrigin ? 0 : dino.x + 26;
  const baseFeetY = options.localOrigin ? 0 : GROUND_Y + dino.y;
  const isDuck = dino.isDucking && dino.isGrounded;
  const legPhase = !isDead && dino.isGrounded ? dino.runDistance * 0.085 : 0.4;
  const bodyBob = !isDead && dino.isGrounded ? Math.abs(Math.sin(legPhase)) * -3.5 : 0;

  ctx.save();
  ctx.translate(baseFeetX, baseFeetY);
  if (isDead) {
    ctx.rotate(isDuck ? -0.09 : -0.15);
  }
  ctx.scale(dino.scaleX, dino.scaleY);

  if (options.showAuras !== false) {
    const hasShield = dino.shieldTimer > 0;
    if (!isDead && dino.doubleScoreTimer > 0) {
      ctx.save();
      const cy = isDuck ? -20 : -30;
      const pulse = 1 + Math.sin(timeSec * 9) * 0.06;
      ctx.strokeStyle = 'rgba(124, 58, 237, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, cy, (hasShield ? 45 : 39) * pulse, timeSec * 1.8, timeSec * 1.8 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (!isDead && dino.doubleCoinsTimer > 0) {
      ctx.save();
      const cy = isDuck ? -20 : -30;
      const pulse = 1 + Math.sin(timeSec * 8 + 1.4) * 0.05;
      const r = (dino.doubleScoreTimer > 0 ? (hasShield ? 50 : 45) : hasShield ? 45 : 39) * pulse;
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, cy, r, -timeSec * 1.5, -timeSec * 1.5 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (!isDead && hasShield) {
      ctx.save();
      const expiring = dino.shieldTimer < 3;
      const warningAlpha = expiring ? (Math.floor(timeSec * 12) % 2 === 0 ? 0.95 : 0.35) : 1;
      ctx.globalAlpha = warningAlpha;
      const cy = isDuck ? -20 : -30;
      ctx.fillStyle = 'rgba(20, 184, 166, 0.18)';
      ctx.strokeStyle = '#0d9488';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, cy, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  const bodyFill = dino.flashTimer > 0 ? '#ffffff' : character.body;
  const bodyDarkFill = dino.flashTimer > 0 ? '#ffffff' : character.bodyDark;
  const bellyFill = dino.flashTimer > 0 ? '#ffffff' : character.belly;
  const outline = character.outline;
  ctx.lineWidth = 2.3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const legA = dino.isGrounded ? Math.sin(legPhase) * 8 : -4;
  const legB = dino.isGrounded ? Math.sin(legPhase + Math.PI) * 8 : 5;

  drawBackAccessory(ctx, character, isDuck, timeSec);
  drawLeg(ctx, -4 + legB * 0.7, isDuck ? -10 : -16, -2 + legB, 0, bodyDarkFill, outline);

  if (isDuck) {
    ctx.save();
    ctx.translate(4, bodyBob * 0.5);
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.lineTo(-34, -21);
    ctx.lineTo(-26, -12);
    ctx.lineTo(-10, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-2, -17, 20, 11, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bellyFill;
    ctx.beginPath();
    ctx.ellipse(2, -12, 13, 5, 0, 0, Math.PI);
    ctx.fill();

    if (dino.flashTimer <= 0) {
      drawDecorativePattern(ctx, character, true, timeSec);
    }

    ctx.fillStyle = bodyFill;
    roundRect(ctx, 10, -28, 28, 17, 6);
    ctx.fill();
    ctx.stroke();

    drawLeg(ctx, -8 + legA * 0.6, -11, -6 + legA, 0, bodyFill, outline);

    if (isDead) {
      drawDeadEye(ctx, 24, -22, 4.4, outline);
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.ellipse(31, -14, 4.2, 3.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(33, -12.5, 3, 2, 0.2, 0, Math.PI * 2);
      ctx.fill();
      drawDizzyStars(ctx, 20, -37, timeSec);
    } else {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(21, -22);
      ctx.lineTo(27, -20);
      ctx.stroke();
    }
    drawHeadAccessory(ctx, character, true, timeSec, isDead);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(0, bodyBob);

    // Tail
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-10, -26);
    ctx.quadraticCurveTo(-24, -29, -32, -39 + Math.sin(legPhase * 0.5) * 3);
    ctx.quadraticCurveTo(-24, -18, -8, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Torso
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(-13, -15);
    ctx.quadraticCurveTo(-18, -32, -4, -41);
    ctx.lineTo(13, -38);
    ctx.quadraticCurveTo(18, -24, 10, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Belly
    ctx.fillStyle = bellyFill;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(13, -29, 8, -15);
    ctx.quadraticCurveTo(-2, -14, -2, -24);
    ctx.closePath();
    ctx.fill();

    if (dino.flashTimer <= 0) {
      drawDecorativePattern(ctx, character, false, timeSec);
    }

    // Little front arm
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, -29);
    ctx.lineTo(19, -26);
    ctx.lineTo(17, -21);
    ctx.stroke();

    // Front leg grounded cleanly on track
    ctx.translate(0, -bodyBob);
    drawLeg(ctx, -1 + legA * 0.7, -15 + bodyBob, 1 + legA, 0, bodyFill, outline);
    ctx.translate(0, bodyBob);

    // Head
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.3;
    roundRect(ctx, -4, -58, 31, 21, 7);
    ctx.fill();
    ctx.stroke();

    // Snout mouth
    if (isDead) {
      ctx.fillStyle = '#450a0a';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(20, -42, 6, 4.6, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(22.5, -39.5, 3.6, 2.4, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9f1239';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(16.5, -45.5);
      ctx.lineTo(18.5, -42.5);
      ctx.lineTo(20.5, -45.5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(11, -43);
      ctx.quadraticCurveTo(19, -40, 26, -44);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(17, -42);
      ctx.lineTo(19, -38.5);
      ctx.lineTo(21, -42);
      ctx.closePath();
      ctx.fill();
    }

    // Nostril
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(21, -53, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    if (isDead) {
      drawDeadEye(ctx, 8, -51, 5.2, outline);
      drawDizzyStars(ctx, 11, -66, timeSec);
    } else if (dino.isBlinking) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(5, -50);
      ctx.lineTo(11, -50);
      ctx.stroke();
    } else if (dino.expression === 'surprised') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8, -51, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(8.5, -51, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8, -51, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(9.1, -51, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(9.6, -52, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    drawHeadAccessory(ctx, character, false, timeSec, isDead);
    ctx.restore();
  }

  ctx.restore();
}
