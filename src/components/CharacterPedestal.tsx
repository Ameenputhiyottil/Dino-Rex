import { useEffect, useRef } from 'react';
import type { CharacterSpec, CharacterTier } from '../game/characters';
import { drawCharacterSprite } from '../game/drawCharacter';
import { createInitialDino } from '../game/physics';
import type { CharacterSkinSpec } from '../game/skins';

export type PedestalPose = 'idle' | 'run' | 'duck';

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const ARCH_PALETTE: Record<
  string,
  { skyTop: string; skyMid: string; skyBot: string; ray: string; stone: string; stoneTop: string; dark: boolean }
> = {
  default_starter: {
    skyTop: '#d7eef6',
    skyMid: '#edf7fa',
    skyBot: '#f1e7d5',
    ray: 'rgba(255, 255, 255, 0.52)',
    stone: '#c7b89e',
    stoneTop: '#dfd2bc',
    dark: false,
  },
  default_classic: {
    skyTop: '#dde8ef',
    skyMid: '#f2f5f7',
    skyBot: '#ede2ce',
    ray: 'rgba(255, 255, 255, 0.48)',
    stone: '#c8b99f',
    stoneTop: '#e1d5c0',
    dark: false,
  },
  default_rare: {
    skyTop: '#d3e7fa',
    skyMid: '#ecf5fd',
    skyBot: '#e8dfd0',
    ray: 'rgba(255, 255, 255, 0.55)',
    stone: '#b8c3cf',
    stoneTop: '#d6dee7',
    dark: false,
  },
  default_epic: {
    skyTop: '#e5dcfa',
    skyMid: '#f3eefe',
    skyBot: '#ebe0d2',
    ray: 'rgba(255, 255, 255, 0.58)',
    stone: '#bfb4cf',
    stoneTop: '#dad1e8',
    dark: false,
  },
  default_legendary: {
    skyTop: '#fae6b8',
    skyMid: '#fff6de',
    skyBot: '#eadcc3',
    ray: 'rgba(255, 255, 255, 0.62)',
    stone: '#cfb98e',
    stoneTop: '#e8d6b2',
    dark: false,
  },
  velvet_rose: {
    skyTop: '#f8d2da',
    skyMid: '#fdecef',
    skyBot: '#f1dfd0',
    ray: 'rgba(255, 245, 230, 0.56)',
    stone: '#c9a6a9',
    stoneTop: '#e3c7c8',
    dark: false,
  },
  jade_porcelain: {
    skyTop: '#c2f0e6',
    skyMid: '#e8faf6',
    skyBot: '#ece2cf',
    ray: 'rgba(255, 255, 255, 0.58)',
    stone: '#a8c2bc',
    stoneTop: '#cadfd9',
    dark: false,
  },
  royal_aurora: {
    skyTop: '#1f2352',
    skyMid: '#2b326d',
    skyBot: '#39467f',
    ray: 'rgba(103, 232, 249, 0.16)',
    stone: '#2e335c',
    stoneTop: '#4c5286',
    dark: true,
  },
  sunset_opal: {
    skyTop: '#f9d5be',
    skyMid: '#fde5ec',
    skyBot: '#f4e4cf',
    ray: 'rgba(255, 251, 235, 0.58)',
    stone: '#cfaea2',
    stoneTop: '#e8cfc3',
    dark: false,
  },
  obsidian_gold: {
    skyTop: '#1c2433',
    skyMid: '#2a3345',
    skyBot: '#463f33',
    ray: 'rgba(251, 191, 36, 0.15)',
    stone: '#292f3b',
    stoneTop: '#4c4637',
    dark: true,
  },
};

export function isDarkSkinStage(skinId: string): boolean {
  return skinId === 'royal_aurora' || skinId === 'obsidian_gold';
}

