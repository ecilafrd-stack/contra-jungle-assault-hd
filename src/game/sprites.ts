import { Container, Graphics, Sprite, Text, TextStyle, Texture } from 'pixi.js';
import { PickupType, PlatformDef, WaterZoneDef } from './types';

// ==================== TERRAIN & ENVIRONMENT BUILDERS ====================

export function createPlatformVisual(p: PlatformDef): Container {
  const c = new Container();
  c.x = p.x;
  c.y = p.y;

  const g = new Graphics();

  if (p.style === 'grass') {
    // Deep cliff rock body beneath grass deck
    g.roundRect(0, 8, p.w, Math.max(p.h - 6, 26), 6);
    g.fill({ color: 0x1a222d });
    g.stroke({ width: 1.5, color: 0x2e3b4e, alpha: 0.7 });

    // Stratified rock shadow accents
    for (let rx = 18; rx < p.w - 28; rx += 64) {
      g.roundRect(rx, 14, 42, Math.max(10, p.h - 20), 4);
      g.fill({ color: 0x121822, alpha: 0.75 });
    }

    // Lush emerald moss/grass cap with sunlit top edge
    g.roundRect(-2, 0, p.w + 4, 13, 5);
    g.fill({ color: 0x1e5c3a });
    g.roundRect(0, 0, p.w, 6, 3);
    g.fill({ color: 0x43b562 });

    // Hanging jungle foliage tufts & grass blades
    for (let gx = 10; gx < p.w - 10; gx += 26) {
      const tuftH = 5 + ((gx * 17) % 8);
      g.poly([gx, 10, gx + 6, 10 + tuftH, gx + 12, 10]);
      g.fill({ color: 0x277346 });
      g.poly([gx + 4, 0, gx + 7, -5, gx + 10, 0]);
      g.fill({ color: 0x5bd978 });
    }
  } else if (p.style === 'rock') {
    g.roundRect(0, 0, p.w, p.h, 6);
    g.fill({ color: 0x1d2531 });
    g.stroke({ width: 2, color: 0x38485e });
    // Top moss trim
    g.roundRect(0, 0, p.w, 8, 3);
    g.fill({ color: 0x2f7d4b });
    // Faceted rock blocks
    for (let rx = 16; rx < p.w - 40; rx += 84) {
      g.roundRect(rx, 18, 62, 34, 5);
      g.fill({ color: 0x141a24, alpha: 0.85 });
      g.roundRect(rx + 2, 18, 58, 5, 2);
      g.fill({ color: 0x3b4d63, alpha: 0.45 });
    }
  } else if (p.style === 'steel') {
    // High-tech fortress steel catwalk
    g.roundRect(0, 0, p.w, p.h, 4);
    g.fill({ color: 0x263142 });
    g.stroke({ width: 2, color: 0x5c7394 });
    // Highlight top rail
    g.rect(2, 2, p.w - 4, 4);
    g.fill({ color: 0x8fb0d8, alpha: 0.7 });
    // Truss crossbars & amber rivets
    for (let sx = 12; sx < p.w - 16; sx += 28) {
      g.moveTo(sx, 6);
      g.lineTo(sx + 16, p.h - 4);
      g.moveTo(sx + 16, 6);
      g.lineTo(sx, p.h - 4);
      g.stroke({ width: 1.5, color: 0x141b26, alpha: 0.8 });
      g.circle(sx + 8, 5, 1.8);
      g.fill({ color: 0xffb84d });
    }
  }

  c.addChild(g);
  return c;
}

export function createBridgeSegmentVisual(w: number): Container {
  const c = new Container();
  const g = new Graphics();

  // Suspension cables / guard rails
  g.moveTo(0, -16);
  g.lineTo(w, -16);
  g.stroke({ width: 2, color: 0x7c8ea6 });
  g.rect(4, -18, 5, 22);
  g.rect(w - 9, -18, 5, 22);
  g.fill({ color: 0x4c5b70 });

  // Heavy steel & timber deck
  g.roundRect(0, 0, w, 20, 3);
  g.fill({ color: 0x523728 });
  g.stroke({ width: 2, color: 0x2a1b13 });

  // Planks + metallic rim
  for (let px = 8; px < w - 4; px += 16) {
    g.moveTo(px, 2);
    g.lineTo(px, 18);
    g.stroke({ width: 1.5, color: 0x2a1b13 });
  }
  g.rect(0, 0, w, 4);
  g.fill({ color: 0x996b4d });

  // Underside explosive charge indicator (subtle pulsing red LED)
  g.circle(w / 2, 12, 3.5);
  g.fill({ color: 0xff3b4e });

  c.addChild(g);
  return c;
}

export function drawWaterLayer(g: Graphics, zones: WaterZoneDef[], time: number) {
  g.clear();
  for (const z of zones) {
    // Deep water body
    g.rect(z.x, z.y, z.w, z.h);
    g.fill({ color: 0x0a3859, alpha: 0.86 });

    // Shimmering mid reflection band
    g.rect(z.x, z.y, z.w, 16);
    g.fill({ color: 0x1d7ca8, alpha: 0.6 });

    // Animated wave crests
    for (let wx = z.x; wx < z.x + z.w; wx += 24) {
      const waveY = z.y + Math.sin(time * 4.5 + wx * 0.05) * 3;
      g.moveTo(wx, waveY);
      g.lineTo(wx + 16, waveY + Math.cos(time * 3.8 + wx * 0.04) * 2);
    }
    g.stroke({ width: 2.2, color: 0x7ce6ff, alpha: 0.8 });

    // Warm sunset shimmer highlights on water
    for (let sx = z.x + 12; sx < z.x + z.w - 20; sx += 58) {
      const shimmerW = 14 + Math.sin(time * 3 + sx) * 7;
      g.roundRect(sx, z.y + 8 + ((sx * 7) % 14), shimmerW, 2.5, 2);
      g.fill({ color: 0xffc875, alpha: 0.35 });
    }
  }
}

