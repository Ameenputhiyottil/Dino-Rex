import { SoundEngine } from './audio';
import {
  DEFAULT_CHARACTER_ID,
  equipCharacter as resolveEquipCharacter,
  getCharacterById,
  normalizeOwnedCharacters,
  purchaseCharacter as resolvePurchaseCharacter,
} from './characters';
import {
  applySkinToCharacter,
  normalizeOwnedSkins,
  normalizeSelectedSkins,
  purchaseCharacterSkin as resolvePurchaseSkin,
  selectCharacterSkin as resolveSelectSkin,
} from './skins';
import { ParticleSystem } from './particles';
import {
  canTransitionPhase,
  clamp,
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
  getDinoHitbox,
  getLevelFromElapsed,
  getLevelProgressFromElapsed,
  getMaxJumpableWidth,
  getMaxSpawnGap,
  getMinSafeGap,
  getObstacleCauseLabel,
  getObstacleHitbox,
  lerp,
  pickGroupCount,
  pickObstacleKind,
  rectsOverlap,
  shouldSpawnTripleCoinArc,
  stepDinoPhysics,
} from './physics';
import { renderScene } from './renderer';
import {
  DOUBLE_COINS_DURATION_SEC,
  DOUBLE_SCORE_DURATION_SEC,
  GROUND_Y,
  INITIAL_SPEED,
  JUMP_BUFFER_TIME,
  SHIELD_DURATION_SEC,
  STORAGE_BEST_KEY,
  STORAGE_COINS_KEY,
  STORAGE_MUTE_KEY,
  STORAGE_OWNED_CHARS_KEY,
  STORAGE_OWNED_SKINS_KEY,
  STORAGE_SELECTED_CHAR_KEY,
  STORAGE_SELECTED_SKINS_KEY,
  WORLD_HEIGHT,
  type CloudProp,
  type Collectible,
  type CollectibleKind,
  type DinoState,
  type FloatingPopup,
  type GamePhase,
  type HudState,
  type Obstacle,
  type ObstacleKind,
  type RunSnapshot,
  type ShockRing,
  type SignProp,
} from './types';

function readNumberStorage(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return 0;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

function writeStorage(key: string, val: string): void {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // ignore storage errors
  }
}