export function TierCrest({
  tier,
  className = 'w-3.5 h-3.5',
}: {
  tier: CharacterTier;
  className?: string;
}) {
  switch (tier) {
    case 'legendary':
      return (
        <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden="true">
          <path d="M2.5 14.8L4 6.2l3.8 3.3L10 4l2.2 5.5L16 6.2l1.5 8.6H2.5z" />
          <rect x="3" y="15.7" width="14" height="1.8" rx="0.9" opacity="0.85" />
        </svg>
      );
    case 'epic':
      return (
        <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden="true">
          <path d="M10 2.2l2.1 5.5 5.7 2.3-5.7 2.3-2.1 5.5-2.1-5.5L2.2 10l5.7-2.3L10 2.2z" />
        </svg>
      );
    case 'rare':
      return (
        <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden="true">
          <path d="M10 2.4l6.4 6.1L10 17.6 3.6 8.5 10 2.4z" />
        </svg>
      );
    case 'classic':
      return (
        <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden="true">
          <path d="M10 3.2l6.2 6.8-6.2 6.8L3.8 10 10 3.2z" />
        </svg>
      );
    case 'starter':
    default:
      return (
        <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden="true">
          <path d="M10 3c4.2 1.2 6.4 4.8 5.2 9.4-1.2 2.4-3.1 4-5.2 4.6-2.1-.6-4-2.2-5.2-4.6C3.6 7.8 5.8 4.2 10 3z" />
        </svg>
      );
  }
}

export interface CharacterPedestalCanvasProps {
  character: CharacterSpec;
  skin: CharacterSkinSpec;
  pose: PedestalPose;
  celebrateKey: number;
  width?: number;
  height?: number;
}