export function createMidParallaxJungle(levelWidth: number): Container {
  const c = new Container();
  const g = new Graphics();

  // Layered silhouette jungle trees, hanging vines, and ancient ruins
  for (let x = -100; x < levelWidth * 0.65; x += 170) {
    const h = 230 + ((x * 37) % 160);
    const trunkW = 24 + ((x * 13) % 18);
    // Trunk
    g.rect(x, 660 - h, trunkW, h + 100);
    g.fill({ color: 0x0b1624, alpha: 0.85 });

    // Canopy clusters
    g.circle(x + trunkW * 0.5, 660 - h, 68 + ((x * 19) % 30));
    g.circle(x - 36, 660 - h + 26, 48);
    g.circle(x + trunkW + 34, 660 - h + 22, 52);
    g.fill({ color: 0x0d212e, alpha: 0.88 });

    // Rim highlight on top of canopy (twilight glow)
    g.arc(x + trunkW * 0.5, 660 - h, 64, Math.PI * 1.1, Math.PI * 1.85);
    g.stroke({ width: 3, color: 0x2b6e68, alpha: 0.35 });
  }

  c.addChild(g);
  return c;
}

// ==================== PLAYER COMMANDO HD RIG ====================

export class PlayerVisual {
  public readonly container = new Container();
  private fxGfx = new Graphics();
  private bodyGfx = new Graphics();
  private hdSprite = new Sprite();
  private barrierGlow: Sprite;
  private hasHdTexture = false;
  private targetHeight = 82;

  constructor(glowTex: Texture) {
    this.barrierGlow = new Sprite(glowTex);
    this.barrierGlow.anchor.set(0.5);
    this.barrierGlow.tint = 0x36f5ff;
    this.barrierGlow.blendMode = 'add';
    this.barrierGlow.scale.set(1.45);
    this.barrierGlow.visible = false;

    this.hdSprite.anchor.set(0.5, 1.0);
    this.hdSprite.visible = false;

    this.container.addChild(this.barrierGlow);
    this.container.addChild(this.fxGfx);
    this.container.addChild(this.hdSprite);
    this.container.addChild(this.bodyGfx);
  }

  public setHeroTexture(tex: Texture | undefined, displayHeight = 82) {
    this.targetHeight = displayHeight;
    if (tex) {
      this.hdSprite.texture = tex;
      this.hasHdTexture = true;
      this.hdSprite.visible = true;
      this.bodyGfx.visible = false;
    } else {
      this.hasHdTexture = false;
      this.hdSprite.visible = false;
      this.bodyGfx.visible = true;
    }
  }

