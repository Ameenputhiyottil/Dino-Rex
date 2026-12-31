import { useEffect, useRef, useState } from 'react';
import {
  CoinIcon,
  CrownIcon,
  PauseIcon,
  RestartIcon,
  ShieldIcon,
  SoundOffIcon,
  SoundOnIcon,
  StoreIcon,
} from './components/HudIcons';
import { CharacterStore } from './components/CharacterStore';
import { TitleEmblem } from './components/TitleEmblem';
import { CHARACTERS, DEFAULT_CHARACTER_ID } from './game/characters';
import { GameEngine } from './game/engine';
import {
  DOUBLE_COINS_DURATION_SEC,
  DOUBLE_SCORE_DURATION_SEC,
  SHIELD_DURATION_SEC,
  type HudState,
} from './game/types';

const INITIAL_HUD: HudState = {
  phase: 'title',
  score: 0,
  bestScore: 0,
  level: 1,
  paceMultiplier: 1.0,
  coins: 0,
  totalCoins: 0,
  hasShield: false,
  doubleScoreActive: false,
  doubleCoinsActive: false,
  isNight: false,
  muted: false,
  selectedCharacterId: DEFAULT_CHARACTER_ID,
  ownedCharacterIds: [DEFAULT_CHARACTER_ID],
  ownedSkinsByChar: {},
  selectedSkinByChar: {},
  snapshot: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const scoreRef = useRef<HTMLSpanElement | null>(null);
  const bestRef = useRef<HTMLSpanElement | null>(null);
  const paceRef = useRef<HTMLSpanElement | null>(null);
  const levelBarRef = useRef<HTMLDivElement | null>(null);
  const doubleBarRef = useRef<HTMLDivElement | null>(null);
  const doubleCoinsBarRef = useRef<HTMLDivElement | null>(null);
  const shieldBarRef = useRef<HTMLDivElement | null>(null);
  const [hud, setHud] = useState<HudState>(INITIAL_HUD);
  const [storeOpen, setStoreOpen] = useState(false);

  useEffect(() => {
    engineRef.current?.setInputSuspended(storeOpen && hud.phase === 'title');
  }, [storeOpen, hud.phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const params = new URLSearchParams(window.location.search);
    const autoStart = params.get('autostart') === '1';

    const engine = new GameEngine(
      canvas,
      (nextState) => {
        setHud(nextState);
      },
      autoStart,
      (score, best, pace, levelProgress, doubleScoreTimer, doubleCoinsTimer, shieldTimer) => {
        if (scoreRef.current) {
          scoreRef.current.textContent = score.toString().padStart(5, '0');
        }
        if (bestRef.current) {
          bestRef.current.textContent = best.toString().padStart(5, '0');
        }
        if (paceRef.current) {
          paceRef.current.textContent = `${pace.toFixed(1)}×`;
        }
        if (levelBarRef.current) {
          levelBarRef.current.style.width = `${Math.round(levelProgress * 100)}%`;
        }
        if (doubleBarRef.current) {
          const pct = Math.max(0, Math.min(100, (doubleScoreTimer / DOUBLE_SCORE_DURATION_SEC) * 100));
          doubleBarRef.current.style.width = `${pct.toFixed(1)}%`;
        }
        if (doubleCoinsBarRef.current) {
          const pct = Math.max(0, Math.min(100, (doubleCoinsTimer / DOUBLE_COINS_DURATION_SEC) * 100));
          doubleCoinsBarRef.current.style.width = `${pct.toFixed(1)}%`;
        }
        if (shieldBarRef.current) {
          const pct = Math.max(0, Math.min(100, (shieldTimer / SHIELD_DURATION_SEC) * 100));
          shieldBarRef.current.style.width = `${pct.toFixed(1)}%`;
        }
      }
    );
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStart = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    engineRef.current?.startGame();
  };

  const handlePauseToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    if (hud.phase === 'paused') {
      engineRef.current?.resumeGame();
    } else if (hud.phase === 'playing') {
      engineRef.current?.pauseGame();
    }
  };

  const handleMuteToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    engineRef.current?.toggleMute();
  };

  const handleRestart = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    engineRef.current?.startGame();
  };

  const handleTitle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    setStoreOpen(false);
    engineRef.current?.returnToTitle();
  };

  const handleBuyCharacter = (characterId: string) => {
    engineRef.current?.buyCharacter(characterId);
  };

  const handleSelectCharacter = (characterId: string) => {
    engineRef.current?.selectCharacter(characterId);
  };

  const handleBuySkin = (characterId: string, skinId: string) => {
    engineRef.current?.buyCharacterSkin(characterId, skinId);
  };

  const handleSelectSkin = (characterId: string, skinId: string) => {
    engineRef.current?.selectCharacterSkin(characterId, skinId);
  };

  const labelTone = hud.isNight
    ? 'text-[#cbd5e1] hud-dark-shadow'
    : 'text-[#334155] hud-light-shadow';
  const valueTone = hud.isNight
    ? 'text-[#ffffff] hud-dark-shadow'
    : 'text-[#0f172a] hud-light-shadow';

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#bfe0f5]">
      {/* Isolated Full-Bleed Canvas Surface */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        aria-label="Dino Rex game playfield"
        className="block w-full h-full cursor-pointer"
      />

      {/* Full-viewport pass-through shell */}
      <div className="fixed inset-0 pointer-events-none flex flex-col">
        {/* === TITLE SCREEN === */}
        {hud.phase === 'title' && (
          <div className="flex-1 flex flex-col items-center justify-between py-8 sm:py-11 px-4">
            <div className="flex flex-col items-center mt-1 sm:mt-3 gap-5">
              <TitleEmblem />

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  data-start="true"
                  onClick={handleStart}
                  className="pointer-events-auto cursor-pointer px-10 py-3.5 rounded-xl bg-[#0f766e] hover:bg-[#115e59] active:scale-[0.97] text-[#ffffff] font-display text-2xl font-bold tracking-wide shadow-[0_5px_0_#042f2e,0_12px_26px_rgba(15,23,42,0.28)] border-2 border-[#ffffff]/85 transition-transform duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f59e0b]"
                >
                  Play
                </button>

                <button
                  type="button"
                  data-testid="btn-open-store"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setStoreOpen(true);
                  }}
                  className="pointer-events-auto cursor-pointer px-5 py-3.5 rounded-xl bg-[#f8f5ee]/95 hover:bg-[#ffffff] active:scale-[0.97] text-[#1e293b] font-display text-xl font-bold tracking-wide shadow-[0_5px_0_#b8aa92,0_12px_24px_rgba(15,23,42,0.2)] border-2 border-[#3b2f22]/70 transition-transform duration-150 inline-flex items-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f59e0b]"
                >
                  <StoreIcon className="w-5 h-5 text-[#0f766e]" />
                  <span>Characters</span>
                </button>
              </div>

              <div className="flex items-center gap-4 text-[#1e293b] font-score text-sm font-bold hud-light-shadow">
                {hud.bestScore > 0 && (
                  <div className="flex items-center gap-1.5" data-testid="title-best">
                    <CrownIcon className="w-4 h-4" />
                    <span>Best {hud.bestScore.toString().padStart(5, '0')}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5" data-testid="title-total-coins">
                  <CoinIcon className="w-4 h-4" />
                  <span>{hud.totalCoins}</span>
                </div>
                <span aria-hidden="true" className="text-[#475569]/60">·</span>
                <span className="font-sans text-xs font-semibold text-[#334155]">
                  {hud.ownedCharacterIds.length}/{CHARACTERS.length} unlocked
                </span>
              </div>
            </div>

            <div className="text-center text-[13px] sm:text-sm font-semibold text-[#3b2f22] tracking-wide whitespace-nowrap">
              Space / ↑ Jump · ↓ Duck · P Pause · M Mute
            </div>

            {storeOpen && (
              <CharacterStore
                totalCoins={hud.totalCoins}
                ownedIds={hud.ownedCharacterIds}
                selectedId={hud.selectedCharacterId}
                ownedSkinsByChar={hud.ownedSkinsByChar}
                selectedSkinByChar={hud.selectedSkinByChar}
                onBuy={handleBuyCharacter}
                onSelect={handleSelectCharacter}
                onBuySkin={handleBuySkin}
                onSelectSkin={handleSelectSkin}
                onClose={() => setStoreOpen(false)}
              />
            )}
          </div>
        )}

        {/* === PLAYING HUD === */}
        {(hud.phase === 'playing' || hud.phase === 'paused') && (
          <>
            <div className="flex items-start justify-between p-3.5 sm:p-5">
              <div className="flex items-start gap-4 sm:gap-6">
                <div className="flex flex-col leading-none">
                  <span className={`text-[10px] sm:text-[11px] font-bold tracking-[0.16em] uppercase ${labelTone}`}>
                    Score
                  </span>
                  <span
                    ref={scoreRef}
                    data-testid="hud-score"
                    className={`font-score text-3xl sm:text-4xl font-bold mt-0.5 ${valueTone}`}
                  >
                    {hud.score.toString().padStart(5, '0')}
                  </span>
                </div>

                <div className="flex flex-col leading-none">
                  <span className={`text-[10px] sm:text-[11px] font-bold tracking-[0.16em] uppercase ${labelTone}`}>
                    Level
                  </span>
                  <div className="flex flex-col gap-1 mt-1">
                    <span
                      data-testid="hud-level"
                      className={`font-score text-xl sm:text-2xl font-bold leading-none ${hud.isNight ? 'text-[#fde047] hud-dark-shadow' : 'text-[#0f766e] hud-light-shadow'}`}
                    >
                      {hud.level}
                    </span>
                    <div
                      aria-hidden="true"
                      className={`w-10 sm:w-12 h-1 rounded-full overflow-hidden ${hud.isNight ? 'bg-white/20' : 'bg-[#0f172a]/15'}`}
                    >
                      <div
                        ref={levelBarRef}
                        data-testid="hud-level-bar"
                        className={`h-full rounded-full transition-[width] duration-150 ${hud.isNight ? 'bg-[#fde047]' : 'bg-[#0f766e]'}`}
                        style={{ width: '0%' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="hidden sm:flex flex-col leading-none">
                  <span className={`text-[10px] sm:text-[11px] font-bold tracking-[0.16em] uppercase ${labelTone}`}>
                    Pace
                  </span>
                  <span
                    ref={paceRef}
                    data-testid="hud-pace"
                    className={`font-score text-xl sm:text-2xl font-bold mt-1 ${
                      hud.doubleScoreActive
                        ? hud.isNight
                          ? 'text-[#fde047] hud-dark-shadow'
                          : 'text-[#7c3aed] hud-light-shadow'
                        : hud.isNight
                          ? 'text-[#99f6e4] hud-dark-shadow'
                          : 'text-[#b45309] hud-light-shadow'
                    }`}
                  >
                    {hud.paceMultiplier.toFixed(1)}×
                  </span>
                </div>

                <div className="hidden md:flex flex-col leading-none">
                  <span className={`text-[10px] sm:text-[11px] font-bold tracking-[0.16em] uppercase ${labelTone}`}>
                    Best
                  </span>
                  <span
                    ref={bestRef}
                    data-testid="hud-best"
                    className={`font-score text-xl sm:text-2xl font-bold mt-1 ${labelTone}`}
                  >
                    {hud.bestScore.toString().padStart(5, '0')}
                  </span>
                </div>

                <div
                  className="flex items-center gap-1.5 pt-3.5"
                  title={`Run coins · Total saved: ${hud.totalCoins}`}
                >
                  <CoinIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                  <span
                    data-testid="hud-coins"
                    className={`font-score text-lg sm:text-xl font-bold ${valueTone}`}
                  >
                    {hud.coins}
                  </span>
                </div>

                {hud.hasShield && (
                  <div
                    className="flex flex-col items-center pt-1.5 gap-1"
                    aria-label="Shield active"
                    data-testid="hud-shield"
                  >
                    <ShieldIcon className="w-5 h-5" />
                    <div className="w-10 h-1 rounded-full bg-[#0f172a]/20 overflow-hidden">
                      <div
                        ref={shieldBarRef}
                        className="h-full bg-[#14b8a6] rounded-full"
                        style={{ width: '100%' }}
                      />
                    </div>
                  </div>
                )}

                {hud.doubleScoreActive && (
                  <div
                    className="flex flex-col items-center pt-2 gap-1"
                    aria-label="2x score multiplier active"
                    data-testid="hud-double-score"
                  >
                    <span className="px-1.5 py-0.5 rounded bg-[#7c3aed] text-[#fef08a] border border-[#1e1b4b] font-score text-xs font-extrabold leading-none shadow-sm">
                      2×
                    </span>
                    <div className="w-10 h-1 rounded-full bg-[#0f172a]/20 overflow-hidden">
                      <div
                        ref={doubleBarRef}
                        className="h-full bg-[#a78bfa] rounded-full"
                        style={{ width: '100%' }}
                      />
                    </div>
                  </div>
                )}

                {hud.doubleCoinsActive && (
                  <div
                    className="flex flex-col items-center pt-2 gap-1"
                    aria-label="2x coin multiplier active"
                    data-testid="hud-double-coins"
                  >
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#fbbf24] text-[#451a03] border border-[#451a03] font-score text-xs font-extrabold leading-none shadow-sm">
                      <CoinIcon className="w-3 h-3" />
                      <span>2×</span>
                    </span>
                    <div className="w-11 h-1 rounded-full bg-[#0f172a]/20 overflow-hidden">
                      <div
                        ref={doubleCoinsBarRef}
                        className="h-full bg-[#f59e0b] rounded-full"
                        style={{ width: '100%' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pointer-events-auto">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handleMuteToggle}
                  aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                  title={hud.muted ? 'Unmute [M]' : 'Mute [M]'}
                  className="cursor-pointer w-10 h-10 flex items-center justify-center rounded-lg bg-[#0f172a]/78 hover:bg-[#0f172a]/92 text-[#ffffff] border border-[#ffffff]/30 shadow-[0_3px_10px_rgba(15,23,42,0.25)] active:scale-95 transition-transform"
                >
                  {hud.muted ? <SoundOffIcon className="w-5 h-5" /> : <SoundOnIcon className="w-5 h-5" />}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handlePauseToggle}
                  aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
                  title="Pause [P]"
                  className="cursor-pointer w-10 h-10 flex items-center justify-center rounded-lg bg-[#0f172a]/78 hover:bg-[#0f172a]/92 text-[#ffffff] border border-[#ffffff]/30 shadow-[0_3px_10px_rgba(15,23,42,0.25)] active:scale-95 transition-transform"
                >
                  <PauseIcon className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handleRestart}
                  aria-label="Restart run"
                  title="Restart [R]"
                  className="cursor-pointer w-10 h-10 flex items-center justify-center rounded-lg bg-[#0f172a]/78 hover:bg-[#0f172a]/92 text-[#ffffff] border border-[#ffffff]/30 shadow-[0_3px_10px_rgba(15,23,42,0.25)] active:scale-95 transition-transform"
                >
                  <RestartIcon className="w-5 h-5" />
                </button>
              </div>
            </div>

            {hud.phase === 'playing' && (
              <div className="mt-auto flex sm:hidden items-end justify-between px-4 pb-4 pointer-events-none">
                <button
                  type="button"
                  tabIndex={-1}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    engineRef.current?.setTouchDuck(true);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    engineRef.current?.setTouchDuck(false);
                  }}
                  onPointerCancel={() => engineRef.current?.setTouchDuck(false)}
                  onPointerLeave={() => engineRef.current?.setTouchDuck(false)}
                  aria-label="Duck"
                  className="pointer-events-auto w-20 h-12 rounded-xl bg-[#0f172a]/80 active:bg-[#0f172a] text-[#ffffff] border border-[#ffffff]/35 text-sm font-bold tracking-wide"
                >
                  Duck
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    engineRef.current?.triggerJump();
                  }}
                  aria-label="Jump"
                  className="pointer-events-auto w-20 h-12 rounded-xl bg-[#0f766e]/90 active:bg-[#115e59] text-[#ffffff] border border-[#ffffff]/50 text-sm font-bold tracking-wide"
                >
                  Jump
                </button>
              </div>
            )}
          </>
        )}

        {/* === PAUSED MODAL === */}
        {hud.phase === 'paused' && (
          <div className="fixed inset-0 flex items-center justify-center bg-[#0f172a]/40 pointer-events-auto p-4">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pause-title"
              className="animate-pop-in w-full max-w-[340px] rounded-2xl bg-[#fbf8f1] text-[#0f172a] border-2 border-[#0f172a] shadow-[0_8px_0_rgba(15,23,42,0.18),0_22px_50px_rgba(15,23,42,0.35)] p-6 text-center"
            >
              <h2 id="pause-title" className="font-display text-3xl font-bold tracking-tight">
                Paused
              </h2>
              <p className="text-sm text-[#475569] mt-1">Level {hud.level}</p>

              <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-[#e2d9c8]">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                    Score
                  </div>
                  <div className="font-score text-2xl font-bold text-[#0f172a]">
                    {hud.score}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                    Coins
                  </div>
                  <div className="font-score text-2xl font-bold text-[#b45309]">
                    {hud.coins}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 mt-6">
                <button
                  type="button"
                  onClick={handlePauseToggle}
                  className="cursor-pointer w-full py-2.5 px-4 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-[#ffffff] font-bold text-base shadow-[0_3px_0_#042f2e] active:translate-y-0.5 transition-transform"
                >
                  Resume
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="cursor-pointer py-2 px-3 rounded-xl bg-[#e7e0d2] hover:bg-[#dcd3c1] text-[#0f172a] font-semibold text-sm transition-colors"
                  >
                    Restart
                  </button>
                  <button
                    type="button"
                    onClick={handleTitle}
                    className="cursor-pointer py-2 px-3 rounded-xl bg-[#e7e0d2] hover:bg-[#dcd3c1] text-[#0f172a] font-semibold text-sm transition-colors"
                  >
                    Title
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === GAME OVER MODAL === */}
        {hud.phase === 'gameover' && hud.snapshot && (
          <div className="fixed inset-0 flex items-center justify-center bg-[#0f172a]/45 pointer-events-auto p-4">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="gameover-title"
              className="animate-pop-in w-full max-w-[390px] rounded-2xl bg-[#fbf8f1] text-[#0f172a] border-2 border-[#0f172a] shadow-[0_8px_0_rgba(15,23,42,0.22),0_24px_56px_rgba(15,23,42,0.42)] p-6 text-center"
            >
              {hud.snapshot.isNewBest && (
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#b45309] mb-1">
                  <CrownIcon className="w-4 h-4" />
                  <span>New Record</span>
                </div>
              )}
              <h2 id="gameover-title" className="font-display text-3xl font-bold tracking-tight">
                Game Over
              </h2>
              <p className="text-sm text-[#475569] mt-1">
                Hit a {hud.snapshot.causeLabel}
              </p>

              <div className="grid grid-cols-4 gap-2 mt-5 pt-4 border-t border-[#e2d9c8]">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                    Score
                  </div>
                  <div data-testid="gameover-score" className="font-score text-xl font-bold text-[#0f172a] mt-0.5">
                    {hud.snapshot.score}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                    Best
                  </div>
                  <div data-testid="gameover-best" className="font-score text-xl font-bold text-[#b45309] mt-0.5">
                    {hud.snapshot.bestScore}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                    Level
                  </div>
                  <div data-testid="gameover-level" className="font-score text-xl font-bold text-[#0f766e] mt-0.5">
                    {hud.snapshot.level}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                    Coins
                  </div>
                  <div data-testid="gameover-coins" className="font-score text-xl font-bold text-[#d97706] mt-0.5">
                    +{hud.snapshot.coins}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center mt-3 text-xs font-bold">
                <div
                  data-testid="gameover-total-coins"
                  className="inline-flex items-center gap-1.5 text-[#78350f]"
                >
                  <CoinIcon className="w-3.5 h-3.5" />
                  <span>Total Saved: {hud.snapshot.totalCoins}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 mt-6">
                <button
                  type="button"
                  data-start="true"
                  onClick={handleStart}
                  className="cursor-pointer w-full py-3 px-5 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-[#ffffff] font-display text-xl font-bold tracking-wide shadow-[0_4px_0_#042f2e] active:translate-y-0.5 transition-transform"
                >
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={handleTitle}
                  className="cursor-pointer w-full py-2 px-4 rounded-xl text-[#475569] hover:text-[#0f172a] hover:bg-[#e7e0d2]/70 font-semibold text-sm transition-colors"
                >
                  Back to Title
                </button>
              </div>
            </div>
          </div>
        )}
        {/* === POWERED BY WATERMARK === */}
        <div
          data-testid="powered-by-watermark"
          className={`fixed z-10 pointer-events-none select-none whitespace-nowrap left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-6 sm:bottom-3.5 text-[13px] sm:text-[14px] tracking-[0.02em] transition-colors duration-300 ${
            hud.phase === 'playing' ? 'bottom-5' : 'bottom-2.5'
          } ${
            hud.isNight
              ? 'text-[#f1f5f9]/72 hud-dark-shadow'
              : 'text-[#3b2f22]/72 hud-light-shadow'
          }`}
        >
          <span className="font-medium opacity-85">Powered By</span>{' '}
          <span className="font-bold">Ameen</span>
        </div>
      </div>
    </main>
  );
}
