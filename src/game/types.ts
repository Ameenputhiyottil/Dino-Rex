export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type ObstacleKind =
  | 'cactus_small'
  | 'cactus_tall'
  | 'cactus_cluster'
  | 'boulder'
  | 'hurdle'
  | 'pterodactyl'
  | 'bird';

export type CollectibleKind = 'coin' | 'shield' | 'double_score' | 'double_coins';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DinoState {
  x: number;
  y: number; // Bottom-feet Y relative to ground (0 = on ground, negative = in air)
  vy: number;
  width: number;
  height: number;
  duckWidth: number;
  duckHeight: number;
  isGrounded: boolean;
  isDucking: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  runDistance: number;
  scaleX: number;
  scaleY: number;
  blinkTimer: number;
  isBlinking: boolean;
  shieldTimer: number;
  doubleScoreTimer: number;
  doubleCoinsTimer: number;
  invulnTimer: number;
  hurtTimer: number;
  flashTimer: number;
  expression: 'happy' | 'focused' | 'duck' | 'surprised' | 'dead';
}

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  w: number;
  h: number;
  hitInsetX: number;
  hitInsetTop: number;
  hitInsetBottom: number;
  phaseOffset: number;
  baseY: number;
  passed: boolean;
  closeCallAwarded: boolean;
  colorVariant: number;
}

export interface Collectible {
  id: number;
  kind: CollectibleKind;
  x: number;
  y: number;
  w: number;
  h: number;
  collected: boolean;
  phaseOffset: number;
}