  public render(params: {
    facing: 1 | -1;
    aimAngle: number;
    runPhase: number;
    isMoving: boolean;
    isJumping: boolean;
    isProne: boolean;
    inWater: boolean;
    isDashing?: boolean;
    isHovering?: boolean;
    accentColor?: number;
    jumpSpin: number;
    time: number;
    invulnTimer: number;
    barrierTimer: number;
    recoil: number;
  }) {
    const fx = this.fxGfx;
    fx.clear();

    if (params.invulnTimer > 0 && Math.floor(params.invulnTimer * 18) % 2 === 0) {
      this.container.alpha = 0.48;
    } else {
      this.container.alpha = 1;
    }

    if (params.barrierTimer > 0) {
      this.barrierGlow.visible = true;
      this.barrierGlow.y = params.isProne ? -22 : -44;
      this.barrierGlow.alpha = 0.48 + Math.sin(params.time * 16) * 0.2;
      const pulse = 1.35 + Math.sin(params.time * 12) * 0.12;
      this.barrierGlow.scale.set(pulse);
    } else {
      this.barrierGlow.visible = false;
    }

    if (this.hasHdTexture) {
      const f = params.facing;
      const baseScale = this.targetHeight / Math.max(1, this.hdSprite.texture.height);
      const accent = params.accentColor ?? 0x2cf3ff;

      // Ground contact shadow
      if (!params.isJumping && !params.inWater) {
        fx.ellipse(0, -1, params.isProne ? 34 : 22, 4.5);
        fx.fill({ color: 0x040812, alpha: 0.55 });
      }

      // Dash speed lines & glow
      if (params.isDashing) {
        for (let i = 0; i < 3; i++) {
          fx.moveTo(-f * (16 + i * 14), -22 - i * 16);
          fx.lineTo(-f * (48 + i * 16), -22 - i * 16);
        }
        fx.stroke({ width: 3.5, color: accent, alpha: 0.85, cap: 'round' });
      }

      // Hover Jet thruster flames (Lucia / Stanley / Probotector)
      if (params.isHovering) {
        const flameH = 22 + Math.sin(params.time * 38) * 8;
        fx.poly([-f * 14 - 7, -14, -f * 14, -14 + flameH, -f * 14 + 7, -14]);
        fx.fill({ color: 0x2cf3ff, alpha: 0.9 });
        fx.poly([-f * 14 - 3, -14, -f * 14, -14 + flameH * 0.65, -f * 14 + 3, -14]);
        fx.fill({ color: 0xffffff });
      }

      // Somersault jump motion arc
      if (params.isJumping && !params.isHovering) {
        fx.circle(0, -38, 34);
        fx.stroke({ width: 3, color: accent, alpha: 0.42 });
        fx.arc(0, -38, 28, params.jumpSpin, params.jumpSpin + Math.PI * 1.25);
        fx.stroke({ width: 3.5, color: 0xffffff, alpha: 0.65 });
      }

      // Water ripple foam collar
      if (params.inWater) {
        fx.ellipse(0, -4, 26 + Math.sin(params.time * 8) * 3.5, 6.5);
        fx.fill({ color: 0x3db9eb, alpha: 0.35 });
        fx.ellipse(0, -4, 24 + Math.sin(params.time * 8) * 3, 5.5);
        fx.stroke({ width: 2.5, color: 0xb8f6ff, alpha: 0.9 });
      }

      // Crisp aim laser-dot indicator for 8-way feedback
      const aimOriginY = params.isProne ? -22 : params.inWater ? -32 : -46;
      const aimDist = 48;
      const aimX = Math.cos(params.aimAngle) * aimDist;
      const aimY = aimOriginY + Math.sin(params.aimAngle) * aimDist;
      fx.circle(aimX, aimY, 3.2);
      fx.fill({ color: accent, alpha: 0.75 });
      fx.circle(aimX, aimY, 1.5);
      fx.fill({ color: 0xffffff, alpha: 0.95 });

      // Position & animate HD Sprite
      if (params.isJumping && !params.isHovering) {
        this.hdSprite.anchor.set(0.5, 0.5);
        this.hdSprite.x = 0;
        this.hdSprite.y = -38;
        this.hdSprite.scale.set(f * baseScale * 0.78, baseScale * 0.78);
        this.hdSprite.rotation = params.jumpSpin;
      } else if (params.isProne) {
        this.hdSprite.anchor.set(0.5, 1.0);
        this.hdSprite.x = -f * params.recoil * 4;
        this.hdSprite.y = 2;
        this.hdSprite.scale.set(f * baseScale * 1.12, baseScale * 0.62);
        this.hdSprite.rotation = f * 0.16;
      } else {
        const strideBob = params.isMoving ? Math.abs(Math.sin(params.runPhase)) * 5.5 : Math.sin(params.time * 3.2) * 1.4;
        const runTilt = params.isMoving ? f * (0.06 + Math.sin(params.runPhase) * 0.045) : 0;
        const stretchY = params.isMoving ? 1 + Math.cos(params.runPhase * 2) * 0.035 : 1 + Math.sin(params.time * 3.2) * 0.012;
        // Subtle pitch toward upward/downward aim
        const relAimY = Math.sin(params.aimAngle);
        const aimTilt = f * relAimY * 0.12;

        this.hdSprite.anchor.set(0.5, 1.0);
        this.hdSprite.x = -Math.cos(params.aimAngle) * params.recoil * 4.5;
        this.hdSprite.y = (params.inWater ? 18 : 0) - strideBob;
        this.hdSprite.scale.set(f * baseScale, baseScale * stretchY);
        this.hdSprite.rotation = params.isDashing ? f * 0.22 : runTilt + aimTilt;
      }

      this.hdSprite.tint = params.recoil > 0.4 ? 0xfff4d6 : 0xffffff;
      return;
    }

    const g = this.bodyGfx;
    g.clear();

    const f = params.facing;

    // ==================== SOMERSAULT JUMP POSE ====================
    if (params.isJumping) {
      g.save();
      g.translateTransform(0, -34);
      g.rotateTransform(params.jumpSpin);

      // High-energy motion blur rings
      g.circle(0, 0, 26);
      g.stroke({ width: 3.5, color: 0x5be8ff, alpha: 0.45 });
      g.arc(0, 0, 22, 0, Math.PI * 1.35);
      g.stroke({ width: 2.5, color: 0xffffff, alpha: 0.6 });

      // Tucked armored commando body
      g.circle(0, 0, 18);
      g.fill({ color: 0x163c7d });
      g.stroke({ width: 2, color: 0x091324 });

      // Muscular back & shoulder highlight
      g.arc(0, 0, 17, -Math.PI * 0.85, Math.PI * 0.25);
      g.fill({ color: 0xe3a072 });
      g.arc(-3, -4, 10, -Math.PI * 0.8, 0);
      g.fill({ color: 0xf7c59c, alpha: 0.65 });

      // Tactical boots tucked
      g.roundRect(6, 4, 12, 8, 3);
      g.fill({ color: 0x1f2733 });
      g.stroke({ width: 1.2, color: 0x54647d });

      // Flowing crimson headband whip
      g.arc(0, 0, 20, 0.15, 2.1);
      g.stroke({ width: 4.5, color: 0xff2238, cap: 'round' });

      // Tucked assault rifle
      g.roundRect(-18, -5, 34, 7, 2.5);
      g.fill({ color: 0x263447 });
      g.stroke({ width: 1.4, color: 0x8ea9cc });
      g.rect(6, -3, 10, 3);
      g.fill({ color: 0xcbe0fa });
      g.restore();
      return;
    }

    // ==================== PRONE TACTICAL POSE ====================
    if (params.isProne) {
      // Ground shadow
      g.ellipse(0, -1, 34, 4);
      g.fill({ color: 0x050912, alpha: 0.5 });

      // Stretched tactical trousers + knee pad + combat boots
      const legStart = f === 1 ? -40 : 12;
      g.roundRect(legStart, -13, 28, 12, 4);
      g.fill({ color: 0x1c4b9e });
      g.stroke({ width: 1.6, color: 0x0a162b });
      // Knee pad
      g.roundRect(f === 1 ? -26 : 20, -12, 7, 10, 2);
      g.fill({ color: 0x283344 });
      // Lugged combat boot
      g.roundRect(f === 1 ? -46 : 34, -14, 12, 13, 3);
      g.fill({ color: 0x1c222c });
      g.stroke({ width: 1.4, color: 0x4b5c75 });

      // Muscular torso + tactical belt
      g.roundRect(f === 1 ? -14 : -14, -21, 28, 16, 6);
      g.fill({ color: 0xdf9b6c });
      g.stroke({ width: 1.6, color: 0x26140c });
      g.roundRect(f === 1 ? -10 : -8, -19, 18, 6, 3);
      g.fill({ color: 0xf7c59c, alpha: 0.6 });
      // Bandolier
      g.moveTo(-10 * f, -20);
      g.lineTo(10 * f, -8);
      g.stroke({ width: 4.5, color: 0x2c3442 });

      // Head + sculpted face + flowing headband
      const headX = f * 17;
      g.circle(headX, -21, 10);
      g.fill({ color: 0xeab084 });
      g.stroke({ width: 1.6, color: 0x26140c });
      // Spiky dark hair
      g.arc(headX, -23, 10.2, Math.PI * 1.05, Math.PI * 1.95);
      g.fill({ color: 0x211610 });
      // Eye glint
      g.rect(headX + f * 3, -22, 3, 2);
      g.fill({ color: 0x111722 });
      // Red headband + tails
      g.roundRect(headX - 10, -28, 20, 5, 2);
      g.fill({ color: 0xff1e38 });
      const wave = Math.sin(params.time * 13) * 3.5;
      g.moveTo(headX - f * 9, -26);
      g.lineTo(headX - f * 24, -29 + wave);
      g.moveTo(headX - f * 9, -24);
      g.lineTo(headX - f * 20, -21 - wave * 0.6);
      g.stroke({ width: 3.5, color: 0xff1e38, cap: 'round' });

      // Extended Heavy Rifle
      const gunX = f * (24 - params.recoil * 5);
      g.save();
      g.translateTransform(gunX, -15);
      if (f === -1) g.scaleTransform(-1, 1);
      g.roundRect(-8, -5, 40, 9, 2.5);
      g.fill({ color: 0x273547 });
      g.stroke({ width: 1.5, color: 0x8ea9cc });
      g.rect(10, 4, 7, 8);
      g.fill({ color: 0x18202c });
      g.rect(22, -4, 12, 3.5);
      g.fill({ color: 0xcbe0fa });
      g.circle(16, -6.5, 2.2);
      g.fill({ color: 0x2cf3ff });
      g.restore();
      return;
    }

    // ==================== STANDING / RUNNING / WADING ====================
    const stride = params.isMoving ? Math.sin(params.runPhase) : 0;
    const strideCos = params.isMoving ? Math.cos(params.runPhase) : 0;
    const bob = params.isMoving ? Math.abs(strideCos) * 3.5 : Math.sin(params.time * 3.2) * 1.1;
    const torsoY = (params.inWater ? -28 : -48) - bob;

    if (!params.inWater) {
      // Ground shadow
      g.ellipse(0, -1, 18, 4);
      g.fill({ color: 0x050912, alpha: 0.45 });

      // Articulated Back Leg (hip -> knee -> boot)
      const backHipX = -f * 2;
      const backHipY = torsoY + 22;
      const backKneeX = backHipX - stride * 9 + f * 3;
      const backKneeY = backHipY + 13 - Math.max(0, -strideCos) * 5;
      const backFootX = backHipX - stride * 16;
      const backFootY = -5 - Math.max(0, -strideCos) * 6;

      g.moveTo(backHipX, backHipY);
      g.lineTo(backKneeX, backKneeY);
      g.lineTo(backFootX, backFootY);
      g.stroke({ width: 11, color: 0x0a162b, cap: 'round', join: 'round' });
      g.moveTo(backHipX, backHipY);
      g.lineTo(backKneeX, backKneeY);
      g.lineTo(backFootX, backFootY);
      g.stroke({ width: 8.5, color: 0x133878, cap: 'round', join: 'round' });
      // Back boot
      g.roundRect(backFootX - 6 + f * 2, backFootY - 4, 14, 9, 3);
      g.fill({ color: 0x1b222c });
      g.stroke({ width: 1.4, color: 0x4b5c75 });

      // Articulated Front Leg (hip -> knee -> boot)
      const frontHipX = f * 2;
      const frontHipY = torsoY + 22;
      const frontKneeX = frontHipX + stride * 10 + f * 4;
      const frontKneeY = frontHipY + 13 - Math.max(0, strideCos) * 5;
      const frontFootX = frontHipX + stride * 16;
      const frontFootY = -5 - Math.max(0, strideCos) * 6;

      g.moveTo(frontHipX, frontHipY);
      g.lineTo(frontKneeX, frontKneeY);
      g.lineTo(frontFootX, frontFootY);
      g.stroke({ width: 11.5, color: 0x0a162b, cap: 'round', join: 'round' });
      g.moveTo(frontHipX, frontHipY);
      g.lineTo(frontKneeX, frontKneeY);
      g.lineTo(frontFootX, frontFootY);
      g.stroke({ width: 9, color: 0x225cc2, cap: 'round', join: 'round' });
      // Tactical knee pad
      g.circle(frontKneeX, frontKneeY, 4.5);
      g.fill({ color: 0x2b3648 });
      g.stroke({ width: 1, color: 0x7085a6 });
      // Front combat boot with steel toe highlight
      g.roundRect(frontFootX - 6 + f * 2, frontFootY - 4, 15, 9.5, 3);
      g.fill({ color: 0x26303d });
      g.stroke({ width: 1.4, color: 0x677c9c });
      g.rect(frontFootX + (f === 1 ? 4 : -4), frontFootY - 2, 4, 3);
      g.fill({ color: 0x9bb2d4, alpha: 0.7 });
    } else {
      // Animated water foam collar
      g.ellipse(0, -4, 22 + Math.sin(params.time * 8) * 3.5, 6);
      g.fill({ color: 0x3db9eb, alpha: 0.35 });
      g.ellipse(0, -4, 20 + Math.sin(params.time * 8) * 3, 5);
      g.stroke({ width: 2.5, color: 0xb8f6ff, alpha: 0.85 });
    }

    // Tactical Utility Belt with Pouches & Gold Buckle
    g.roundRect(-12, torsoY + 17, 24, 7, 2.5);
    g.fill({ color: 0x262d38 });
    g.stroke({ width: 1.4, color: 0x0b1018 });
    g.rect(-10, torsoY + 18, 5, 5);
    g.rect(5, torsoY + 18, 5, 5);
    g.fill({ color: 0x3b485c });
    g.rect(-3.5, torsoY + 18, 7, 5);
    g.fill({ color: 0xffcf52 });

    // Sculpted Muscular Torso (Bill Rizer classic HD look)
    g.roundRect(-12, torsoY - 6, 24, 24, 7);
    g.fill({ color: 0xd99262 });
    g.stroke({ width: 1.8, color: 0x26140c });
    // Sunlit chest / deltoid muscle highlight
    g.roundRect(f === 1 ? -4 : -10, torsoY - 4, 13, 13, 4);
    g.fill({ color: 0xf5be92, alpha: 0.72 });
    // Abs & oblique definition
    g.roundRect(f === 1 ? -1 : -7, torsoY + 9, 8, 7, 2);
    g.fill({ color: 0xb87246, alpha: 0.65 });

    // Diagonal Ammo Bandolier with Brass Cartridges
    g.moveTo(-10 * f, torsoY - 5);
    g.lineTo(10 * f, torsoY + 17);
    g.stroke({ width: 5.5, color: 0x212936 });
    for (let bi = 0; bi < 4; bi++) {
      const bt = 0.2 + bi * 0.2;
      const bx = -10 * f + 20 * f * bt;
      const by = torsoY - 5 + 22 * bt;
      g.circle(bx, by, 1.8);
      g.fill({ color: 0xffd166 });
    }

    // Sculpted Head + Face + Spiky Hair + Flowing Red Headband
    const headY = torsoY - 15;
    g.circle(0, headY, 10.5);
    g.fill({ color: 0xe6a678 });
    g.stroke({ width: 1.8, color: 0x26140c });
    // Cheek highlight
    g.circle(f * 3, headY + 1, 5);
    g.fill({ color: 0xf7c59c, alpha: 0.5 });
    // Determined brow & eye
    g.rect(f === 1 ? 2 : -7, headY - 1, 5, 2.5);
    g.fill({ color: 0x1a1412 });
    g.rect(f === 1 ? 4 : -6, headY, 2, 1.5);
    g.fill({ color: 0xffffff });
    // Spiky dark hair silhouette
    g.poly([
      -10, headY - 4,
      -12, headY - 11,
      -5, headY - 13,
      0, headY - 15,
      6, headY - 13,
      11, headY - 10,
      10, headY - 4,
    ]);
    g.fill({ color: 0x241710 });
    g.stroke({ width: 1.2, color: 0x0e0907 });

    // Iconic Red Headband + 2-segment flowing physics ribbons
    g.roundRect(-11, headY - 6, 22, 5.2, 2);
    g.fill({ color: 0xff1e38 });
    g.rect(-9, headY - 5.5, 18, 1.8);
    g.fill({ color: 0xff7586, alpha: 0.65 });

    const wave1 = Math.sin(params.time * 14) * 4.5;
    const wave2 = Math.cos(params.time * 11) * 3.5;
    g.moveTo(-f * 10, headY - 3.5);
    g.lineTo(-f * 19, headY - 6 + wave1 * 0.6);
    g.lineTo(-f * 27, headY - 4 + wave1);
    g.moveTo(-f * 10, headY - 2);
    g.lineTo(-f * 17, headY + 1 + wave2 * 0.5);
    g.lineTo(-f * 23, headY + 3 + wave2);
    g.stroke({ width: 3.5, color: 0xff1e38, cap: 'round', join: 'round' });

    // Aimed Heavy Contra Pulse/Assault Rifle + Muscular Arms (all 8 directions!)
    const shoulderY = torsoY + 3;
    const recoilOffset = params.recoil * 5.5;

    g.save();
    g.translateTransform(0, shoulderY);
    g.rotateTransform(params.aimAngle);

    // Muscular bicep & forearm gripping rifle
    g.roundRect(0 - recoilOffset, -4, 22, 8.5, 4);
    g.fill({ color: 0xe3a072 });
    g.stroke({ width: 1.5, color: 0x26140c });
    g.roundRect(4 - recoilOffset, -3, 14, 3.5, 2);
    g.fill({ color: 0xf7c59c, alpha: 0.6 });

    // Heavy Detailed Assault Rifle
    // Stock & Receiver
    g.roundRect(4 - recoilOffset, -6.5, 38, 10, 2.5);
    g.fill({ color: 0x263447 });
    g.stroke({ width: 1.5, color: 0x0b111c });
    // Metallic upper rail highlight
    g.rect(6 - recoilOffset, -5.5, 32, 3);
    g.fill({ color: 0x7c97ba });
    // Curved Magazine
    g.poly([
      16 - recoilOffset, 3,
      23 - recoilOffset, 3,
      25 - recoilOffset, 13,
      18 - recoilOffset, 13,
    ]);
    g.fill({ color: 0x17202e });
    g.stroke({ width: 1.2, color: 0x4c607d });
    // Barrel & Muzzle Brake
    g.rect(36 - recoilOffset, -4.5, 11, 5);
    g.fill({ color: 0xb7cde8 });
    g.rect(44 - recoilOffset, -5.5, 4, 7);
    g.fill({ color: 0x3b4d68 });
    // Glowing Cyan Holo-Sight
    g.roundRect(14 - recoilOffset, -10, 10, 4, 1.5);
    g.fill({ color: 0x1b2433 });
    g.circle(19 - recoilOffset, -8, 1.8);
    g.fill({ color: 0x2cf3ff });

    g.restore();

    if (params.recoil > 0.35) {
      const cos = Math.cos(params.aimAngle);
      const sin = Math.sin(params.aimAngle);
      g.circle(cos * 46, shoulderY + sin * 46, 5.5);
      g.fill({ color: 0xfff3b0, alpha: 0.9 });
    }
  }
}

