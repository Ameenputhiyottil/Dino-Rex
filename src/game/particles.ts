export type ParticleKind = 'snow_puff' | 'sparkle' | 'shard' | 'smoke' | 'confetti';

interface PoolParticle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  rot: number;
  vRot: number;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  drift: number;
  depth: number; // 0.3..1.0
  wobblePhase: number;
}

const MAX_PARTICLES = 180;
const MAX_SNOWFLAKES = 95;

/**
 * Zero-GC fixed-capacity particle ring buffer and ambient snowfall manager.
 */
export class ParticleSystem {
  private pool: PoolParticle[];
  private cursor = 0;
  private snow: Snowflake[];
  private worldW = 900;
  private worldH = 420;

  constructor() {
    this.pool = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      kind: 'snow_puff',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      alpha: 1,
      life: 0,
      maxLife: 0.5,
      color: '#ffffff',
      gravity: 0,
      rot: 0,
      vRot: 0,
    }));

    this.snow = Array.from({ length: MAX_SNOWFLAKES }, (_, i) => {
      const depth = 0.28 + ((i * 7919) % 100) / 138;
      return {
        x: Math.random() * 1200,
        y: Math.random() * 420,
        radius: 1.0 + depth * 2.4,
        speedY: 18 + depth * 44,
        drift: 10 + depth * 24,
        depth,
        wobblePhase: Math.random() * Math.PI * 2,
      };
    });
  }

  resize(worldW: number, worldH: number): void {
    this.worldW = worldW;
    this.worldH = worldH;
  }

  clearDynamic(): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.pool[i].active = false;
    }
  }

  private alloc(): PoolParticle {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.life = 0;
    p.rot = 0;
    p.vRot = 0;
    return p;
  }

  spawnFootPuff(x: number, y: number, speed: number): void {
    const count = 2 + (Math.random() > 0.55 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const p = this.alloc();
      p.kind = 'snow_puff';
      p.x = x + (Math.random() - 0.5) * 10;
      p.y = y - 2 - Math.random() * 4;
      p.vx = -speed * (0.18 + Math.random() * 0.22);
      p.vy = -30 - Math.random() * 55;
      p.size = 2.5 + Math.random() * 3.5;
      p.alpha = 0.85;
      p.maxLife = 0.28 + Math.random() * 0.16;
      p.color = i === 0 ? '#ffffff' : '#dce8f2';
      p.gravity = 210;
    }
  }

  spawnLandingBurst(x: number, y: number, heavy: boolean): void {
    const count = heavy ? 16 : 9;
    for (let i = 0; i < count; i++) {
      const p = this.alloc();
      p.kind = 'snow_puff';
      const dir = (i / (count - 1)) * 2 - 1;
      p.x = x + dir * (6 + Math.random() * 14);
      p.y = y - 2;
      p.vx = dir * (60 + Math.random() * 120) - 35;
      p.vy = -45 - Math.random() * (heavy ? 140 : 95);
      p.size = 3 + Math.random() * (heavy ? 5.5 : 3.5);
      p.alpha = 0.92;
      p.maxLife = 0.34 + Math.random() * 0.24;
      p.color = Math.random() > 0.35 ? '#ffffff' : '#d5e4f0';
      p.gravity = 360;
    }
  }

  spawnJumpBurst(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const p = this.alloc();
      p.kind = 'snow_puff';
      p.x = x + (Math.random() - 0.5) * 18;
      p.y = y - 1;
      p.vx = (Math.random() - 0.7) * 90;
      p.vy = -25 - Math.random() * 60;
      p.size = 2.8 + Math.random() * 3.2;
      p.alpha = 0.85;
      p.maxLife = 0.26 + Math.random() * 0.14;
      p.color = '#f8fbff';
      p.gravity = 190;
    }
  }

  spawnGiftSparkles(x: number, y: number, isShield: boolean): void {
    const palette = isShield
      ? ['#fde68a', '#f59e0b', '#99f6e4', '#ffffff']
      : ['#f59e0b', '#fde68a', '#e11d48', '#ffffff'];
    const count = isShield ? 20 : 14;
    for (let i = 0; i < count; i++) {
      const p = this.alloc();
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 75 + Math.random() * (isShield ? 155 : 120);
      p.kind = 'sparkle';
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 45;
      p.size = 3 + Math.random() * 3.5;
      p.alpha = 1;
      p.maxLife = 0.42 + Math.random() * 0.28;
      p.color = palette[i % palette.length];
      p.gravity = 160;
      p.rot = Math.random() * Math.PI;
      p.vRot = (Math.random() - 0.5) * 9;
    }
  }

  spawnShieldShatter(x: number, y: number): void {
    for (let i = 0; i < 22; i++) {
      const p = this.alloc();
      const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.2;
      const spd = 120 + Math.random() * 210;
      p.kind = 'shard';
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 60;
      p.size = 4 + Math.random() * 5;
      p.alpha = 1;
      p.maxLife = 0.45 + Math.random() * 0.25;
      p.color = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#5eead4' : '#99f6e4';
      p.gravity = 540;
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 14;
    }
  }

  spawnCrashBurst(x: number, y: number): void {
    const colors = ['#ffffff', '#e63946', '#f59e0b', '#cbd5e1', '#1b4332'];
    for (let i = 0; i < 24; i++) {
      const p = this.alloc();
      const angle = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 220;
      p.kind = i % 2 === 0 ? 'snow_puff' : 'confetti';
      p.x = x + (Math.random() - 0.5) * 20;
      p.y = y + (Math.random() - 0.5) * 24;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 110;
      p.size = 3 + Math.random() * 4.5;
      p.alpha = 1;
      p.maxLife = 0.5 + Math.random() * 0.35;
      p.color = colors[i % colors.length];
      p.gravity = 520;
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 12;
    }
  }

  spawnMilestoneConfetti(worldW: number): void {
    const colors = ['#f59e0b', '#fde68a', '#e63946', '#2a9d8f', '#ffffff'];
    for (let i = 0; i < 22; i++) {
      const p = this.alloc();
      p.kind = 'confetti';
      p.x = worldW * (0.2 + Math.random() * 0.7);
      p.y = 30 + Math.random() * 60;
      p.vx = -60 + (Math.random() - 0.5) * 140;
      p.vy = -40 - Math.random() * 90;
      p.size = 3.5 + Math.random() * 3.5;
      p.alpha = 1;
      p.maxLife = 0.95 + Math.random() * 0.45;
      p.color = colors[i % colors.length];
      p.gravity = 220;
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 11;
    }
  }

  spawnSmoke(x: number, y: number): void {
    const p = this.alloc();
    p.kind = 'smoke';
    p.x = x;
    p.y = y;
    p.vx = -22 - Math.random() * 14;
    p.vy = -24 - Math.random() * 14;
    p.size = 3.5 + Math.random() * 2;
    p.alpha = 0.38;
    p.maxLife = 1.4 + Math.random() * 0.5;
    p.color = '#f1f5f9';
    p.gravity = -12;
  }

  spawnTrailSpark(x: number, y: number, color: string, speed: number): void {
    const p = this.alloc();
    p.kind = 'sparkle';
    p.x = x + (Math.random() - 0.5) * 10;
    p.y = y + (Math.random() - 0.5) * 28;
    p.vx = -speed * (0.38 + Math.random() * 0.25);
    p.vy = (Math.random() - 0.5) * 58;
    p.size = 2.4 + Math.random() * 2.4;
    p.alpha = 0.92;
    p.maxLife = 0.28 + Math.random() * 0.16;
    p.color = color;
    p.gravity = -20;
    p.rot = Math.random() * Math.PI;
    p.vRot = (Math.random() - 0.5) * 12;
  }

  spawnCloseCallBurst(x: number, y: number, streak: number): void {
    const palette =
      streak >= 5
        ? ['#fef08a', '#fb923c', '#f43f5e', '#ffffff']
        : streak >= 3
          ? ['#fde047', '#f59e0b', '#38bdf8', '#ffffff']
          : ['#fef08a', '#facc15', '#ffffff'];
    const count = Math.min(18, 9 + streak * 2);
    for (let i = 0; i < count; i++) {
      const p = this.alloc();
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
      const spd = 85 + Math.random() * 145;
      p.kind = 'sparkle';
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd - 45;
      p.vy = Math.sin(angle) * spd - 20;
      p.size = 2.8 + Math.random() * 2.8;
      p.alpha = 1;
      p.maxLife = 0.32 + Math.random() * 0.2;
      p.color = palette[i % palette.length];
      p.gravity = 120;
      p.rot = Math.random() * Math.PI;
      p.vRot = (Math.random() - 0.5) * 14;
    }
  }

  update(dt: number, scrollSpeed: number, timeSec: number): void {
    // Ambient parallax snowfall
    for (let i = 0; i < MAX_SNOWFLAKES; i++) {
      const f = this.snow[i];
      f.y += f.speedY * dt;
      f.x -= (f.drift + scrollSpeed * f.depth * 0.28) * dt;
      f.x += Math.sin(timeSec * 1.4 + f.wobblePhase) * 8 * dt;

      if (f.y > this.worldH + 8) {
        f.y = -6;
        f.x = Math.random() * (this.worldW + 120);
      }
      if (f.x < -12) {
        f.x = this.worldW + 8 + Math.random() * 60;
        f.y = Math.random() * this.worldH * 0.85;
      }
    }

    // Dynamic pooled particles
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      if (p.kind === 'smoke') {
        p.size += dt * 7;
      }
    }
  }

  renderSnow(ctx: CanvasRenderingContext2D, nightBoost: boolean): void {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    // Batch snowflakes into 3 depth buckets (3 fill calls instead of 95!)
    const buckets: [number, number, number][] = [
      [0, 0.52, nightBoost ? 0.34 : 0.42],
      [0.52, 0.78, nightBoost ? 0.48 : 0.58],
      [0.78, 1.05, nightBoost ? 0.62 : 0.78],
    ];
    for (let b = 0; b < buckets.length; b++) {
      const [minD, maxD, alpha] = buckets[b];
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < MAX_SNOWFLAKES; i++) {
        const f = this.snow[i];
        if (f.depth >= minD && f.depth < maxD) {
          ctx.moveTo(f.x + f.radius, f.y);
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }
    ctx.restore();
  }

  renderDynamic(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const t = p.life / p.maxLife;
      const fade = p.kind === 'smoke' ? (1 - t) * (1 - t) : 1 - t;
      ctx.globalAlpha = p.alpha * fade;
      ctx.fillStyle = p.color;

      if (p.kind === 'snow_puff' || p.kind === 'smoke') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === 'snow_puff' ? 1 - t * 0.35 : 1), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'sparkle') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const s = p.size * (1 - t * 0.4);
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.3);
        ctx.lineTo(s * 0.38, -s * 0.38);
        ctx.lineTo(s * 1.3, 0);
        ctx.lineTo(s * 0.38, s * 0.38);
        ctx.lineTo(0, s * 1.3);
        ctx.lineTo(-s * 0.38, s * 0.38);
        ctx.lineTo(-s * 1.3, 0);
        ctx.lineTo(-s * 0.38, -s * 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'shard') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.7, s * 0.4);
        ctx.lineTo(-s * 0.6, s * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