function readJsonStorage(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function readStringStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudChange: (state: HudState) => void;
  private onScoreTick?: (
    score: number,
    best: number,
    pace: number,
    levelProgress: number,
    doubleScoreTimer: number,
    doubleCoinsTimer: number,
    shieldTimer: number
  ) => void;
  private sound: SoundEngine;
  private particles: ParticleSystem;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private resizeObserver: ResizeObserver | null = null;

  private viewW = 1280;
  private viewH = 720;
  private worldW = 840;
  private topPad = 0;
  private bottomPad = 0;
  private renderScale = 1;
  private dpr = 1;

  private phase: GamePhase = 'title';
  private timeSec = 0;
  private elapsedRunSec = 0;
  private scrollDist = 0;
  private speed = INITIAL_SPEED * 0.45;
  private score = 0;
  private bestScore = 0;
  private level = 1;
  private coins = 0;
  private totalCoins = 0;
  private ownedCharacterIds: string[] = [DEFAULT_CHARACTER_ID];
  private selectedCharacterId: string = DEFAULT_CHARACTER_ID;
  private ownedSkinsByChar: Record<string, string[]> = {};
  private selectedSkinByChar: Record<string, string> = {};
  private nextId = 1;
  private hitstopTimer = 0;
  private defeatDelayTimer = 0;
  private pendingDefeatCause = '';
  private shakeTrauma = 0;
  private levelFlash = 0;
  private footstepAccum = 0;
  private nextSpawnX = 760;
  private lastObstacleKind: ObstacleKind | null = null;
  private lastHudScore = -1;
  private lastHudLevel = -1;
  private lastIsNight = false;
  private lastDoubleScoreActive = false;
  private lastDoubleCoinsActive = false;
  private lastShieldActive = false;
  private coinChain = 0;
  private coinChainTimer = 0;
  private trailAccum = 0;
  private snapshot: RunSnapshot | null = null;

  private dino: DinoState;
  private obstacles: Obstacle[] = [];
  private collectibles: Collectible[] = [];
  private clouds: CloudProp[] = [];
  private signs: SignProp[] = [];
  private popups: FloatingPopup[] = [];
  private rings: ShockRing[] = [];

  private jumpHeld = false;
  private jumpJustReleased = false;
  private duckHeld = false;
  private touchStartY: number | null = null;
  private touchMovedDown = false;
  private touchDuckActive = false;
  private inputSuspended = false;

  constructor(
    canvas: HTMLCanvasElement,
    onHudChange: (state: HudState) => void,
    autoStart = false,
    onScoreTick?: (
      score: number,
      best: number,
      pace: number,
      levelProgress: number,
      doubleScoreTimer: number,
      doubleCoinsTimer: number,
      shieldTimer: number
    ) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D rendering context');
    }
    this.ctx = context;
    this.onHudChange = onHudChange;
    this.onScoreTick = onScoreTick;

    this.bestScore = readNumberStorage(STORAGE_BEST_KEY);
    this.totalCoins = readNumberStorage(STORAGE_COINS_KEY);
    this.ownedCharacterIds = normalizeOwnedCharacters(readJsonStorage(STORAGE_OWNED_CHARS_KEY));
    const savedChar = readStringStorage(STORAGE_SELECTED_CHAR_KEY);
    this.selectedCharacterId =
      (savedChar && resolveEquipCharacter(this.ownedCharacterIds, savedChar)) || DEFAULT_CHARACTER_ID;
    this.ownedSkinsByChar = normalizeOwnedSkins(readJsonStorage(STORAGE_OWNED_SKINS_KEY));
    this.selectedSkinByChar = normalizeSelectedSkins(
      readJsonStorage(STORAGE_SELECTED_SKINS_KEY),
      this.ownedSkinsByChar
    );
    const savedMute = readNumberStorage(STORAGE_MUTE_KEY) === 1;
    this.sound = new SoundEngine(savedMute);
    this.particles = new ParticleSystem();

    this.dino = createInitialDino(124);
    this.seedScenery();
    this.handleResize();

    if (autoStart) {
      this.startGame();
    } else {
      this.setPhase('title');
      this.emitHud(true);
    }

    this.bindEvents();
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private setPhase(next: GamePhase): void {
    if (!canTransitionPhase(this.phase, next)) return;
    this.phase = next;
    document.body.dataset.state = next;
  }

  private seedScenery(): void {
    this.clouds = [
      { x: 180, y: 74, scale: 1.0, speed: 0.14 },
      { x: 480, y: 108, scale: 0.78, speed: 0.11 },
      { x: 820, y: 68, scale: 1.15, speed: 0.16 },
      { x: 1120, y: 100, scale: 0.85, speed: 0.12 },
    ];
    this.signs = [];
  }

  private getDinoBaseX(): number {
    return clamp(this.worldW * 0.16, 78, 168);
  }

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;

    const scaleByH = this.viewH / WORLD_HEIGHT;
    const scaleByW = this.viewW / 560;
    this.renderScale = Math.max(0.55, Math.min(scaleByH, scaleByW));
    this.worldW = this.viewW / this.renderScale;

    const totalLogicalH = this.viewH / this.renderScale;
    const extraH = Math.max(0, totalLogicalH - WORLD_HEIGHT);
    this.topPad = extraH * 0.62;
    this.bottomPad = extraH - this.topPad;

    this.particles.resize(this.worldW, WORLD_HEIGHT);
    this.dino.x = this.getDinoBaseX();
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.canvas.parentElement);
    } else {
      window.addEventListener('resize', this.handleResize);
    }
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    } else {
      window.removeEventListener('resize', this.handleResize);
    }
  }

  private clearHeldInputs(): void {
    this.jumpHeld = false;
    this.jumpJustReleased = false;
    this.duckHeld = false;
    this.touchStartY = null;
    this.touchMovedDown = false;
    this.touchDuckActive = false;
  }

  private onWindowBlur = (): void => {
    this.clearHeldInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearHeldInputs();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.inputSuspended) return;
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'KeyW' ||
      code === 'KeyS'
    ) {
      e.preventDefault();
    }

    this.sound.unlock();

    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    if (code === 'KeyR' && !e.repeat && (this.phase === 'playing' || this.phase === 'paused' || this.phase === 'gameover')) {
      this.startGame();
      return;
    }

    if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
      if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.phase === 'title' && !e.repeat && (code === 'Enter' || code === 'Space')) {
      this.startGame();
      return;
    }

    if (this.phase === 'gameover' && !e.repeat && (code === 'Enter' || code === 'Space') && this.defeatDelayTimer <= 0) {
      this.startGame();
      return;
    }

    if (this.phase !== 'playing') return;

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (!e.repeat) {
        this.dino.jumpBufferTimer = JUMP_BUFFER_TIME;
      }
      this.jumpHeld = true;
    }

    if (code === 'ArrowDown' || code === 'KeyS') {
      this.duckHeld = true;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (this.jumpHeld) {
        this.jumpJustReleased = true;
      }
      this.jumpHeld = false;
    }
    if (code === 'ArrowDown' || code === 'KeyS') {
      this.duckHeld = false;
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    this.touchStartY = e.clientY;
    this.touchMovedDown = false;
    this.dino.jumpBufferTimer = JUMP_BUFFER_TIME;
    this.jumpHeld = true;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'playing' || this.touchStartY === null) return;
    const dy = e.clientY - this.touchStartY;
    if (dy > 30 && !this.touchMovedDown) {
      this.touchMovedDown = true;
      this.jumpHeld = false;
      this.duckHeld = true;
    }
  };

  private onPointerUp = (): void => {
    if (this.jumpHeld) {
      this.jumpJustReleased = true;
    }
    this.jumpHeld = false;
    if (this.touchMovedDown) {
      this.duckHeld = this.touchDuckActive;
    }
    this.touchStartY = null;
    this.touchMovedDown = false;
  };

  setTouchDuck(active: boolean): void {
    this.sound.unlock();
    this.touchDuckActive = active;
    this.duckHeld = active;
  }

  triggerJump(): void {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    this.dino.jumpBufferTimer = JUMP_BUFFER_TIME;
    this.jumpHeld = true;
    window.setTimeout(() => {
      if (this.jumpHeld && !this.touchStartY) {
        this.jumpHeld = false;
      }
    }, 180);
  }

  startGame(): void {
    this.sound.unlock();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.clearHeldInputs();

    this.phase = 'playing';
    document.body.dataset.state = 'playing';

    this.elapsedRunSec = 0;
    this.score = 0;
    this.level = 1;
    this.coins = 0;
    this.speed = INITIAL_SPEED;
    this.hitstopTimer = 0;
    this.defeatDelayTimer = 0;
    this.pendingDefeatCause = '';
    this.shakeTrauma = 0;
    this.levelFlash = 0;
    this.footstepAccum = 0;
    this.snapshot = null;
    this.lastHudScore = -1;
    this.lastHudLevel = -1;
    this.lastIsNight = false;
    this.lastDoubleScoreActive = false;
    this.lastDoubleCoinsActive = false;
    this.lastShieldActive = false;
    this.coinChain = 0;
    this.coinChainTimer = 0;
    this.trailAccum = 0;

    this.obstacles = [];
    this.collectibles = [];
    this.signs = [{ x: this.worldW * 0.72, label: 'LVL 1' }];
    this.popups = [];
    this.rings = [];
    this.particles.clearDynamic();
    this.lastObstacleKind = null;
    this.nextSpawnX = Math.max(this.worldW + 100, 820);

    this.dino = createInitialDino(this.getDinoBaseX());
    this.emitHud(true);
  }

  pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.clearHeldInputs();
    this.setPhase('paused');
    this.emitHud(true);
  }

  resumeGame(): void {
    if (this.phase !== 'paused') return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.clearHeldInputs();
    this.lastTimestamp = performance.now();
    this.setPhase('playing');
    this.emitHud(true);
  }

  returnToTitle(): void {
    this.clearHeldInputs();
    this.obstacles = [];
    this.collectibles = [];
    this.signs = [];
    this.popups = [];
    this.rings = [];
    this.defeatDelayTimer = 0;
    this.hitstopTimer = 0;
    this.shakeTrauma = 0;
    this.level = 1;
    this.speed = INITIAL_SPEED * 0.45;
    this.dino = createInitialDino(this.getDinoBaseX());
    this.snapshot = null;
    this.setPhase('title');
    this.emitHud(true);
  }

  toggleMute(): void {
    const muted = this.sound.toggleMute();
    writeStorage(STORAGE_MUTE_KEY, muted ? '1' : '0');
    this.emitHud(true);
  }

  buyCharacter(characterId: string): { ok: boolean; reason?: string } {
    const result = resolvePurchaseCharacter(
      {
        totalCoins: this.totalCoins,
        ownedIds: this.ownedCharacterIds,
        selectedId: this.selectedCharacterId,
      },
      characterId
    );
    if (!result.ok) {
      return { ok: false, reason: result.reason };
    }
    this.totalCoins = result.totalCoins;
    this.ownedCharacterIds = result.ownedIds;
    this.selectedCharacterId = result.selectedId;
    writeStorage(STORAGE_COINS_KEY, String(this.totalCoins));
    writeStorage(STORAGE_OWNED_CHARS_KEY, JSON.stringify(this.ownedCharacterIds));
    writeStorage(STORAGE_SELECTED_CHAR_KEY, this.selectedCharacterId);
    this.sound.playPurchase();
    this.emitHud(true);
    return { ok: true };
  }

  selectCharacter(characterId: string): boolean {
    const next = resolveEquipCharacter(this.ownedCharacterIds, characterId);
    if (!next) return false;
    if (this.selectedCharacterId === next) return true;
    this.selectedCharacterId = next;
    writeStorage(STORAGE_SELECTED_CHAR_KEY, this.selectedCharacterId);
    this.sound.playSelect();
    this.emitHud(true);
    return true;
  }

  buyCharacterSkin(characterId: string, skinId: string): { ok: boolean; reason?: string } {
    const result = resolvePurchaseSkin(
      {
        totalCoins: this.totalCoins,
        ownedCharacterIds: this.ownedCharacterIds,
        ownedSkins: this.ownedSkinsByChar,
        selectedSkins: this.selectedSkinByChar,
      },
      characterId,
      skinId
    );
    if (!result.ok) {
      return { ok: false, reason: result.reason };
    }
    this.totalCoins = result.totalCoins;
    this.ownedSkinsByChar = result.ownedSkins;
    this.selectedSkinByChar = result.selectedSkins;
    writeStorage(STORAGE_COINS_KEY, String(this.totalCoins));
    writeStorage(STORAGE_OWNED_SKINS_KEY, JSON.stringify(this.ownedSkinsByChar));
    writeStorage(STORAGE_SELECTED_SKINS_KEY, JSON.stringify(this.selectedSkinByChar));
    this.sound.playPurchase();
    this.emitHud(true);
    return { ok: true };
  }

  selectCharacterSkin(characterId: string, skinId: string): boolean {
    if (!this.ownedCharacterIds.includes(characterId)) return false;
    const next = resolveSelectSkin(this.ownedSkinsByChar, characterId, skinId);
    if (!next) return false;
    if ((this.selectedSkinByChar[characterId] ?? 'default') === next) return true;
    this.selectedSkinByChar = { ...this.selectedSkinByChar, [characterId]: next };
    writeStorage(STORAGE_SELECTED_SKINS_KEY, JSON.stringify(this.selectedSkinByChar));
    this.sound.playSelect();
    this.emitHud(true);
    return true;
  }

  setInputSuspended(suspended: boolean): void {
    this.inputSuspended = suspended;
    if (suspended) {
      this.clearHeldInputs();
    }
  }

  private finalizeGameOver(): void {
    const finalScore = Math.floor(this.score);
    const isNewBest = finalScore > this.bestScore;
    if (isNewBest) {
      this.bestScore = finalScore;
      writeStorage(STORAGE_BEST_KEY, String(this.bestScore));
    }

    this.snapshot = {
      score: finalScore,
      bestScore: this.bestScore,
      level: this.level,
      coins: this.coins,
      totalCoins: this.totalCoins,
      distance: Math.floor(this.scrollDist / 26),
      isNewBest,
      causeLabel: this.pendingDefeatCause || 'Obstacle',
    };

    this.setPhase('gameover');
    this.emitHud(true);
  }

  private emitHud(force = false): void {
    const intScore = Math.floor(this.score);
    const liveBest = Math.max(this.bestScore, this.phase === 'playing' ? intScore : this.bestScore);
    const isDouble = this.dino.doubleScoreTimer > 0;
    const isDoubleCoins = this.dino.doubleCoinsTimer > 0;
    const hasShield = this.dino.shieldTimer > 0;
    const pace = computePaceMultiplier(this.level, this.speed, isDouble);
    const levelProgress = this.phase === 'title' ? 0 : getLevelProgressFromElapsed(this.elapsedRunSec);
    const palette = getBlendedPalette(this.phase === 'title' ? 1 : this.level, levelProgress);

    if (
      !force &&
      this.level === this.lastHudLevel &&
      palette.isNight === this.lastIsNight &&
      isDouble === this.lastDoubleScoreActive &&
      isDoubleCoins === this.lastDoubleCoinsActive &&
      hasShield === this.lastShieldActive
    ) {
      if (intScore === this.lastHudScore && !isDouble && !isDoubleCoins && !hasShield) return;
      this.lastHudScore = intScore;
      this.onScoreTick?.(
        intScore,
        liveBest,
        pace,
        levelProgress,
        this.dino.doubleScoreTimer,
        this.dino.doubleCoinsTimer,
        this.dino.shieldTimer
      );
      return;
    }

    this.lastHudScore = intScore;
    this.lastHudLevel = this.level;
    this.lastIsNight = palette.isNight;
    this.lastDoubleScoreActive = isDouble;
    this.lastDoubleCoinsActive = isDoubleCoins;
    this.lastShieldActive = hasShield;
    this.onScoreTick?.(
      intScore,
      liveBest,
      pace,
      levelProgress,
      this.dino.doubleScoreTimer,
      this.dino.doubleCoinsTimer,
      this.dino.shieldTimer
    );
    this.onHudChange({
      phase: this.phase,
      score: intScore,
      bestScore: liveBest,
      level: this.level,
      paceMultiplier: pace,
      coins: this.coins,
      totalCoins: this.totalCoins,
      hasShield,
      doubleScoreActive: isDouble,
      doubleCoinsActive: isDoubleCoins,
      isNight: palette.isNight,
      muted: this.sound.isMuted(),
      selectedCharacterId: this.selectedCharacterId,
      ownedCharacterIds: this.ownedCharacterIds,
      ownedSkinsByChar: this.ownedSkinsByChar,
      selectedSkinByChar: this.selectedSkinByChar,
      snapshot: this.snapshot,
    });
  }

  private spawnRing(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    maxLife = 0.42,
    lineWidth = 4.5
  ): void {
    this.rings.push({
      x,
      y,
      radius: 10,
      maxRadius,
      color,
      life: 0,
      maxLife,
      lineWidth,
    });
  }

  private spawnNextWave(): void {
    const roll = Math.random();
    const firstKind = pickObstacleKind(this.level, roll);
    const laneRoll = Math.random();
    const groupCount = pickGroupCount(this.level, this.speed, firstKind, Math.random());
    const innerSpacing = 4;

    let cursorX = this.nextSpawnX;
    const groupStartX = cursorX;
    let groupTopY = GROUND_Y;
    let lastKind: ObstacleKind = firstKind;

    for (let i = 0; i < groupCount; i++) {
      let pieceKind: ObstacleKind = firstKind;
      if (i > 0 && this.level >= 3 && Math.random() < 0.45) {
        // Fun mixed combos at higher levels (only ground-safe types)
        const pool: ObstacleKind[] =
          this.level >= 6
            ? ['cactus_small', 'boulder', 'hurdle', 'cactus_tall']
            : ['cactus_small', 'boulder', 'hurdle'];
        pieceKind = pool[Math.floor(Math.random() * pool.length)];
      }
      const piece = createObstacle(
        this.nextId++,
        pieceKind,
        cursorX,
        Math.floor(Math.random() * 3),
        laneRoll
      );

      // Ensure mixed combos never exceed Rex's safe single-jump width
      if (i > 0) {
        const tallest = Math.max(GROUND_Y - groupTopY, piece.h);
        const totalW = cursorX + piece.w - groupStartX;
        if (totalW > getMaxJumpableWidth(this.speed, tallest)) {
          break;
        }
      }

      this.obstacles.push(piece);
      groupTopY = Math.min(groupTopY, piece.y);
      lastKind = pieceKind;
      cursorX += piece.w + (i < groupCount - 1 ? innerSpacing : 0);
    }

    const groupTotalW = Math.max(40, cursorX - groupStartX);
    const minGap = getMinSafeGap(this.speed, lastKind, this.level);
    const maxGap = getMaxSpawnGap(this.speed, this.level);
    const comboExtra = groupCount > 1 ? 32 * (groupCount - 1) : 0;
    const gap = lerp(minGap, maxGap, Math.random()) + comboExtra;

    // Balanced coin frequency; 3-coin arcs only unlock at Level 8+ over multi-obstacle combos
    if (Math.random() < getCoinSpawnChance(this.level)) {
      const overObs =
        Math.random() < 0.68 && firstKind !== 'pterodactyl' && firstKind !== 'bird';
      const coinX = overObs
        ? groupStartX + groupTotalW * 0.5 - 12
        : groupStartX + groupTotalW + gap * 0.46;
      const coinY = overObs
        ? Math.min(groupTopY - 40, GROUND_Y - 134)
        : GROUND_Y - 68 - Math.random() * 34;
      const scoreMultChance = this.dino.doubleScoreTimer > 0 ? 0.02 : 0.06;
      const coinMultChance = this.dino.doubleCoinsTimer > 0 ? 0.02 : 0.06;
      const rollPickup = Math.random();
      let pickupKind: CollectibleKind = 'coin';
      if (rollPickup < scoreMultChance) {
        pickupKind = 'double_score';
      } else if (rollPickup < scoreMultChance + coinMultChance) {
        pickupKind = 'double_coins';
      } else if (this.dino.shieldTimer <= 0 && this.level >= 2 && Math.random() < 0.12) {
        pickupKind = 'shield';
      }

      if (
        pickupKind === 'coin' &&
        overObs &&
        shouldSpawnTripleCoinArc(this.level, groupCount, Math.random())
      ) {
        // Thrilling 3-coin jump arc unlocked strictly at high levels (8+)!
        const arcSpread = Math.min(54, Math.max(38, groupTotalW * 0.42));
        for (let k = -1; k <= 1; k++) {
          const ax = coinX + k * arcSpread;
          const ay = coinY + (k === 0 ? -12 : 10);
          this.collectibles.push(createCollectible(this.nextId++, ax, ay, 'coin'));
        }
      } else {
        this.collectibles.push(createCollectible(this.nextId++, coinX, coinY, pickupKind));
      }
    }

    this.lastObstacleKind = lastKind;
    this.nextSpawnX = groupStartX + groupTotalW + gap;
  }

  private updateScenery(scrollDelta: number): void {
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.x -= scrollDelta * c.speed;
      if (c.x < -90) {
        c.x = this.worldW + 70 + Math.random() * 140;
        c.y = 58 + Math.random() * 68;
      }
    }
    for (let i = this.signs.length - 1; i >= 0; i--) {
      this.signs[i].x -= scrollDelta * 0.85;
      if (this.signs[i].x < -80) {
        this.signs.splice(i, 1);
      }
    }
  }

  private loop = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.timeSec += dt;
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.4);
    this.levelFlash = Math.max(0, this.levelFlash - dt * 1.5);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    } else if (this.phase === 'title') {
      const titleSpeed = INITIAL_SPEED * 0.42;
      this.speed = titleSpeed;
      const dx = titleSpeed * dt;
      this.scrollDist += dx;
      this.updateScenery(dx);
      stepDinoPhysics(this.dino, dt, titleSpeed * 0.72, false, false, false);
      this.footstepAccum += dx * 0.7;
      if (this.footstepAccum > 58) {
        this.footstepAccum = 0;
        this.particles.spawnFootPuff(this.dino.x + 16, GROUND_Y, titleSpeed);
      }
      this.particles.update(dt, titleSpeed, this.timeSec);
    } else if (this.phase === 'playing') {
      if (this.defeatDelayTimer > 0) {
        this.defeatDelayTimer -= dt;
        this.particles.update(dt, 0, this.timeSec);
        if (this.dino.hurtTimer > 0) this.dino.hurtTimer -= dt;
        if (this.dino.flashTimer > 0) this.dino.flashTimer -= dt;
        if (this.defeatDelayTimer <= 0) {
          this.finalizeGameOver();
        }
      } else {
        this.updatePlaying(dt);
      }
    } else if (this.phase === 'gameover') {
      this.particles.update(dt, 0, this.timeSec);
      this.updatePopups(dt);
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private updatePlaying(dt: number): void {
    this.elapsedRunSec += dt;
    const targetSpeed = computeTargetSpeed(this.level, this.elapsedRunSec);
    // Gentle ease (~2s glide) so each level-up speed increase feels smooth and gradual
    this.speed = lerp(this.speed, targetSpeed, 1 - Math.exp(-1.6 * dt));

    const dx = this.speed * dt;
    this.scrollDist += dx;
    const isDouble = this.dino.doubleScoreTimer > 0;
    this.score += computeScoreIncrement(dx, this.level, this.speed, isDouble);

    // Advance infinite level exactly every 30 seconds of active play
    const nextLevel = getLevelFromElapsed(this.elapsedRunSec);
    if (nextLevel > this.level) {
      this.level = nextLevel;
      this.levelFlash = 1;
      this.shakeTrauma = Math.max(this.shakeTrauma, 0.25);
      this.sound.playLevelUp();
      this.particles.spawnMilestoneConfetti(this.worldW);
      this.spawnRing(this.dino.x + 26, GROUND_Y + this.dino.y - 28, 128, '#fde047', 0.55, 6);
      this.signs.push({ x: this.worldW + 60, label: `LVL ${this.level}` });
      this.popups.push({
        x: this.worldW * 0.5,
        y: 112,
        vy: -26,
        text: `Level ${this.level}!`,
        color: '#fde047',
        life: 0,
        maxLife: 1.25,
      });
      this.emitHud(true);
    }

    // Decay coin chain timer gently
    if (this.coinChainTimer > 0) {
      this.coinChainTimer = Math.max(0, this.coinChainTimer - dt);
      if (this.coinChainTimer === 0) {
        this.coinChain = 0;
      }
    }

    // Energetic spark trails behind Rex during active power-ups
    const activeTrailColor =
      this.dino.doubleScoreTimer > 0
        ? '#c084fc'
        : this.dino.doubleCoinsTimer > 0
          ? '#fde047'
          : this.dino.shieldTimer > 0
            ? '#5eead4'
            : null;
    if (activeTrailColor) {
      this.trailAccum += dt;
      if (this.trailAccum >= 0.045) {
        this.trailAccum = 0;
        this.particles.spawnTrailSpark(
          this.dino.x + 8,
          GROUND_Y + this.dino.y - (this.dino.isDucking ? 18 : 30),
          activeTrailColor,
          this.speed
        );
      }
    }

    const phys = stepDinoPhysics(
      this.dino,
      dt,
      this.speed,
      this.jumpHeld,
      this.jumpJustReleased,
      this.duckHeld
    );
    this.jumpJustReleased = false;

    if (phys.jumped) {
      this.sound.playJump();
      this.particles.spawnJumpBurst(this.dino.x + 24, GROUND_Y);
    }
    if (phys.startedFastDrop) {
      this.sound.playFastDrop();
    }
    if (phys.landed) {
      this.sound.playLand(this.duckHeld);
      this.particles.spawnLandingBurst(this.dino.x + 26, GROUND_Y, this.duckHeld);
      if (this.duckHeld) {
        this.shakeTrauma = Math.max(this.shakeTrauma, 0.22);
        this.spawnRing(this.dino.x + 26, GROUND_Y, 52, '#fef08a', 0.3, 3.2);
      }
    }

    if (this.dino.isGrounded) {
      this.footstepAccum += dx;
      const stepSpacing = this.dino.isDucking ? 34 : 52;
      if (this.footstepAccum >= stepSpacing) {
        this.footstepAccum = 0;
        this.particles.spawnFootPuff(this.dino.x + 14, GROUND_Y, this.speed);
      }
    }

    this.updateScenery(dx);

    this.nextSpawnX -= dx;
    while (this.nextSpawnX < this.worldW + 260) {
      this.spawnNextWave();
    }

    const dinoBox = getDinoHitbox(this.dino);
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= dx;
      if (obs.kind === 'pterodactyl' || obs.kind === 'bird') {
        const extraAirFactor = 0.1 + Math.min(0.18, (this.level - 1) * 0.015);
        obs.x -= dx * extraAirFactor;
        // Lively bobbing strictly upward from baseY so ducking clearance stays 100% safe!
        const bobAmp = obs.kind === 'bird' ? 10 : 7;
        obs.y = obs.baseY - Math.abs(Math.sin(this.timeSec * 3.8 + obs.phaseOffset)) * bobAmp;
      }

      const obsBox = getObstacleHitbox(obs);

      // Game Over on obstacle/bird collision (unless saved once by active Shield)
      if (this.dino.invulnTimer <= 0 && rectsOverlap(dinoBox, obsBox)) {
        if (consumeShieldOnHit(this.dino)) {
          this.hitstopTimer = 0.04;
          this.shakeTrauma = Math.max(this.shakeTrauma, 0.42);
          this.sound.playShieldBreak();
          this.particles.spawnShieldShatter(obs.x + obs.w * 0.5, obs.y + obs.h * 0.5);
          this.spawnRing(obs.x + obs.w * 0.5, obs.y + obs.h * 0.5, 82, '#5eead4', 0.4, 5.2);
          this.popups.push({
            x: this.dino.x + 26,
            y: GROUND_Y + this.dino.y - 68,
            vy: -48,
            text: 'Saved!',
            color: '#5eead4',
            life: 0,
            maxLife: 0.78,
          });
          this.obstacles.splice(i, 1);
          this.emitHud(true);
          continue;
        } else {
          this.dino.expression = 'dead';
          this.dino.isBlinking = false;
          this.dino.hurtTimer = 0.7;
          this.dino.flashTimer = 0.08;
          this.hitstopTimer = 0.06;
          this.defeatDelayTimer = 0.65;
          this.shakeTrauma = 0.85;
          this.pendingDefeatCause = getObstacleCauseLabel(obs.kind);
          this.sound.playCrash();
          this.particles.spawnCrashBurst(this.dino.x + 26, GROUND_Y + this.dino.y - 28);
          this.spawnRing(this.dino.x + 26, GROUND_Y + this.dino.y - 28, 86, '#ef4444', 0.45, 5.5);
          return;
        }
      }

      // Close-call bonus when skimming cleanly past an obstacle
      if (!obs.passed && obs.x + obs.w < this.dino.x) {
        obs.passed = true;
        if (!obs.closeCallAwarded) {
          const vertGap =
            obs.kind === 'pterodactyl' || obs.kind === 'bird'
              ? Math.abs(dinoBox.y - (obsBox.y + obsBox.h))
              : Math.abs(dinoBox.y + dinoBox.h - obsBox.y);
          if (vertGap < 44) {
            obs.closeCallAwarded = true;
            const bonus = getCloseCallBonus(this.level, this.dino.doubleScoreTimer > 0);
            this.score += bonus;
            this.sound.playCloseCall();
            this.particles.spawnCloseCallBurst(
              this.dino.x + 28,
              GROUND_Y + this.dino.y - 28
            );
            this.spawnRing(
              this.dino.x + 28,
              GROUND_Y + this.dino.y - 28,
              52,
              '#fde047',
              0.32,
              3.5
            );
            this.shakeTrauma = Math.max(this.shakeTrauma, 0.08);
            this.popups.push({
              x: this.dino.x + 28,
              y: GROUND_Y + this.dino.y - 68,
              vy: -52,
              text: `CLOSE! +${bonus}`,
              color: '#fef08a',
              life: 0,
              maxLife: 0.82,
            });
            this.emitHud(true);
          }
        }
      }

      if (obs.x + obs.w < -120) {
        this.obstacles.splice(i, 1);
      }
    }

    // Collectibles
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.x -= dx;

      if (!c.collected && rectsOverlap(dinoBox, c)) {
        c.collected = true;
        if (c.kind === 'shield') {
          this.dino.shieldTimer = SHIELD_DURATION_SEC;
          this.sound.playShieldPickup();
          this.particles.spawnGiftSparkles(c.x + c.w / 2, c.y + c.h / 2, true);
          this.spawnRing(c.x + c.w / 2, c.y + c.h / 2, 74, '#5eead4', 0.42, 4.5);
          this.popups.push({
            x: c.x + c.w / 2,
            y: c.y - 4,
            vy: -46,
            text: 'Shield 15s!',
            color: '#5eead4',
            life: 0,
            maxLife: 1.0,
          });
          this.emitHud(true);
        } else if (c.kind === 'double_score') {
          this.dino.doubleScoreTimer = DOUBLE_SCORE_DURATION_SEC;
          this.sound.playDoubleScorePickup();
          this.particles.spawnGiftSparkles(c.x + c.w / 2, c.y + c.h / 2, false);
          this.spawnRing(c.x + c.w / 2, c.y + c.h / 2, 82, '#c084fc', 0.46, 5);
          this.shakeTrauma = Math.max(this.shakeTrauma, 0.16);
          this.popups.push({
            x: c.x + c.w / 2,
            y: c.y - 6,
            vy: -52,
            text: '2× Score!',
            color: '#e9d5ff',
            life: 0,
            maxLife: 1.1,
          });
          this.emitHud(true);
        } else if (c.kind === 'double_coins') {
          this.dino.doubleCoinsTimer = DOUBLE_COINS_DURATION_SEC;
          this.sound.playDoubleCoinsPickup();
          this.particles.spawnGiftSparkles(c.x + c.w / 2, c.y + c.h / 2, false);
          this.spawnRing(c.x + c.w / 2, c.y + c.h / 2, 82, '#fde047', 0.46, 5);
          this.shakeTrauma = Math.max(this.shakeTrauma, 0.16);
          this.popups.push({
            x: c.x + c.w / 2,
            y: c.y - 6,
            vy: -52,
            text: '2× Coins!',
            color: '#fde047',
            life: 0,
            maxLife: 1.1,
          });
          this.emitHud(true);
        } else {
          const isDoubleCoins = this.dino.doubleCoinsTimer > 0;
          const coinAmt = getCoinAmount(isDoubleCoins);
          const bonus = getCoinBonus(this.level, this.dino.doubleScoreTimer > 0);
          this.score += bonus;
          this.coins += coinAmt;
          this.totalCoins += coinAmt;
          // Persist coins immediately so they are never lost on restart, title return, or refresh
          writeStorage(STORAGE_COINS_KEY, String(this.totalCoins));
          this.sound.playCoin(this.coinChain);
          this.coinChain = Math.min(6, this.coinChain + 1);
          this.coinChainTimer = 1.15;
          this.particles.spawnGiftSparkles(c.x + c.w / 2, c.y + c.h / 2, false);
          this.popups.push({
            x: c.x + c.w / 2,
            y: c.y - 4,
            vy: -44,
            text: isDoubleCoins ? `+${bonus} · 2c` : `+${bonus}`,
            color: '#fde047',
            life: 0,
            maxLife: 0.72,
          });
          this.emitHud(true);
        }
      } else if (c.x + c.w < -80) {
        this.collectibles.splice(i, 1);
      }
    }

    this.particles.update(dt, this.speed, this.timeSec);
    this.updatePopups(dt);
    this.updateRings(dt);
    this.emitHud(false);
  }

  private updatePopups(dt: number): void {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life += dt;
      p.y += p.vy * dt;
      p.vy *= Math.exp(-2.5 * dt);
      if (p.life >= p.maxLife) {
        this.popups.splice(i, 1);
      }
    }
  }

  private updateRings(dt: number): void {
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - r.life / r.maxLife, 3);
      r.radius = 10 + (r.maxRadius - 10) * ease;
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr * this.renderScale, this.dpr * this.renderScale);
    ctx.translate(0, this.topPad);

    const shakeMag = this.shakeTrauma * this.shakeTrauma * 9;
    const shakeX = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

    const lvlProg = getLevelProgressFromElapsed(this.elapsedRunSec);
    const palette = getBlendedPalette(this.phase === 'title' ? 1 : this.level, this.phase === 'title' ? 0 : lvlProg);

    renderScene(ctx, {
      worldW: this.worldW,
      topPad: this.topPad,
      bottomPad: this.bottomPad,
      timeSec: this.timeSec,
      scrollDist: this.scrollDist,
      speed: this.speed,
      level: this.level,
      palette,
      dino: this.dino,
      character: applySkinToCharacter(
        getCharacterById(this.selectedCharacterId),
        this.selectedSkinByChar[this.selectedCharacterId]
      ),
      obstacles: this.obstacles,
      collectibles: this.collectibles,
      clouds: this.clouds,
      signs: this.signs,
      popups: this.popups,
      rings: this.rings,
      particles: this.particles,
      shakeX,
      shakeY,
      levelFlash: this.levelFlash,
      isTitle: this.phase === 'title',
    });

    ctx.restore();
  }
}