// ==================== UPGRADED HD ENEMY VISUALS ====================

export class HdEnemyVisual {
  public readonly container = new Container();
  private sprite = new Sprite();
  private overlayGfx = new Graphics();
  private hasTexture = false;
  private targetHeight: number;
  private baseFacingLeft: boolean;

  constructor(tex: Texture | undefined, targetHeight: number, baseFacingLeft = false) {
    this.targetHeight = targetHeight;
    this.baseFacingLeft = baseFacingLeft;
    this.sprite.anchor.set(0.5, 1.0);
    if (tex) {
      this.sprite.texture = tex;
      this.hasTexture = true;
      this.sprite.visible = true;
    } else {
      this.sprite.visible = false;
    }
    this.container.addChild(this.sprite);
    this.container.addChild(this.overlayGfx);
  }

  public getFallbackGfx(): Graphics {
    return this.overlayGfx;
  }

  public hasHdTexture(): boolean {
    return this.hasTexture;
  }

  public renderRunner(facing: 1 | -1, phase: number, flash: boolean) {
    this.overlayGfx.clear();
    if (!this.hasTexture) {
      drawRunnerVisual(this.overlayGfx, facing, phase, flash);
      return;
    }
    const baseScale = this.targetHeight / Math.max(1, this.sprite.texture.height);
    const bob = Math.abs(Math.sin(phase)) * 5;
    this.overlayGfx.ellipse(0, -1, 18, 4);
    this.overlayGfx.fill({ color: 0x050912, alpha: 0.5 });

    this.sprite.y = -bob;
    this.sprite.scale.set(facing * baseScale, baseScale * (1 + Math.cos(phase * 2) * 0.03));
    this.sprite.rotation = facing * (0.05 + Math.sin(phase) * 0.05);
    this.sprite.tint = flash ? 0xff9999 : 0xffffff;
  }

