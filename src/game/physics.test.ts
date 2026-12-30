import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canTransitionPhase,
  computePaceMultiplier,
  computeScoreIncrement,
  computeTargetSpeed,
  consumeShieldOnHit,
  createCollectible,
  createInitialDino,
  createObstacle,
  getBlendedPalette,
  getCloseCallBonus,
  getCoinAmount,
  getCoinBonus,
  getCoinSpawnChance,
  getFullJumpAirTime,
  getJumpCueDistance,
  getLevelFromElapsed,
  getLevelFromScore,
  getLevelProgress,
  getLevelProgressFromElapsed,
  getMaxJumpableWidth,
  getMaxJumpApexHeight,
  getMinSafeGap,
  getDinoHitbox,
  getObstacleHitbox,
  getPaletteForLevel,
  getScoreForLevel,
  LEVEL_DURATION_SEC,
  pickGroupCount,
  pickObstacleKind,
  rectsOverlap,
  SHIELD_BREAK_INVULN_SEC,
  shouldSpawnTripleCoinArc,
  SPEED_STEP_PER_LEVEL,
  stepDinoPhysics,
} from './physics';
import {
  DOUBLE_COINS_DURATION_SEC,
  DOUBLE_SCORE_DURATION_SEC,
  GROUND_Y,
  INITIAL_SPEED,
  MAX_SPEED,
  SHIELD_DURATION_SEC,
} from './types';

test('2x score multiplier doubles pace, distance score, coins, and close calls while active', () => {
  const normalPace = computePaceMultiplier(2, 353, false);
  const doublePace = computePaceMultiplier(2, 353, true);
  assert.equal(doublePace, Math.round(normalPace * 2 * 10) / 10);

  const normalInc = computeScoreIncrement(120, 2, 353, false);
  const doubleInc = computeScoreIncrement(120, 2, 353, true);
  assert.ok(Math.abs(doubleInc - normalInc * 2) < 0.001);

  assert.equal(getCoinBonus(3, true), getCoinBonus(3, false) * 2);
  assert.equal(getCloseCallBonus(3, true), getCloseCallBonus(3, false) * 2);

  const doublePickup = createCollectible(7, 250, GROUND_Y - 80, 'double_score');
  assert.equal(doublePickup.kind, 'double_score');

  assert.equal(DOUBLE_SCORE_DURATION_SEC, 15);
  const dino = createInitialDino(140);
  dino.doubleScoreTimer = DOUBLE_SCORE_DURATION_SEC;
  stepDinoPhysics(dino, 1.5, INITIAL_SPEED, false, false, false);
  assert.ok(Math.abs(dino.doubleScoreTimer - 13.5) < 0.001);
  stepDinoPhysics(dino, 20, INITIAL_SPEED, false, false, false);
  assert.equal(dino.doubleScoreTimer, 0);
});

test('2x coin multiplier doubles coins collected and counts down cleanly', () => {
  assert.equal(getCoinAmount(false), 1);
  assert.equal(getCoinAmount(true), 2);
  assert.equal(DOUBLE_COINS_DURATION_SEC, 15);

  const pickup = createCollectible(8, 260, GROUND_Y - 82, 'double_coins');
  assert.equal(pickup.kind, 'double_coins');

  const dino = createInitialDino(140);
  dino.doubleCoinsTimer = DOUBLE_COINS_DURATION_SEC;
  stepDinoPhysics(dino, 2.5, INITIAL_SPEED, false, false, false);
  assert.ok(Math.abs(dino.doubleCoinsTimer - 12.5) < 0.001);
  stepDinoPhysics(dino, 20, INITIAL_SPEED, false, false, false);
  assert.equal(dino.doubleCoinsTimer, 0);
});

test('shield protection lasts 15 seconds without a hit and expires cleanly', () => {
  assert.equal(SHIELD_DURATION_SEC, 15);
  const dino = createInitialDino(140);
  dino.shieldTimer = SHIELD_DURATION_SEC;
  stepDinoPhysics(dino, 4, INITIAL_SPEED, false, false, false);
  assert.ok(Math.abs(dino.shieldTimer - 11) < 0.001);
  stepDinoPhysics(dino, 15, INITIAL_SPEED, false, false, false);
  assert.equal(dino.shieldTimer, 0);
});

test('hitting an obstacle or bird breaks the shield immediately and grants a brief second chance', () => {
  const dino = createInitialDino(140);
  dino.shieldTimer = SHIELD_DURATION_SEC;

  const consumed = consumeShieldOnHit(dino);
  assert.equal(consumed, true);
  assert.equal(dino.shieldTimer, 0);
  assert.equal(dino.invulnTimer, SHIELD_BREAK_INVULN_SEC);
  assert.equal(consumeShieldOnHit(dino), false);

  stepDinoPhysics(dino, SHIELD_BREAK_INVULN_SEC + 0.05, INITIAL_SPEED, false, false, false);
  assert.equal(dino.invulnTimer, 0);
});

