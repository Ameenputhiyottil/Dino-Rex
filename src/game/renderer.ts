import {
  GROUND_Y,
  WORLD_HEIGHT,
  type CloudProp,
  type Collectible,
  type DinoState,
  type FloatingPopup,
  type Obstacle,
  type SignProp,
  type SkyPalette,
} from './types';
import type { ParticleSystem } from './particles';

export interface RenderContextState {
  worldW: number;
  topPad: number;
  bottomPad: number;
  timeSec: number;
  scrollDist: number;
  speed: number;
  level: number;
  palette: SkyPalette;
  dino: DinoState;
  obstacles: Obstacle[];
  collectibles: Collectible[];
  clouds: CloudProp[];
  signs: SignProp[];
  popups: FloatingPopup[];
  particles: ParticleSystem;
  shakeX: number;
  shakeY: number;
  levelFlash: number;
  isTitle: boolean;
}

const STAR_COORDS = Array.from({ length: 34 }, (_, i) => ({
  xNorm: ((i * 37 + 13) % 100) / 100,
  yNorm: ((i * 53 + 7) % 48) / 100,
  size: i % 5 === 0 ? 1.9 : 1.1,
  phase: i * 1.13,
}));

/**
 * Clean, calm, high-contrast outdoor Dino Run renderer.
 * Soft uncluttered sky & distant mesas ensure every obstacle and jump-zone cue
 * reads instantaneously at any speed or level.
 */
