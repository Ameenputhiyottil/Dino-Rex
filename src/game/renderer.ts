import {
  GROUND_Y,
  WORLD_HEIGHT,
  type CloudProp,
  type Collectible,
  type DinoState,
  type FloatingPopup,
  type Obstacle,
  type ShockRing,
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
  streak: number;
  palette: SkyPalette;
  dino: DinoState;
  obstacles: Obstacle[];
  collectibles: Collectible[];
  clouds: CloudProp[];
  signs: SignProp[];
  popups: FloatingPopup[];
  rings: ShockRing[];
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

  // 13. Expanding shockwave rings (close calls, shield blocks, power-ups, level-ups!)
  for (let i = 0; i < s.rings.length; i++) {
    const r = s.rings[i];
    const t = r.life / r.maxLife;
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.85;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = Math.max(1, r.lineWidth * (1 - t * 0.7));
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 14. Dust puffs & celebratory sparkles
  s.particles.renderDynamic(ctx);

  // 15. World-space floating popups (+25, Close!, Level 2!)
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

  // 16. Exciting air-rush speed streaks scaling with level speed & streak fever
  if (!s.isTitle && s.speed > 365) {
    const strength = Math.min(1, (s.speed - 365) / 480);
    const fever = s.streak >= 3 || s.dino.doubleScoreTimer > 0 ? 0.12 : 0;
    ctx.save();
    ctx.strokeStyle = palette.isNight
      ? `rgba(241, 245, 249, ${Math.min(0.4, 0.12 + 0.22 * strength + fever)})`
      : `rgba(255, 255, 255, ${Math.min(0.55, 0.18 + 0.28 * strength + fever)})`;
    ctx.lineWidth = 1.4 + strength * 1.1;
    ctx.lineCap = 'round';
    const count = 4 + Math.floor(strength * 9);
    for (let i = 0; i < count; i++) {
      const ly = 36 + ((i * 61 + Math.floor(timeSec * 3.5) * 23) % (GROUND_Y - 58));
      const lx = worldW - ((scrollDist * (1.85 + (i % 3) * 0.25) + i * 190) % (worldW + 220));
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 42 + strength * 84, ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 17. Subtle adrenaline edge glow when hitting a hot streak or high-speed multiplier rush
  if (!s.isTitle && (s.streak >= 3 || s.dino.doubleScoreTimer > 0 || s.speed > 560)) {
    const pulse = 0.72 + 0.28 * Math.sin(timeSec * 6.5);
    const glowColor =
      s.dino.doubleScoreTimer > 0
        ? `rgba(124, 58, 237, ${(0.16 * pulse).toFixed(3)})`
        : s.streak >= 3
          ? `rgba(245, 158, 11, ${(0.15 * pulse).toFixed(3)})`
          : `rgba(251, 191, 36, ${(0.08 * pulse).toFixed(3)})`;
    ctx.save();
    const edgeW = 72;
    const leftGrad = ctx.createLinearGradient(0, 0, edgeW, 0);
    leftGrad.addColorStop(0, glowColor);
    leftGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, -s.topPad - 24, edgeW, WORLD_HEIGHT + s.topPad + s.bottomPad + 48);

    const rightGrad = ctx.createLinearGradient(worldW, 0, worldW - edgeW, 0);
    rightGrad.addColorStop(0, glowColor);
    rightGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(worldW - edgeW, -s.topPad - 24, edgeW, WORLD_HEIGHT + s.topPad + s.bottomPad + 48);
    ctx.restore();
  }

  // 18. Soft golden Level-Up flash
  if (s.levelFlash > 0.01) {
    ctx.save();
    ctx.globalAlpha = s.levelFlash * 0.2;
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
      drawHornedOwl(ctx, obs, timeSec);
      break;
    case 'bird':
      drawScarletMacaw(ctx, obs, timeSec);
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

function drawWingWake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  alpha: number
): void {
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + len, y);
  ctx.stroke();
  ctx.restore();
}

function drawHornedOwl(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  timeSec: number
): void {
  const phase = timeSec * 9.5 + obs.phaseOffset;
  const flap = Math.sin(phase);
  const farFlap = Math.sin(phase - 0.35);
  const cx = obs.x + obs.w * 0.5;
  const cy = obs.y + obs.h * 0.5 + flap * 2.5;

  // Broad, rounded feathered owl wings (completely different silhouette from a falcon!)
  const drawOwlWing = (f: number, isFar: boolean) => {
    const lift = f * 13 + 5; // stays arched smoothly above back at glide
    const rootX = isFar ? -7 : -3;
    const rootY = isFar ? -5 : -2;
    const topX = isFar ? 4 : 9;
    const topY = (isFar ? -9 : -6) - lift * (isFar ? 0.78 : 0.92);
    const tipX = isFar ? 24 : 31;
    const tipY = (isFar ? -4 : 0) - lift * (isFar ? 0.65 : 0.78);
    const botY = lift >= 0 ? 5.5 : 8.5;

    const wingPath = () => {
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      // Soft rounded leading edge of an owl wing
      ctx.quadraticCurveTo(rootX + 3, topY - 4, topX + 8, topY);
      ctx.quadraticCurveTo(tipX + 2, topY + 3, tipX, tipY);
      // Rounded scalloped owl primary feathers
      ctx.quadraticCurveTo(tipX - 3, tipY + 7.5, tipX - 8, tipY + 8);
      ctx.quadraticCurveTo(tipX - 10, tipY + 12.5, tipX - 15.5, (tipY + botY) * 0.55 + 3.5);
      ctx.quadraticCurveTo(10, botY + 3.5, -1, 5.2);
      ctx.closePath();
    };

    wingPath();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.lineWidth = isFar ? 2.8 : 3.2;
    ctx.stroke();

    wingPath();
    ctx.fillStyle = isFar ? '#78350f' : '#92400e';
    ctx.strokeStyle = '#3b1906';
    ctx.lineWidth = isFar ? 1.6 : 1.9;
    ctx.fill();
    ctx.stroke();

    if (!isFar) {
      // Warm golden-ochre barred covert feathers
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(rootX + 2, rootY);
      ctx.quadraticCurveTo(rootX + 6, topY * 0.72, topX + 7, topY * 0.76 + 1.5);
      ctx.quadraticCurveTo(tipX - 8, tipY * 0.62 + 2.5, tipX - 13, (tipY + botY) * 0.45 + 1.5);
      ctx.quadraticCurveTo(6, 3.2, 0, 3.2);
      ctx.closePath();
      ctx.fill();

      // Cream-tipped owl feather speckles along the wing arc
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.78)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const bx = topX - 1 + i * 5.8;
        const by = topY * (0.68 - i * 0.08) + 4.8 + i * 1.4;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + 3.6, by + 2.4);
        ctx.stroke();
      }
    }
  };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.06, 1.06);
  ctx.rotate(-flap * 0.035);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Subtle trailing air wakes for lively speed sensation
  drawWingWake(ctx, 29, -4 - flap * 4, 18, 0.42);
  drawWingWake(ctx, 32, 4 + flap * 2, 13, 0.28);

  // 1. Far rounded wing
  drawOwlWing(farFlap, true);

  // 2. Warm barred fan tail (trailing right)
  const tailY = -flap * 1.6;
  const tailPath = () => {
    ctx.beginPath();
    ctx.moveTo(9, 1);
    ctx.lineTo(29, -2.5 + tailY);
    ctx.quadraticCurveTo(32, 3.5 + tailY, 27.5, 9 + tailY);
    ctx.lineTo(9, 7.5);
    ctx.closePath();
  };
  tailPath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  tailPath();
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#3b1906';
  ctx.lineWidth = 1.8;
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(19, -0.5 + tailY * 0.45);
  ctx.lineTo(17.5, 7.8 + tailY * 0.45);
  ctx.moveTo(24.5, -1.3 + tailY * 0.78);
  ctx.lineTo(23, 8.2 + tailY * 0.78);
  ctx.stroke();

  // 3. Tucked golden owl talons
  ctx.strokeStyle = '#3b1906';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(3, 10.5);
  ctx.lineTo(9, 13);
  ctx.lineTo(12, 12.2);
  ctx.stroke();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(3, 10.5);
  ctx.lineTo(9, 13);
  ctx.stroke();

  // 4. Plump round Great Horned Owl torso + crisp white halo
  const bodyPath = () => {
    ctx.beginPath();
    ctx.ellipse(-3, 2, 17, 12.2, -0.1, 0, Math.PI * 2);
  };
  bodyPath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  bodyPath();
  ctx.fillStyle = '#b45309';
  ctx.strokeStyle = '#3b1906';
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();

  // Warm creamy speckled owl chest
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(-7, 5.2, 10.8, 7.8, -0.12, 0, Math.PI * 2);
  ctx.fill();

  // Charming U-shaped owl breast barring
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 3; i++) {
    const bx = -10.5 + i * 4.5;
    const by = 6.2 + (i % 2) * 2.2;
    ctx.beginPath();
    ctx.moveTo(bx - 1.8, by);
    ctx.quadraticCurveTo(bx, by + 2, bx + 1.8, by);
    ctx.stroke();
  }

  // 5. Expressive rounded owl head with signature upright ear tufts ("horns")
  const headPath = () => {
    ctx.beginPath();
    // Right ear tuft
    ctx.moveTo(-12.5, -9);
    ctx.lineTo(-9.5, -18.5);
    ctx.quadraticCurveTo(-7, -14, -7.2, -9.5);
    // Back/top of head
    ctx.arc(-15, -2.5, 11.2, -0.78, Math.PI * 1.16);
    // Left ear tuft (forward-facing horn)
    ctx.lineTo(-21.5, -18.5);
    ctx.quadraticCurveTo(-17.8, -13.5, -16, -11.5);
    ctx.closePath();
  };
  headPath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 3;
  ctx.stroke();

  headPath();
  ctx.fillStyle = '#b45309';
  ctx.strokeStyle = '#3b1906';
  ctx.lineWidth = 1.9;
  ctx.fill();
  ctx.stroke();

  // Wide warm golden facial disc
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.ellipse(-18.2, -2.4, 8.2, 6.8, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Two huge expressive luminous golden owl eyes!
  const drawOwlEye = (ex: number, ey: number, r: number) => {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b1906';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ex - 0.6, ey, r * 0.56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 1.3, ey - 1.1, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  };
  drawOwlEye(-22.2, -3.2, 3.6);
  drawOwlEye(-14.6, -2.6, 3.9);

  // Expressive V-shaped owl brow feathers connecting into the horns
  ctx.strokeStyle = '#3b1906';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-25.5, -7.2);
  ctx.lineTo(-18.8, -5);
  ctx.lineTo(-10.5, -7);
  ctx.stroke();

  // Cute curved golden-amber owl beak tucked between the eyes
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#3b1906';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-20.2, -1.2);
  ctx.quadraticCurveTo(-23.2, 0.8, -20.6, 3.4);
  ctx.quadraticCurveTo(-18.2, 1.2, -17.8, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 6. Foreground broad feathered owl wing
  drawOwlWing(flap, false);

  ctx.restore();
}

function drawScarletMacaw(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  timeSec: number
): void {
  const phase = timeSec * 13.5 + obs.phaseOffset;
  const flap = Math.sin(phase);
  const tailWave = Math.sin(timeSec * 10 + obs.phaseOffset) * 3.5;
  const cx = obs.x + obs.w * 0.5;
  const cy = obs.y + obs.h * 0.5 + flap * 2.8;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.08, 1.08);
  ctx.rotate(-flap * 0.06);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Crisp trailing wind line behind fast macaw streamers
  drawWingWake(ctx, 32, 3 + tailWave * 0.4, 17, 0.42);

  // 1. Long flowing twin scarlet & royal-blue tail streamers
  const drawStreamer = (yOff: number, color: string, len: number) => {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(8, 2 + yOff);
    ctx.quadraticCurveTo(22, 2 + yOff + tailWave * 0.55, len, 4.5 + yOff + tailWave);
    ctx.stroke();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4.6;
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  };
  drawStreamer(-2.5, '#2563eb', 34);
  drawStreamer(2, '#dc2626', 38);

  // 2. Vivid crimson parrot body + crisp white halo
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-18, -3.5);
    ctx.quadraticCurveTo(-11, -11.5, 1, -8);
    ctx.quadraticCurveTo(13, -4.5, 15, 2);
    ctx.quadraticCurveTo(9, 9.5, -2, 9.5);
    ctx.quadraticCurveTo(-13, 9, -18.5, 3);
    ctx.closePath();
  };
  bodyPath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  bodyPath();
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#450a0a';
  ctx.lineWidth = 1.9;
  ctx.fill();
  ctx.stroke();

  // Warm sunlit coral breast highlight
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(-6, 3.2, 8.5, 5.2, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // 3. White tropical macaw facial mask + lively dark-gold eye
  ctx.fillStyle = '#fefce8';
  ctx.beginPath();
  ctx.ellipse(-12.8, -1.6, 5.4, 3.9, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(-13.6, -2, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-14.2, -2, 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-14.7, -2.5, 0.55, 0, Math.PI * 2);
  ctx.fill();

  // 4. Iconic curved ivory-and-charcoal hooked macaw beak
  const upperBeak = () => {
    ctx.beginPath();
    ctx.moveTo(-17, -4.5);
    ctx.quadraticCurveTo(-26.5, -5.2, -27, 2.8);
    ctx.quadraticCurveTo(-23.2, 0.8, -18, 1.8);
    ctx.closePath();
  };
  upperBeak();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  upperBeak();
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.7;
  ctx.fill();
  ctx.stroke();

  // Dark lower mandible
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-22.5, 1.2);
  ctx.quadraticCurveTo(-20.2, 5.6, -16.8, 3.8);
  ctx.lineTo(-17.8, 1.2);
  ctx.closePath();
  ctx.fill();

  // 5. Tri-color scarlet, golden-yellow & electric-blue sweeping wing!
  const lift = flap * 14 + 5;
  const wy = -6 - lift * 0.85;
  const tipX = 24;
  const tipY = -3 - lift;

  const macawWing = () => {
    ctx.beginPath();
    ctx.moveTo(-5, -1);
    ctx.quadraticCurveTo(0, wy - 2, 10, wy);
    ctx.quadraticCurveTo(21, wy - 1, tipX, tipY);
    ctx.quadraticCurveTo(tipX - 4, tipY + 9, 13, 3);
    ctx.quadraticCurveTo(4, 5, -3, 3.5);
    ctx.closePath();
  };
  macawWing();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  macawWing();
  ctx.save();
  ctx.clip();
  // Base royal-blue flight feathers
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(-10, -40, 44, 65);
  // Vibrant golden-yellow middle covert band
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(5, wy * 0.45 + 1.5, 14, 10, -0.22, 0, Math.PI * 2);
  ctx.fill();
  // Scarlet crimson shoulder
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(-1, wy * 0.25 + 1, 9, 8, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  macawWing();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.85;
  ctx.stroke();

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