test('bigger obstacles and 2-3 obstacle combos remain comfortably jumpable at all levels', () => {
  const apex = getMaxJumpApexHeight();
  const groundKinds = ['cactus_small', 'cactus_tall', 'cactus_cluster', 'boulder', 'hurdle'] as const;
  for (const k of groundKinds) {
    const obs = createObstacle(1, k, 200, 0, 0.5);
    assert.ok(obs.h + 45 < apex, `${k} height ${obs.h} must leave generous margin under apex ${apex}`);
  }

  // Level 1 never groups obstacles
  assert.equal(pickGroupCount(1, INITIAL_SPEED, 'cactus_small', 0.01), 1);

  // Higher levels group 2 or 3 ground obstacles while strictly fitting inside safe single-jump width
  const s5 = computeTargetSpeed(5, 130);
  const count2 = pickGroupCount(3, computeTargetSpeed(3, 70), 'cactus_small', 0.1);
  const count3 = pickGroupCount(6, computeTargetSpeed(6, 160), 'cactus_small', 0.1);
  assert.equal(count2, 2);
  assert.equal(count3, 3);
  assert.equal(pickGroupCount(6, s5, 'cactus_cluster', 0.05), 1);
  assert.equal(pickGroupCount(6, s5, 'pterodactyl', 0.05), 1);

  const small = createObstacle(1, 'cactus_small', 0, 0, 0.5);
  const maxSafe = getMaxJumpableWidth(computeTargetSpeed(6, 160), small.h);
  assert.ok(count3 * small.w + (count3 - 1) * 4 <= maxSafe);
});

test('dino jumps on buffered input and lands cleanly on ground', () => {
  const dino = createInitialDino(140);
  dino.jumpBufferTimer = 0.08;

  const first = stepDinoPhysics(dino, 1 / 60, INITIAL_SPEED, true, false, false);
  assert.equal(first.jumped, true);
  assert.equal(dino.isGrounded, false);

  let landed = false;
  for (let i = 0; i < 120; i++) {
    const res = stepDinoPhysics(dino, 1 / 60, INITIAL_SPEED, true, false, false);
    if (res.landed) {
      landed = true;
      break;
    }
  }
  assert.equal(landed, true);
  assert.equal(dino.isGrounded, true);
  assert.equal(dino.y, 0);
});

test('coyote time permits jump slightly after leaving ground', () => {
  const dino = createInitialDino(140);
  dino.isGrounded = false;
  dino.coyoteTimer = 0.06;
  dino.jumpBufferTimer = 0.05;

  const res = stepDinoPhysics(dino, 1 / 60, INITIAL_SPEED, true, false, false);
  assert.equal(res.jumped, true);
});

test('levels advance exactly every 30 seconds without a cap', () => {
  assert.equal(LEVEL_DURATION_SEC, 30);
  assert.equal(getLevelFromElapsed(0), 1);
  assert.equal(getLevelFromElapsed(29.9), 1);
  assert.equal(getLevelFromElapsed(30), 2);
  assert.equal(getLevelFromElapsed(60), 3);
  assert.equal(getLevelFromElapsed(90), 4);
  assert.equal(getLevelFromElapsed(120), 5);
  assert.equal(getLevelProgressFromElapsed(15), 0.5);
  assert.equal(getLevelProgressFromElapsed(45), 0.5);

  // Score-based helpers remain monotonic and uncapped
  assert.equal(getLevelFromScore(getScoreForLevel(12)), 12);
  assert.equal(getLevelProgress(300, 1), 0.5);
});

test('daytime blends gradually from Morning to Noon to Evening to Night', () => {
  const morning = getBlendedPalette(1, 0);
  const midFade = getBlendedPalette(1, 0.55);
  const evening = getBlendedPalette(3, 0);
  const eveningToNight = getBlendedPalette(3, 0.65);
  const night = getBlendedPalette(4, 0);

  assert.equal(morning.name, 'Morning Plains');
  assert.notEqual(midFade.skyTop, morning.skyTop);
  assert.equal(evening.name, 'Golden Dusk');
  assert.ok(eveningToNight.starStrength > evening.starStrength);
  assert.ok(eveningToNight.starStrength < night.starStrength);
  assert.equal(night.isNight, true);
});

test('dead expression is preserved and blinking disabled once dino dies', () => {
  const dino = createInitialDino(140);
  dino.expression = 'dead';
  dino.isBlinking = true;
  stepDinoPhysics(dino, 1 / 60, 0, false, false, false);
  assert.equal(dino.expression, 'dead');
  assert.equal(dino.isBlinking, false);
});

