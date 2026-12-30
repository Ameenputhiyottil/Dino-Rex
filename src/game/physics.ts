import {
  CLOSE_CALL_POINTS,
  COIN_POINTS,
  COYOTE_TIME,
  DINO_DUCK_HEIGHT,
  DINO_DUCK_WIDTH,
  DINO_HEIGHT,
  DINO_WIDTH,
  DISTANCE_SCORE_RATE,
  FAST_DROP_GRAVITY,
  GRAVITY,
  GROUND_Y,
  INITIAL_SPEED,
  JUMP_BUFFER_TIME,
  JUMP_CUT_MULTIPLIER,
  JUMP_VELOCITY,
  MAX_SPEED,
  SKY_PALETTES,
  type Collectible,
  type CollectibleKind,
  type DinoState,
  type GamePhase,
  type Obstacle,
  type ObstacleKind,
  type Rect,
  type SkyPalette,
} from './types';

export function clamp(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function createInitialDino(x: number): DinoState {
  return {
    x,
    y: 0,
    vy: 0,
    width: DINO_WIDTH,
    height: DINO_HEIGHT,
    duckWidth: DINO_DUCK_WIDTH,
    duckHeight: DINO_DUCK_HEIGHT,
    isGrounded: true,
    isDucking: false,
    coyoteTimer: COYOTE_TIME,
    jumpBufferTimer: 0,
    runDistance: 0,
    scaleX: 1,
    scaleY: 1,
    blinkTimer: 2.2,
    isBlinking: false,
    shieldTimer: 0,
    doubleScoreTimer: 0,
    doubleCoinsTimer: 0,
    invulnTimer: 0,
    hurtTimer: 0,
    flashTimer: 0,
    expression: 'happy',
  };
}

/**
 * Fixed-length infinite levels! Each level lasts exactly 30 seconds of active play.
 * Level 1: 0–30s, Level 2: 30–60s, Level 3: 60–90s, Level 4: 90–120s...
 */
export const LEVEL_DURATION_SEC = 30;
export const BASE_LEVEL_SPAN = 600;
export const LEVEL_SPAN_INCREMENT = 200;
export const SPEED_STEP_PER_LEVEL = 36;

export function getLevelFromElapsed(elapsedSec: number): number {
  return Math.floor(Math.max(0, elapsedSec) / LEVEL_DURATION_SEC) + 1;
}

export function getLevelProgressFromElapsed(elapsedSec: number): number {
  const e = Math.max(0, elapsedSec);
  return (e % LEVEL_DURATION_SEC) / LEVEL_DURATION_SEC;
}

export function getLevelFromScore(score: number): number {
  const s = Math.max(0, score);
  let level = 1;
  let step = BASE_LEVEL_SPAN;
  let threshold = step;
  while (s >= threshold) {
    level += 1;
    step += LEVEL_SPAN_INCREMENT;
    threshold += step;
  }
  return level;
}

/**
 * Score needed to reach the given level (useful for progress / markers).
 */
export function getScoreForLevel(level: number): number {
  if (level <= 1) return 0;
  let step = BASE_LEVEL_SPAN;
  let threshold = step;
  for (let l = 2; l < level; l++) {
    step += LEVEL_SPAN_INCREMENT;
    threshold += step;
  }
  return threshold;
}

/**
 * Normalized progress (0..1) through the current level.
 */
export function getLevelProgress(score: number, level: number): number {
  const start = getScoreForLevel(level);
  const end = getScoreForLevel(level + 1);
  return clamp((score - start) / Math.max(1, end - start), 0, 1);
}

/**
 * Speed rises gradually and evenly strictly level-by-level,
 * keeping each level's cruising pace steady and readable before stepping up.
 */
export function computeTargetSpeed(level: number, _elapsedSec = 0): number {
  const lvl = Math.max(1, level);
  const levelBoost = (lvl - 1) * SPEED_STEP_PER_LEVEL;
  return clamp(INITIAL_SPEED + levelBoost, INITIAL_SPEED, MAX_SPEED);
}

/**
 * As the level climbs and speed rises, score accumulates steadily faster
 * to keep each longer level feeling brisk and rewarding (~40s per level).
 */
export function computePaceMultiplier(
  level: number,
  speed: number,
  isDoubleScore = false
): number {
  const speedRatio = speed / INITIAL_SPEED;
  const base = 1 + (Math.max(1, level) - 1) * 0.16 + (speedRatio - 1) * 0.45;
  const roundedBase = Math.round(base * 10) / 10;
  return isDoubleScore ? Math.round(roundedBase * 2 * 10) / 10 : roundedBase;
}

export function computeScoreIncrement(
  dx: number,
  level: number,
  speed: number,
  isDoubleScore = false
): number {
  return dx * DISTANCE_SCORE_RATE * computePaceMultiplier(level, speed, isDoubleScore);
}

export function getFullJumpAirTime(): number {
  return (2 * Math.abs(JUMP_VELOCITY)) / GRAVITY;
}

export function getMaxJumpApexHeight(): number {
  return (JUMP_VELOCITY * JUMP_VELOCITY) / (2 * GRAVITY);
}

/**
 * Maximum horizontal obstacle width Rex can cleanly clear in one jump
 * over an obstacle of the given height at the current running speed.
 * Uses a conservative 72% safety factor so every combo stays fun and fair!
 */
export function getMaxJumpableWidth(speed: number, obstacleHeight: number): number {
  const v0 = Math.abs(JUMP_VELOCITY);
  const disc = v0 * v0 - 2 * GRAVITY * obstacleHeight;
  if (disc <= 0) return 0;
  const timeAbove = (2 * Math.sqrt(disc)) / GRAVITY;
  return speed * timeAbove * 0.72;
}

/**
 * Chooses how many ground obstacles to group closely together (1, 2, or 3)
 * as levels climb—never exceeding Rex's safe single-jump clearance!
 */
export function pickGroupCount(
  level: number,
  speed: number,
  baseKind: ObstacleKind,
  roll: number
): number {
  if (
    level <= 1 ||
    baseKind === 'cactus_cluster' ||
    baseKind === 'pterodactyl' ||
    baseKind === 'bird'
  ) {
    return 1;
  }

  let desired = 1;
  if (level === 2) {
    desired = roll < 0.36 ? 2 : 1;
  } else if (level <= 4) {
    desired = roll < 0.5 ? 2 : 1;
  } else {
    if (roll < 0.28) desired = 3;
    else if (roll < 0.72) desired = 2;
    else desired = 1;
  }

  if (desired <= 1) return 1;

  // Estimate maximum height/width for tight spacing so combos stay 100% jumpable
  const probe = createObstacle(0, baseKind, 0, 0, 0.5);
  const maxSafeW = getMaxJumpableWidth(speed, probe.h);
  const spacing = 4;
  while (desired > 1 && desired * probe.w + (desired - 1) * spacing > maxSafeW) {
    desired -= 1;
  }
  return desired;
}

/**
 * Calculates minimum gap between obstacles. Tightens steadily every level
 * so each stage feels noticeably harder while remaining mathematically jumpable!
 */
export function getMinSafeGap(speed: number, prevKind: ObstacleKind | null, level: number): number {
  const jumpSpan = getFullJumpAirTime() * speed;
  const difficulty = clamp((level - 1) / 14, 0, 1);
  const floorFactor = lerp(0.66, 0.4, difficulty);
  const wideExtra = prevKind === 'cactus_cluster' ? 0.08 : 0;
  return Math.max(225, jumpSpan * (floorFactor + wideExtra) + speed * lerp(0.19, 0.07, difficulty));
}

export function getMaxSpawnGap(speed: number, level: number): number {
  const difficulty = clamp((level - 1) / 14, 0, 1);
  const baseMin = getMinSafeGap(speed, null, level);
  const spread = lerp(310, 75, difficulty);
  return baseMin + spread;
}

export function getCoinSpawnChance(level: number): number {
  if (level >= 10) return 0.56;
  if (level >= 8) return 0.52;
  return 0.46;
}

export function shouldSpawnTripleCoinArc(
  level: number,
  groupCount: number,
  roll: number
): boolean {
  if (level < 8 || groupCount < 2) return false;
  const chance = level >= 10 ? 0.45 : 0.25;
  return roll < chance;
}

/**
 * Recommended ideal jump-zone lead distance before a ground obstacle,
 * so the track's subtle jump guide helps players read timing cleanly.
 */
export function getJumpCueDistance(speed: number): number {
  return clamp(speed * 0.24, 72, 175);
}

export function getObstacleCauseLabel(kind: ObstacleKind): string {
  switch (kind) {
    case 'cactus_small':
    case 'cactus_tall':
    case 'cactus_cluster':
      return 'Cactus';
    case 'boulder':
      return 'Boulder';
    case 'hurdle':
      return 'Road Hurdle';
    case 'pterodactyl':
      return 'Mooncrest Bird';
    case 'bird':
      return 'Prism Bird';
  }
}

export function createObstacle(
  id: number,
  kind: ObstacleKind,
  x: number,
  colorVariant: number,
  laneRoll: number
): Obstacle {
  let w = 36;
  let h = 50;
  let y = GROUND_Y - h;
  let hitInsetX = 8;
  let hitInsetTop = 10;
  let hitInsetBottom = 2;

  switch (kind) {
    case 'cactus_small':
      w = 42;
      h = 58;
      y = GROUND_Y - h;
      hitInsetX = 9;
      hitInsetTop = 10;
      break;
    case 'cactus_tall':
      w = 52;
      h = 82;
      y = GROUND_Y - h;
      hitInsetX = 11;
      hitInsetTop = 13;
      break;
    case 'cactus_cluster':
      w = 96;
      h = 68;
      y = GROUND_Y - h;
      hitInsetX = 12;
      hitInsetTop = 12;
      break;
    case 'boulder':
      w = 58;
      h = 54;
      y = GROUND_Y - h;
      hitInsetX = 10;
      hitInsetTop = 10;
      break;
    case 'hurdle':
      w = 60;
      h = 56;
      y = GROUND_Y - h;
      hitInsetX = 9;
      hitInsetTop = 8;
      break;
    case 'pterodactyl': {
      w = 70;
      h = 44;
      // 3 distinct flight heights: mid (duck under!), low (jump over), high (run under)
      const altitude = laneRoll < 0.48 ? 32 : laneRoll < 0.84 ? 12 : 104;
      y = GROUND_Y - altitude - h;
      hitInsetX = 12;
      hitInsetTop = 9;
      hitInsetBottom = 4;
      break;
    }
    case 'bird': {
      w = 54;
      h = 38;
      const altitude = laneRoll < 0.58 ? 32 : 96;
      y = GROUND_Y - altitude - h;
      hitInsetX = 9;
      hitInsetTop = 8;
      hitInsetBottom = 4;
      break;
    }
  }

  return {
    id,
    kind,
    x,
    y,
    w,
    h,
    hitInsetX,
    hitInsetTop,
    hitInsetBottom,
    phaseOffset: (id * 1.73) % (Math.PI * 2),
    baseY: y,
    passed: false,
    closeCallAwarded: false,
    colorVariant,
  };
}

/**
 * Introduces tougher obstacles and denser mixes progressively with every level tier.
 */
export function pickObstacleKind(level: number, roll: number): ObstacleKind {
  if (level <= 1) {
    if (roll < 0.55) return 'cactus_small';
    return 'boulder';
  }
  if (level === 2) {
    if (roll < 0.34) return 'cactus_small';
    if (roll < 0.62) return 'boulder';
    if (roll < 0.82) return 'hurdle';
    return 'cactus_tall';
  }
  if (level === 3) {
    if (roll < 0.22) return 'cactus_small';
    if (roll < 0.4) return 'cactus_tall';
    if (roll < 0.56) return 'boulder';
    if (roll < 0.72) return 'hurdle';
    if (roll < 0.86) return 'cactus_cluster';
    return 'pterodactyl';
  }
  if (level <= 5) {
    // Level 4-5: full classic & airborne challenge mix
    if (roll < 0.14) return 'cactus_small';
    if (roll < 0.28) return 'cactus_tall';
    if (roll < 0.42) return 'cactus_cluster';
    if (roll < 0.54) return 'boulder';
    if (roll < 0.68) return 'hurdle';
    if (roll < 0.85) return 'pterodactyl';
    return 'bird';
  }
  if (level <= 7) {
    // Level 6-7: hard mix favoring wide clusters, tall cacti, hurdles, and flyers
    if (roll < 0.08) return 'cactus_small';
    if (roll < 0.24) return 'cactus_tall';
    if (roll < 0.44) return 'cactus_cluster';
    if (roll < 0.52) return 'boulder';
    if (roll < 0.66) return 'hurdle';
    if (roll < 0.84) return 'pterodactyl';
    return 'bird';
  }
  // Level 8+: intense endless mix dominated by clusters, tall obstacles, and rapid flyers
  if (roll < 0.18) return 'cactus_tall';
  if (roll < 0.42) return 'cactus_cluster';
  if (roll < 0.58) return 'hurdle';
  if (roll < 0.8) return 'pterodactyl';
  return 'bird';
}

export function createCollectible(
  id: number,
  x: number,
  y: number,
  kind: CollectibleKind | boolean
): Collectible {
  const resolvedKind: CollectibleKind =
    typeof kind === 'boolean' ? (kind ? 'shield' : 'coin') : kind;
  const size = resolvedKind === 'coin' ? 24 : 30;
  return {
    id,
    kind: resolvedKind,
    x,
    y,
    w: size,
    h: size,
    collected: false,
    phaseOffset: (id * 2.11) % (Math.PI * 2),
  };
}

export function getDinoHitbox(dino: DinoState): Rect {
  if (dino.isDucking && dino.isGrounded) {
    return {
      x: dino.x + 8,
      y: GROUND_Y + dino.y - dino.duckHeight + 6,
      w: dino.duckWidth - 18,
      h: dino.duckHeight - 8,
    };
  }
  return {
    x: dino.x + 11,
    y: GROUND_Y + dino.y - dino.height + 12,
    w: dino.width - 22,
    h: dino.height - 14,
  };
}

export function getObstacleHitbox(obs: Obstacle): Rect {
  return {
    x: obs.x + obs.hitInsetX,
    y: obs.y + obs.hitInsetTop,
    w: Math.max(8, obs.w - obs.hitInsetX * 2),
    h: Math.max(8, obs.h - obs.hitInsetTop - obs.hitInsetBottom),
  };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function getCoinBonus(level: number, isDoubleScore = false): number {
  const base = COIN_POINTS + Math.min(50, (level - 1) * 5);
  return isDoubleScore ? base * 2 : base;
}

export function getCoinAmount(isDoubleCoins = false): number {
  return isDoubleCoins ? 2 : 1;
}

export function getCloseCallBonus(level: number, isDoubleScore = false): number {
  const base = CLOSE_CALL_POINTS + Math.min(60, (level - 1) * 6);
  return isDoubleScore ? base * 2 : base;
}

export const SHIELD_BREAK_INVULN_SEC = 0.85;

/**
 * Consumes an active shield when Rex collides with an obstacle or bird,
 * removing the shield immediately and granting a brief second-chance grace period.
 */
export function consumeShieldOnHit(dino: DinoState): boolean {
  if (dino.shieldTimer <= 0) return false;
  dino.shieldTimer = 0;
  dino.invulnTimer = SHIELD_BREAK_INVULN_SEC;
  dino.flashTimer = 0.08;
  return true;
}

export function stepDinoPhysics(
  dino: DinoState,
  dt: number,
  speed: number,
  jumpHeld: boolean,
  jumpReleased: boolean,
  duckHeld: boolean
): { jumped: boolean; landed: boolean; startedFastDrop: boolean } {
  let jumped = false;
  let landed = false;
  let startedFastDrop = false;

  if (dino.coyoteTimer > 0) dino.coyoteTimer = Math.max(0, dino.coyoteTimer - dt);
  if (dino.jumpBufferTimer > 0) dino.jumpBufferTimer = Math.max(0, dino.jumpBufferTimer - dt);
  if (dino.invulnTimer > 0) dino.invulnTimer = Math.max(0, dino.invulnTimer - dt);
  if (dino.shieldTimer > 0) dino.shieldTimer = Math.max(0, dino.shieldTimer - dt);
  if (dino.doubleScoreTimer > 0) dino.doubleScoreTimer = Math.max(0, dino.doubleScoreTimer - dt);
  if (dino.doubleCoinsTimer > 0) dino.doubleCoinsTimer = Math.max(0, dino.doubleCoinsTimer - dt);
  if (dino.hurtTimer > 0) dino.hurtTimer = Math.max(0, dino.hurtTimer - dt);
  if (dino.flashTimer > 0) dino.flashTimer = Math.max(0, dino.flashTimer - dt);

  const wasDucking = dino.isDucking;
  dino.isDucking = duckHeld;

  if (duckHeld && !dino.isGrounded && !wasDucking && dino.vy < 480) {
    startedFastDrop = true;
    dino.vy = Math.max(dino.vy + 220, 340);
  }

  if (dino.jumpBufferTimer > 0 && dino.coyoteTimer > 0) {
    dino.vy = JUMP_VELOCITY;
    dino.isGrounded = false;
    dino.isDucking = false;
    dino.coyoteTimer = 0;
    dino.jumpBufferTimer = 0;
    dino.scaleX = 0.84;
    dino.scaleY = 1.19;
    jumped = true;
  }

  if (jumpReleased && dino.vy < -180 && !jumpHeld) {
    dino.vy *= JUMP_CUT_MULTIPLIER;
  }

  if (!dino.isGrounded) {
    const grav = duckHeld ? FAST_DROP_GRAVITY : GRAVITY;
    dino.vy += grav * dt;
    dino.y += dino.vy * dt;

    if (dino.y >= 0) {
      dino.y = 0;
      const impactSpeed = dino.vy;
      dino.vy = 0;
      dino.isGrounded = true;
      dino.coyoteTimer = COYOTE_TIME;
      const squashFactor = clamp(impactSpeed / 950, 0.35, 1.0);
      dino.scaleX = 1 + 0.24 * squashFactor;
      dino.scaleY = 1 - 0.22 * squashFactor;
      landed = true;
    }
  } else {
    dino.coyoteTimer = COYOTE_TIME;
    dino.runDistance += speed * dt;
  }

  const damp = 1 - Math.exp(-15 * dt);
  dino.scaleX = lerp(dino.scaleX, 1, damp);
  dino.scaleY = lerp(dino.scaleY, 1, damp);

  dino.blinkTimer -= dt;
  if (dino.blinkTimer <= 0) {
    if (dino.isBlinking) {
      dino.isBlinking = false;
      dino.blinkTimer = 2.4 + Math.random() * 2.5;
    } else {
      dino.isBlinking = true;
      dino.blinkTimer = 0.11;
    }
  }

  if (dino.expression === 'dead') {
    dino.isBlinking = false;
  } else if (dino.hurtTimer > 0) {
    dino.expression = 'surprised';
  } else if (dino.isDucking && dino.isGrounded) {
    dino.expression = 'duck';
  } else if (!dino.isGrounded) {
    dino.expression = 'focused';
  } else {
    dino.expression = 'happy';
  }

  return { jumped, landed, startedFastDrop };
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColorHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  return `rgb(${Math.round(lerp(ar, br, t))}, ${Math.round(lerp(ag, bg, t))}, ${Math.round(lerp(ab, bb, t))})`;
}

/**
 * Transitions the clean outdoor sky smoothly across every level cycle!
 */
export function getPaletteForLevel(level: number): SkyPalette {
  const idx = (Math.max(1, level) - 1) % SKY_PALETTES.length;
  return SKY_PALETTES[idx];
}

function lerpRgba(a: string, b: string, t: number): string {
  const parseRgba = (str: string): [number, number, number, number] => {
    const m = str.match(/rgba?\(([^)]+)\)/);
    if (!m) return [255, 255, 255, 0.4];
    const parts = m[1].split(',').map((p) => parseFloat(p.trim()));
    return [parts[0] ?? 255, parts[1] ?? 255, parts[2] ?? 255, parts[3] ?? 1];
  };
  const [ar, ag, ab, aa] = parseRgba(a);
  const [br, bg, bb, ba] = parseRgba(b);
  return `rgba(${Math.round(lerp(ar, br, t))}, ${Math.round(lerp(ag, bg, t))}, ${Math.round(lerp(ab, bb, t))}, ${lerp(aa, ba, t).toFixed(3)})`;
}

export function getBlendedPalette(level: number, levelProgress = 0): SkyPalette {
  const idxA = (Math.max(1, level) - 1) % SKY_PALETTES.length;
  const idxB = (idxA + 1) % SKY_PALETTES.length;
  // Brief settle at pure time-of-day (~3.5s), then smooth continuous fade across the rest of the 25s level
  const blend = clamp((levelProgress - 0.14) / 0.86, 0, 1);
  const smooth = blend * blend * (3 - 2 * blend);

  if (smooth <= 0.001) return SKY_PALETTES[idxA];

  const a = SKY_PALETTES[idxA];
  const b = SKY_PALETTES[idxB];
  return {
    name: smooth > 0.5 ? b.name : a.name,
    skyTop: lerpColorHex(a.skyTop, b.skyTop, smooth),
    skyMid: lerpColorHex(a.skyMid, b.skyMid, smooth),
    skyHorizon: lerpColorHex(a.skyHorizon, b.skyHorizon, smooth),
    sunColor: lerpColorHex(a.sunColor, b.sunColor, smooth),
    sunGlow: lerpRgba(a.sunGlow, b.sunGlow, smooth),
    sunY: lerp(a.sunY, b.sunY, smooth),
    isNight: smooth > 0.5 ? b.isNight : a.isNight,
    starStrength: lerp(a.starStrength, b.starStrength, smooth),
    cloudColor: lerpColorHex(a.cloudColor, b.cloudColor, smooth),
    cloudAlpha: lerp(a.cloudAlpha, b.cloudAlpha, smooth),
    mesaFar: lerpColorHex(a.mesaFar, b.mesaFar, smooth),
    mesaMid: lerpColorHex(a.mesaMid, b.mesaMid, smooth),
    groundTop: lerpColorHex(a.groundTop, b.groundTop, smooth),
    groundMid: lerpColorHex(a.groundMid, b.groundMid, smooth),
    groundBottom: lerpColorHex(a.groundBottom, b.groundBottom, smooth),
    trackLine: lerpColorHex(a.trackLine, b.trackLine, smooth),
    pebbleColor: lerpColorHex(a.pebbleColor, b.pebbleColor, smooth),
  };
}

export function canTransitionPhase(from: GamePhase, to: GamePhase): boolean {
  if (from === to) return true;
  if (from === 'title') return to === 'playing';
  if (from === 'playing') return to === 'paused' || to === 'gameover' || to === 'title';
  if (from === 'paused') return to === 'playing' || to === 'title';
  if (from === 'gameover') return to === 'playing' || to === 'title';
  return false;
}