export interface FloatingPopup {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface CloudProp {
  x: number;
  y: number;
  scale: number;
  speed: number;
}

export interface SignProp {
  x: number;
  label: string;
}

export interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

export interface RunSnapshot {
  score: number;
  bestScore: number;
  level: number;
  coins: number;
  totalCoins: number;
  distance: number;
  isNewBest: boolean;
  causeLabel: string;
}

export interface HudState {
  phase: GamePhase;
  score: number;
  bestScore: number;
  level: number;
  paceMultiplier: number;
  coins: number;
  totalCoins: number;
  hasShield: boolean;
  doubleScoreActive: boolean;
  doubleCoinsActive: boolean;
  isNight: boolean;
  muted: boolean;
  selectedCharacterId: string;
  ownedCharacterIds: string[];
  ownedSkinsByChar: Record<string, string[]>;
  selectedSkinByChar: Record<string, string>;
  snapshot: RunSnapshot | null;
}

export interface SkyPalette {
  name: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  sunColor: string;
  sunGlow: string;
  sunY: number;
  isNight: boolean;
  starStrength: number;
  cloudColor: string;
  cloudAlpha: number;
  mesaFar: string;
  mesaMid: string;
  groundTop: string;
  groundMid: string;
  groundBottom: string;
  trackLine: string;
  pebbleColor: string;
}

// Logical world constants
export const WORLD_HEIGHT = 420;
export const GROUND_Y = 342;
export const GRAVITY = 2150;
export const FAST_DROP_GRAVITY = 5400;
export const JUMP_VELOCITY = -790;
export const JUMP_CUT_MULTIPLIER = 0.45;
export const COYOTE_TIME = 0.1;
export const JUMP_BUFFER_TIME = 0.12;

export const INITIAL_SPEED = 325;
export const MAX_SPEED = 1040;

export const DINO_WIDTH = 52;
export const DINO_HEIGHT = 58;
export const DINO_DUCK_WIDTH = 66;
export const DINO_DUCK_HEIGHT = 35;

export const COIN_POINTS = 25;
export const CLOSE_CALL_POINTS = 30;
export const SHIELD_DURATION_SEC = 15;
export const DOUBLE_SCORE_DURATION_SEC = 15;
export const DOUBLE_COINS_DURATION_SEC = 15;
export const DISTANCE_SCORE_RATE = 0.035;

export const STORAGE_BEST_KEY = 'dino_run_best_score_v1';
export const STORAGE_COINS_KEY = 'dino_run_total_coins_v1';
export const STORAGE_MUTE_KEY = 'dino_run_muted_v1';
export const STORAGE_OWNED_CHARS_KEY = 'dino_run_owned_chars_v1';
export const STORAGE_SELECTED_CHAR_KEY = 'dino_run_selected_char_v1';
export const STORAGE_OWNED_SKINS_KEY = 'dino_run_owned_skins_v1';
export const STORAGE_SELECTED_SKINS_KEY = 'dino_run_selected_skins_v1';

// Calm, bright, low-clutter outdoor palettes so dark obstacles ALWAYS pop clearly!
export const SKY_PALETTES: SkyPalette[] = [
  // 0: Crisp Morning Sky (classic daylight readability)
  {
    name: 'Morning Plains',
    skyTop: '#8fc5e8',
    skyMid: '#c6e3f5',
    skyHorizon: '#f8f2e4',
    sunColor: '#fff6d1',
    sunGlow: 'rgba(255, 240, 179, 0.5)',
    sunY: 0.3,
    isNight: false,
    starStrength: 0,
    cloudColor: '#ffffff',
    cloudAlpha: 0.82,
    mesaFar: '#cbd9e3',
    mesaMid: '#d9d3c7',
    groundTop: '#efe2c6',
    groundMid: '#dfc99e',
    groundBottom: '#c9ad7a',
    trackLine: '#4a3d2d',
    pebbleColor: '#b59663',
  },
  // 1: Bright Clear Noon
  {
    name: 'Sunlit Noon',
    skyTop: '#6cb3e0',
    skyMid: '#b5dbf2',
    skyHorizon: '#f2f7fa',
    sunColor: '#fffbeb',
    sunGlow: 'rgba(255, 250, 220, 0.45)',
    sunY: 0.24,
    isNight: false,
    starStrength: 0,
    cloudColor: '#ffffff',
    cloudAlpha: 0.88,
    mesaFar: '#c2d4e0',
    mesaMid: '#d2cfc2',
    groundTop: '#f3e7ce',
    groundMid: '#e2cea5',
    groundBottom: '#ccb07d',
    trackLine: '#44382a',
    pebbleColor: '#b39562',
  },
  // 2: Soft Peach Sunset (warm golden dusk with clear bright horizon)
  {
    name: 'Golden Dusk',
    skyTop: '#60749c',
    skyMid: '#cfa08e',
    skyHorizon: '#fbe3c4',
    sunColor: '#ffe4a3',
    sunGlow: 'rgba(255, 200, 128, 0.48)',
    sunY: 0.58,
    isNight: false,
    starStrength: 0.25,
    cloudColor: '#fff1e0',
    cloudAlpha: 0.72,
    mesaFar: '#b59ea3',
    mesaMid: '#c4a695',
    groundTop: '#e8d2b2',
    groundMid: '#cfa982',
    groundBottom: '#b08660',
    trackLine: '#382a20',
    pebbleColor: '#99724e',
  },
  // 3: Calm Starlight Night (soft cool slate-blue, NOT pitch black — obstacles stay sharp!)
  {
    name: 'Starry Plains',
    skyTop: '#1c2b45',
    skyMid: '#2e476e',
    skyHorizon: '#597499',
    sunColor: '#f1f5f9',
    sunGlow: 'rgba(203, 213, 225, 0.3)',
    sunY: 0.26,
    isNight: true,
    starStrength: 0.9,
    cloudColor: '#8aa2bf',
    cloudAlpha: 0.28,
    mesaFar: '#395173',
    mesaMid: '#435870',
    groundTop: '#cbd5e1',
    groundMid: '#94a3b8',
    groundBottom: '#64748b',
    trackLine: '#1e293b',
    pebbleColor: '#475569',
  },
];