  public renderSniper(facing: 1 | -1, aimAngle: number, flash: boolean, telegraph: boolean) {
    this.overlayGfx.clear();
    if (!this.hasTexture) {
      drawSniperVisual(this.overlayGfx, facing, aimAngle, flash, telegraph);
      return;
    }
    const baseScale = this.targetHeight / Math.max(1, this.sprite.texture.height);
    this.overlayGfx.ellipse(0, -1, 20, 4);
    this.overlayGfx.fill({ color: 0x050912, alpha: 0.5 });

    this.sprite.y = 0;
    this.sprite.scale.set(facing * baseScale, baseScale);
    this.sprite.rotation = facing * Math.sin(aimAngle) * 0.1;
    this.sprite.tint = flash ? 0xff9999 : 0xffffff;

    // Red sniper laser-sight telegraph right before firing!
    if (telegraph) {
      const ox = facing * 26;
      const oy = -46;
      this.overlayGfx.moveTo(ox, oy);
      this.overlayGfx.lineTo(ox + Math.cos(aimAngle) * 320, oy + Math.sin(aimAngle) * 320);
      this.overlayGfx.stroke({ width: 2, color: 0xff2a42, alpha: 0.6 });
    }
  }

  public renderTurret(aimAngle: number, flash: boolean, time: number) {
    this.overlayGfx.clear();
    if (!this.hasTexture) {
      drawTurretVisual(this.overlayGfx, aimAngle, flash, time);
      return;
    }
    const baseScale = this.targetHeight / Math.max(1, this.sprite.texture.height);
    const faceRight = Math.cos(aimAngle) >= 0;
    const flipX = this.baseFacingLeft ? (faceRight ? -1 : 1) : (faceRight ? 1 : -1);

    this.sprite.y = 4;
    this.sprite.scale.set(flipX * baseScale, baseScale);
    this.sprite.tint = flash ? 0xffc278 : 0xffffff;

    // Pulsing crimson scanner core overlay
    const pulse = 0.55 + Math.sin(time * 9) * 0.35;
    this.overlayGfx.circle(0, -32, 5.5);
    this.overlayGfx.fill({ color: 0xff2a42, alpha: pulse });
  }
}

