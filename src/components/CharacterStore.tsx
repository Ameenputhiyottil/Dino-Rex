import { useEffect, useMemo, useState } from 'react';
import {
  CHARACTERS,
  TIER_LABELS,
  type CharacterSpec,
  type CharacterTier,
} from '../game/characters';
import { drawCharacterSprite } from '../game/drawCharacter';
import { createInitialDino } from '../game/physics';
import {
  applySkinToCharacter,
  DEFAULT_SKIN_ID,
  getOwnedSkinsForCharacter,
  getSkinForCharacter,
  getSkinsForCharacter,
  SKINS_PER_CHARACTER,
  type CharacterSkinSpec,
} from '../game/skins';
import {
  CharacterPedestalCanvas,
  isDarkSkinStage,
  TierCrest,
  type PedestalPose,
} from './CharacterPedestal';
import { CheckIcon, CloseIcon, CoinIcon } from './HudIcons';

type StoreFilter = 'all' | 'owned' | CharacterTier;
type AtelierMode = 'roster' | 'skins';

const FILTER_OPTIONS: { id: StoreFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'owned', label: 'Owned' },
  { id: 'classic', label: 'Classic' },
  { id: 'rare', label: 'Rare' },
  { id: 'epic', label: 'Epic' },
  { id: 'legendary', label: 'Legendary' },
];

const POSE_OPTIONS: { id: PedestalPose; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'run', label: 'Run' },
  { id: 'duck', label: 'Duck' },
];

const TIER_TEXT_TONES: Record<CharacterTier, string> = {
  starter: 'text-[#0f766e]',
  classic: 'text-[#475569]',
  rare: 'text-[#0369a1]',
  epic: 'text-[#6d28d9]',
  legendary: 'text-[#b45309]',
};

const TIER_ARCH_BG: Record<CharacterTier, string> = {
  starter: 'from-[#d7eef6] via-[#eff7fa] to-[#efe5d3]',
  classic: 'from-[#dde8ef] via-[#f2f5f7] to-[#ece1cd]',
  rare: 'from-[#d4e8fb] via-[#eef6fe] to-[#e9e0d0]',
  epic: 'from-[#e6ddfa] via-[#f4f0ff] to-[#ebe0d2]',
  legendary: 'from-[#fae7bc] via-[#fff7e0] to-[#e8dac0]',
};

const previewCache = new Map<string, string>();

function getStyledPreviewUrl(
  baseChar: CharacterSpec,
  skinId: string,
  width = 128,
  height = 98
): string {
  const key = `${baseChar.id}:${skinId}:${width}x${height}`;
  const cached = previewCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';

  const styled = applySkinToCharacter(baseChar, skinId);
  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.save();
  ctx.scale(dpr, dpr);

  const scale = width / 132;
  ctx.save();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = isDarkSkinStage(skinId) ? '#020617' : '#334155';
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height - 9 * scale, 24 * scale, 3.8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const dino = createInitialDino(0);
  dino.runDistance = 18;
  dino.isBlinking = false;

  ctx.translate(width * 0.5 - 2 * scale, height - 11 * scale);
  ctx.scale(0.95 * scale, 0.95 * scale);
  drawCharacterSprite(ctx, dino, 0.35, styled, {
    showAuras: false,
    localOrigin: true,
  });
  ctx.restore();

  const url = canvas.toDataURL('image/png');
  previewCache.set(key, url);
  return url;
}

function CharacterPreviewImage({
  character,
  skinId,
  width = 120,
  height = 90,
  className = '',
}: {
  character: CharacterSpec;
  skinId: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const key = `${character.id}:${skinId}:${width}x${height}`;
  const [src, setSrc] = useState<string>(() => previewCache.get(key) ?? '');

  useEffect(() => {
    setSrc(getStyledPreviewUrl(character, skinId, width, height));
  }, [character, skinId, width, height]);

  if (!src) {
    return (
      <div
        aria-hidden="true"
        style={{ width, height }}
        className="mx-auto flex items-center justify-center"
      >
        <div
          className="w-10 h-10 rounded-xl border-2"
          style={{ backgroundColor: character.body, borderColor: character.outline }}
        />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={character.name}
      width={width}
      height={height}
      draggable={false}
      style={{ width, height }}
      className={`block mx-auto pointer-events-none transition-transform duration-200 ${className}`}
    />
  );
}

function LockIcon({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4.5" y="9" width="11" height="8" rx="2" fill="currentColor" fillOpacity="0.16" />
      <path d="M7 9V6.8a3 3 0 0 1 6 0V9" />
    </svg>
  );
}

function PaletteIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 2.5a7.5 7.5 0 1 0 0 15c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.3-.3-.4-.4-.8-.1-1.3.3-.5.9-.7 1.5-.7H14a3.5 3.5 0 0 0 3.5-3.5c0-3.6-3.4-6.5-7.5-6.5z" />
      <circle cx="6.5" cy="9.5" r="0.9" fill="currentColor" />
      <circle cx="9.2" cy="6.5" r="0.9" fill="currentColor" />
      <circle cx="13" cy="7.5" r="0.9" fill="currentColor" />
    </svg>
  );
}

function GridIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="6" height="6" rx="1.2" />
      <rect x="11" y="3" width="6" height="6" rx="1.2" />
      <rect x="3" y="11" width="6" height="6" rx="1.2" />
      <rect x="11" y="11" width="6" height="6" rx="1.2" />
    </svg>
  );
}

export interface CharacterStoreProps {
  totalCoins: number;
  ownedIds: string[];
  selectedId: string;
  ownedSkinsByChar: Record<string, string[]>;
  selectedSkinByChar: Record<string, string>;
  onBuy: (characterId: string) => void;
  onSelect: (characterId: string) => void;
  onBuySkin: (characterId: string, skinId: string) => void;
  onSelectSkin: (characterId: string, skinId: string) => void;
  onClose: () => void;
}

export function CharacterStore({
  totalCoins,
  ownedIds,
  selectedId,
  ownedSkinsByChar,
  selectedSkinByChar,
  onBuy,
  onSelect,
  onBuySkin,
  onSelectSkin,
  onClose,
}: CharacterStoreProps) {
  const [filter, setFilter] = useState<StoreFilter>('all');
  const [mode, setMode] = useState<AtelierMode>('roster');
  const [spotlightId, setSpotlightId] = useState<string>(selectedId);
  const [previewSkinId, setPreviewSkinId] = useState<string>(
    selectedSkinByChar[selectedId] ?? DEFAULT_SKIN_ID
  );
  const [pose, setPose] = useState<PedestalPose>('idle');
  const [celebrateKey, setCelebrateKey] = useState(0);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds]);

  const spotlightChar = useMemo(
    () => CHARACTERS.find((c) => c.id === spotlightId) ?? CHARACTERS[0],
    [spotlightId]
  );

  const spotlightSkins = useMemo(
    () => getSkinsForCharacter(spotlightChar),
    [spotlightChar]
  );

  const activeSkin: CharacterSkinSpec = useMemo(
    () => getSkinForCharacter(spotlightChar, previewSkinId),
    [spotlightChar, previewSkinId]
  );

  const styledSpotlightChar = useMemo(
    () => applySkinToCharacter(spotlightChar, activeSkin.id),
    [spotlightChar, activeSkin.id]
  );

  const spotlightOwned = ownedSet.has(spotlightChar.id);
  const spotlightEquipped = selectedId === spotlightChar.id;
  const spotlightOwnedSkins = getOwnedSkinsForCharacter(ownedSkinsByChar, spotlightChar.id);
  const spotlightEquippedSkinId = selectedSkinByChar[spotlightChar.id] ?? DEFAULT_SKIN_ID;

  const isActiveSkinOwned = spotlightOwned && spotlightOwnedSkins.includes(activeSkin.id);
  const isActiveSkinEquipped =
    spotlightEquipped && spotlightEquippedSkinId === activeSkin.id;

  const collectionPct = Math.round((ownedIds.length / CHARACTERS.length) * 100);

  const handleSpotlightCharacter = (charId: string) => {
    setSpotlightId(charId);
    const isCharOwned = ownedSet.has(charId);
    setPreviewSkinId(
      isCharOwned ? selectedSkinByChar[charId] ?? DEFAULT_SKIN_ID : DEFAULT_SKIN_ID
    );
  };

  const handleBuyCharacter = (charId: string) => {
    onBuy(charId);
    setCelebrateKey((k) => k + 1);
  };

  const handleSelectCharacter = (charId: string) => {
    onSelect(charId);
    setCelebrateKey((k) => k + 1);
  };

  const handleBuySkin = (charId: string, skinId: string) => {
    onBuySkin(charId, skinId);
    setPreviewSkinId(skinId);
    setCelebrateKey((k) => k + 1);
  };

  const handleSelectSkin = (charId: string, skinId: string) => {
    if (selectedId !== charId) {
      onSelect(charId);
    }
    onSelectSkin(charId, skinId);
    setPreviewSkinId(skinId);
    setCelebrateKey((k) => k + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (mode === 'skins') {
          setMode('roster');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, mode]);

  const visibleCharacters = useMemo(() => {
    return CHARACTERS.filter((c) => {
      if (filter === 'all') return true;
      if (filter === 'owned') return ownedSet.has(c.id);
      return c.tier === filter;
    });
  }, [filter, ownedSet]);

  const stageIsDark = isDarkSkinStage(activeSkin.id);

  // Unified primary CTA for the spotlight pedestal
  const renderPedestalAction = () => {
    if (!spotlightOwned) {
      const canAfford = totalCoins >= spotlightChar.cost;
      const missing = Math.max(0, spotlightChar.cost - totalCoins);
      if (canAfford) {
        return (
          <button
            type="button"
            onClick={() => handleBuyCharacter(spotlightChar.id)}
            data-testid="pedestal-action-btn"
            className="cursor-pointer w-full py-2.5 px-4 rounded-xl bg-gradient-to-b from-[#137a71] to-[#0d5c55] hover:from-[#168c82] hover:to-[#0f6b63] active:scale-[0.985] text-[#fefce8] font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-[0_3px_0_#042f2e,0_8px_18px_rgba(15,118,110,0.22)] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d97706]"
          >
            <span>Unlock Character</span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <CoinIcon className="w-4 h-4 shrink-0" />
            <span className="font-score tabular-nums">{spotlightChar.cost.toLocaleString()}</span>
          </button>
        );
      }
      return (
        <button
          type="button"
          disabled
          data-testid="pedestal-action-btn"
          className="w-full py-2.5 px-4 rounded-xl bg-[#efe9dc] text-[#7c6f5b] border border-[#d9ceba] font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-not-allowed"
        >
          <LockIcon className="w-3.5 h-3.5 opacity-80" />
          <span className="tabular-nums">Need {missing.toLocaleString()} more coins</span>
        </button>
      );
    }

    if (!isActiveSkinOwned) {
      const canAfford = totalCoins >= activeSkin.cost;
      const missing = Math.max(0, activeSkin.cost - totalCoins);
      if (canAfford) {
        return (
          <button
            type="button"
            onClick={() => handleBuySkin(spotlightChar.id, activeSkin.id)}
            data-testid="pedestal-action-btn"
            className="cursor-pointer w-full py-2.5 px-4 rounded-xl bg-gradient-to-b from-[#b45309] to-[#92400e] hover:from-[#c25b0b] hover:to-[#9f4710] active:scale-[0.985] text-[#fffbeb] font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-[0_3px_0_#451a03,0_8px_18px_rgba(146,64,14,0.22)] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <span>Unlock {activeSkin.name}</span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <CoinIcon className="w-4 h-4 shrink-0" />
            <span className="font-score tabular-nums">{activeSkin.cost.toLocaleString()}</span>
          </button>
        );
      }
      return (
        <button
          type="button"
          disabled
          data-testid="pedestal-action-btn"
          className="w-full py-2.5 px-4 rounded-xl bg-[#efe9dc] text-[#7c6f5b] border border-[#d9ceba] font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-not-allowed"
        >
          <LockIcon className="w-3.5 h-3.5 opacity-80" />
          <span className="tabular-nums">Need {missing.toLocaleString()} more coins</span>
        </button>
      );
    }

    if (isActiveSkinEquipped) {
      return (
        <button
          type="button"
          disabled
          aria-pressed="true"
          data-testid="pedestal-action-btn"
          className="w-full py-2.5 px-4 rounded-xl bg-[#e6f5f2] text-[#0f766e] border border-[#96d5ca] font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <CheckIcon className="w-4 h-4" />
          <span>Equipped</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => handleSelectSkin(spotlightChar.id, activeSkin.id)}
        data-testid="pedestal-action-btn"
        className="cursor-pointer w-full py-2.5 px-4 rounded-xl bg-[#1e293b] hover:bg-[#0f172a] active:scale-[0.985] text-[#f8f5ee] font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-[0_3px_0_#020617] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d97706]"
      >
        <span>
          {spotlightEquipped ? `Wear ${activeSkin.name}` : `Equip ${spotlightChar.name}`}
        </span>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-auto flex items-center justify-center bg-[#0f172a]/60 p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Character Atelier"
      data-testid="character-store-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop-in relative w-full max-w-[1060px] max-h-[90vh] flex flex-col rounded-[22px] bg-[#faf6ee] border border-[#b8a584] shadow-[0_28px_72px_rgba(15,23,42,0.42),inset_0_1px_0_rgba(255,255,255,0.8)] overflow-hidden">
        {/* Top ornamental header with delicate collection progress hairline */}
        <header className="relative shrink-0 flex items-center justify-between gap-4 px-5 sm:px-7 py-3.5 sm:py-4 bg-gradient-to-b from-[#fdfaf3] to-[#f6efe2] border-b border-[#dfd4c0]">
          <div className="min-w-0 flex items-center gap-4">
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#8b7355] leading-none mb-1">
                Dino Atelier
              </p>
              <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#1e293b] leading-none tracking-[-0.01em]">
                Characters
              </h2>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-[#6b604e] tabular-nums pl-4 border-l border-[#d8ccb6] py-1">
              <span>
                <strong className="font-semibold text-[#1e293b]">{ownedIds.length}</strong> /{' '}
                {CHARACTERS.length} collected
              </span>
              <span aria-hidden="true" className="text-[#c0b095]">·</span>
              <span>{SKINS_PER_CHARACTER} skins each</span>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {/* Sculpted brass-rimmed coin balance */}
            <div
              data-testid="store-coin-balance"
              aria-label={`Coins balance ${totalCoins}`}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#fffaf0] border border-[#dfc999] shadow-[inset_0_1px_0_#ffffff] text-[#78350f] font-score text-sm sm:text-base font-bold tabular-nums"
            >
              <CoinIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              <span>{totalCoins.toLocaleString()}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close character store"
              data-testid="btn-close-store"
              className="cursor-pointer w-9 h-9 flex items-center justify-center rounded-full border border-[#d6c9b3] bg-[#faf6ee] text-[#574c3f] hover:text-[#0f172a] hover:border-[#a89577] hover:bg-[#efe7d8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Collection progress hairline */}
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#e6dccb]"
          >
            <div
              className="h-full bg-gradient-to-r from-[#0f766e] via-[#14b8a6] to-[#d97706] transition-all duration-500"
              style={{ width: `${Math.max(4, collectionPct)}%` }}
            />
          </div>
        </header>

        {/* Main Split-Stage Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* === LEFT: LIVE SPOTLIGHT PEDESTAL === */}
          <aside className="shrink-0 md:w-[316px] lg:w-[344px] flex flex-row md:flex-col items-center md:items-stretch gap-3.5 md:gap-3 px-4 py-3 md:px-5 md:py-4 bg-gradient-to-b from-[#f4ede0] to-[#ece2d0] border-b md:border-b-0 md:border-r border-[#dcd0ba]">
            {/* Arched live canvas showcase */}
            <div className="relative shrink-0 mx-auto w-[124px] md:w-[272px] flex flex-col items-center">
              <div
                className={`relative rounded-t-[999px] rounded-b-2xl overflow-hidden border-2 transition-colors duration-300 shadow-[0_10px_24px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.5)] ${
                  stageIsDark ? 'border-[#a58643]/80' : 'border-[#cbbba0]'
                }`}
              >
                <CharacterPedestalCanvas
                  character={styledSpotlightChar}
                  skin={activeSkin}
                  pose={pose}
                  celebrateKey={celebrateKey}
                  width={isDesktop ? 272 : 120}
                  height={isDesktop ? 226 : 112}
                />

                {/* Inner brass hairline arch ornament */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-[5px] rounded-t-[999px] rounded-b-xl border ${
                    stageIsDark ? 'border-[#fde68a]/25' : 'border-white/55'
                  }`}
                />
              </div>

              {/* Compact pose switcher tucked cleanly beneath the arch on desktop */}
              <div className="hidden md:inline-flex items-center gap-0.5 mt-2 p-0.5 rounded-lg bg-[#e4d9c4]/85 border border-[#d2c3a9]">
                {POSE_OPTIONS.map((opt) => {
                  const active = pose === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPose(opt.id)}
                      data-testid={`pose-btn-${opt.id}`}
                      aria-pressed={active}
                      className={`cursor-pointer px-3 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
                        active
                          ? 'bg-[#fffdf9] text-[#1e293b] shadow-sm'
                          : 'text-[#645744] hover:text-[#1e293b]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Spotlight metadata, interactive swatch selector, and primary CTA */}
            <div className="flex-1 min-w-0 flex flex-col justify-between md:justify-start gap-2.5 md:gap-3 md:mt-0.5">
              <div className="min-w-0 md:text-center">
                <div
                  className={`inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.16em] uppercase ${
                    TIER_TEXT_TONES[spotlightChar.tier]
                  }`}
                >
                  <TierCrest tier={spotlightChar.tier} className="w-3.5 h-3.5" />
                  <span>{TIER_LABELS[spotlightChar.tier]}</span>
                </div>

                <h3
                  className="font-display text-xl md:text-[26px] font-bold text-[#1e293b] leading-tight truncate mt-0.5"
                  data-testid="spotlight-name"
                >
                  {spotlightChar.name}
                </h3>

                <p className="text-[11px] md:text-xs font-medium text-[#645744] truncate mt-0.5">
                  <span className="font-semibold text-[#334155]">{activeSkin.name}</span>
                  <span aria-hidden="true" className="mx-1.5 text-[#a99b84]">·</span>
                  <span>{activeSkin.id === DEFAULT_SKIN_ID ? spotlightChar.tagline : activeSkin.tagline}</span>
                </p>
              </div>

              {/* Jewel-like interactive skin swatch strip */}
              <div className="flex flex-col md:items-center gap-1.5">
                <div
                  className="flex items-center md:justify-center gap-2"
                  role="group"
                  aria-label="Preview skins"
                >
                  {spotlightSkins.map((skin) => {
                    const isPreviewed = activeSkin.id === skin.id;
                    const isSkinOwned = spotlightOwned && spotlightOwnedSkins.includes(skin.id);
                    const isSkinWorn = spotlightEquipped && spotlightEquippedSkinId === skin.id;

                    return (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() => setPreviewSkinId(skin.id)}
                        title={`${skin.name}${
                          isSkinWorn
                            ? ' (Equipped)'
                            : isSkinOwned
                            ? ' (Owned)'
                            : skin.cost > 0
                            ? ` (${skin.cost.toLocaleString()} coins)`
                            : ''
                        }`}
                        aria-label={`Preview ${skin.name} skin`}
                        aria-pressed={isPreviewed}
                        data-testid={`pedestal-swatch-${skin.id}`}
                        className={`cursor-pointer relative w-7 h-7 md:w-8 md:h-8 rounded-full p-[2px] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
                          isPreviewed
                            ? 'scale-110 ring-2 ring-[#b45309] ring-offset-2 ring-offset-[#efe6d6]'
                            : 'hover:scale-105 opacity-90 hover:opacity-100'
                        }`}
                      >
                        <span
                          className="block w-full h-full rounded-full border border-[#0f172a]/25 overflow-hidden"
                          style={{
                            background: `linear-gradient(135deg, ${skin.body} 0%, ${skin.body} 56%, ${skin.accent} 57%, ${skin.belly} 100%)`,
                          }}
                        />
                        {isSkinWorn ? (
                          <span
                            aria-hidden="true"
                            className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#0f766e] border border-[#faf6ee] flex items-center justify-center text-white"
                          >
                            <CheckIcon className="w-2 h-2" />
                          </span>
                        ) : !isSkinOwned && skin.cost > 0 ? (
                          <span
                            aria-hidden="true"
                            className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#faf6ee] border border-[#a89577]"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary CTA */}
              <div className="md:mt-auto">{renderPedestalAction()}</div>
            </div>
          </aside>

          {/* === RIGHT: CURATED ROSTER & SKINS WARDROBE === */}
          <section className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#faf6ee]">
            {/* Clean unified toolbar: Roster / Skins switch + minimal tier filters */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 pt-3.5 pb-2.5 border-b border-[#e5dbca]">
              <div
                className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-[#ede5d6] border border-[#ddd1bc]"
                role="tablist"
                aria-label="Store view"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'roster'}
                  onClick={() => setMode('roster')}
                  data-testid="atelier-mode-roster"
                  className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
                    mode === 'roster'
                      ? 'bg-[#fffdf9] text-[#1e293b] shadow-sm'
                      : 'text-[#645744] hover:text-[#1e293b]'
                  }`}
                >
                  <GridIcon className="w-3.5 h-3.5" />
                  <span>Roster</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'skins'}
                  onClick={() => setMode('skins')}
                  data-testid="atelier-mode-skins"
                  className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
                    mode === 'skins'
                      ? 'bg-[#fffdf9] text-[#1e293b] shadow-sm'
                      : 'text-[#645744] hover:text-[#1e293b]'
                  }`}
                >
                  <PaletteIcon className="w-3.5 h-3.5" />
                  <span className="tabular-nums">
                    Skins ({spotlightOwned ? `${spotlightOwnedSkins.length}/${SKINS_PER_CHARACTER}` : SKINS_PER_CHARACTER})
                  </span>
                </button>
              </div>

              {mode === 'roster' ? (
                <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                  {FILTER_OPTIONS.map((opt) => {
                    const active = filter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFilter(opt.id)}
                        data-testid={`store-filter-${opt.id}`}
                        aria-pressed={active}
                        className={`cursor-pointer relative px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] rounded-md ${
                          active
                            ? 'text-[#0f766e]'
                            : 'text-[#746753] hover:text-[#1e293b]'
                        }`}
                      >
                        {opt.label}
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute left-2.5 right-2.5 bottom-0.5 h-[2px] rounded-full bg-[#0f766e]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <span className="text-xs font-medium text-[#746753] truncate">
                  For <strong className="font-semibold text-[#1e293b]">{spotlightChar.name}</strong>
                </span>
              )}
            </div>

            {/* Scrollable Gallery Pane */}
            <div
              className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 touch-pan-y"
              style={{ touchAction: 'pan-y' }}
            >
              {mode === 'roster' ? (
                visibleCharacters.length === 0 ? (
                  <div className="py-16 text-center text-sm font-medium text-[#746753]">
                    No characters match this filter yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                    {visibleCharacters.map((char) => {
                      const isOwned = ownedSet.has(char.id);
                      const isEquipped = selectedId === char.id;
                      const isSpotlighted = spotlightChar.id === char.id;
                      const canAfford = totalCoins >= char.cost;
                      const equippedSkinId = isOwned
                        ? selectedSkinByChar[char.id] ?? DEFAULT_SKIN_ID
                        : DEFAULT_SKIN_ID;
                      const ownedSkinCount = isOwned
                        ? getOwnedSkinsForCharacter(ownedSkinsByChar, char.id).length
                        : 0;
                      const skinObj = getSkinForCharacter(char, equippedSkinId);
                      const darkStage = isDarkSkinStage(equippedSkinId);

                      return (
                        <div
                          key={char.id}
                          data-testid={`char-card-${char.id}`}
                          className={`group relative flex flex-col rounded-2xl overflow-hidden bg-[#fffdf9] border transition-all duration-150 ${
                            isSpotlighted
                              ? 'border-[#b45309] ring-2 ring-[#d97706]/28 shadow-[0_8px_22px_rgba(120,53,15,0.12)]'
                              : isEquipped
                              ? 'border-[#0f766e]/75 shadow-sm'
                              : 'border-[#e0d5c3] hover:border-[#bba98c] hover:shadow-[0_6px_16px_rgba(15,23,42,0.06)]'
                          }`}
                        >
                          {/* Clickable Portrait Recess */}
                          <button
                            type="button"
                            onClick={() => handleSpotlightCharacter(char.id)}
                            onDoubleClick={() => {
                              if (isOwned && !isEquipped) handleSelectCharacter(char.id);
                            }}
                            data-testid={`char-btn-${char.id}`}
                            aria-label={`Inspect ${char.name}`}
                            aria-pressed={isSpotlighted}
                            className="cursor-pointer w-full flex flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0f766e]"
                          >
                            <div
                              className={`relative pt-2.5 pb-1 px-2 border-b border-[#ece3d3] overflow-hidden ${
                                darkStage
                                  ? equippedSkinId === 'royal_aurora'
                                    ? 'bg-gradient-to-b from-[#23275a] via-[#313878] to-[#3f4b86]'
                                    : 'bg-gradient-to-b from-[#1d2432] via-[#2c3446] to-[#463f33]'
                                  : `bg-gradient-to-b ${TIER_ARCH_BG[char.tier]}`
                              }`}
                            >
                              {/* Subtle curved inner light arch */}
                              <div
                                aria-hidden="true"
                                className={`pointer-events-none mx-auto absolute inset-x-3 top-1.5 bottom-0 rounded-t-[999px] border-t border-x ${
                                  darkStage ? 'border-[#fde68a]/18' : 'border-white/55'
                                }`}
                              />

                              {/* Corner status mark */}
                              {isEquipped ? (
                                <span
                                  aria-label="Equipped"
                                  className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#0f766e] text-white flex items-center justify-center shadow-sm"
                                >
                                  <CheckIcon className="w-3 h-3" />
                                </span>
                              ) : isOwned ? (
                                <span
                                  aria-label="Owned"
                                  className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#14b8a6] ring-2 ring-[#fffdf9]/90"
                                />
                              ) : (
                                <span
                                  className={`absolute top-2 right-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-score font-bold tabular-nums border ${
                                    canAfford
                                      ? 'bg-[#fffaf0]/95 text-[#78350f] border-[#e2cb95]'
                                      : 'bg-[#f4efe5]/90 text-[#7c6f5b] border-[#d8cbb6]'
                                  }`}
                                >
                                  <CoinIcon className="w-2.5 h-2.5" />
                                  {char.cost.toLocaleString()}
                                </span>
                              )}

                              <CharacterPreviewImage
                                character={char}
                                skinId={equippedSkinId}
                                width={118}
                                height={88}
                                className="group-hover:-translate-y-1"
                              />
                            </div>

                            {/* Minimal editorial caption */}
                            <div className="px-3 pt-2.5 pb-1.5 flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="font-display text-[15px] font-bold text-[#1e293b] truncate leading-snug">
                                  {char.name}
                                </h3>
                                <p
                                  className={`mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.08em] uppercase ${
                                    TIER_TEXT_TONES[char.tier]
                                  }`}
                                >
                                  <TierCrest tier={char.tier} className="w-2.5 h-2.5" />
                                  <span>{TIER_LABELS[char.tier]}</span>
                                </p>
                              </div>
                            </div>
                          </button>

                          {/* Subtle footer bar: skin palette dots & quick wardrobe jump */}
                          <div className="px-3 pb-2.5 pt-0.5 flex items-center justify-between gap-2">
                            <span aria-hidden="true" className="inline-flex items-center gap-1">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-[#0f172a]/20"
                                style={{ backgroundColor: skinObj.body }}
                              />
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-[#0f172a]/20"
                                style={{ backgroundColor: skinObj.accent }}
                              />
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-[#0f172a]/20"
                                style={{ backgroundColor: skinObj.belly }}
                              />
                            </span>

                            <button
                              type="button"
                              onClick={() => {
                                handleSpotlightCharacter(char.id);
                                setMode('skins');
                              }}
                              data-testid={`char-skins-btn-${char.id}`}
                              className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-semibold text-[#645744] hover:text-[#0f766e] transition-colors whitespace-nowrap rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                            >
                              <PaletteIcon className="w-3 h-3" />
                              <span className="tabular-nums">
                                {isOwned ? `${ownedSkinCount}/${SKINS_PER_CHARACTER}` : SKINS_PER_CHARACTER}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                /* === SKINS WARDROBE (6 decorative skins fitting above the fold) === */
                <div className="space-y-3">
                  {!spotlightOwned && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#fff8e6] border border-[#ebd29a] text-xs text-[#78350f]">
                      <span>
                        Previewing skins for <strong>{spotlightChar.name}</strong>. Unlock this
                        character first to purchase and wear them.
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {spotlightSkins.map((skin) => {
                      const isPreviewed = activeSkin.id === skin.id;
                      const isSkinOwned =
                        spotlightOwned && spotlightOwnedSkins.includes(skin.id);
                      const isSkinEquipped =
                        spotlightEquipped && spotlightEquippedSkinId === skin.id;
                      const canAfford = totalCoins >= skin.cost;
                      const missing = Math.max(0, skin.cost - totalCoins);
                      const darkStage = isDarkSkinStage(skin.id);

                      return (
                        <div
                          key={skin.id}
                          data-testid={`skin-card-${skin.id}`}
                          className={`group flex flex-col rounded-2xl overflow-hidden bg-[#fffdf9] border transition-all duration-150 ${
                            isPreviewed
                              ? 'border-[#b45309] ring-2 ring-[#d97706]/28 shadow-[0_8px_22px_rgba(120,53,15,0.12)]'
                              : isSkinEquipped
                              ? 'border-[#0f766e]/75 shadow-sm'
                              : 'border-[#e0d5c3] hover:border-[#bba98c]'
                          }`}
                        >
                          {/* Clickable Skin Portrait */}
                          <button
                            type="button"
                            onClick={() => setPreviewSkinId(skin.id)}
                            aria-label={`Preview ${skin.name}`}
                            aria-pressed={isPreviewed}
                            className={`cursor-pointer relative pt-2.5 pb-1.5 px-2 border-b border-[#ece3d3] overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0f766e] ${
                              darkStage
                                ? skin.id === 'royal_aurora'
                                  ? 'bg-gradient-to-b from-[#23275a] via-[#313878] to-[#3f4b86]'
                                  : 'bg-gradient-to-b from-[#1d2432] via-[#2c3446] to-[#463f33]'
                                : `bg-gradient-to-b ${skin.stageBg}`
                            }`}
                          >
                            <div
                              aria-hidden="true"
                              className={`pointer-events-none mx-auto absolute inset-x-3 top-1.5 bottom-0 rounded-t-[999px] border-t border-x ${
                                darkStage ? 'border-[#fde68a]/20' : 'border-white/55'
                              }`}
                            />

                            <CharacterPreviewImage
                              character={spotlightChar}
                              skinId={skin.id}
                              width={122}
                              height={92}
                              className="group-hover:-translate-y-1"
                            />

                            <div
                              aria-hidden="true"
                              className="flex items-center justify-center gap-1.5 pt-0.5"
                            >
                              <span
                                className={`w-2.5 h-2.5 rounded-full border ${
                                  darkStage ? 'border-white/35' : 'border-[#0f172a]/20'
                                }`}
                                style={{ backgroundColor: skin.body }}
                              />
                              <span
                                className={`w-2.5 h-2.5 rounded-full border ${
                                  darkStage ? 'border-white/35' : 'border-[#0f172a]/20'
                                }`}
                                style={{ backgroundColor: skin.accent }}
                              />
                              <span
                                className={`w-2.5 h-2.5 rounded-full border ${
                                  darkStage ? 'border-white/35' : 'border-[#0f172a]/20'
                                }`}
                                style={{ backgroundColor: skin.belly }}
                              />
                            </div>
                          </button>

                          {/* Caption & Action */}
                          <div className="flex-1 flex flex-col justify-between p-3 gap-2">
                            <div className="min-w-0">
                              <h3 className="font-display text-[15px] font-bold text-[#1e293b] truncate leading-snug">
                                {skin.name}
                              </h3>
                              <p className="text-[11px] font-medium text-[#746753] truncate mt-0.5">
                                {skin.tagline}
                              </p>
                            </div>

                            {!spotlightOwned ? (
                              <button
                                type="button"
                                disabled
                                data-testid={`skin-btn-${skin.id}`}
                                className="w-full py-1.5 px-2.5 rounded-lg bg-[#f3ede2] text-[#7c6f5b] border border-[#e2d7c5] font-semibold text-xs inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-not-allowed"
                              >
                                {skin.cost === 0 ? (
                                  <span>Included</span>
                                ) : (
                                  <>
                                    <CoinIcon className="w-3.5 h-3.5 opacity-75" />
                                    <span className="font-score tabular-nums">
                                      {skin.cost.toLocaleString()}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>Locked</span>
                                  </>
                                )}
                              </button>
                            ) : isSkinEquipped ? (
                              <button
                                type="button"
                                disabled
                                aria-pressed="true"
                                data-testid={`skin-btn-${skin.id}`}
                                className="w-full py-1.5 px-2.5 rounded-lg bg-[#e6f5f2] text-[#0f766e] border border-[#96d5ca] font-semibold text-xs inline-flex items-center justify-center gap-1 whitespace-nowrap"
                              >
                                <CheckIcon className="w-3.5 h-3.5" />
                                <span>Equipped</span>
                              </button>
                            ) : isSkinOwned ? (
                              <button
                                type="button"
                                onClick={() => handleSelectSkin(spotlightChar.id, skin.id)}
                                data-testid={`skin-btn-${skin.id}`}
                                className="cursor-pointer w-full py-1.5 px-2.5 rounded-lg bg-[#efe9dc] hover:bg-[#e3dac7] text-[#1e293b] font-semibold text-xs transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                              >
                                Wear Skin
                              </button>
                            ) : canAfford ? (
                              <button
                                type="button"
                                onClick={() => handleBuySkin(spotlightChar.id, skin.id)}
                                data-testid={`skin-btn-${skin.id}`}
                                className="cursor-pointer w-full py-1.5 px-2.5 rounded-lg bg-[#0f766e] hover:bg-[#115e59] active:scale-[0.98] text-[#ffffff] font-semibold text-xs inline-flex items-center justify-center gap-1.5 shadow-[0_2px_0_#042f2e] transition-transform whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d97706]"
                              >
                                <span>Buy</span>
                                <CoinIcon className="w-3.5 h-3.5 shrink-0" />
                                <span className="font-score tabular-nums">
                                  {skin.cost.toLocaleString()}
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled
                                aria-disabled="true"
                                title={`Collect ${missing.toLocaleString()} more coins to unlock ${skin.name}`}
                                data-testid={`skin-btn-${skin.id}`}
                                className="w-full py-1.5 px-2.5 rounded-lg bg-[#f3ede2] text-[#7c6f5b] border border-[#e2d7c5] font-semibold text-xs inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-not-allowed"
                              >
                                <CoinIcon className="w-3 h-3 opacity-75" />
                                <span className="font-score tabular-nums">
                                  {skin.cost.toLocaleString()}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium">Need {missing.toLocaleString()}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
