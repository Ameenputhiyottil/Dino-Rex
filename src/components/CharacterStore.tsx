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
  getSkinsForCharacter,
  SKINS_PER_CHARACTER,
  type CharacterSkinSpec,
} from '../game/skins';
import { CheckIcon, CloseIcon, CoinIcon } from './HudIcons';

type StoreFilter = 'all' | 'owned' | 'locked' | CharacterTier;

const FILTER_OPTIONS: { id: StoreFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'owned', label: 'Owned' },
  { id: 'classic', label: 'Classic' },
  { id: 'rare', label: 'Rare' },
  { id: 'epic', label: 'Epic' },
  { id: 'legendary', label: 'Legendary' },
];

const TIER_TEXT_TONES: Record<CharacterTier, string> = {
  starter: 'text-[#0f766e]',
  classic: 'text-[#475569]',
  rare: 'text-[#0369a1]',
  epic: 'text-[#6d28d9]',
  legendary: 'text-[#b45309]',
};

const TIER_STAGE_BG: Record<CharacterTier, string> = {
  starter: 'from-[#e0f2fe] via-[#eef6f8] to-[#ede4d2]',
  classic: 'from-[#e6f0f5] via-[#f2f5f7] to-[#ebe2cf]',
  rare: 'from-[#dbeafe] via-[#eef6fc] to-[#e6dec9]',
  epic: 'from-[#ede9fe] via-[#f5f3ff] to-[#e8dfd1]',
  legendary: 'from-[#fef3c7] via-[#fffbeb] to-[#e8dcc2]',
};

const previewCache = new Map<string, string>();

function getStyledPreviewUrl(
  baseChar: CharacterSpec,
  skinId: string,
  width = 132,
  height = 104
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
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height - 10 * scale, 24 * scale, 4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const dino = createInitialDino(0);
  dino.runDistance = 18;
  dino.isBlinking = false;

  ctx.translate(width * 0.5 - 2 * scale, height - 12 * scale);
  ctx.scale(0.96 * scale, 0.96 * scale);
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
  width = 132,
  height = 104,
}: {
  character: CharacterSpec;
  skinId: string;
  width?: number;
  height?: number;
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
          className="w-12 h-12 rounded-xl border-2"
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
      className="block mx-auto pointer-events-none transition-transform duration-150 group-hover:-translate-y-1"
    />
  );
}

function BackArrowIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 18l-6-6 6-6" />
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
  const [skinsCharId, setSkinsCharId] = useState<string | null>(null);
  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds]);

  const activeSkinsChar = useMemo(
    () => (skinsCharId ? CHARACTERS.find((c) => c.id === skinsCharId) ?? null : null),
    [skinsCharId]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (skinsCharId) {
          setSkinsCharId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, skinsCharId]);

  const visibleCharacters = useMemo(() => {
    return CHARACTERS.filter((c) => {
      if (filter === 'all') return true;
      if (filter === 'owned') return ownedSet.has(c.id);
      if (filter === 'locked') return !ownedSet.has(c.id);
      return c.tier === filter;
    });
  }, [filter, ownedSet]);

  const skinsForActiveChar: CharacterSkinSpec[] = useMemo(
    () => (activeSkinsChar ? getSkinsForCharacter(activeSkinsChar) : []),
    [activeSkinsChar]
  );

  const activeCharOwned = activeSkinsChar ? ownedSet.has(activeSkinsChar.id) : false;
  const activeCharOwnedSkins = activeSkinsChar
    ? getOwnedSkinsForCharacter(ownedSkinsByChar, activeSkinsChar.id)
    : [DEFAULT_SKIN_ID];
  const activeCharSelectedSkin = activeSkinsChar
    ? selectedSkinByChar[activeSkinsChar.id] ?? DEFAULT_SKIN_ID
    : DEFAULT_SKIN_ID;

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-auto flex items-center justify-center bg-[#0f172a]/55 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={activeSkinsChar ? `${activeSkinsChar.name} skins` : 'Character store'}
      data-testid="character-store-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop-in w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl bg-[#f8f5ee] border-2 border-[#3b2f22]/85 shadow-[0_24px_60px_rgba(15,23,42,0.38)] overflow-hidden">
        {/* Header */}
        <div
          className={`shrink-0 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 border-b border-[#d9cfbd] ${
            activeSkinsChar ? 'pt-3.5 pb-3' : 'pt-5 pb-4'
          }`}
        >
          <div className="min-w-0">
            {activeSkinsChar ? (
              <>
                <button
                  type="button"
                  onClick={() => setSkinsCharId(null)}
                  data-testid="btn-back-characters"
                  className="cursor-pointer inline-flex items-center gap-1 text-xs font-semibold text-[#0f766e] hover:text-[#115e59] mb-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] rounded"
                >
                  <BackArrowIcon className="w-3.5 h-3.5" />
                  <span>All Characters</span>
                </button>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1e293b] leading-tight">
                  {activeSkinsChar.name} Skins
                </h2>
                <p className="text-xs sm:text-sm font-medium text-[#64748b] mt-0.5 tabular-nums">
                  <span className={`font-semibold ${TIER_TEXT_TONES[activeSkinsChar.tier]}`}>
                    {TIER_LABELS[activeSkinsChar.tier]}
                  </span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>
                    {activeCharOwnedSkins.length} of {SKINS_PER_CHARACTER} unlocked
                  </span>
                  {!activeCharOwned && (
                    <>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="text-[#b45309] font-semibold">
                        Unlock character to buy skins
                      </span>
                    </>
                  )}
                </p>
              </>
            ) : (
              <>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1e293b] leading-tight">
                  Characters
                </h2>
                <p className="text-xs sm:text-sm font-medium text-[#64748b] mt-0.5 tabular-nums">
                  {ownedIds.length} of {CHARACTERS.length} unlocked
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  Each runner has {SKINS_PER_CHARACTER} decorative skins
                </p>
              </>
            )}
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div
              className="flex items-center gap-1.5 text-[#78350f] font-score text-lg sm:text-xl font-bold tabular-nums"
              data-testid="store-coin-balance"
              aria-label={`Coins balance ${totalCoins}`}
            >
              <CoinIcon className="w-5 h-5" />
              <span>{totalCoins.toLocaleString()}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close character store"
              data-testid="btn-close-store"
              className="cursor-pointer w-10 h-10 flex items-center justify-center rounded-xl text-[#475569] hover:text-[#0f172a] hover:bg-[#e8e0d0] transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#f59e0b]"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* === CHARACTER SKINS SUB-VIEW === */}
        {activeSkinsChar ? (
          <div
            className="flex-1 overflow-y-auto px-5 sm:px-6 py-3 touch-pan-y"
            style={{ touchAction: 'pan-y' }}
          >
            {!activeCharOwned && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#fffbeb] border border-[#f5d08a]">
                <div className="text-xs sm:text-sm font-medium text-[#78350f]">
                  Previewing decorative skins for{' '}
                  <strong className="font-bold">{activeSkinsChar.name}</strong>. Unlock this
                  character first to purchase and wear its skins.
                </div>
                {totalCoins >= activeSkinsChar.cost ? (
                  <button
                    type="button"
                    onClick={() => onBuy(activeSkinsChar.id)}
                    data-testid="skins-unlock-char-btn"
                    className="cursor-pointer px-4 py-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-[#ffffff] font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-[0_2px_0_#042f2e] whitespace-nowrap"
                  >
                    <span>Buy Character</span>
                    <CoinIcon className="w-4 h-4" />
                    <span className="font-score tabular-nums">
                      {activeSkinsChar.cost.toLocaleString()}
                    </span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-[#92400e] tabular-nums whitespace-nowrap">
                    Need {(activeSkinsChar.cost - totalCoins).toLocaleString()} more coins
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {skinsForActiveChar.map((skin) => {
                const isSkinOwned = activeCharOwned && activeCharOwnedSkins.includes(skin.id);
                const isSkinEquipped =
                  activeCharOwned && activeCharSelectedSkin === skin.id;
                const canAfford = totalCoins >= skin.cost;
                const missing = Math.max(0, skin.cost - totalCoins);

                return (
                  <div
                    key={skin.id}
                    data-testid={`skin-card-${skin.id}`}
                    className={`group flex flex-col rounded-xl overflow-hidden bg-[#ffffff] border transition-colors ${
                      isSkinEquipped
                        ? 'border-[#0f766e] ring-2 ring-[#0f766e]/25 shadow-sm'
                        : 'border-[#ddd3c2] hover:border-[#b7aa95]'
                    }`}
                  >
                    <div
                      className={`pt-2 pb-1.5 bg-gradient-to-b ${skin.stageBg} border-b border-[#ece4d5] relative`}
                    >
                      <CharacterPreviewImage
                        character={activeSkinsChar}
                        skinId={skin.id}
                        width={132}
                        height={94}
                      />
                      {/* Subtle 3-color palette swatch */}
                      <div
                        aria-hidden="true"
                        className="flex items-center justify-center gap-1.5 pt-0.5 pb-0.5"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-[#0f172a]/20"
                          style={{ backgroundColor: skin.body }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-[#0f172a]/20"
                          style={{ backgroundColor: skin.accent }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-[#0f172a]/20"
                          style={{ backgroundColor: skin.belly }}
                        />
                      </div>
                    </div>

                    <div className="flex-1 flex flex-col justify-between px-3 py-2.5 gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-[#1e293b] truncate leading-snug">
                          {skin.name}
                        </h3>
                        <p className="text-[11px] font-medium text-[#64748b] truncate mt-0.5">
                          {skin.tagline}
                        </p>
                      </div>

                      {!activeCharOwned ? (
                        <button
                          type="button"
                          disabled
                          data-testid={`skin-btn-${skin.id}`}
                          className="w-full py-2 px-3 rounded-lg bg-[#f1f5f9] text-[#64748b] border border-[#e2e8f0] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-not-allowed"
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
                              <span className="text-[11px]">Locked</span>
                            </>
                          )}
                        </button>
                      ) : isSkinEquipped ? (
                        <button
                          type="button"
                          disabled
                          aria-pressed="true"
                          data-testid={`skin-btn-${skin.id}`}
                          className="w-full py-2 px-3 rounded-lg bg-[#e6f6f4] text-[#0f766e] border border-[#99dcd4] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <CheckIcon className="w-4 h-4" />
                          <span>Equipped</span>
                        </button>
                      ) : isSkinOwned ? (
                        <button
                          type="button"
                          onClick={() => onSelectSkin(activeSkinsChar.id, skin.id)}
                          data-testid={`skin-btn-${skin.id}`}
                          className="cursor-pointer w-full py-2 px-3 rounded-lg bg-[#f1ede4] hover:bg-[#e4ddd0] text-[#1e293b] font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                        >
                          Equip Skin
                        </button>
                      ) : canAfford ? (
                        <button
                          type="button"
                          onClick={() => onBuySkin(activeSkinsChar.id, skin.id)}
                          data-testid={`skin-btn-${skin.id}`}
                          className="cursor-pointer w-full py-2 px-3 rounded-lg bg-[#0f766e] hover:bg-[#115e59] active:scale-[0.98] text-[#ffffff] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-[0_2px_0_#042f2e] transition-transform whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
                        >
                          <span>Buy</span>
                          <CoinIcon className="w-4 h-4 shrink-0" />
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
                          className="w-full py-2 px-3 rounded-lg bg-[#f1f5f9] text-[#64748b] border border-[#e2e8f0] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-not-allowed"
                        >
                          <CoinIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                          <span className="font-score tabular-nums">
                            {skin.cost.toLocaleString()}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[11px] font-medium">
                            Need {missing.toLocaleString()}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {/* Segmented filter tabs */}
            <div className="shrink-0 px-5 sm:px-6 py-3 border-b border-[#e7dfd0] overflow-x-auto">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#ebe4d6]">
                {FILTER_OPTIONS.map((opt) => {
                  const active = filter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFilter(opt.id)}
                      data-testid={`store-filter-${opt.id}`}
                      aria-pressed={active}
                      className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
                        active
                          ? 'bg-[#ffffff] text-[#0f172a] shadow-sm'
                          : 'text-[#574c3f] hover:text-[#0f172a]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Character Grid */}
            <div
              className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 touch-pan-y"
              style={{ touchAction: 'pan-y' }}
            >
              {visibleCharacters.length === 0 ? (
                <div className="py-16 text-center text-sm font-medium text-[#64748b]">
                  No characters match this filter yet.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                  {visibleCharacters.map((char) => {
                    const isOwned = ownedSet.has(char.id);
                    const isEquipped = selectedId === char.id;
                    const canAfford = totalCoins >= char.cost;
                    const missingCoins = Math.max(0, char.cost - totalCoins);
                    const equippedSkinId = isOwned
                      ? selectedSkinByChar[char.id] ?? DEFAULT_SKIN_ID
                      : DEFAULT_SKIN_ID;
                    const ownedSkinCount = isOwned
                      ? getOwnedSkinsForCharacter(ownedSkinsByChar, char.id).length
                      : 0;

                    return (
                      <div
                        key={char.id}
                        data-testid={`char-card-${char.id}`}
                        className={`group flex flex-col rounded-xl overflow-hidden bg-[#ffffff] border transition-colors ${
                          isEquipped
                            ? 'border-[#0f766e] ring-2 ring-[#0f766e]/25 shadow-sm'
                            : 'border-[#ddd3c2] hover:border-[#b7aa95]'
                        }`}
                      >
                        {/* Crisp 2x DPR Sprite Preview Stage (clickable to browse skins!) */}
                        <button
                          type="button"
                          onClick={() => setSkinsCharId(char.id)}
                          aria-label={`View skins for ${char.name}`}
                          className={`cursor-pointer pt-2 pb-1 bg-gradient-to-b ${TIER_STAGE_BG[char.tier]} border-b border-[#ece4d5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0f766e]`}
                        >
                          <CharacterPreviewImage character={char} skinId={equippedSkinId} />
                        </button>

                        {/* Text & Action */}
                        <div className="flex-1 flex flex-col justify-between p-3 gap-2">
                          <div className="min-w-0">
                            <h3 className="font-display text-base font-bold text-[#1e293b] truncate leading-snug">
                              {char.name}
                            </h3>
                            <p className="text-[11px] font-medium text-[#64748b] truncate mt-0.5">
                              <span className={`font-semibold ${TIER_TEXT_TONES[char.tier]}`}>
                                {TIER_LABELS[char.tier]}
                              </span>
                              <span aria-hidden="true" className="mx-1">·</span>
                              <span>{char.tagline}</span>
                            </p>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            {isEquipped ? (
                              <button
                                type="button"
                                disabled
                                aria-pressed="true"
                                data-testid={`char-btn-${char.id}`}
                                className="w-full py-2 px-3 rounded-lg bg-[#e6f6f4] text-[#0f766e] border border-[#99dcd4] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                              >
                                <CheckIcon className="w-4 h-4" />
                                <span>Equipped</span>
                              </button>
                            ) : isOwned ? (
                              <button
                                type="button"
                                onClick={() => onSelect(char.id)}
                                data-testid={`char-btn-${char.id}`}
                                className="cursor-pointer w-full py-2 px-3 rounded-lg bg-[#f1ede4] hover:bg-[#e4ddd0] text-[#1e293b] font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                              >
                                Equip
                              </button>
                            ) : canAfford ? (
                              <button
                                type="button"
                                onClick={() => onBuy(char.id)}
                                data-testid={`char-btn-${char.id}`}
                                className="cursor-pointer w-full py-2 px-3 rounded-lg bg-[#0f766e] hover:bg-[#115e59] active:scale-[0.98] text-[#ffffff] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-[0_2px_0_#042f2e] transition-transform whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
                              >
                                <span>Buy</span>
                                <CoinIcon className="w-4 h-4 shrink-0" />
                                <span className="font-score tabular-nums">
                                  {char.cost.toLocaleString()}
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled
                                aria-disabled="true"
                                title={`Collect ${missingCoins.toLocaleString()} more coins to unlock ${char.name}`}
                                data-testid={`char-btn-${char.id}`}
                                className="w-full py-2 px-3 rounded-lg bg-[#f1f5f9] text-[#64748b] border border-[#e2e8f0] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-not-allowed"
                              >
                                <CoinIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                                <span className="font-score tabular-nums">
                                  {char.cost.toLocaleString()}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="text-[11px] font-medium">
                                  Need {missingCoins.toLocaleString()}
                                </span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setSkinsCharId(char.id)}
                              data-testid={`char-skins-btn-${char.id}`}
                              className="cursor-pointer w-full py-1.5 px-2.5 rounded-lg text-[11px] sm:text-xs font-semibold text-[#475569] hover:text-[#0f172a] hover:bg-[#f4efe5] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                            >
                              <span aria-hidden="true" className="inline-flex items-center -space-x-1">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#9f1239] border border-white" />
                                <span className="w-2.5 h-2.5 rounded-full bg-[#0d9488] border border-white" />
                                <span className="w-2.5 h-2.5 rounded-full bg-[#312e81] border border-white" />
                                <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b] border border-white" />
                              </span>
                              <span className="tabular-nums">
                                {isOwned
                                  ? `Skins · ${ownedSkinCount}/${SKINS_PER_CHARACTER}`
                                  : `Skins (${SKINS_PER_CHARACTER})`}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