export function drawRunnerVisual(g: Graphics, facing: 1 | -1, phase: number, flash: boolean) {
  g.clear();
  const stride = Math.sin(phase);
  const strideCos = Math.cos(phase);
  const f = facing;

  // Ground shadow
  g.ellipse(0, -1, 16, 3.5);
  g.fill({ color: 0x050912, alpha: 0.45 });

  // Articulated sprinting legs
  const hipY = -24;
  const bKneeX = -stride * 9 + f * 3;
  const bKneeY = -12 - Math.max(0, -strideCos) * 4;
  const bFootX = -stride * 15;
  const bFootY = -3 - Math.max(0, -strideCos) * 5;

  const fKneeX = stride * 9 + f * 3;
  const fKneeY = -12 - Math.max(0, strideCos) * 4;
  const fFootX = stride * 15;
  const fFootY = -3 - Math.max(0, strideCos) * 5;

  g.moveTo(0, hipY);
  g.lineTo(bKneeX, bKneeY);
  g.lineTo(bFootX, bFootY);
  g.stroke({ width: 9, color: 0x0b101a, cap: 'round', join: 'round' });
  g.moveTo(0, hipY);
  g.lineTo(bKneeX, bKneeY);
  g.lineTo(bFootX, bFootY);
  g.stroke({ width: 6.5, color: flash ? 0xffffff : 0x263142, cap: 'round', join: 'round' });

  g.moveTo(0, hipY);
  g.lineTo(fKneeX, fKneeY);
  g.lineTo(fFootX, fFootY);
  g.stroke({ width: 9.5, color: 0x0b101a, cap: 'round', join: 'round' });
  g.moveTo(0, hipY);
  g.lineTo(fKneeX, fKneeY);
  g.lineTo(fFootX, fFootY);
  g.stroke({ width: 7, color: flash ? 0xffffff : 0x3b4b63, cap: 'round', join: 'round' });

  // Armored Red-Falcon Combat Torso (leaning forward into sprint)
  g.roundRect(-11, -46, 22, 24, 6);
  g.fill({ color: flash ? 0xffffff : 0xc91e34 });
  g.stroke({ width: 1.8, color: 0x160a10 });
  // Chest armor plate highlight
  g.roundRect(f === 1 ? -4 : -9, -44, 13, 12, 3);
  g.fill({ color: flash ? 0xffffff : 0xff4d61, alpha: 0.7 });
  // Shoulder pauldron
  g.circle(-f * 4, -41, 6.5);
  g.fill({ color: flash ? 0xffffff : 0x334054 });
  g.stroke({ width: 1.4, color: 0x0e1420 });

  // Tactical Helmet + Glowing Amber Visor
  g.circle(f * 2, -53, 9.5);
  g.fill({ color: flash ? 0xffffff : 0x364459 });
  g.stroke({ width: 1.8, color: 0x0e1420 });
  g.roundRect(f === 1 ? 2 : -10, -56, 9, 4.5, 1.5);
  g.fill({ color: 0xffd166 });

  // Carried Assault Carbine
  g.roundRect(f === 1 ? 4 : -24, -36, 20, 5.5, 2);
  g.fill({ color: 0x1b2433 });
  g.stroke({ width: 1.2, color: 0x6f84a3 });
}

export function drawSniperVisual(
  g: Graphics,
  facing: 1 | -1,
  aimAngle: number,
  flash: boolean,
  telegraph = false
) {
  g.clear();
  const f = facing;

  // Ground shadow
  g.ellipse(0, -1, 17, 3.5);
  g.fill({ color: 0x050912, alpha: 0.45 });

  // Braced tactical stance legs
  g.roundRect(-11, -24, 8.5, 24, 3);
  g.roundRect(2.5, -24, 8.5, 24, 3);
  g.fill({ color: flash ? 0xffffff : 0x263245 });
  g.stroke({ width: 1.6, color: 0x0b101a });
  // Combat boots
  g.roundRect(-12, -7, 11, 7, 2.5);
  g.roundRect(2, -7, 11, 7, 2.5);
  g.fill({ color: 0x19202b });

  // Elite Armored Marksman Vest + Collar
  g.roundRect(-12, -48, 24, 26, 6);
  g.fill({ color: flash ? 0xffffff : 0xa61c32 });
  g.stroke({ width: 1.8, color: 0x1a0b10 });
  // Kevlar shoulder pads & chest strap
  g.roundRect(-13, -48, 26, 8, 3);
  g.fill({ color: flash ? 0xffffff : 0x323f54 });
  g.stroke({ width: 1.4, color: 0x0e1420 });
  g.rect(-10, -29, 20, 5);
  g.fill({ color: 0x1d2533 });

  // Helmet + Glowing Red Sniper Optic
  g.circle(0, -56, 9.5);
  g.fill({ color: flash ? 0xffffff : 0x2c3a4f });
  g.stroke({ width: 1.8, color: 0x0e1420 });
  g.roundRect(f === 1 ? 1 : -10, -59, 9, 4.5, 1.5);
  g.fill({ color: 0xff2a42 });
  g.circle(f === 1 ? 7 : -7, -57, 2);
  g.fill({ color: 0xffffff });

  // Long-Barreled Scoped Sniper Rifle + Optional Laser Telegraph
  g.save();
  g.translateTransform(0, -39);
  g.rotateTransform(aimAngle);

  if (telegraph) {
    g.moveTo(40, -1);
    g.lineTo(290, -1);
    g.stroke({ width: 1.5, color: 0xff2a42, alpha: 0.48 });
  }

  g.roundRect(-4, -4.5, 42, 7.5, 2);
  g.fill({ color: 0x1b2433 });
  g.stroke({ width: 1.4, color: 0x7b93b5 });
  // Sniper scope
  g.roundRect(8, -9, 14, 4.5, 1.5);
  g.fill({ color: 0x2f3e54 });
  g.circle(21, -7, 1.8);
  g.fill({ color: 0xff3b54 });
  // Barrel tip
  g.rect(34, -3, 10, 3.5);
  g.fill({ color: 0xff6b7c });
  g.restore();
}

