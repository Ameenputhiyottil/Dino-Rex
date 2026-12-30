export type CharacterTier = 'starter' | 'classic' | 'rare' | 'epic' | 'legendary';

export type CharacterAccessory =
  | 'none'
  | 'leaf'
  | 'scarf'
  | 'cat_ears'
  | 'sunglasses'
  | 'bunny_ears'
  | 'cap'
  | 'spikes'
  | 'chef'
  | 'ninja'
  | 'crystal'
  | 'pirate'
  | 'viking'
  | 'visor'
  | 'antenna'
  | 'wizard'
  | 'flame'
  | 'jetpack'
  | 'wings_halo'
  | 'samurai'
  | 'astronaut'
  | 'tophat'
  | 'prism_crown'
  | 'royal_crown';

export type SkinPattern = 'none' | 'spots' | 'stripes' | 'scales' | 'gilded' | 'aurora';

export interface CharacterSpec {
  id: string;
  name: string;
  tier: CharacterTier;
  cost: number;
  tagline: string;
  body: string;
  bodyDark: string;
  belly: string;
  outline: string;
  accent: string;
  accentAlt?: string;
  accessory: CharacterAccessory;
  pattern?: SkinPattern;
  trim?: string;
}

export const DEFAULT_CHARACTER_ID = 'classic_rex';