test('speed increases gradually level-by-level with steady pace inside each level', () => {
  const s1Start = computeTargetSpeed(1, 0);
  const s1Late = computeTargetSpeed(1, 45);
  const s2 = computeTargetSpeed(2, 45);
  const s5 = computeTargetSpeed(5, 160);
  const s12 = computeTargetSpeed(12, 360);
  const s30 = computeTargetSpeed(30, 900);

  // Steady cruise speed within a level; exact gradual step on level-up
  assert.equal(s1Start, INITIAL_SPEED);
  assert.equal(s1Late, s1Start);
  assert.equal(s2 - s1Start, SPEED_STEP_PER_LEVEL);
  assert.ok(s5 > s2 && s5 - s1Start === SPEED_STEP_PER_LEVEL * 4);
  assert.ok(s12 > s5);
  assert.ok(s12 < MAX_SPEED);
  assert.equal(s30, MAX_SPEED);

  const inc1 = computeScoreIncrement(100, 1, s1Start);
  const inc8 = computeScoreIncrement(100, 8, computeTargetSpeed(8, 200));
  assert.ok(inc8 > inc1 * 2);
  assert.ok(computePaceMultiplier(8, s12) > computePaceMultiplier(1, s1Start));

  const airTime = getFullJumpAirTime();
  const gap1 = getMinSafeGap(s1Start, 'cactus_small', 1);
  const gap10 = getMinSafeGap(s12, 'cactus_small', 10);
  assert.ok(gap10 > gap1);
  assert.ok(gap10 < s12 * airTime);
});

test('ducking clears mid-altitude pterodactyl cleanly', () => {
  const dino = createInitialDino(140);
  const standBox = getDinoHitbox(dino);
  dino.isDucking = true;
  dino.isGrounded = true;
  const duckBox = getDinoHitbox(dino);

  const ptero = createObstacle(1, 'pterodactyl', 140, 0, 0.2);
  const pteroBox = getObstacleHitbox(ptero);
  assert.equal(rectsOverlap(standBox, pteroBox), true);
  assert.equal(rectsOverlap(duckBox, pteroBox), false);
});

test('jump cue distance scales cleanly with running speed', () => {
  assert.ok(getJumpCueDistance(INITIAL_SPEED) >= 72);
  assert.ok(getJumpCueDistance(MAX_SPEED) > getJumpCueDistance(INITIAL_SPEED));
});

test('normal obstacle pool progresses across levels', () => {
  const lvl1 = new Set<string>();
  const lvl5 = new Set<string>();
  const lvl9 = new Set<string>();
  for (let i = 0; i < 100; i++) {
    lvl1.add(pickObstacleKind(1, i / 100));
    lvl5.add(pickObstacleKind(5, i / 100));
    lvl9.add(pickObstacleKind(9, i / 100));
  }
  assert.equal(lvl1.has('cactus_small'), true);
  assert.equal(lvl1.has('pterodactyl'), false);
  assert.equal(lvl5.has('hurdle'), true);
  assert.equal(lvl5.has('pterodactyl'), true);
  assert.equal(lvl5.has('bird'), true);
  assert.equal(lvl9.has('cactus_small'), false);
  assert.equal(lvl9.has('boulder'), false);
  assert.equal(lvl9.has('cactus_cluster'), true);
  assert.equal(lvl9.has('pterodactyl'), true);
  assert.equal(lvl9.has('bird'), true);
});

test('collectibles and daylight palette cycling work cleanly', () => {
  const coin = createCollectible(1, 200, GROUND_Y - 80, false);
  assert.equal(coin.kind, 'coin');
  assert.equal(getPaletteForLevel(1).name, 'Morning Plains');
  assert.equal(getPaletteForLevel(4).name, 'Starry Plains');
  assert.equal(getPaletteForLevel(5).name, 'Morning Plains');
});

test('state machine supports Game Over and clean restart transitions', () => {
  assert.equal(canTransitionPhase('title', 'playing'), true);
  assert.equal(canTransitionPhase('playing', 'gameover'), true);
  assert.equal(canTransitionPhase('gameover', 'playing'), true);
  assert.equal(canTransitionPhase('playing', 'paused'), true);
  assert.equal(canTransitionPhase('paused', 'playing'), true);
  assert.equal(canTransitionPhase('gameover', 'paused'), false);
});

test('3-coin arcs never spawn before level 8 and unlock over combos at higher levels', () => {
  for (let lvl = 1; lvl <= 7; lvl++) {
    assert.equal(shouldSpawnTripleCoinArc(lvl, 1, 0), false);
    assert.equal(shouldSpawnTripleCoinArc(lvl, 2, 0), false);
    assert.equal(shouldSpawnTripleCoinArc(lvl, 3, 0), false);
  }
  assert.equal(shouldSpawnTripleCoinArc(8, 1, 0), false);
  assert.equal(shouldSpawnTripleCoinArc(8, 2, 0.2), true);
  assert.equal(shouldSpawnTripleCoinArc(8, 2, 0.3), false);
  assert.equal(shouldSpawnTripleCoinArc(10, 2, 0.4), true);
  assert.equal(shouldSpawnTripleCoinArc(10, 3, 0.5), false);
  assert.ok(getCoinSpawnChance(1) < getCoinSpawnChance(8));
  assert.ok(getCoinSpawnChance(8) < getCoinSpawnChance(10));
});
