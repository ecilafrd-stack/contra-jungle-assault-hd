import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { GAME_HEIGHT, GAME_WIDTH, VisualSettings } from './types';

interface Particle {
  sprite: Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  rotSpeed: number;
  bounceY?: number;
  additive: boolean;
}

interface Shockwave {
  gfx: Graphics;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: number;
}

interface DynamicLight {
  sprite: Sprite;
  life: number;
  maxLife: number;
  baseAlpha: number;
}

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
}

export class VfxSystem {
  public readonly worldLayer = new Container();
  public readonly glowLayer = new Container();
  public readonly lightLayer = new Container();
  public readonly weatherLayer = new Container();

  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private lights: DynamicLight[] = [];
  private rainDrops: RainDrop[] = [];
  private rainGfx = new Graphics();
  private sunbeamGfx = new Graphics();
  private mistSprites: { sprite: Sprite; baseX: number; speed: number }[] = [];

  private glowTex: Texture;
  private softCircleTex: Texture;
  private shellTex: Texture;
  private sparkTex: Texture;

  private elapsed = 0;

  constructor() {
    this.glowTex = this.createRadialTexture(128, [
      [0, 'rgba(255,255,255,1)'],
      [0.25, 'rgba(255,255,255,0.75)'],
      [0.55, 'rgba(255,255,255,0.22)'],
      [1, 'rgba(255,255,255,0)'],
    ]);

    this.softCircleTex = this.createRadialTexture(64, [
      [0, 'rgba(255,255,255,0.95)'],
      [0.6, 'rgba(255,255,255,0.6)'],
      [1, 'rgba(255,255,255,0)'],
    ]);

    this.shellTex = this.createRectTexture(10, 4, '#ffd25a');
    this.sparkTex = this.createRectTexture(14, 3, '#ffffff');

    // Setup weather: rain + diagonal volumetric sunbeams + drifting mist
    this.weatherLayer.addChild(this.sunbeamGfx);
    this.weatherLayer.addChild(this.rainGfx);

    for (let i = 0; i < 85; i++) {
      this.rainDrops.push({
        x: Math.random() * (GAME_WIDTH + 220),
        y: Math.random() * GAME_HEIGHT,
        speed: 620 + Math.random() * 340,
        len: 14 + Math.random() * 14,
      });
    }

    for (let i = 0; i < 6; i++) {
      const sp = new Sprite(this.glowTex);
      sp.anchor.set(0.5);
      sp.scale.set(5.2, 1.3);
      sp.alpha = 0.085;
      sp.tint = 0x74d8ff;
      sp.y = GAME_HEIGHT - 65 + (i % 2) * 28;
      this.weatherLayer.addChild(sp);
      this.mistSprites.push({
        sprite: sp,
        baseX: i * 280,
        speed: 18 + (i % 3) * 11,
      });
    }
  }

  private createRadialTexture(size: number, stops: [number, string][]): Texture {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const r = size / 2;
    const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return Texture.from(canvas);
  }

  private createRectTexture(w: number, h: number, color: string): Texture {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    return Texture.from(canvas);
  }

  public getGlowTexture(): Texture {
    return this.glowTex;
  }

  public spawnLight(x: number, y: number, radius: number, color: number, alpha = 0.55, duration = 0.14) {
    const sp = new Sprite(this.glowTex);
    sp.anchor.set(0.5);
    sp.x = x;
    sp.y = y;
    sp.tint = color;
    sp.blendMode = 'add';
    const scale = (radius * 2) / 128;
    sp.scale.set(scale);
    sp.alpha = alpha;
    this.lightLayer.addChild(sp);
    this.lights.push({ sprite: sp, life: duration, maxLife: duration, baseAlpha: alpha });
  }

  public spawnMuzzleFlash(x: number, y: number, angle: number, color = 0xffcf52) {
    // Additive bright flash
    const sp = new Sprite(this.glowTex);
    sp.anchor.set(0.5);
    sp.x = x;
    sp.y = y;
    sp.tint = color;
    sp.blendMode = 'add';
    sp.rotation = angle;
    this.glowLayer.addChild(sp);
    this.particles.push({
      sprite: sp,
      x,
      y,
      vx: Math.cos(angle) * 40,
      vy: Math.sin(angle) * 40,
      gravity: 0,
      drag: 0.85,
      life: 0.065,
      maxLife: 0.065,
      startScale: 0.55,
      endScale: 0.1,
      rotSpeed: 0,
      additive: true,
    });

    // Dynamic light wash on nearby world
    this.spawnLight(x, y, 130, color, 0.42, 0.075);

    // Ejected spinning brass shell casing
    const shell = new Sprite(this.shellTex);
    shell.anchor.set(0.5);
    shell.x = x - Math.cos(angle) * 14;
    shell.y = y - Math.sin(angle) * 14;
    this.worldLayer.addChild(shell);
    const dir = Math.cos(angle) >= 0 ? -1 : 1;
    this.particles.push({
      sprite: shell,
      x: shell.x,
      y: shell.y,
      vx: dir * (75 + Math.random() * 65),
      vy: -140 - Math.random() * 85,
      gravity: 680,
      drag: 0.99,
      life: 0.65,
      maxLife: 0.65,
      startScale: 1,
      endScale: 0.8,
      rotSpeed: dir * (14 + Math.random() * 10),
      additive: false,
    });
  }