export const CHARACTERS: CharacterSpec[] = [
  {
    id: 'classic_rex',
    name: 'Classic Rex',
    tier: 'starter',
    cost: 0,
    tagline: 'Original valley runner',
    body: '#0f766e',
    bodyDark: '#115e59',
    belly: '#ccfbf1',
    outline: '#042f2e',
    accent: '#2dd4bf',
    accessory: 'none',
  },
  {
    id: 'meadow_sprout',
    name: 'Meadow Sprout',
    tier: 'classic',
    cost: 60,
    tagline: 'Fresh leaf sprig',
    body: '#16a34a',
    bodyDark: '#15803d',
    belly: '#dcfce7',
    outline: '#052e16',
    accent: '#86efac',
    accentAlt: '#22c55e',
    accessory: 'leaf',
  },
  {
    id: 'amber_dash',
    name: 'Amber Dash',
    tier: 'classic',
    cost: 90,
    tagline: 'Flowing sprint scarf',
    body: '#ea580c',
    bodyDark: '#c2410c',
    belly: '#ffedd5',
    outline: '#431407',
    accent: '#dc2626',
    accentAlt: '#fef08a',
    accessory: 'scarf',
  },
  {
    id: 'berry_pop',
    name: 'Berry Pop',
    tier: 'classic',
    cost: 125,
    tagline: 'Perky cat ears',
    body: '#db2777',
    bodyDark: '#be185d',
    belly: '#fce7f3',
    outline: '#500724',
    accent: '#fbcfe8',
    accentAlt: '#f472b6',
    accessory: 'cat_ears',
  },
  {
    id: 'sunny_shades',
    name: 'Sunny Shades',
    tier: 'classic',
    cost: 165,
    tagline: 'Cool beach shades',
    body: '#eab308',
    bodyDark: '#ca8a04',
    belly: '#fef9c3',
    outline: '#422006',
    accent: '#0f172a',
    accentAlt: '#38bdf8',
    accessory: 'sunglasses',
  },
  {
    id: 'sky_hopper',
    name: 'Sky Hopper',
    tier: 'classic',
    cost: 210,
    tagline: 'Springy bunny ears',
    body: '#0284c7',
    bodyDark: '#0369a1',
    belly: '#e0f2fe',
    outline: '#082f49',
    accent: '#bae6fd',
    accentAlt: '#f9a8d4',
    accessory: 'bunny_ears',
  },
  {
    id: 'cobalt_cap',
    name: 'Cobalt Cap',
    tier: 'classic',
    cost: 260,
    tagline: 'Backwards runner cap',
    body: '#4f46e5',
    bodyDark: '#4338ca',
    belly: '#e0e7ff',
    outline: '#1e1b4b',
    accent: '#ef4444',
    accentAlt: '#ffffff',
    accessory: 'cap',
  },
  {
    id: 'coral_spike',
    name: 'Coral Spike',
    tier: 'rare',
    cost: 320,
    tagline: 'Ivory back spikes',
    body: '#e11d48',
    bodyDark: '#be123c',
    belly: '#ffe4e6',
    outline: '#4c0519',
    accent: '#fef3c7',
    accentAlt: '#fb7185',
    accessory: 'spikes',
  },
  {
    id: 'chef_crumb',
    name: 'Chef Crumb',
    tier: 'rare',
    cost: 390,
    tagline: 'Tall baker toque',
    body: '#b45309',
    bodyDark: '#92400e',
    belly: '#fef3c7',
    outline: '#451a03',
    accent: '#ffffff',
    accentAlt: '#ef4444',
    accessory: 'chef',
  },
  {
    id: 'shadow_ninja',
    name: 'Shadow Ninja',
    tier: 'rare',
    cost: 460,
    tagline: 'Crimson headband',
    body: '#334155',
    bodyDark: '#1e293b',
    belly: '#cbd5e1',
    outline: '#020617',
    accent: '#ef4444',
    accentAlt: '#fca5a5',
    accessory: 'ninja',
  },
  {
    id: 'frost_byte',
    name: 'Frost Byte',
    tier: 'rare',
    cost: 540,
    tagline: 'Glacier crystal crest',
    body: '#06b6d4',
    bodyDark: '#0891b2',
    belly: '#cffafe',
    outline: '#083344',
    accent: '#e0f2fe',
    accentAlt: '#67e8f9',
    accessory: 'crystal',
  },
  {
    id: 'captain_rex',
    name: 'Captain Rex',
    tier: 'rare',
    cost: 620,
    tagline: 'Bandana & eyepatch',
    body: '#475569',
    bodyDark: '#334155',
    belly: '#e2e8f0',
    outline: '#0f172a',
    accent: '#b91c1c',
    accentAlt: '#fbbf24',
    accessory: 'pirate',
  },
  {
    id: 'moss_viking',
    name: 'Moss Viking',
    tier: 'rare',
    cost: 700,
    tagline: 'Horned iron helm',
    body: '#3f6212',
    bodyDark: '#365314',
    belly: '#ecfccb',
    outline: '#1a2e05',
    accent: '#94a3b8',
    accentAlt: '#fef3c7',
    accessory: 'viking',
  },
  {
    id: 'pixel_bot',
    name: 'Chrome Bot',
    tier: 'epic',
    cost: 800,
    tagline: 'Neon visor droid',
    body: '#94a3b8',
    bodyDark: '#64748b',
    belly: '#f1f5f9',
    outline: '#0f172a',
    accent: '#22d3ee',
    accentAlt: '#0e7490',
    accessory: 'visor',
  },
  {
    id: 'volt_spark',
    name: 'Volt Spark',
    tier: 'epic',
    cost: 920,
    tagline: 'Twin spark antennae',
    body: '#2563eb',
    bodyDark: '#1d4ed8',
    belly: '#dbeafe',
    outline: '#172554',
    accent: '#fde047',
    accentAlt: '#facc15',
    accessory: 'antenna',
  },
  {
    id: 'mystic_mage',
    name: 'Mystic Mage',
    tier: 'epic',
    cost: 1050,
    tagline: 'Starry wizard hat',
    body: '#7c3aed',
    bodyDark: '#6d28d9',
    belly: '#ede9fe',
    outline: '#2e1065',
    accent: '#fbbf24',
    accentAlt: '#4c1d95',
    accessory: 'wizard',
  },
  {
    id: 'blaze_fang',
    name: 'Blaze Fang',
    tier: 'epic',
    cost: 1180,
    tagline: 'Blazing flame crest',
    body: '#991b1b',
    bodyDark: '#7f1d1d',
    belly: '#fed7aa',
    outline: '#450a0a',
    accent: '#f97316',
    accentAlt: '#fef08a',
    accessory: 'flame',
  },
  {
    id: 'jet_turbo',
    name: 'Jet Turbo',
    tier: 'epic',
    cost: 1310,
    tagline: 'Rocket booster pack',
    body: '#dc2626',
    bodyDark: '#b91c1c',
    belly: '#f1f5f9',
    outline: '#450a0a',
    accent: '#cbd5e1',
    accentAlt: '#fb923c',
    accessory: 'jetpack',
  },
  {
    id: 'angel_wing',
    name: 'Seraph Rex',
    tier: 'epic',
    cost: 1450,
    tagline: 'Wings & golden halo',
    body: '#f8fafc',
    bodyDark: '#e2e8f0',
    belly: '#ffffff',
    outline: '#334155',
    accent: '#fbbf24',
    accentAlt: '#fde68a',
    accessory: 'wings_halo',
  },
  {
    id: 'crimson_shogun',
    name: 'Crimson Shogun',
    tier: 'legendary',
    cost: 1650,
    tagline: 'Crescent kabuto helm',
    body: '#b91c1c',
    bodyDark: '#991b1b',
    belly: '#fef3c7',
    outline: '#2a0808',
    accent: '#fbbf24',
    accentAlt: '#1e293b',
    accessory: 'samurai',
  },
  {
    id: 'astro_rex',
    name: 'Astro Rex',
    tier: 'legendary',
    cost: 1900,
    tagline: 'Domed space helmet',
    body: '#f1f5f9',
    bodyDark: '#cbd5e1',
    belly: '#fb923c',
    outline: '#1e293b',
    accent: '#38bdf8',
    accentAlt: '#f97316',
    accessory: 'astronaut',
  },
  {
    id: 'gentleman_rex',
    name: 'Gentleman T.',
    tier: 'legendary',
    cost: 2150,
    tagline: 'Silk top hat',
    body: '#065f46',
    bodyDark: '#064e3b',
    belly: '#fef3c7',
    outline: '#022c22',
    accent: '#111827',
    accentAlt: '#d97706',
    accessory: 'tophat',
  },
  {
    id: 'prism_crystal',
    name: 'Prism Nova',
    tier: 'legendary',
    cost: 2450,
    tagline: 'Floating prism crown',
    body: '#9333ea',
    bodyDark: '#7e22ce',
    belly: '#cffafe',
    outline: '#2e1065',
    accent: '#22d3ee',
    accentAlt: '#f472b6',
    accessory: 'prism_crown',
  },
  {
    id: 'golden_monarch',
    name: 'Golden Monarch',
    tier: 'legendary',
    cost: 2800,
    tagline: 'Royal jeweled crown',
    body: '#f59e0b',
    bodyDark: '#d97706',
    belly: '#fef9c3',
    outline: '#78350f',
    accent: '#fde047',
    accentAlt: '#e11d48',
    accessory: 'royal_crown',
  },
];