export function CharacterPedestalCanvas({
  character,
  skin,
  pose,
  celebrateKey,
  width = 272,
  height = 224,
}: CharacterPedestalCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ character, skin, pose });
  const bounceRef = useRef(0);
  const sparklesRef = useRef<Sparkle[]>([]);
  const lastCelebrateRef = useRef(celebrateKey);

  propsRef.current = { character, skin, pose };

  // Subtle bounce + sparkle burst when spotlighted character/skin changes or purchase completes
  useEffect(() => {
    const isCelebration = celebrateKey !== lastCelebrateRef.current;
    lastCelebrateRef.current = celebrateKey;
    bounceRef.current = isCelebration ? 1 : 0.45;

    if (isCelebration) {
      const cx = width * 0.5;
      const cy = height * 0.56;
      const colors = [skin.accent, skin.trim, '#fde68a', '#ffffff'];
      const batch: Sparkle[] = [];
      for (let i = 0; i < 18; i++) {
        const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.25;
        const speed = 36 + Math.random() * 68;
        batch.push({
          x: cx + (Math.random() - 0.5) * 18,
          y: cy + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 22,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.45,
          size: 2.5 + Math.random() * 3.5,
          color: colors[i % colors.length],
        });
      }
      sparklesRef.current = [...sparklesRef.current.slice(-18), ...batch];
    }
  }, [celebrateKey, character.id, skin.id, skin.accent, skin.trim, width, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const dino = createInitialDino(0);
    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const draw = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      elapsed += reduceMotion ? 0 : dt;

      const { character: styledChar, skin: curSkin, pose: curPose } = propsRef.current;
      const paletteKey =
        curSkin.id === 'default' ? `default_${styledChar.tier}` : curSkin.id;
      const pal = ARCH_PALETTE[paletteKey] ?? ARCH_PALETTE.default_classic;

      // Decay bounce spring
      bounceRef.current = Math.max(0, bounceRef.current - dt * 3.2);
      const bounceLift = Math.sin(bounceRef.current * Math.PI) * 10 * bounceRef.current;

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Sky / gallery arch backdrop gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, pal.skyTop);
      bgGrad.addColorStop(0.62, pal.skyMid);
      bgGrad.addColorStop(1, pal.skyBot);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Painterly soft radial halo behind the character
      const haloGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        12,
        width * 0.5,
        height * 0.48,
        width * 0.46
      );
      haloGrad.addColorStop(
        0,
        pal.dark ? 'rgba(255, 248, 220, 0.14)' : 'rgba(255, 255, 255, 0.72)'
      );
      haloGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = haloGrad;
      ctx.fillRect(0, 0, width, height);

      // 3. Diagonal sunlit / aurora shafts
      ctx.save();
      ctx.fillStyle = pal.ray;
      ctx.beginPath();
      ctx.moveTo(width * 0.12, 0);
      ctx.lineTo(width * 0.34, 0);
      ctx.lineTo(width * 0.66, height);
      ctx.lineTo(width * 0.42, height);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(width * 0.5, 0);
      ctx.lineTo(width * 0.61, 0);
      ctx.lineTo(width * 0.88, height);
      ctx.lineTo(width * 0.76, height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 4. Atmospheric details (twinkling stars on dark stages; soft drifting clouds on light)
      if (pal.dark) {
        ctx.save();
        for (let i = 0; i < 16; i++) {
          const sx = ((i * 59 + 19) % (width - 28)) + 14;
          const sy = ((i * 37 + 17) % (height * 0.58)) + 10;
          const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 1.4 + i * 1.3));
          ctx.globalAlpha = twinkle * 0.85;
          ctx.fillStyle = i % 3 === 0 ? '#fde68a' : '#e0f2fe';
          ctx.beginPath();
          ctx.arc(sx, sy, i % 4 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        // Distant minimal mesa silhouette
        ctx.save();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, height * 0.78);
        ctx.lineTo(width * 0.16, height * 0.78);
        ctx.lineTo(width * 0.24, height * 0.64);
        ctx.lineTo(width * 0.44, height * 0.64);
        ctx.lineTo(width * 0.5, height * 0.78);
        ctx.lineTo(width * 0.68, height * 0.78);
        ctx.lineTo(width * 0.75, height * 0.69);
        ctx.lineTo(width * 0.92, height * 0.69);
        ctx.lineTo(width, height * 0.78);
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();

        // Soft drifting clouds
        const cloudDrift = (elapsed * 7) % (width + 90);
        const cx1 = ((cloudDrift + 20) % (width + 90)) - 45;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath();
        ctx.ellipse(cx1, height * 0.25, 26, 8, 0, 0, Math.PI * 2);
        ctx.ellipse(cx1 + 14, height * 0.22, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5. Sculpted oval canyon stone pedestal
      const pedX = width * 0.5;
      const pedY = height - 30;
      ctx.save();
      // Pedestal side rim
      ctx.fillStyle = pal.stone;
      ctx.beginPath();
      ctx.ellipse(pedX, pedY + 7, 78, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pedestal top bevel
      ctx.fillStyle = pal.stoneTop;
      ctx.beginPath();
      ctx.ellipse(pedX, pedY, 78, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle top ring highlight
      ctx.strokeStyle = pal.dark
        ? 'rgba(253, 230, 138, 0.28)'
        : 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(pedX, pedY, 70, 10.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 6. Ground shadow under the character feet
      const shadowScale = Math.max(0.7, 1 - bounceLift / 28);
      ctx.save();
      ctx.fillStyle = pal.dark ? 'rgba(2, 6, 23, 0.45)' : 'rgba(51, 65, 85, 0.2)';
      ctx.beginPath();
      ctx.ellipse(pedX, pedY + 1, 34 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 7. Update dino animation state for pose preview
      dino.isGrounded = true;
      dino.isDucking = curPose === 'duck';
      if (curPose === 'run') {
        dino.runDistance += reduceMotion ? 0 : dt * 210;
      } else if (curPose === 'duck') {
        dino.runDistance += reduceMotion ? 0 : dt * 110;
      } else {
        dino.runDistance = 18;
      }
      // Natural idle blink every ~3.4s
      const blinkCycle = elapsed % 3.4;
      dino.isBlinking = !reduceMotion && blinkCycle > 3.22;

      const breathY =
        curPose === 'idle' && !reduceMotion ? Math.sin(elapsed * 2.6) * 1.4 : 0;

      // 8. Draw high-res character sprite standing proudly on the pedestal
      const spriteScale = (width / 272) * 1.72;
      ctx.save();
      ctx.translate(pedX - 6 * spriteScale * 0.5, pedY + 1 - bounceLift + breathY);
      ctx.scale(spriteScale, spriteScale);
      drawCharacterSprite(ctx, dino, elapsed, styledChar, {
        showAuras: false,
        localOrigin: true,
      });
      ctx.restore();

      // 9. Sparkle celebration burst particles
      const alive: Sparkle[] = [];
      for (const s of sparklesRef.current) {
        s.life += dt;
        if (s.life >= s.maxLife) continue;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 120 * dt;
        const alpha = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        const r = s.size * (0.4 + 0.6 * alpha);
        ctx.moveTo(0, -r * 1.4);
        ctx.lineTo(r * 0.45, -r * 0.45);
        ctx.lineTo(r * 1.4, 0);
        ctx.lineTo(r * 0.45, r * 0.45);
        ctx.lineTo(0, r * 1.4);
        ctx.lineTo(-r * 0.45, r * 0.45);
        ctx.lineTo(-r * 1.4, 0);
        ctx.lineTo(-r * 0.45, -r * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        alive.push(s);
      }
      sparklesRef.current = alive;

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className="block mx-auto"
      aria-hidden="true"
    />
  );
}