export function drawTurretVisual(g: Graphics, aimAngle: number, flash: boolean, time: number) {
  g.clear();
  // Heavy beveled steel bunker pedestal
  g.poly([-28, 0, -22, -18, 22, -18, 28, 0]);
  g.fill({ color: flash ? 0xffffff : 0x293548 });
  g.stroke({ width: 2, color: 0x677d9e });
  // Hazard warning stripes on base
  for (let hx = -16; hx <= 10; hx += 12) {
    g.rect(hx, -11, 6, 6);
    g.fill({ color: 0xffb703, alpha: 0.8 });
  }

  // Rotating armored turret dome with specular metallic arc
  g.circle(0, -24, 20);
  g.fill({ color: flash ? 0xffffff : 0x455770 });
  g.stroke({ width: 2.2, color: 0x9bb2d4 });
  g.arc(0, -24, 15, Math.PI * 1.15, Math.PI * 1.8);
  g.stroke({ width: 3, color: 0xcbe0fa, alpha: 0.55 });

  // Multi-ring pulsing red scanner optic
  const pulse = 0.72 + Math.sin(time * 9) * 0.28;
  g.circle(0, -24, 8);
  g.fill({ color: 0x121824 });
  g.circle(0, -24, 6);
  g.fill({ color: 0xff2a42, alpha: pulse });
  g.circle(-1.5, -25.5, 2.2);
  g.fill({ color: 0xfff0b3 });

  // Heavy dual-barrel autocannon
  g.save();
  g.translateTransform(0, -24);
  g.rotateTransform(aimAngle);
  g.roundRect(8, -7, 28, 14, 3);
  g.fill({ color: 0x1b2433 });
  g.stroke({ width: 1.6, color: 0x8ea6c9 });
  g.rect(12, -4.5, 26, 3.5);
  g.rect(12, 1, 26, 3.5);
  g.fill({ color: 0x4f6482 });
  g.circle(35, 0, 2.5);
  g.fill({ color: 0xff9e1b });
  g.restore();
}

export function drawPillboxVisual(g: Graphics, openAmount: number, flash: boolean) {
  g.clear();
  // Heavy riveted armored housing
  g.roundRect(-24, -24, 48, 48, 7);
  g.fill({ color: flash ? 0xffffff : 0x263245 });
  g.stroke({ width: 2.5, color: 0x7c95ba });

  // Corner bolts
  for (const [bx, by] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) {
    g.circle(bx, by, 2.2);
    g.fill({ color: 0xb7cde8 });
  }

  // Glowing alien power core inside
  g.circle(0, 0, 15);
  g.fill({ color: 0x140b14 });
  g.circle(0, 0, 12);
  g.fill({ color: 0xff2644 });
  g.circle(0, 0, 6.5);
  g.fill({ color: 0xffe07d });

  // Sliding armored blast shutters with warning trim
  const shutH = Math.max(0, 20 * (1 - openAmount));
  if (shutH > 1) {
    g.rect(-19, -19, 38, shutH);
    g.rect(-19, 19 - shutH, 38, shutH);
    g.fill({ color: 0x465975 });
    g.stroke({ width: 1.4, color: 0x90a8cc });
  }
}

export function createPickupVisual(drop: PickupType, glowTex: Texture): Container {
  const c = new Container();

  const colorMap: Record<PickupType, number> = {
    S: 0xff3b54,
    M: 0xff9e1b,
    L: 0x2cf3ff,
    F: 0xff5a1f,
    R: 0x42ff9e,
    B: 0x9b6bff,
  };
  const col = colorMap[drop];

  const glow = new Sprite(glowTex);
  glow.anchor.set(0.5);
  glow.tint = col;
  glow.blendMode = 'add';
  glow.scale.set(0.8);
  glow.alpha = 0.75;
  c.addChild(glow);

  // Classic winged Contra falcon medallion (HD shaded)
  const g = new Graphics();
  g.poly([-28, -5, -15, -14, -15, 14, -28, 5]);
  g.poly([28, -5, 15, -14, 15, 14, 28, 5]);
  g.fill({ color: 0xdbe6f5 });
  g.stroke({ width: 1.5, color: 0x3b4d68 });
  g.roundRect(-16, -15, 32, 30, 7);
  g.fill({ color: col });
  g.stroke({ width: 2.4, color: 0xffffff });
  c.addChild(g);

  const label = new Text({
    text: drop,
    style: new TextStyle({
      fontFamily: 'Orbitron, sans-serif',
      fontSize: 17,
      fontWeight: '900',
      fill: '#ffffff',
      dropShadow: { color: '#000000', blur: 3, distance: 1, alpha: 0.85 },
    }),
  });
  label.anchor.set(0.5);
  c.addChild(label);

  return c;
}

export function drawCapsuleVisual(g: Graphics, time: number) {
  g.clear();
  // Pulsing plasma jet thruster
  const flame = 14 + Math.sin(time * 30) * 6;
  g.poly([-24, -6, -24 - flame, 0, -24, 6]);
  g.fill({ color: 0x2cf3ff, alpha: 0.85 });
  g.poly([-24, -3, -24 - flame * 0.65, 0, -24, 3]);
  g.fill({ color: 0xffffff });

  // Swept metallic wings
  g.poly([-8, -11, -18, -20, 4, -12]);
  g.poly([-8, 11, -18, 20, 4, 12]);
  g.fill({ color: 0x7289ab });
  g.stroke({ width: 1.4, color: 0x1c2636 });

  // Sleek metallic hull
  g.ellipse(0, 0, 25, 13);
  g.fill({ color: 0x455873 });
  g.stroke({ width: 2.2, color: 0xdbe8fa });
  // Chrome top highlight
  g.arc(0, -2, 18, Math.PI * 1.15, Math.PI * 1.85);
  g.stroke({ width: 2.5, color: 0xffffff, alpha: 0.6 });

  // Glowing crimson energy pod core
  g.ellipse(2, 0, 11, 8.5);
  g.fill({ color: 0xff2238 });
  g.circle(5, -2.5, 3.2);
  g.fill({ color: 0xfff2b8 });
}