const CHARACTER_MAP = new Map<string, CharacterSpec>(CHARACTERS.map((c) => [c.id, c]));

export const TIER_LABELS: Record<CharacterTier, string> = {
  starter: 'Starter',
  classic: 'Classic',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

export function getCharacterById(id: string | null | undefined): CharacterSpec {
  if (!id) return CHARACTERS[0];
  return CHARACTER_MAP.get(id) ?? CHARACTERS[0];
}

export function normalizeOwnedCharacters(ids: unknown): string[] {
  const result = new Set<string>([DEFAULT_CHARACTER_ID]);
  if (Array.isArray(ids)) {
    for (const raw of ids) {
      if (typeof raw === 'string' && CHARACTER_MAP.has(raw)) {
        result.add(raw);
      }
    }
  }
  return Array.from(result);
}

export interface PurchaseResult {
  ok: boolean;
  reason?: 'not_found' | 'already_owned' | 'insufficient_coins';
  totalCoins: number;
  ownedIds: string[];
  selectedId: string;
}

export function purchaseCharacter(
  state: { totalCoins: number; ownedIds: string[]; selectedId: string },
  characterId: string
): PurchaseResult {
  const normalizedOwned = normalizeOwnedCharacters(state.ownedIds);
  const spec = CHARACTER_MAP.get(characterId);
  if (!spec) {
    return {
      ok: false,
      reason: 'not_found',
      totalCoins: state.totalCoins,
      ownedIds: normalizedOwned,
      selectedId: state.selectedId,
    };
  }
  if (normalizedOwned.includes(spec.id)) {
    return {
      ok: false,
      reason: 'already_owned',
      totalCoins: state.totalCoins,
      ownedIds: normalizedOwned,
      selectedId: state.selectedId,
    };
  }
  if (state.totalCoins < spec.cost) {
    return {
      ok: false,
      reason: 'insufficient_coins',
      totalCoins: state.totalCoins,
      ownedIds: normalizedOwned,
      selectedId: state.selectedId,
    };
  }
  return {
    ok: true,
    totalCoins: state.totalCoins - spec.cost,
    ownedIds: [...normalizedOwned, spec.id],
    selectedId: spec.id,
  };
}

export function equipCharacter(ownedIds: string[], characterId: string): string | null {
  const normalized = normalizeOwnedCharacters(ownedIds);
  if (!normalized.includes(characterId)) return null;
  return characterId;
}
