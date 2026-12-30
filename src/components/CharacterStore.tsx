import { useEffect, useMemo, useState } from 'react';
import {
  CHARACTERS,
  TIER_LABELS,
  type CharacterSpec,
  type CharacterTier,
} from '../game/characters';
import { drawCharacterSprite } from '../game/drawCharacter';
import { createInitialDino } from '../game/physics';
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

function getCharacterPreviewUrl(character: CharacterSpec): string {
  const cached = previewCache.get(character.id);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';

  const w = 132;
  const h = 104;
  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h - 10, 24, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const dino = createInitialDino(0);
  dino.runDistance = 18;
  dino.isBlinking = false;

  ctx.translate(w * 0.5 - 2, h - 12);
  ctx.scale(0.96, 0.96);
  drawCharacterSprite(ctx, dino, 0.35, character, {
    showAuras: false,
    localOrigin: true,
  });
  ctx.restore();

  const url = canvas.toDataURL('image/png');
  previewCache.set(character.id, url);
  return url;
}

function CharacterPreviewImage({
  character,
}: {
  character: CharacterSpec;
}) {
  const [src, setSrc] = useState<string>(() => previewCache.get(character.id) ?? '');

  useEffect(() => {
    setSrc(getCharacterPreviewUrl(character));
  }, [character]);

  if (!src) {
    return (
      <div
        aria-hidden="true"
        className="w-[132px] h-[104px] mx-auto flex items-center justify-center"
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
      width={132}
      height={104}
      draggable={false}
      className="w-[132px] h-[104px] block mx-auto pointer-events-none transition-transform duration-150 group-hover:-translate-y-1"
    />
  );
}

export interface CharacterStoreProps {
  totalCoins: number;
  ownedIds: string[];
  selectedId: string;
  onBuy: (characterId: string) => void;
  onSelect: (characterId: string) => void;
  onClose: () => void;
}

export function CharacterStore({
  totalCoins,
  ownedIds,
  selectedId,
  onBuy,
  onSelect,
  onClose,
}: CharacterStoreProps) {
  const [filter, setFilter] = useState<StoreFilter>('all');
  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const visibleCharacters = useMemo(() => {
    return CHARACTERS.filter((c) => {
      if (filter === 'all') return true;
      if (filter === 'owned') return ownedSet.has(c.id);
      if (filter === 'locked') return !ownedSet.has(c.id);
      return c.tier === filter;
    });
  }, [filter, ownedSet]);

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-auto flex items-center justify-center bg-[#0f172a]/55 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Character store"
      data-testid="character-store-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop-in w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl bg-[#f8f5ee] border-2 border-[#3b2f22]/85 shadow-[0_24px_60px_rgba(15,23,42,0.38)] overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-[#d9cfbd]">
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1e293b] leading-tight">
              Characters
            </h2>
            <p className="text-xs sm:text-sm font-medium text-[#64748b] mt-0.5 tabular-nums">
              {ownedIds.length} of {CHARACTERS.length} unlocked
              <span aria-hidden="true" className="mx-1.5">·</span>
              Spend coins to unlock runners
            </p>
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
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 touch-pan-y" style={{ touchAction: 'pan-y' }}>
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
                    {/* Crisp 2x DPR Sprite Preview Stage */}
                    <div
                      className={`pt-2 pb-1 bg-gradient-to-b ${TIER_STAGE_BG[char.tier]} border-b border-[#ece4d5]`}
                    >
                      <CharacterPreviewImage character={char} />
                    </div>

                    {/* Text & Action */}
                    <div className="flex-1 flex flex-col justify-between p-3 gap-2.5">
                      <div className="min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-[#1e293b] truncate leading-snug">
                            {char.name}
                          </h3>
                        </div>
                        <p className="text-[11px] font-medium text-[#64748b] truncate mt-0.5">
                          <span className={`font-semibold ${TIER_TEXT_TONES[char.tier]}`}>
                            {TIER_LABELS[char.tier]}
                          </span>
                          <span aria-hidden="true" className="mx-1">·</span>
                          <span>{char.tagline}</span>
                        </p>
                      </div>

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
                          <span className="font-score tabular-nums">{char.cost.toLocaleString()}</span>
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
                          <span className="font-score tabular-nums">{char.cost.toLocaleString()}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[11px] font-medium">Need {missingCoins.toLocaleString()}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