// ==================== FORTRESS DEFENSE WALL BOSS ====================

export class DefenseWallBossVisual {
  public readonly container = new Container();
  private wallGfx = new Graphics();
  private coreGlow: Sprite;

  constructor(glowTex: Texture) {
    this.container.addChild(this.wallGfx);
    this.coreGlow = new Sprite(glowTex);
    this.coreGlow.anchor.set(0.5);
    this.coreGlow.tint = 0xff2238;
    this.coreGlow.blendMode = 'add';
    this.coreGlow.x = 68;
    this.coreGlow.y = 512;
    this.coreGlow.scale.set(2.35);
    this.container.addChild(this.coreGlow);
  }

  public render(params: {
    time: number;
    hpRatio: number;
    coreFlash: boolean;
    leftCannonAlive: boolean;
    rightCannonAlive: boolean;
    leftCannonFlash: boolean;
    rightCannonFlash: boolean;
    leftAim: number;
    rightAim: number;
    dead: boolean;
  }) {
    const g = this.wallGfx;
    g.clear();

    // Main monolithic steel fortress wall (positioned at x=6080 in world)
    g.rect(0, 60, 340, 540);
    g.fill({ color: 0x1b2332 });
    g.stroke({ width: 3, color: 0x4c607d });

    // Layered armor plating & vertical buttresses
    g.rect(0, 60, 48, 540);
    g.fill({ color: 0x263247 });
    g.rect(48, 120, 260, 480);
    g.fill({ color: 0x151c29 });

    // Hazard stripes above cannon deck
    for (let hy = 180; hy < 220; hy += 12) {
      g.rect(4, hy, 40, 6);
      g.fill({ color: 0xffb703, alpha: 0.75 });
    }

    // Rivets & steel ribs
    for (let ry = 90; ry < 580; ry += 55) {
      g.rect(48, ry, 250, 8);
      g.fill({ color: 0x2c3b54 });
      g.circle(24, ry + 4, 3);
      g.fill({ color: 0x7c94b8 });
    }

    // Upper sniper battlement window
    g.roundRect(12, 102, 54, 42, 6);
    g.fill({ color: 0x090d14 });
    g.stroke({ width: 2, color: 0x627a9c });

    // Twin Plasma Cannons (left/lower and right/upper deck)
    this.drawCannon(g, 32, 305, params.leftAim, params.leftCannonAlive, params.leftCannonFlash);
    this.drawCannon(g, 118, 285, params.rightAim, params.rightCannonAlive, params.rightCannonFlash);

    // Armored Core Chamber Housing (x=68, y=512 — easily hittable from ground & platforms!)
    g.roundRect(18, 452, 102, 118, 14);
    g.fill({ color: 0x0b101a });
    g.stroke({ width: 4, color: 0x5c7394 });

    if (!params.dead) {
      const pulse = 1 + Math.sin(params.time * (6 + (1 - params.hpRatio) * 14)) * 0.12;
      const coreR = 38 * pulse;

      // Pulsing bio-mechanical Alien Core
      g.circle(68, 512, coreR);
      g.fill({ color: params.coreFlash ? 0xffffff : 0xc9142b });
      g.circle(68, 512, coreR * 0.68);
      g.fill({ color: params.coreFlash ? 0xffffff : 0xff3b54 });
      g.circle(62, 504, coreR * 0.28);
      g.fill({ color: 0xffe394 });

      // Animated Tactical Target Reticle on Weak Point
      const retR = 46 + Math.sin(params.time * 8) * 4;
      g.circle(68, 512, retR);
      g.stroke({ width: 2.2, color: 0xffd166, alpha: 0.75 });
      g.moveTo(68 - retR - 8, 512);
      g.lineTo(68 - retR + 6, 512);
      g.moveTo(68 + retR - 6, 512);
      g.lineTo(68 + retR + 8, 512);
      g.moveTo(68, 512 - retR - 8);
      g.lineTo(68, 512 - retR + 6);
      g.moveTo(68, 512 + retR - 6);
      g.lineTo(68, 512 + retR + 8);
      g.stroke({ width: 2.4, color: 0xffd166, alpha: 0.9 });

      // Damage cracks on core when below 60% HP
      if (params.hpRatio < 0.6) {
        g.moveTo(46, 492);
        g.lineTo(68, 512);
        g.lineTo(86, 500);
        g.moveTo(68, 512);
        g.lineTo(54, 538);
        g.stroke({ width: 2.5, color: 0xfff5c2 });
      }

      this.coreGlow.visible = true;
      this.coreGlow.alpha = 0.58 + Math.sin(params.time * 9) * 0.22;
      this.coreGlow.scale.set(2.15 * pulse);
    } else {
      // Destroyed smoking crater
      g.circle(68, 512, 42);
      g.fill({ color: 0x05070c });
      this.coreGlow.visible = false;
    }
  }

  private drawCannon(
    g: Graphics,
    x: number,
    y: number,
    aim: number,
    alive: boolean,
    flash: boolean
  ) {
    if (!alive) {
      // Destroyed scorched socket
      g.circle(x, y, 22);
      g.fill({ color: 0x0a0d14 });
      g.stroke({ width: 2, color: 0x3b475c });
      return;
    }

    g.circle(x, y, 24);
    g.fill({ color: flash ? 0xffffff : 0x3b4d68 });
    g.stroke({ width: 2.5, color: 0x99b3d9 });

    g.save();
    g.translateTransform(x, y);
    g.rotateTransform(aim);
    g.roundRect(0, -8, 38, 16, 3);
    g.fill({ color: flash ? 0xffffff : 0x222e40 });
    g.stroke({ width: 1.5, color: 0x8ea9cc });
    g.circle(34, 0, 4);
    g.fill({ color: 0xff9e1b });
    g.restore();
  }
}
