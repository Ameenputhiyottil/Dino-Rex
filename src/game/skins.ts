import {
  CHARACTERS,
  type CharacterSpec,
  type CharacterTier,
  type SkinPattern,
} from './characters';

export const DEFAULT_SKIN_ID = 'default';

export interface SkinTemplate {
  id: string;
  name: string;
  tagline: string;
  body: string;
  bodyDark: string;
  belly: string;
  outline: string;
  accent: string;
  accentAlt: string;
  trim: string;
  pattern: SkinPattern;
  stageBg: string;
}

export interface CharacterSkinSpec {
  id: string;
  name: string;
  tagline: string;
  cost: number;
  body: string;
  bodyDark: string;
  belly: string;
  outline: string;
  accent: string;
  accentAlt?: string;
  trim: string;
  pattern: SkinPattern;
  stageBg: string;
}

const PREMIUM_SKIN_TEMPLATES: SkinTemplate[] = [
  {
    id: 'velvet_rose',
    name: 'Velvet Rose',
    tagline: 'Burgundy & champagne gold',
    body: '#9f1239',
    bodyDark: '#881337',
    belly: '#fef3c7',
    outline: '#3b0718',
    accent: '#fbbf24',
    accentAlt: '#fda4af',
    trim: '#f59e0b',
    pattern: 'spots',
    stageBg: 'from-[#ffe4e6] via-[#fff1f2] to-[#f2e2d2]',
  },
  {
    id: 'jade_porcelain',
    name: 'Jade Porcelain',
    tagline: 'Celadon jade & warm brass',
    body: '#0d9488',
    bodyDark: '#0f766e',
    belly: '#f8fafc',
    outline: '#042f2e',
    accent: '#d97706',
    accentAlt: '#99f6e4',
    trim: '#f59e0b',
    pattern: 'scales',
    stageBg: 'from-[#ccfbf1] via-[#f0fdfa] to-[#ece3d1]',
  },
  {
    id: 'royal_aurora',
    name: 'Royal Aurora',
    tagline: 'Deep indigo & northern shimmer',
    body: '#312e81',
    bodyDark: '#1e1b4b',
    belly: '#cffafe',
    outline: '#0f0e2a',
    accent: '#22d3ee',
    accentAlt: '#c084fc',
    trim: '#67e8f9',
    pattern: 'aurora',
    stageBg: 'from-[#e0e7ff] via-[#ecfeff] to-[#e9e0f5]',
  },
  {
    id: 'sunset_opal',
    name: 'Sunset Opal',
    tagline: 'Coral dusk & rose pearl',
    body: '#c2410c',
    bodyDark: '#9a3412',
    belly: '#fff7ed',
    outline: '#431407',
    accent: '#f472b6',
    accentAlt: '#fde047',
    trim: '#fb923c',
    pattern: 'stripes',
    stageBg: 'from-[#ffedd5] via-[#fce7f3] to-[#f3e4d0]',
  },
  {
    id: 'obsidian_gold',
    name: 'Obsidian Gold',
    tagline: 'Midnight lacquer & 24k trim',
    body: '#1e293b',
    bodyDark: '#0f172a',
    belly: '#fef08a',
    outline: '#020617',
    accent: '#f59e0b',
    accentAlt: '#fde68a',
    trim: '#fbbf24',
    pattern: 'gilded',
    stageBg: 'from-[#e2e8f0] via-[#fef9c3] to-[#e4dac5]',
  },
];

const TIER_SKIN_COSTS: Record<CharacterTier, number[]> = {
  starter: [60, 95, 135, 185, 250],
  classic: [85, 130, 185, 250, 330],
  rare: [140, 210, 295, 395, 510],
  epic: [220, 330, 460, 610, 780],
  legendary: [320, 480, 660, 860, 1100],
};

const TIER_DEFAULT_STAGE_BG: Record<CharacterTier, string> = {
  starter: 'from-[#e0f2fe] via-[#eef6f8] to-[#ede4d2]',
  classic: 'from-[#e6f0f5] via-[#f2f5f7] to-[#ebe2cf]',
  rare: 'from-[#dbeafe] via-[#eef6fc] to-[#e6dec9]',
  epic: 'from-[#ede9fe] via-[#f5f3ff] to-[#e8dfd1]',
  legendary: 'from-[#fef3c7] via-[#fffbeb] to-[#e8dcc2]',
};

const VALID_SKIN_IDS = new Set<string>([
  DEFAULT_SKIN_ID,
  ...PREMIUM_SKIN_TEMPLATES.map((t) => t.id),
]);

const VALID_CHARACTER_IDS = new Set<string>(CHARACTERS.map((c) => c.id));

export const SKINS_PER_CHARACTER = 1 + PREMIUM_SKIN_TEMPLATES.length;

export function getSkinsForCharacter(char: CharacterSpec): CharacterSkinSpec[] {
  const costs = TIER_SKIN_COSTS[char.tier];
  const baseSkin: CharacterSkinSpec = {
    id: DEFAULT_SKIN_ID,
    name: 'Original',
    tagline: 'Signature classic palette',
    cost: 0,
    body: char.body,
    bodyDark: char.bodyDark,
    belly: char.belly,
    outline: char.outline,
    accent: char.accent,
    accentAlt: char.accentAlt,
    trim: char.accent,
    pattern: 'none',
    stageBg: TIER_DEFAULT_STAGE_BG[char.tier],
  };

  const premium = PREMIUM_SKIN_TEMPLATES.map((tpl, idx) => ({
    id: tpl.id,
    name: tpl.name,
    tagline: tpl.tagline,
    cost: costs[idx] ?? 200,
    body: tpl.body,
    bodyDark: tpl.bodyDark,
    belly: tpl.belly,
    outline: tpl.outline,
    accent: tpl.accent,
    accentAlt: tpl.accentAlt,
    trim: tpl.trim,
    pattern: tpl.pattern,
    stageBg: tpl.stageBg,
  }));

  return [baseSkin, ...premium];
}