export function renderScene(
  ctx: CanvasRenderingContext2D,
  s: RenderContextState
): void {
  const { worldW, palette, timeSec, scrollDist } = s;

  ctx.save();
  ctx.translate(s.shakeX, s.shakeY);

  // 1. Calm bright sky gradient (seamless full-bleed across desktop & portrait mobile)
  const skyTopY = -s.topPad - 24;
  const skyGrad = ctx.createLinearGradient(0, skyTopY, 0, GROUND_Y + 8);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(0.62, palette.skyMid);
  skyGrad.addColorStop(1, palette.skyHorizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-16, skyTopY, worldW + 32, GROUND_Y - skyTopY + 18);

  // 2. Stars (only at Dusk / Starry Plains levels)
  if (palette.starStrength > 0.04) {
    ctx.save();
    ctx.fillStyle = '#f8fafc';
    for (let i = 0; i < STAR_COORDS.length; i++) {
      const st = STAR_COORDS[i];
      ctx.globalAlpha = palette.starStrength * (0.55 + 0.45 * Math.sin(timeSec * 2 + st.phase));
      ctx.beginPath();
      ctx.arc(st.xNorm * worldW, st.yNorm * GROUND_Y, st.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Sun / Moon high in calm sky
  drawCelestial(ctx, worldW * 0.8, GROUND_Y * palette.sunY, palette);

  // 4. Minimal soft drifting clouds (kept high above the obstacle lane!)
  for (let i = 0; i < s.clouds.length; i++) {
    drawCloud(ctx, s.clouds[i], palette);
  }

  // 5. Low-contrast flat canyon mesas & gentle horizon ridges (calm visual backing!)
  drawMesas(ctx, worldW, scrollDist * 0.08, GROUND_Y - 34, 58, 280, palette.mesaFar);
  drawMesas(ctx, worldW, scrollDist * 0.16 + 130, GROUND_Y - 12, 34, 210, palette.mesaMid);

  // 6. Subtle level milestone signposts behind the track
  for (let i = 0; i < s.signs.length; i++) {
    drawLevelSign(ctx, s.signs[i], palette.isNight);
  }

  // 7. Crisp sunlit ground track extending cleanly to bottom of viewport
  drawGroundTrack(ctx, worldW, scrollDist, palette, s.bottomPad);

  // 8. Natural contact shadows beneath obstacles
  for (let i = 0; i < s.obstacles.length; i++) {
    drawObstacleShadow(ctx, s.obstacles[i]);
  }

  // 9. Collectibles (Golden Coins & Frost/Teal Shields)
  for (let i = 0; i < s.collectibles.length; i++) {
    const c = s.collectibles[i];
    if (!c.collected) {
      drawCollectible(ctx, c, timeSec);
    }
  }

  // 10. High-Visibility Dark-Outlined Obstacles (pop effortlessly off the bright horizon!)
  for (let i = 0; i < s.obstacles.length; i++) {
    drawObstacle(ctx, s.obstacles[i], timeSec);
  }

  // 11. Contact shadow beneath Rex
  const heightRatio = Math.max(0.28, 1 - Math.abs(s.dino.y) / 170);
  const shadowW = (s.dino.isDucking && s.dino.isGrounded ? 36 : 26) * heightRatio;
  ctx.save();
  ctx.globalAlpha = 0.28 * heightRatio;
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(s.dino.x + 26, GROUND_Y + 3, shadowW, 5 * heightRatio, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 12. Hero Character: Clean Classic Rex!
  drawRex(ctx, s.dino, timeSec);

  // 13. Dust puffs & celebratory sparkles
  s.particles.renderDynamic(ctx);

  // 14. World-space floating popups (+25, Close!, Level 2!)
  for (let i = 0; i < s.popups.length; i++) {
    const pop = s.popups[i];
    const t = pop.life / pop.maxLife;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    ctx.font = '800 15px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  // 15. Subtle wind speed lines when pushing into fast high levels
  if (!s.isTitle && s.speed > 450) {
    const strength = Math.min(1, (s.speed - 450) / 420);
    ctx.save();
    ctx.strokeStyle = palette.isNight
      ? `rgba(241, 245, 249, ${0.18 * strength})`
      : `rgba(71, 85, 105, ${0.16 * strength})`;
    ctx.lineWidth = 1.6;
    const count = 4 + Math.floor(strength * 5);
    for (let i = 0; i < count; i++) {
      const ly = 56 + ((i * 53 + Math.floor(timeSec * 4) * 19) % (GROUND_Y - 90));
      const lx = worldW - ((scrollDist * 1.7 + i * 220) % (worldW + 200));
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 38 + strength * 58, ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 16. Soft golden Level-Up flash
  if (s.levelFlash > 0.01) {
    ctx.save();
    ctx.globalAlpha = s.levelFlash * 0.16;
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-16, -s.topPad - 24, worldW + 32, WORLD_HEIGHT + s.topPad + s.bottomPad + 48);
    ctx.restore();
  }

  ctx.restore();
}

function drawCelestial(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  palette: SkyPalette
): void {
  ctx.save();
  const halo = ctx.createRadialGradient(x, y, 8, x, y, 76);
  halo.addColorStop(0, palette.sunGlow);
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 76, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.sunColor;
  const moonFade = Math.max(0, Math.min(1, (palette.starStrength - 0.35) / 0.45));
  const radius = 26 - moonFade * 6;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  if (moonFade > 0.02) {
    ctx.save();
    ctx.globalAlpha = moonFade;
    ctx.fillStyle = palette.skyTop;
    ctx.beginPath();
    ctx.arc(x + 7, y - 4, radius - 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawCloud(ctx: CanvasRenderingContext2D, c: CloudProp, palette: SkyPalette): void {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(c.scale, c.scale);
  ctx.fillStyle = palette.cloudColor;
  ctx.globalAlpha = palette.cloudAlpha;
  ctx.beginPath();
  ctx.roundRect(-34, -8, 68, 20, 10);
  ctx.arc(-14, -8, 13, 0, Math.PI * 2);
  ctx.arc(6, -12, 16, 0, Math.PI * 2);
  ctx.arc(20, -5, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMesas(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  offset: number,
  baseY: number,
  maxH: number,
  period: number,
  color: string
): void {
  const start = Math.floor(offset / period) - 1;
  const end = Math.ceil((offset + worldW) / period) + 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, GROUND_Y + 4);
  for (let i = start; i <= end; i++) {
    const seed = Math.abs(Math.sin(i * 15.73) * 43758.5453) % 1;
    const x = i * period - offset;
    const w = period * (0.48 + seed * 0.34);
    const h = 18 + seed * maxH;
    const topY = baseY - h;
    ctx.lineTo(x, GROUND_Y + 4);
    ctx.lineTo(x + w * 0.2, topY);
    ctx.lineTo(x + w * 0.72, topY);
    ctx.lineTo(x + w, GROUND_Y + 4);
  }
  ctx.lineTo(worldW + 24, GROUND_Y + 4);
  ctx.closePath();
  ctx.fill();
}

function drawLevelSign(
  ctx: CanvasRenderingContext2D,
  sign: SignProp,
  isNight: boolean
): void {
  const x = sign.x;
  ctx.save();
  ctx.fillStyle = isNight ? '#475569' : '#6e4e35';
  ctx.fillRect(x - 2.5, GROUND_Y - 62, 5, 62);
  ctx.fillStyle = isNight ? '#1e293b' : '#fef3c7';
  ctx.strokeStyle = isNight ? '#94a3b8' : '#78350f';
  ctx.lineWidth = 2;
  roundRect(ctx, x - 26, GROUND_Y - 84, 52, 24, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isNight ? '#fde047' : '#78350f';
  ctx.font = '800 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(sign.label, x, GROUND_Y - 68);
  ctx.restore();
}

function drawGroundTrack(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  scrollDist: number,
  palette: SkyPalette,
  bottomPad: number
): void {
  const groundBottom = WORLD_HEIGHT + bottomPad + 24;
  const gGrad = ctx.createLinearGradient(0, GROUND_Y, 0, groundBottom);
  gGrad.addColorStop(0, palette.groundTop);
  gGrad.addColorStop(0.24, palette.groundMid);
  gGrad.addColorStop(1, palette.groundBottom);
  ctx.fillStyle = gGrad;
  ctx.fillRect(-16, GROUND_Y, worldW + 32, groundBottom - GROUND_Y);

  // Crisp dark-inked runway line so the running floor is unmistakable!
  ctx.fillStyle = palette.trackLine;
  ctx.fillRect(-16, GROUND_Y - 2, worldW + 32, 4);

  // Soft pebbles & dashes scrolling smoothly along track
  ctx.fillStyle = palette.pebbleColor;
  const step = 62;
  const start = Math.floor(scrollDist / step) - 1;
  const end = Math.ceil((scrollDist + worldW) / step) + 2;
  for (let i = start; i <= end; i++) {
    const seed = Math.abs(Math.sin(i * 42.19) * 43758.5453) % 1;
    const x = i * step - scrollDist;
    const y = GROUND_Y + 12 + seed * 34;
    ctx.globalAlpha = 0.4 + seed * 0.25;
    ctx.fillRect(x, y, 8 + seed * 14, 2.6);
  }
  ctx.globalAlpha = 1;
}

function drawObstacleShadow(ctx: CanvasRenderingContext2D, obs: Obstacle): void {
  const isAir = obs.kind === 'pterodactyl' || obs.kind === 'bird';
  const cx = obs.x + obs.w * 0.5;
  ctx.save();
  ctx.fillStyle = isAir ? 'rgba(15, 23, 42, 0.2)' : 'rgba(15, 23, 42, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, GROUND_Y + 3, obs.w * (isAir ? 0.44 : 0.48), 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCollectible(
  ctx: CanvasRenderingContext2D,
  c: Collectible,
  timeSec: number
): void {
  const bob = Math.sin(timeSec * 4.8 + c.phaseOffset) * 4.5;
  const cx = c.x + c.w * 0.5;
  const cy = c.y + c.h * 0.5 + bob;

  ctx.save();
  ctx.translate(cx, cy);

  if (c.kind === 'shield') {
    const pulse = 1 + Math.sin(timeSec * 6) * 0.08;
    ctx.fillStyle = 'rgba(20, 184, 166, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#14b8a6';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(10, -7);
    ctx.lineTo(10, 1);
    ctx.quadraticCurveTo(10, 9, 0, 13);
    ctx.quadraticCurveTo(-10, 9, -10, 1);
    ctx.lineTo(-10, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ccfbf1';
    ctx.beginPath();
    ctx.arc(0, -1, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'double_score') {
    const pulse = 1 + Math.sin(timeSec * 7.5) * 0.09;
    // Eye-catching glowing golden-violet aura
    ctx.fillStyle = 'rgba(245, 158, 11, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(pulse, pulse);
    // Crisp white outer halo + bold dark ink diamond badge
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.fillStyle = '#7c3aed';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2.4;
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = '800 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2×', 0, 1);
  } else if (c.kind === 'double_coins') {
    const pulse = 1 + Math.sin(timeSec * 7.2 + 1) * 0.08;
    // Warm gleaming golden aura
    ctx.fillStyle = 'rgba(251, 191, 36, 0.36)';
    ctx.beginPath();
    ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(pulse, pulse);
    // Offset back gold coin to visually signify "double coins"
    ctx.beginPath();
    ctx.arc(4.5, -3.5, 11.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.2;
    ctx.fill();
    ctx.stroke();

    // Front bright gold coin badge marked 2×
    ctx.beginPath();
    ctx.arc(-1.5, 1.5, 12.2, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.3;
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(-1.5, 1.5, 8.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#78350f';
    ctx.font = '800 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2×', -1.2, 2.2);
  } else {
    // Crisp gleaming golden coin
    const spin = Math.max(0.32, Math.abs(Math.cos(timeSec * 3.8 + c.phaseOffset)));
    ctx.scale(spin, 1);
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  timeSec: number
): void {
  switch (obs.kind) {
    case 'cactus_small':
      drawCactus(ctx, obs.x + obs.w * 0.5, obs.y + obs.h, obs.w, obs.h, false);
      break;
    case 'cactus_tall':
      drawCactus(ctx, obs.x + obs.w * 0.5, obs.y + obs.h, obs.w, obs.h, true);
      break;
    case 'cactus_cluster':
      drawCactus(ctx, obs.x + obs.w * 0.2, obs.y + obs.h, obs.w * 0.36, obs.h * 0.78, false);
      drawCactus(ctx, obs.x + obs.w * 0.52, obs.y + obs.h, obs.w * 0.42, obs.h, true);
      drawCactus(ctx, obs.x + obs.w * 0.82, obs.y + obs.h, obs.w * 0.34, obs.h * 0.68, false);
      break;
    case 'boulder':
      drawBoulder(ctx, obs);
      break;
    case 'hurdle':
      drawHurdle(ctx, obs);
      break;
    case 'pterodactyl':
      drawFalcon(ctx, obs, timeSec);
      break;
    case 'bird':
      drawBird(ctx, obs, timeSec);
      break;
  }
}

function drawCactus(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  w: number,
  h: number,
  tall: boolean
): void {
  const trunkW = tall ? Math.max(14, w * 0.28) : Math.max(12, w * 0.27);
  const armW = Math.max(9, trunkW * 0.68);
  const topY = bottomY - h + 4;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Crisp subtle outer white halo + thick dark ink border for instant visibility
  const shape = () => {
    ctx.beginPath();
    // Main trunk
    ctx.roundRect(cx - trunkW / 2, topY, trunkW, h - 2, trunkW / 2);
    // Left arm
    const ly = bottomY - h * 0.48;
    ctx.roundRect(cx - w * 0.46, ly - 12, armW, 22, 4.5);
    ctx.roundRect(cx - w * 0.46, ly + 1, w * 0.46, armW, 4.5);
    // Right arm
    const ry = bottomY - h * 0.62;
    ctx.roundRect(cx + w * 0.46 - armW, ry - 14, armW, 24, 4.5);
    ctx.roundRect(cx, ry + 1, w * 0.46, armW, 4.5);
  };

  shape();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5.2;
  ctx.stroke();

  shape();
  ctx.fillStyle = '#166534';
  ctx.strokeStyle = '#052e16';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.fill();

  // Sunlit highlight stripe down the left side of the trunk
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(cx - trunkW * 0.28, topY + 7, Math.max(3.5, trunkW * 0.24), h - 16);
  ctx.restore();
}

function drawBoulder(ctx: CanvasRenderingContext2D, obs: Obstacle): void {
  const x = obs.x;
  const bottomY = obs.y + obs.h;
  ctx.save();
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x + 2, bottomY);
    ctx.lineTo(x + 6, obs.y + 16);
    ctx.lineTo(x + obs.w * 0.36, obs.y + 3);
    ctx.lineTo(x + obs.w * 0.72, obs.y + 7);
    ctx.lineTo(x + obs.w - 3, obs.y + 22);
    ctx.lineTo(x + obs.w - 2, bottomY);
    ctx.closePath();
  };

  path();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  path();
  ctx.fillStyle = '#57534e';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2.6;
  ctx.fill();
  ctx.stroke();

  // Lit top facet for crisp 3D readability
  ctx.fillStyle = '#a8a29e';
  ctx.beginPath();
  ctx.moveTo(x + 8, obs.y + 17);
  ctx.lineTo(x + obs.w * 0.36, obs.y + 5);
  ctx.lineTo(x + obs.w * 0.68, obs.y + 9);
  ctx.lineTo(x + obs.w * 0.44, obs.y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHurdle(ctx: CanvasRenderingContext2D, obs: Obstacle): void {
  const x = obs.x;
  const y = obs.y;
  const bottomY = y + obs.h;
  const barH = 19;
  ctx.save();

  // Strong dark metal legs
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 6, y + 7, 7, obs.h - 7);
  ctx.fillRect(x + obs.w - 13, y + 7, 7, obs.h - 7);
  ctx.fillRect(x + 1, bottomY - 6, 17, 6);
  ctx.fillRect(x + obs.w - 18, bottomY - 6, 17, 6);

  // High-visibility safety orange & white striped crossbar
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  roundRect(ctx, x + 1, y + 2, obs.w - 2, barH, 3.5);
  ctx.stroke();

  ctx.fillStyle = '#ea580c';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2.5;
  roundRect(ctx, x + 1, y + 2, obs.w - 2, barH, 3.5);
  ctx.fill();
  ctx.stroke();

  // Bold white diagonal warning stripes
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 2, y + 3, obs.w - 4, barH - 2);
  ctx.clip();
  ctx.fillStyle = '#f8fafc';
  for (let i = -1; i < 5; i++) {
    const sx = x + i * 16;
    ctx.beginPath();
    ctx.moveTo(sx, y + barH + 2);
    ctx.lineTo(sx + 8, y + 2);
    ctx.lineTo(sx + 14, y + 2);
    ctx.lineTo(sx + 6, y + barH + 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

function drawFalcon(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  timeSec: number
): void {
  const phase = timeSec * 11 + obs.phaseOffset;
  const flap = Math.sin(phase);
  const farFlap = Math.sin(phase - 0.45);
  const cx = obs.x + obs.w * 0.5;
  const cy = obs.y + obs.h * 0.5 + flap * 2.6;

  // Sculpted sweeping falcon wing that stays broad, arched & majestic at every phase
  const drawWing = (f: number, isFar: boolean) => {
    // Remap sine [-1, 1] asymmetrically so glide (f=0) stays gracefully arched above the back
    const rootX = isFar ? -8 : -5;
    const rootY = isFar ? -5 : -2;
    const lift = f * 15 + 7; // range: -8 (full downstroke) .. +7 (glide) .. +22 (full upstroke)
    const wristX = isFar ? -2 : 1;
    const wristY = (isFar ? -6 : -3) - lift * (isFar ? 0.72 : 0.65);
    const tipX = isFar ? 18 : 27;
    const tipY = (isFar ? -7 : -3) - lift * (isFar ? 1.05 : 1.08);
    // Keep a generous wing chord across the whole stroke (broadest at mid-glide & upstroke)
    const chordDir = lift >= -1 ? 1 : -1;
    const p1x = tipX - 5;
    const p1y = tipY + chordDir * (lift >= -1 ? 7.5 : 6.5);
    const p2x = tipX - 10;
    const p2y = tipY + chordDir * (lift >= -1 ? 11.5 : 8.5);
    const midX = (wristX + tipX) * 0.5;
    const midY = (wristY + tipY) * 0.5 + (lift >= -1 ? 9.5 : 5);
    const innerTrailX = isFar ? 9 : 13;
    const innerTrailY = lift >= -1 ? 2.2 : 4.5;

    const wingPath = () => {
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      // Curved leading edge (falcon wrist/alula)
      ctx.quadraticCurveTo(rootX + 2, wristY - 2, wristX + 6, wristY);
      // Swept-back pointed peregrine wingtip
      ctx.quadraticCurveTo(wristX + 16, (wristY + tipY) * 0.45 - 2, tipX, tipY);
      // Scalloped primary feather notches along trailing edge
      ctx.quadraticCurveTo(tipX - 2.5, tipY + chordDir * 4.5, p1x, p1y);
      ctx.quadraticCurveTo(tipX - 7, tipY + chordDir * 6.5, p2x, p2y);
      ctx.quadraticCurveTo(midX, midY, innerTrailX, innerTrailY);
      ctx.quadraticCurveTo(3, Math.max(4, innerTrailY + 1), -3, 3.5);
      ctx.closePath();
    };

    // Subtle crisp white halo so feathers pop against dark dusk/night skies without filling notches
    wingPath();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = isFar ? 2.8 : 3.3;
    ctx.stroke();

    // Main wing plumage
    wingPath();
    ctx.fillStyle = isFar ? '#334155' : '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = isFar ? 1.6 : 1.9;
    ctx.fill();
    ctx.stroke();

    // Layered covert feathers & sunlit sheen on near wing
    if (!isFar) {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(rootX + 1, rootY + 1);
      ctx.quadraticCurveTo(rootX + 4, wristY * 0.72 - 1, wristX + 6, wristY * 0.8 + 1);
      ctx.quadraticCurveTo(midX + 1, (wristY + tipY) * 0.42 + 2.5, tipX - 9, tipY * 0.56 + 2.5);
      ctx.quadraticCurveTo(midX - 3, midY * 0.55 + 1.5, -2, 2.6);
      ctx.closePath();
      ctx.fill();

      // Sunlit slate leading-edge highlight
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(rootX + 2, rootY - 0.5);
      ctx.quadraticCurveTo(rootX + 4.5, wristY * 0.8 - 0.5, wristX + 8, wristY + 1.2);
      ctx.stroke();

      // Crisp feather shaft lines fanning into primaries
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.36)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const t = 0.25 + i * 0.24;
        const sx = wristX + 6 + (midX - wristX) * t * 0.65;
        const sy = wristY * (0.72 - i * 0.12) + 1.6;
        const ex = tipX - 11 + i * 3.8;
        const ey = tipY * (0.55 + i * 0.18) + (f >= 0 ? 5.5 : 4.5);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }
  };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.1, 1.1);
  ctx.rotate(-flap * 0.05);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Far wing (behind body for unmistakable 3D flight depth)
  drawWing(farFlap, true);

  // 2. Banded fanned tail feathers (trailing right)
  const tailLift = -flap * 2;
  const tailPath = () => {
    ctx.beginPath();
    ctx.moveTo(10, -1.5);
    ctx.lineTo(32, -5.8 + tailLift);
    ctx.quadraticCurveTo(34.5, -1 + tailLift, 31.8, 1.8 + tailLift);
    ctx.lineTo(34, 4.6 + tailLift);
    ctx.quadraticCurveTo(33, 8.2 + tailLift, 26, 7.2 + tailLift);
    ctx.lineTo(9.5, 5.4);
    ctx.closePath();
  };
  tailPath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = 3.1;
  ctx.stroke();

  tailPath();
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.fill();
  ctx.stroke();

  // Crisp light slate tail cross-bars
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(20.5, -2.6 + tailLift * 0.45);
  ctx.lineTo(18.8, 6.1 + tailLift * 0.45);
  ctx.moveTo(27.5, -3.9 + tailLift * 0.8);
  ctx.lineTo(25.8, 6.8 + tailLift * 0.8);
  ctx.stroke();

  // 3. Tucked golden raptor talons under the belly
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(3.5, 8.4);
  ctx.lineTo(9.5, 11.4);
  ctx.lineTo(12.2, 10.6);
  ctx.stroke();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(3.5, 8.4);
  ctx.lineTo(9.5, 11.4);
  ctx.stroke();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(9.5, 11.4);
  ctx.quadraticCurveTo(13, 11.2, 12.2, 14);
  ctx.stroke();

  // 4. Aerodynamic falcon body + crisp white readability halo
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-22, -3);
    ctx.quadraticCurveTo(-15, -12, -2, -9.6);
    ctx.quadraticCurveTo(10, -7, 16, -1);
    ctx.quadraticCurveTo(12, 8, 2, 10);
    ctx.quadraticCurveTo(-12, 11.2, -20, 4.4);
    ctx.quadraticCurveTo(-24, 1, -22, -3);
    ctx.closePath();
  };
  bodyPath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
  ctx.lineWidth = 3.3;
  ctx.stroke();

  bodyPath();
  ctx.fillStyle = '#273549';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();

  // Warm cream peregrine breast plumage
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(-19.5, 2);
  ctx.quadraticCurveTo(-11.5, 10.6, 3, 9);
  ctx.quadraticCurveTo(10.5, 7, 11.5, 2.5);
  ctx.quadraticCurveTo(1, 5.2, -11, 2.8);
  ctx.quadraticCurveTo(-16, 1.5, -19.5, 2);
  ctx.closePath();
  ctx.fill();

  // Subtle dark chevron breast bars (authentic falcon chest pattern)
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.72)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) {
    const bx = -10 + i * 5;
    const by = 5.4 + i * 0.4;
    ctx.beginPath();
    ctx.moveTo(bx - 1.5, by);
    ctx.lineTo(bx + 1.3, by + 1.4);
    ctx.lineTo(bx + 2.7, by - 0.3);
    ctx.stroke();
  }

  // Sunlit slate dorsal back sheen
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-12, -8.5);
  ctx.quadraticCurveTo(0, -8.2, 10.5, -3.5);
  ctx.stroke();

  // 5. Crisp white cheek patch + iconic black peregrine malar stripe
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(-16.2, 1.2, 4.4, 3.2, -0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-18.5, -0.8);
  ctx.quadraticCurveTo(-16.8, 3.8, -14.8, 5.4);
  ctx.quadraticCurveTo(-13.8, 3.2, -15.6, -0.6);
  ctx.closePath();
  ctx.fill();

  // 6. Hooked golden-amber raptor beak with sharp dark tip
  const beakPath = () => {
    ctx.beginPath();
    ctx.moveTo(-21, -3.6);
    ctx.quadraticCurveTo(-29.2, -4, -31.8, 1.8);
    ctx.quadraticCurveTo(-29.2, 0.5, -27, 1.1);
    ctx.lineTo(-21.2, 2.2);
    ctx.closePath();
  };
  beakPath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  beakPath();
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.7;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-27.5, -2.5);
  ctx.quadraticCurveTo(-30.5, -1.7, -31.8, 1.8);
  ctx.quadraticCurveTo(-29.2, 0.4, -27.4, 0.5);
  ctx.closePath();
  ctx.fill();

  // 7. Fierce golden falcon eye + dark feathered brow ridge
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(-17.4, -2.4, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.05;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-18.1, -2.3, 1.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-18.6, -2.9, 0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-20.6, -4.7);
  ctx.lineTo(-14.6, -3.5);
  ctx.stroke();

  // 8. Foreground articulated sweeping near wing
  drawWing(flap, false);

  ctx.restore();
}

function drawBird(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  timeSec: number
): void {
  const flap = Math.sin(timeSec * 14 + obs.phaseOffset);
  const cx = obs.x + obs.w * 0.5;
  const cy = obs.y + obs.h * 0.5 + flap * 3;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.17, 1.17);
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.quadraticCurveTo(8, -20 * flap - 6, 22, -12 * flap);
  ctx.quadraticCurveTo(10, 4, 2, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 2, 13, 8, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(-12, -1);
  ctx.lineTo(-22, 2.5);
  ctx.lineTo(-12, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRex(
  ctx: CanvasRenderingContext2D,
  dino: DinoState,
  timeSec: number
): void {
  const isDead = dino.expression === 'dead';
  if (!isDead && dino.invulnTimer > 0 && Math.floor(timeSec * 18) % 2 === 0) {
    return;
  }

  const baseFeetX = dino.x + 26;
  const baseFeetY = GROUND_Y + dino.y;
  const isDuck = dino.isDucking && dino.isGrounded;
  const legPhase = !isDead && dino.isGrounded ? dino.runDistance * 0.085 : 0.4;
  const bodyBob = !isDead && dino.isGrounded ? Math.abs(Math.sin(legPhase)) * -3.5 : 0;

  ctx.save();
  ctx.translate(baseFeetX, baseFeetY);
  if (isDead) {
    ctx.rotate(isDuck ? -0.09 : -0.15);
  }
  ctx.scale(dino.scaleX, dino.scaleY);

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

  const bodyFill = dino.flashTimer > 0 ? '#ffffff' : '#0f766e';
  const bellyFill = dino.flashTimer > 0 ? '#ffffff' : '#ccfbf1';
  const outline = '#042f2e';
  ctx.lineWidth = 2.3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const legA = dino.isGrounded ? Math.sin(legPhase) * 8 : -4;
  const legB = dino.isGrounded ? Math.sin(legPhase + Math.PI) * 8 : 5;
  drawLeg(ctx, -4 + legB * 0.7, isDuck ? -10 : -16, -2 + legB, 0, '#115e59', outline);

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

    ctx.fillStyle = bodyFill;
    roundRect(ctx, 10, -28, 28, 17, 6);
    ctx.fill();
    ctx.stroke();

    drawLeg(ctx, -8 + legA * 0.6, -11, -6 + legA, 0, bodyFill, outline);

    if (isDead) {
      drawDeadEye(ctx, 24, -22, 4.4, outline);
      // Shocked open mouth with tongue sticking out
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

    // Cream belly
    ctx.fillStyle = bellyFill;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(13, -29, 8, -15);
    ctx.quadraticCurveTo(-2, -14, -2, -24);
    ctx.closePath();
    ctx.fill();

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

    // Snout mouth (shocked open mouth + tongue when dead, cheerful smile + tooth otherwise)
    if (isDead) {
      ctx.fillStyle = '#450a0a';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(20, -42, 6, 4.6, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tongue sticking out
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(22.5, -39.5, 3.6, 2.4, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9f1239';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Tiny upper tooth inside shocked mouth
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

    ctx.restore();
  }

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