  public spawnImpactSparks(x: number, y: number, color = 0xffe07d, count = 8) {
    this.spawnLight(x, y, 80, color, 0.45, 0.08);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 260;
      const sp = new Sprite(this.sparkTex);
      sp.anchor.set(0.5);
      sp.x = x;
      sp.y = y;
      sp.tint = i % 2 === 0 ? 0xffffff : color;
      sp.blendMode = 'add';
      sp.rotation = ang;
      this.glowLayer.addChild(sp);
      this.particles.push({
        sprite: sp,
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        gravity: 460,
        drag: 0.94,
        life: 0.22 + Math.random() * 0.16,
        maxLife: 0.38,
        startScale: 1.0,
        endScale: 0.15,
        rotSpeed: 0,
        additive: true,
      });
    }
  }

  public spawnExplosion(x: number, y: number, scale = 1.0, tint = 0xff6b24) {
    // Dynamic fiery illumination
    this.spawnLight(x, y, 220 * scale, tint, 0.72, 0.28);

    // Expanding shockwave ring
    const ring = new Graphics();
    this.glowLayer.addChild(ring);
    this.shockwaves.push({
      gfx: ring,
      x,
      y,
      radius: 10 * scale,
      maxRadius: 96 * scale,
      life: 0.28,
      maxLife: 0.28,
      color: 0xffd27d,
    });

    // Dark smoke billows (non-additive world layer)
    const smokeCount = Math.round(7 * scale);
    for (let i = 0; i < smokeCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 95 * scale;
      const sp = new Sprite(this.softCircleTex);
      sp.anchor.set(0.5);
      sp.tint = 0x1d2330;
      sp.alpha = 0.72;
      this.worldLayer.addChild(sp);
      this.particles.push({
        sprite: sp,
        x: x + (Math.random() - 0.5) * 16 * scale,
        y: y + (Math.random() - 0.5) * 16 * scale,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        gravity: -40,
        drag: 0.94,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        startScale: 0.7 * scale,
        endScale: 1.9 * scale,
        rotSpeed: (Math.random() - 0.5) * 2,
        additive: false,
      });
    }

    // Bright fiery plasma puffs (additive bloom layer)
    const fireCount = Math.round(12 * scale);
    for (let i = 0; i < fireCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 170 * scale;
      const sp = new Sprite(this.glowTex);
      sp.anchor.set(0.5);
      sp.tint = i < 4 ? 0xfff5c2 : tint;
      sp.blendMode = 'add';
      this.glowLayer.addChild(sp);
      this.particles.push({
        sprite: sp,
        x: x + (Math.random() - 0.5) * 12 * scale,
        y: y + (Math.random() - 0.5) * 12 * scale,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        gravity: 90,
        drag: 0.91,
        life: 0.25 + Math.random() * 0.24,
        maxLife: 0.49,
        startScale: 0.75 * scale,
        endScale: 0.08 * scale,
        rotSpeed: 0,
        additive: true,
      });
    }

    // Flying embers
    this.spawnImpactSparks(x, y, 0xffb347, Math.round(10 * scale));
  }

  public spawnWaterSplash(x: number, y: number) {
    for (let i = 0; i < 12; i++) {
      const sp = new Sprite(this.softCircleTex);
      sp.anchor.set(0.5);
      sp.tint = i % 2 === 0 ? 0xd8f8ff : 0x52c7ff;
      this.worldLayer.addChild(sp);
      this.particles.push({
        sprite: sp,
        x: x + (Math.random() - 0.5) * 20,
        y,
        vx: (Math.random() - 0.5) * 150,
        vy: -130 - Math.random() * 170,
        gravity: 640,
        drag: 0.98,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        startScale: 0.22,
        endScale: 0.05,
        rotSpeed: 0,
        additive: false,
      });
    }
  }

  public spawnBridgeDebris(x: number, y: number) {
    this.spawnExplosion(x, y, 1.35, 0xff5a1f);
    for (let i = 0; i < 10; i++) {
      const sp = new Sprite(this.createRectTexture(12, 6, i % 2 === 0 ? '#5c4033' : '#738294'));
      sp.anchor.set(0.5);
      this.worldLayer.addChild(sp);
      this.particles.push({
        sprite: sp,
        x: x + (Math.random() - 0.5) * 44,
        y: y + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 240,
        vy: -180 - Math.random() * 200,
        gravity: 780,
        drag: 0.99,
        life: 0.95,
        maxLife: 0.95,
        startScale: 1.2,
        endScale: 0.9,
        rotSpeed: (Math.random() - 0.5) * 16,
        additive: false,
      });
    }
  }

  public update(dt: number, cameraX: number, settings: VisualSettings) {
    this.elapsed += dt;

    // Layer visibility from Visual Quality Menu
    this.glowLayer.visible = settings.bloom;
    this.lightLayer.visible = settings.dynamicLighting;
    this.weatherLayer.visible = settings.weather;

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.sprite.parent?.removeChild(p.sprite);
        p.sprite.destroy();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.sprite.x = p.x;
      p.sprite.y = p.y;
      p.sprite.rotation += p.rotSpeed * dt;

      const t = 1 - p.life / p.maxLife;
      const s = p.startScale + (p.endScale - p.startScale) * t;
      p.sprite.scale.set(s);
      p.sprite.alpha = Math.max(0, 1 - t * t);
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        sw.gfx.parent?.removeChild(sw.gfx);
        sw.gfx.destroy();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = 1 - sw.life / sw.maxLife;
      sw.radius = 10 + (sw.maxRadius - 10) * (1 - Math.pow(1 - t, 3));
      sw.gfx.clear();
      sw.gfx.circle(sw.x, sw.y, sw.radius);
      sw.gfx.stroke({ width: Math.max(1, 5 * (1 - t)), color: sw.color, alpha: (1 - t) * 0.85 });
    }

    // Update dynamic lights
    for (let i = this.lights.length - 1; i >= 0; i--) {
      const l = this.lights[i];
      l.life -= dt;
      if (l.life <= 0) {
        l.sprite.parent?.removeChild(l.sprite);
        l.sprite.destroy();
        this.lights.splice(i, 1);
        continue;
      }
      l.sprite.alpha = l.baseAlpha * (l.life / l.maxLife);
    }

    // Update weather (screen-space)
    if (settings.weather) {
      // Diagonal warm twilight god-rays
      this.sunbeamGfx.clear();
      for (let i = 0; i < 4; i++) {
        const bx = ((i * 390 - cameraX * 0.14) % (GAME_WIDTH + 400) + (GAME_WIDTH + 400)) % (GAME_WIDTH + 400) - 200;
        const shimmer = 0.035 + Math.sin(this.elapsed * 0.9 + i * 1.7) * 0.015;
        this.sunbeamGfx.poly([
          bx, 0,
          bx + 120, 0,
          bx - 140, GAME_HEIGHT,
          bx - 280, GAME_HEIGHT,
        ]);
        this.sunbeamGfx.fill({ color: 0xffc778, alpha: shimmer });
      }

      // Slanted tropical rain streaks
      this.rainGfx.clear();
      for (const r of this.rainDrops) {
        r.y += r.speed * dt;
        r.x -= r.speed * 0.24 * dt;
        if (r.y > GAME_HEIGHT + 20) {
          r.y = -20;
          r.x = Math.random() * (GAME_WIDTH + 260);
        }
        if (r.x < -40) {
          r.x = GAME_WIDTH + 180;
        }
        this.rainGfx.moveTo(r.x, r.y);
        this.rainGfx.lineTo(r.x - r.len * 0.24, r.y + r.len);
      }
      this.rainGfx.stroke({ width: 1.2, color: 0xa6e4ff, alpha: 0.24 });

      // Drifting low river mist
      for (const m of this.mistSprites) {
        const mx = ((m.baseX - cameraX * 0.35 - this.elapsed * m.speed) % (GAME_WIDTH + 520) + (GAME_WIDTH + 520)) % (GAME_WIDTH + 520) - 260;
        m.sprite.x = mx;
      }
    }
  }

  public clearTransient() {
    for (const p of this.particles) {
      p.sprite.parent?.removeChild(p.sprite);
      p.sprite.destroy();
    }
    this.particles = [];
    for (const sw of this.shockwaves) {
      sw.gfx.parent?.removeChild(sw.gfx);
      sw.gfx.destroy();
    }
    this.shockwaves = [];
    for (const l of this.lights) {
      l.sprite.parent?.removeChild(l.sprite);
      l.sprite.destroy();
    }
    this.lights = [];
  }
}