export function getSkinForCharacter(
  char: CharacterSpec,
  skinId: string | null | undefined
): CharacterSkinSpec {
  const skins = getSkinsForCharacter(char);
  if (!skinId) return skins[0];
  return skins.find((s) => s.id === skinId) ?? skins[0];
}

export function applySkinToCharacter(
  char: CharacterSpec,
  skinId: string | null | undefined
): CharacterSpec {
  const skin = getSkinForCharacter(char, skinId);
  if (skin.id === DEFAULT_SKIN_ID) {
    return { ...char, pattern: 'none' };
  }
  return {
    ...char,
    body: skin.body,
    bodyDark: skin.bodyDark,
    belly: skin.belly,
    outline: skin.outline,
    accent: skin.accent,
    accentAlt: skin.accentAlt,
    pattern: skin.pattern,
    trim: skin.trim,
  };
}

export function normalizeOwnedSkins(raw: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [charId, list] of Object.entries(raw as Record<string, unknown>)) {
      if (!VALID_CHARACTER_IDS.has(charId)) continue;
      const set = new Set<string>([DEFAULT_SKIN_ID]);
      if (Array.isArray(list)) {
        for (const item of list) {
          if (typeof item === 'string' && VALID_SKIN_IDS.has(item)) {
            set.add(item);
          }
        }
      }
      out[charId] = Array.from(set);
    }
  }
  return out;
}

export function normalizeSelectedSkins(
  raw: unknown,
  ownedSkins: Record<string, string[]>
): Record<string, string> {
  const out: Record<string, string> = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [charId, skinId] of Object.entries(raw as Record<string, unknown>)) {
      if (!VALID_CHARACTER_IDS.has(charId) || typeof skinId !== 'string') continue;
      if (skinId === DEFAULT_SKIN_ID || ownedSkins[charId]?.includes(skinId)) {
        out[charId] = skinId;
      }
    }
  }
  return out;
}

export function getOwnedSkinsForCharacter(
  ownedSkins: Record<string, string[]>,
  characterId: string
): string[] {
  const list = ownedSkins[characterId];
  if (!list || list.length === 0) return [DEFAULT_SKIN_ID];
  return list.includes(DEFAULT_SKIN_ID) ? list : [DEFAULT_SKIN_ID, ...list];
}

export interface SkinPurchaseResult {
  ok: boolean;
  reason?: 'not_found' | 'character_not_owned' | 'already_owned' | 'insufficient_coins';
  totalCoins: number;
  ownedSkins: Record<string, string[]>;
  selectedSkins: Record<string, string>;
}

export function purchaseCharacterSkin(
  state: {
    totalCoins: number;
    ownedCharacterIds: string[];
    ownedSkins: Record<string, string[]>;
    selectedSkins: Record<string, string>;
  },
  characterId: string,
  skinId: string
): SkinPurchaseResult {
  const char = CHARACTERS.find((c) => c.id === characterId);
  if (!char) {
    return {
      ok: false,
      reason: 'not_found',
      totalCoins: state.totalCoins,
      ownedSkins: state.ownedSkins,
      selectedSkins: state.selectedSkins,
    };
  }
  if (!state.ownedCharacterIds.includes(characterId)) {
    return {
      ok: false,
      reason: 'character_not_owned',
      totalCoins: state.totalCoins,
      ownedSkins: state.ownedSkins,
      selectedSkins: state.selectedSkins,
    };
  }
  const skin = getSkinsForCharacter(char).find((s) => s.id === skinId);
  if (!skin) {
    return {
      ok: false,
      reason: 'not_found',
      totalCoins: state.totalCoins,
      ownedSkins: state.ownedSkins,
      selectedSkins: state.selectedSkins,
    };
  }
  const currentOwned = getOwnedSkinsForCharacter(state.ownedSkins, characterId);
  if (currentOwned.includes(skinId)) {
    return {
      ok: false,
      reason: 'already_owned',
      totalCoins: state.totalCoins,
      ownedSkins: state.ownedSkins,
      selectedSkins: state.selectedSkins,
    };
  }
  if (state.totalCoins < skin.cost) {
    return {
      ok: false,
      reason: 'insufficient_coins',
      totalCoins: state.totalCoins,
      ownedSkins: state.ownedSkins,
      selectedSkins: state.selectedSkins,
    };
  }

  const nextOwnedSkins: Record<string, string[]> = {
    ...state.ownedSkins,
    [characterId]: [...currentOwned, skinId],
  };
  const nextSelectedSkins: Record<string, string> = {
    ...state.selectedSkins,
    [characterId]: skinId,
  };
  return {
    ok: true,
    totalCoins: state.totalCoins - skin.cost,
    ownedSkins: nextOwnedSkins,
    selectedSkins: nextSelectedSkins,
  };
}

export function selectCharacterSkin(
  ownedSkins: Record<string, string[]>,
  characterId: string,
  skinId: string
): string | null {
  if (!VALID_CHARACTER_IDS.has(characterId)) return null;
  if (!VALID_SKIN_IDS.has(skinId)) return null;
  if (skinId === DEFAULT_SKIN_ID) return DEFAULT_SKIN_ID;
  const list = getOwnedSkinsForCharacter(ownedSkins, characterId);
  return list.includes(skinId) ? skinId : null;
}
