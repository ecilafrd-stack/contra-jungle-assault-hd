import { Application, Assets, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { AudioEngine } from './audio';
import { HdSpritePack, loadHdSpritePack } from './hdSprites';
import { getHeroDef, HeroId } from './heroes';
import { InputManager } from './input';
import {
  STAGE1_BRIDGES,
  STAGE1_CAPSULES,
  STAGE1_ENEMIES,
  STAGE1_PLATFORMS,
  STAGE1_WATER,
  WATER_SURFACE_Y,
} from './levelData';
import {
  createBridgeSegmentVisual,
  createMidParallaxJungle,
  createPickupVisual,
  createPlatformVisual,
  DefenseWallBossVisual,
  drawCapsuleVisual,
  drawPillboxVisual,
  drawWaterLayer,
  HdEnemyVisual,
  PlayerVisual,
} from './sprites';
import {
  BOSS_LOCK_X,
  DifficultyMode,
  EnemyKind,
  GAME_HEIGHT,
  GAME_WIDTH,
  GamePhase,
  HudSnapshot,
  LEVEL_WIDTH,
  PickupType,
  PlatformDef,
  VisualSettings,
  WeaponType,
} from './types';
import { VfxSystem } from './vfx';

interface BridgeSegmentState {
  x: number;
  y: number;
  w: number;
  alive: boolean;
  visual: Container;
}

interface BridgeState {
  id: string;
  startX: number;
  triggered: boolean;
  nextIndex: number;
  timer: number;
  segments: BridgeSegmentState[];
}

interface ProjectileState {
  fromPlayer: boolean;
  weapon: WeaponType | 'ENEMY';
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  pierce: boolean;
  radius: number;
  age: number;
  spiralPhase?: number;
  baseX?: number;
  baseY?: number;
  sprite: Container;
}

interface EnemyState {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  facing: 1 | -1;
  aimAngle: number;
  fireCooldown: number;
  phase: number;
  flashTimer: number;
  openAmount: number;
  drop?: PickupType;
  alive: boolean;
  active: boolean;
  visual: HdEnemyVisual;
}

interface CapsuleState {
  id: string;
  triggerX: number;
  spawned: boolean;
  alive: boolean;
  x: number;
  y: number;
  baseY: number;
  phase: number;
  drop: PickupType;
  gfx: Graphics;
}

interface PickupState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  drop: PickupType;
  life: number;
  visual: Container;
}

export class ContraEngine {
  private app!: Application;
  private mountEl: HTMLElement;
  public readonly audio = new AudioEngine();
  private input: InputManager;
  private vfx!: VfxSystem;

  // Layers
  private farBgLayer = new Container();
  private midBgLayer = new Container();
  private worldContainer = new Container();
  private terrainLayer = new Container();
  private entityLayer = new Container();
  private projectileLayer = new Container();
  private waterGfx = new Graphics();

  // Far background sprites
  private farBgSprites: Sprite[] = [];

  // Visual settings
  public visualSettings: VisualSettings = {
    bloom: true,
    dynamicLighting: true,
    weather: true,
    screenShake: true,
    showFps: true,
  };

  // Game state
  private phase: GamePhase = 'TITLE';
  private difficulty: DifficultyMode = 'CLASSIC';
  private heroId: HeroId = 'bill';
  private spritePack: HdSpritePack = { heroes: {} };
  private heroPortraits: Partial<Record<HeroId, string>> = {};
  private heroFullSprites: Partial<Record<HeroId, string>> = {};
  private konamiActive = false;
  private score = 0;
  private hiScore = Number(localStorage.getItem('contra_hd_hiscore') || '10000');

  // Camera & Juice
  private cameraX = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hitStopTimer = 0;
  private elapsed = 0;
  private fps = 60;
  private fpsFrames = 0;
  private fpsTimer = 0;

  // Player state
  private playerVisual!: PlayerVisual;
  private player = {
    x: 130,
    y: 395,
    vx: 0,
    vy: 0,
    facing: 1 as 1 | -1,
    aimAngle: 0,
    onGround: false,
    inWater: false,
    isProne: false,
    dropTimer: 0,
    jumpsUsed: 0,
    dashTimer: 0,
    dashCooldown: 0,
    hoverFuel: 1.4,
    isHovering: false,
    runPhase: 0,
    jumpSpin: 0,
    fireCooldown: 0,
    recoil: 0,
    lives: 3,
    hp: 1,
    maxHp: 1,
    weapon: 'RIFLE' as WeaponType,
    rapidFire: false,
    invulnTimer: 0,
    barrierTimer: 0,
    respawnTimer: 0,
    alive: true,
  };

  // World entities
  private bridges: BridgeState[] = [];
  private enemies: EnemyState[] = [];
  private capsules: CapsuleState[] = [];
  private pickups: PickupState[] = [];
  private projectiles: ProjectileState[] = [];

  // Boss: Defense Wall
  private bossVisual!: DefenseWallBossVisual;
  private boss = {
    x: 6050,
    active: false,
    dead: false,
    deathTimer: 0,
    coreHp: 120,
    coreMaxHp: 120,
    coreFlash: 0,
    leftCannonHp: 36,
    leftCannonAlive: true,
    leftCannonFlash: 0,
    leftFireCd: 1.4,
    leftAim: Math.PI,
    rightCannonHp: 36,
    rightCannonAlive: true,
    rightCannonFlash: 0,
    rightFireCd: 2.1,
    rightAim: Math.PI,
    sniperFireCd: 2.8,
  };

  private onHudUpdate: (snap: HudSnapshot) => void;
  private onKonamiTrigger: () => void;
  private hudEmitTimer = 0;

  constructor(
    mountEl: HTMLElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    onKonamiTrigger: () => void
  ) {
    this.mountEl = mountEl;
    this.onHudUpdate = onHudUpdate;
    this.onKonamiTrigger = onKonamiTrigger;

    this.input = new InputManager(() => {
      if (this.phase === 'TITLE' && !this.konamiActive) {
        this.konamiActive = true;
        this.audio.unlock();
        this.audio.playKonami();
        this.onKonamiTrigger();
        this.emitHud();
      }
    });
  }

  public async init() {
    this.app = new Application();
    await this.app.init({
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      backgroundColor: 0x050a14,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
      powerPreference: 'high-performance',
    });

    this.mountEl.appendChild(this.app.canvas);
    this.vfx = new VfxSystem();

    // Load HD painted far jungle vista
    let farTex: Texture | null = null;
    try {
      farTex = await Assets.load('./assets/bg-jungle-far.jpg');
    } catch {
      farTex = null;
    }

    if (farTex) {
      for (let i = 0; i < 3; i++) {
        const sp = new Sprite(farTex);
        const scale = Math.max(GAME_WIDTH / farTex.width, GAME_HEIGHT / farTex.height);
        sp.scale.set(scale);
        sp.x = i * farTex.width * scale;
        sp.y = 0;
        // Alternate flip for seamless horizon panning
        if (i % 2 === 1) {
          sp.anchor.set(1, 0);
          sp.scale.x = -scale;
          sp.x = i * farTex.width * scale;
        }
        this.farBgLayer.addChild(sp);
        this.farBgSprites.push(sp);
      }
    }

    // Mid parallax jungle silhouette layer
    this.midBgLayer.addChild(createMidParallaxJungle(LEVEL_WIDTH));

    // Assemble layer hierarchy
    this.app.stage.addChild(this.farBgLayer);
    this.app.stage.addChild(this.midBgLayer);

    this.worldContainer.addChild(this.terrainLayer);
    this.worldContainer.addChild(this.entityLayer);
    this.worldContainer.addChild(this.projectileLayer);
    this.worldContainer.addChild(this.waterGfx);
    this.worldContainer.addChild(this.vfx.worldLayer);
    this.worldContainer.addChild(this.vfx.glowLayer);
    this.worldContainer.addChild(this.vfx.lightLayer);
    this.app.stage.addChild(this.worldContainer);
    this.app.stage.addChild(this.vfx.weatherLayer);

    // Static platforms
    for (const p of STAGE1_PLATFORMS) {
      this.terrainLayer.addChild(createPlatformVisual(p));
    }

    // Player & Boss visuals
    this.playerVisual = new PlayerVisual(this.vfx.getGlowTexture());
    this.entityLayer.addChild(this.playerVisual.container);

    this.bossVisual = new DefenseWallBossVisual(this.vfx.getGlowTexture());
    this.bossVisual.container.x = this.boss.x;
    this.bossVisual.container.y = 0;
    this.terrainLayer.addChild(this.bossVisual.container);

    // Load & chroma-key all Operation Galuga HD Hero & NPC sprites
    this.spritePack = await loadHdSpritePack();
    for (const [id, sp] of Object.entries(this.spritePack.heroes)) {
      if (sp) {
        this.heroPortraits[id as HeroId] = sp.portraitDataUrl;
        this.heroFullSprites[id as HeroId] = sp.fullBodyDataUrl;
      }
    }
    this.applyActiveHeroVisual();

    this.resetStage();
    this.emitHud();

    // Main loop
    this.app.ticker.add((ticker) => {
      const rawDt = Math.min(ticker.deltaMS / 1000, 0.05);
      this.tick(rawDt);
    });
  }

  public getTouchInput() {
    return this.input.touch;
  }

  public setDifficulty(mode: DifficultyMode) {
    this.difficulty = mode;
    this.emitHud();
  }

  public setHero(id: HeroId) {
    this.heroId = id;
    this.applyActiveHeroVisual();
    this.emitHud();
  }

  private applyActiveHeroVisual() {
    const hero = getHeroDef(this.heroId);
    const proc = this.spritePack.heroes[this.heroId];
    this.playerVisual?.setHeroTexture(proc?.texture, hero.displayHeight);
  }

  public startGame() {
    this.audio.unlock();
    this.score = 0;
    this.resetStage();
    this.phase = 'PLAYING';
    this.audio.playMusic('stage');
    this.emitHud();
  }

  public togglePause() {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.emitHud();
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.emitHud();
    }
  }

  public returnToTitle() {
    this.phase = 'TITLE';
    this.audio.playMusic('title');
    this.resetStage();
    this.emitHud();
  }

  public toggleMute(): boolean {
    const m = this.audio.toggleMute();
    this.emitHud();
    return m;
  }

  public updateVisualSettings(partial: Partial<VisualSettings>) {
    this.visualSettings = { ...this.visualSettings, ...partial };
  }

  private resetStage() {
    this.vfx.clearTransient();

    // Clear projectiles
    for (const pr of this.projectiles) {
      pr.sprite.parent?.removeChild(pr.sprite);
      pr.sprite.destroy({ children: true });
    }
    this.projectiles = [];

    // Clear pickups
    for (const pk of this.pickups) {
      pk.visual.parent?.removeChild(pk.visual);
      pk.visual.destroy({ children: true });
    }
    this.pickups = [];

    // Clear & rebuild bridges
    for (const b of this.bridges) {
      for (const s of b.segments) {
        s.visual.parent?.removeChild(s.visual);
        s.visual.destroy({ children: true });
      }
    }
    this.bridges = STAGE1_BRIDGES.map((bd) => {
      const segments: BridgeSegmentState[] = [];
      for (let i = 0; i < bd.segments; i++) {
        const visual = createBridgeSegmentVisual(bd.segmentWidth);
        visual.x = bd.x + i * bd.segmentWidth;
        visual.y = bd.y;
        this.terrainLayer.addChild(visual);
        segments.push({
          x: bd.x + i * bd.segmentWidth,
          y: bd.y,
          w: bd.segmentWidth,
          alive: true,
          visual,
        });
      }
      return {
        id: bd.id,
        startX: bd.x,
        triggered: false,
        nextIndex: 0,
        timer: 0,
        segments,
      };
    });

    // Clear & rebuild enemies with Operation Galuga HD sprites
    for (const e of this.enemies) {
      e.visual.container.parent?.removeChild(e.visual.container);
      e.visual.container.destroy({ children: true });
    }
    this.enemies = STAGE1_ENEMIES.map((ed) => {
      const tex =
        ed.kind === 'runner'
          ? this.spritePack.runner?.texture
          : ed.kind === 'sniper'
          ? this.spritePack.sniper?.texture
          : ed.kind === 'turret'
          ? this.spritePack.turret?.texture
          : undefined;
      const targetH = ed.kind === 'turret' ? 66 : ed.kind === 'sniper' ? 80 : 78;
      const visual = new HdEnemyVisual(tex, targetH, ed.kind === 'turret');
      visual.container.x = ed.x;
      visual.container.y = ed.y;
      this.entityLayer.addChild(visual.container);
      return {
        id: ed.id,
        kind: ed.kind,
        x: ed.x,
        y: ed.y,
        vx: ed.kind === 'runner' ? -155 : 0,
        vy: 0,
        hp: ed.kind === 'turret' ? 6 : ed.kind === 'pillbox' ? 4 : 1,
        facing: -1,
        aimAngle: Math.PI,
        fireCooldown: 0.7 + Math.random() * 0.9,
        phase: Math.random() * 6,
        flashTimer: 0,
        openAmount: ed.kind === 'pillbox' ? 0 : 1,
        drop: ed.drop,
        alive: true,
        active: false,
        visual,
      };
    });

    // Clear & rebuild flying capsules
    for (const c of this.capsules) {
      c.gfx.parent?.removeChild(c.gfx);
      c.gfx.destroy();
    }
    this.capsules = STAGE1_CAPSULES.map((cd) => {
      const gfx = new Graphics();
      gfx.visible = false;
      this.entityLayer.addChild(gfx);
      return {
        id: cd.id,
        triggerX: cd.triggerX,
        spawned: false,
        alive: true,
        x: cd.triggerX - 240,
        y: cd.y,
        baseY: cd.y,
        phase: 0,
        drop: cd.drop,
        gfx,
      };
    });

    // Reset player with active Hero stats
    const hero = getHeroDef(this.heroId);
    const maxHp = this.difficulty === 'MODERN' ? 3 + hero.bonusHp : 1;
    this.applyActiveHeroVisual();
    this.player = {
      x: 130,
      y: 350,
      vx: 0,
      vy: 0,
      facing: 1,
      aimAngle: 0,
      onGround: false,
      inWater: false,
      isProne: false,
      dropTimer: 0,
      jumpsUsed: 0,
      dashTimer: 0,
      dashCooldown: 0,
      hoverFuel: 1.4,
      isHovering: false,
      runPhase: 0,
      jumpSpin: 0,
      fireCooldown: 0,
      recoil: 0,
      lives: this.konamiActive ? 30 : 3,
      hp: maxHp,
      maxHp,
      weapon: 'RIFLE',
      rapidFire: false,
      invulnTimer: 2.0,
      barrierTimer: 0,
      respawnTimer: 0,
      alive: true,
    };

    // Reset boss
    this.boss = {
      x: 6050,
      active: false,
      dead: false,
      deathTimer: 0,
      coreHp: 120,
      coreMaxHp: 120,
      coreFlash: 0,
      leftCannonHp: 36,
      leftCannonAlive: true,
      leftCannonFlash: 0,
      leftFireCd: 1.4,
      leftAim: Math.PI,
      rightCannonHp: 36,
      rightCannonAlive: true,
      rightCannonFlash: 0,
      rightFireCd: 2.1,
      rightAim: Math.PI,
      sniperFireCd: 2.6,
    };

    this.cameraX = 0;
    this.shakeTimer = 0;
    this.hitStopTimer = 0;
  }

  private addShake(intensity: number, duration: number) {
    if (!this.visualSettings.screenShake) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private addScore(points: number) {
    this.score += points;
    if (this.score > this.hiScore) {
      this.hiScore = this.score;
      localStorage.setItem('contra_hd_hiscore', String(this.hiScore));
    }
  }

  private tick(dt: number) {
    this.elapsed += dt;

    // FPS counter
    this.fpsFrames++;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 0.4) {
      this.fps = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
    }

    const inp = this.input.poll();

    if (inp.pausePressed && (this.phase === 'PLAYING' || this.phase === 'PAUSED')) {
      this.togglePause();
    }

    // Animate water & weather even on title screen for living HD atmosphere
    drawWaterLayer(this.waterGfx, STAGE1_WATER, this.elapsed);

    if (this.phase === 'PLAYING') {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= dt;
      } else {
        this.updatePlayer(dt, inp);
        this.updateBridges(dt);
        this.updateCapsules(dt);
        this.updateEnemies(dt);
        this.updateBoss(dt);
        this.updateProjectiles(dt);
        this.updatePickups(dt);
        this.updateCamera(dt);
      }
      this.vfx.update(dt, this.cameraX, this.visualSettings);
    } else {
      // Gentle idle camera & weather on Title/Paused
      this.vfx.update(dt * 0.5, this.cameraX, this.visualSettings);
    }

    // Render parallax & world transform
    this.applyCameraTransform(dt);

    // Render boss visual
    this.bossVisual.render({
      time: this.elapsed,
      hpRatio: Math.max(0, this.boss.coreHp / this.boss.coreMaxHp),
      coreFlash: this.boss.coreFlash > 0,
      leftCannonAlive: this.boss.leftCannonAlive,
      rightCannonAlive: this.boss.rightCannonAlive,
      leftCannonFlash: this.boss.leftCannonFlash > 0,
      rightCannonFlash: this.boss.rightCannonFlash > 0,
      leftAim: this.boss.leftAim,
      rightAim: this.boss.rightAim,
      dead: this.boss.dead,
    });

    // Throttled HUD update
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number, inp: ReturnType<InputManager['poll']>) {
    const p = this.player;

    if (!p.alive) {
      p.respawnTimer -= dt;
      this.playerVisual.container.visible = false;
      if (p.respawnTimer <= 0) {
        if (p.lives <= 0) {
          this.phase = 'GAMEOVER';
          this.audio.stopMusic();
          this.emitHud();
          return;
        }
        p.alive = true;
        p.hp = p.maxHp;
        p.weapon = 'RIFLE';
        p.rapidFire = false;
        p.x = Math.max(this.cameraX + 120, Math.min(p.x, this.cameraX + 420));
        p.y = 140;
        p.vx = 0;
        p.vy = 0;
        p.invulnTimer = 2.6;
        this.playerVisual.container.visible = true;
      }
      return;
    }

    const hero = getHeroDef(this.heroId);
    this.playerVisual.container.visible = true;
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.barrierTimer > 0) p.barrierTimer -= dt;
    if (p.dropTimer > 0) p.dropTimer -= dt;
    if (p.dashTimer > 0) p.dashTimer -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.fireCooldown > 0) p.fireCooldown -= dt;
    if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 8);

    // Horizontal movement
    const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (moveDir !== 0 && p.dashTimer <= 0) {
      p.facing = moveDir as 1 | -1;
    }

    // Operation Galuga Tactical Dash (Bill, Lance, Ariana)
    if (inp.dashPressed && hero.hasDash && p.dashCooldown <= 0 && !p.inWater) {
      p.dashTimer = 0.16;
      p.dashCooldown = 0.65;
      p.invulnTimer = Math.max(p.invulnTimer, 0.22);
      this.vfx.spawnLight(p.x, p.y - 36, 120, hero.accentHex, 0.6, 0.16);
      this.audio.playJump();
    }

    p.isProne = p.onGround && !p.inWater && inp.down && moveDir === 0 && p.dashTimer <= 0;

    if (p.dashTimer > 0) {
      p.vx = p.facing * 620 * hero.speedMult;
      p.vy = 0;
    } else if (inp.aimLock || p.isProne) {
      p.vx = 0;
    } else {
      const speed = (p.inWater ? 155 : 245) * hero.speedMult;
      p.vx = moveDir * speed;
    }

    // 8-directional aim calculation
    if (p.isProne) {
      p.aimAngle = p.facing === 1 ? 0 : Math.PI;
    } else {
      let ax = moveDir !== 0 ? moveDir : 0;
      let ay = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
      if (ax === 0 && ay === 0) {
        ax = p.facing;
      } else if (ay === 1 && p.onGround && ax === 0) {
        // Standing + down only aims forward unless diagonal or airborne
        ax = p.facing;
        ay = 0;
      }
      p.aimAngle = Math.atan2(ay, ax);
    }

    // Jump, Double Jump, or Drop-through platform
    if (inp.jumpPressed) {
      if (p.onGround) {
        if (inp.down && !p.inWater) {
          p.dropTimer = 0.22;
          p.onGround = false;
          p.y += 6;
        } else {
          const wasInWater = p.inWater;
          p.vy = wasInWater ? -705 : -625;
          p.onGround = false;
          p.inWater = false;
          p.jumpsUsed = 1;
          if (wasInWater) {
            p.y = WATER_SURFACE_Y + 4;
            this.vfx.spawnWaterSplash(p.x, WATER_SURFACE_Y);
          }
          p.jumpSpin = 0;
          this.audio.playJump();
        }
      } else if (p.jumpsUsed < hero.maxJumps) {
        // Operation Galuga Double Jump!
        p.vy = -575;
        p.jumpsUsed++;
        p.jumpSpin = 0;
        this.vfx.spawnLight(p.x, p.y - 20, 110, hero.accentHex, 0.6, 0.14);
        this.audio.playJump();
      }
    }

    // Operation Galuga Hover Jet (Lucia, Lt. Stanley Ironside, Probotector)
    p.isHovering = false;
    if (!p.onGround && hero.hasHover && inp.jump && p.vy > 10 && p.hoverFuel > 0 && p.dashTimer <= 0) {
      p.isHovering = true;
      p.hoverFuel = Math.max(0, p.hoverFuel - dt);
      p.vy = Math.min(p.vy, 55);
    }

    // Gravity & movement integration
    const prevY = p.y;
    if (p.dashTimer <= 0) {
      p.vy = Math.min(820, p.vy + (p.isHovering ? 260 : 1480) * dt);
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Clamp to camera left and boss wall right
    const minX = this.cameraX + 24;
    const maxX = this.boss.dead ? LEVEL_WIDTH - 40 : this.boss.x - 24;
    p.x = Math.max(minX, Math.min(maxX, p.x));

    // Platform & Bridge collisions
    p.onGround = false;
    const solidSurfaces: { x: number; y: number; w: number; oneWay: boolean }[] = [
      ...STAGE1_PLATFORMS.map((pl) => ({ x: pl.x, y: pl.y, w: pl.w, oneWay: pl.oneWay })),
    ];
    for (const b of this.bridges) {
      for (const seg of b.segments) {
        if (seg.alive) {
          solidSurfaces.push({ x: seg.x, y: seg.y, w: seg.w, oneWay: true });
        }
      }
    }

    if (p.vy >= 0) {
      for (const s of solidSurfaces) {
        if (s.oneWay && p.dropTimer > 0) continue;
        if (p.x + 16 >= s.x && p.x - 16 <= s.x + s.w) {
          if (prevY <= s.y + 14 && p.y >= s.y) {
            p.y = s.y;
            p.vy = 0;
            p.onGround = true;
            p.inWater = false;
            p.jumpsUsed = 0;
            p.hoverFuel = 1.4;
            break;
          }
        }
      }
    }

    // Water wading zone (only catch player when descending or already wading)
    if (!p.onGround && p.vy >= 0 && p.y >= WATER_SURFACE_Y + 18) {
      const overWater = STAGE1_WATER.some((wz) => p.x >= wz.x && p.x <= wz.x + wz.w);
      if (overWater) {
        if (!p.inWater) {
          this.vfx.spawnWaterSplash(p.x, WATER_SURFACE_Y);
        }
        p.y = WATER_SURFACE_Y + 18;
        p.vy = 0;
        p.onGround = true;
        p.inWater = true;
        p.jumpsUsed = 0;
        p.hoverFuel = 1.4;
      } else if (p.y > GAME_HEIGHT + 90) {
        this.killPlayer();
        return;
      }
    }

    // Animation state
    if (Math.abs(p.vx) > 10 && p.onGround) {
      p.runPhase += dt * 15;
    }
    if (!p.onGround) {
      p.jumpSpin += p.facing * dt * 15;
    }

    // Shooting
    if (inp.shoot && p.fireCooldown <= 0) {
      this.firePlayerWeapon();
    }

    // Render Player Visual
    this.playerVisual.container.x = p.x;
    this.playerVisual.container.y = p.y;
    this.playerVisual.render({
      facing: p.facing,
      aimAngle: p.aimAngle,
      runPhase: p.runPhase,
      isMoving: Math.abs(p.vx) > 10,
      isJumping: !p.onGround,
      isProne: p.isProne,
      inWater: p.inWater,
      isDashing: p.dashTimer > 0,
      isHovering: p.isHovering,
      accentColor: hero.accentHex,
      jumpSpin: p.jumpSpin,
      time: this.elapsed,
      invulnTimer: p.invulnTimer,
      barrierTimer: p.barrierTimer,
      recoil: p.recoil,
    });
  }

  private firePlayerWeapon() {
    const p = this.player;
    const hero = getHeroDef(this.heroId);
    const rapidMult = (p.rapidFire ? 0.72 : 1) * hero.fireRateMult;
    const speedMult = p.rapidFire ? 1.18 : 1;

    const originY = p.isProne ? p.y - 22 : p.inWater ? p.y - 32 : p.y - 46;
    const muzzleX = p.x + Math.cos(p.aimAngle) * 40;
    const muzzleY = originY + Math.sin(p.aimAngle) * 40;

    p.recoil = 1;
    this.audio.playShoot(p.weapon);

    if (p.weapon === 'RIFLE') {
      p.fireCooldown = 0.21 * rapidMult;
      this.spawnProjectile(true, 'RIFLE', muzzleX, muzzleY, p.aimAngle, 720 * speedMult, 1.2, false, 6);
      this.vfx.spawnMuzzleFlash(muzzleX, muzzleY, p.aimAngle, 0xffd25a);
    } else if (p.weapon === 'M') {
      p.fireCooldown = 0.095 * rapidMult;
      const spread = (Math.random() - 0.5) * 0.045;
      this.spawnProjectile(true, 'M', muzzleX, muzzleY, p.aimAngle + spread, 860 * speedMult, 1.35, false, 7);
      this.vfx.spawnMuzzleFlash(muzzleX, muzzleY, p.aimAngle, 0xffa62b);
    } else if (p.weapon === 'S') {
      // Classic 5-way Spread Gun!
      p.fireCooldown = 0.26 * rapidMult;
      const offsets = [-0.28, -0.14, 0, 0.14, 0.28];
      for (const off of offsets) {
        this.spawnProjectile(true, 'S', muzzleX, muzzleY, p.aimAngle + off, 760 * speedMult, 1.5, false, 9);
      }
      this.vfx.spawnMuzzleFlash(muzzleX, muzzleY, p.aimAngle, 0xff4757);
      this.addShake(3.2, 0.08);
    } else if (p.weapon === 'L') {
      // Piercing High-Energy Laser Beam
      p.fireCooldown = 0.28 * rapidMult;
      this.spawnProjectile(true, 'L', muzzleX, muzzleY, p.aimAngle, 1180 * speedMult, 3.2, true, 10);
      this.vfx.spawnMuzzleFlash(muzzleX, muzzleY, p.aimAngle, 0x2cf3ff);
      this.addShake(2.8, 0.08);
    } else if (p.weapon === 'F') {
      // Spiraling Plasma Fireball
      p.fireCooldown = 0.22 * rapidMult;
      this.spawnProjectile(true, 'F', muzzleX, muzzleY, p.aimAngle, 640 * speedMult, 2.5, false, 11);
      this.vfx.spawnMuzzleFlash(muzzleX, muzzleY, p.aimAngle, 0xff6b24);
    }
  }

  private spawnProjectile(
    fromPlayer: boolean,
    weapon: WeaponType | 'ENEMY',
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    pierce: boolean,
    radius: number
  ) {
    const c = new Container();
    c.x = x;
    c.y = y;

    const colorMap: Record<WeaponType | 'ENEMY', number> = {
      RIFLE: 0xffe066,
      M: 0xffa826,
      S: 0xff3b54,
      L: 0x2cf3ff,
      F: 0xff6a1a,
      ENEMY: 0xff4258,
    };
    const col = colorMap[weapon];

    // Additive glow aura
    const glow = new Sprite(this.vfx.getGlowTexture());
    glow.anchor.set(0.5);
    glow.tint = col;
    glow.blendMode = 'add';
    glow.scale.set(weapon === 'L' ? 0.65 : weapon === 'S' || weapon === 'F' ? 0.55 : 0.36);
    glow.alpha = 0.85;
    c.addChild(glow);

    const g = new Graphics();
    if (weapon === 'L') {
      g.rotation = angle;
      g.roundRect(-24, -4, 48, 8, 4);
      g.fill({ color: 0x2cf3ff });
      g.roundRect(-22, -2, 44, 4, 2);
      g.fill({ color: 0xffffff });
    } else if (weapon === 'S' || weapon === 'F') {
      g.circle(0, 0, radius * 0.85);
      g.fill({ color: col });
      g.circle(0, 0, radius * 0.45);
      g.fill({ color: 0xffffff });
    } else if (weapon === 'ENEMY') {
      g.circle(0, 0, radius);
      g.fill({ color: 0xff2644 });
      g.circle(0, 0, radius * 0.5);
      g.fill({ color: 0xffe8a3 });
    } else {
      g.rotation = angle;
      g.roundRect(-10, -3, 20, 6, 3);
      g.fill({ color: col });
      g.roundRect(-7, -1.5, 14, 3, 1.5);
      g.fill({ color: 0xffffff });
    }
    c.addChild(g);
    this.projectileLayer.addChild(c);

    this.projectiles.push({
      fromPlayer,
      weapon,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      damage,
      pierce,
      radius,
      age: 0,
      spiralPhase: 0,
      baseX: x,
      baseY: y,
      sprite: c,
    });
  }

  private updateBridges(dt: number) {
    for (const b of this.bridges) {
      if (!b.triggered && this.player.x >= b.startX - 20) {
        b.triggered = true;
        b.timer = 0.15;
      }
      if (b.triggered && b.nextIndex < b.segments.length) {
        b.timer -= dt;
        if (b.timer <= 0) {
          const seg = b.segments[b.nextIndex];
          seg.alive = false;
          seg.visual.visible = false;
          this.vfx.spawnBridgeDebris(seg.x + seg.w / 2, seg.y + 8);
          this.audio.playExplosion(1.15);
          this.addShake(9, 0.24);
          b.nextIndex++;
          b.timer = 0.34;
        }
      }
    }
  }

  private updateCapsules(dt: number) {
    for (const cap of this.capsules) {
      if (!cap.alive) continue;
      if (!cap.spawned && this.player.x >= cap.triggerX) {
        cap.spawned = true;
        cap.x = this.cameraX - 40;
        cap.y = cap.baseY;
        cap.gfx.visible = true;
      }
      if (!cap.spawned) continue;

      cap.phase += dt * 4.5;
      cap.x += 235 * dt;
      cap.y = cap.baseY + Math.sin(cap.phase) * 44;
      cap.gfx.x = cap.x;
      cap.gfx.y = cap.y;
      drawCapsuleVisual(cap.gfx, this.elapsed);

      if (cap.x > this.cameraX + GAME_WIDTH + 120) {
        cap.alive = false;
        cap.gfx.visible = false;
      }
    }
  }

  private updateEnemies(dt: number) {
    for (const e of this.enemies) {
      if (!e.alive) continue;

      // Activate when approaching viewport
      if (!e.active && e.x < this.cameraX + GAME_WIDTH + 140) {
        e.active = true;
      }
      if (!e.active) continue;

      if (e.flashTimer > 0) e.flashTimer -= dt;

      const dx = this.player.x - e.x;
      const dy = this.player.y - 32 - (e.y - 26);
      const dist = Math.hypot(dx, dy);
      e.facing = dx >= 0 ? 1 : -1;
      e.aimAngle = Math.atan2(dy, dx);

      if (e.kind === 'runner') {
        e.phase += dt * 13;
        e.x += e.vx * dt;
        e.vy = Math.min(720, e.vy + 1400 * dt);
        const prevY = e.y;
        e.y += e.vy * dt;

        // Keep runners on platforms or leap across gaps
        let grounded = false;
        for (const pl of STAGE1_PLATFORMS) {
          if (e.x >= pl.x && e.x <= pl.x + pl.w && prevY <= pl.y + 8 && e.y >= pl.y) {
            e.y = pl.y;
            e.vy = 0;
            grounded = true;
            break;
          }
        }
        if (!grounded && e.vy === 0) {
          e.vy = -380;
        }
        if (e.y > GAME_HEIGHT + 80 || e.x < this.cameraX - 160) {
          e.alive = false;
          e.visual.container.visible = false;
          continue;
        }
        e.visual.renderRunner(e.vx >= 0 ? 1 : -1, e.phase, e.flashTimer > 0);
      } else if (e.kind === 'sniper') {
        e.fireCooldown -= dt;
        const telegraph = e.fireCooldown < 0.45 && dist < 760 && this.player.alive;
        if (e.fireCooldown <= 0 && dist < 760 && this.player.alive) {
          e.fireCooldown = 1.65;
          this.spawnProjectile(false, 'ENEMY', e.x + Math.cos(e.aimAngle) * 34, e.y - 46 + Math.sin(e.aimAngle) * 34, e.aimAngle, 340, 1, false, 6);
          this.audio.playEnemyShoot();
        }
        e.visual.renderSniper(e.facing, e.aimAngle, e.flashTimer > 0, telegraph);
      } else if (e.kind === 'turret') {
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0 && dist < 780 && this.player.alive) {
          e.fireCooldown = 1.55;
          this.spawnProjectile(false, 'ENEMY', e.x + Math.cos(e.aimAngle) * 32, e.y - 32 + Math.sin(e.aimAngle) * 32, e.aimAngle, 360, 1, false, 7);
          this.audio.playEnemyShoot();
        }
        e.visual.renderTurret(e.aimAngle, e.flashTimer > 0, this.elapsed);
      } else if (e.kind === 'pillbox') {
        const targetOpen = dist < 640 ? 1 : 0;
        e.openAmount += (targetOpen - e.openAmount) * Math.min(1, dt * 6);
        drawPillboxVisual(e.visual.getFallbackGfx(), e.openAmount, e.flashTimer > 0);
      }

      e.visual.container.x = e.x;
      e.visual.container.y = e.y;

      // Contact with player
      if (this.player.alive && Math.abs(this.player.x - e.x) < 24 && Math.abs(this.player.y - 32 - (e.y - 32)) < 34) {
        if (this.player.barrierTimer > 0) {
          this.destroyEnemy(e);
        } else {
          this.damagePlayer();
        }
      }
    }
  }

  private destroyEnemy(e: EnemyState) {
    e.alive = false;
    e.visual.container.visible = false;
    this.addScore(e.kind === 'turret' ? 500 : e.kind === 'pillbox' ? 400 : 200);
    this.vfx.spawnExplosion(e.x, e.y - 20, e.kind === 'turret' ? 1.1 : 0.85);
    this.audio.playExplosion(e.kind === 'turret' ? 1.0 : 0.75);
    this.addShake(4.5, 0.12);

    if (e.drop) {
      this.spawnPickup(e.x, e.y - 20, e.drop);
    }
  }

  private updateBoss(dt: number) {
    const b = this.boss;
    if (!b.active && this.cameraX >= BOSS_LOCK_X - 40) {
      b.active = true;
      this.audio.playMusic('boss');
      this.emitHud();
    }
    if (!b.active) return;

    if (b.coreFlash > 0) b.coreFlash -= dt;
    if (b.leftCannonFlash > 0) b.leftCannonFlash -= dt;
    if (b.rightCannonFlash > 0) b.rightCannonFlash -= dt;

    if (b.dead) {
      b.deathTimer -= dt;
      if (b.deathTimer > 0 && Math.random() < 0.32) {
        const ex = b.x + 20 + Math.random() * 200;
        const ey = 140 + Math.random() * 420;
        this.vfx.spawnExplosion(ex, ey, 1.45, 0xff5a1f);
        this.audio.playExplosion(1.2);
        this.addShake(11, 0.18);
      }
      if (b.deathTimer <= 0 && this.phase === 'PLAYING') {
        this.phase = 'VICTORY';
        this.addScore(10000);
        this.audio.playMusic('victory');
        this.emitHud();
      }
      return;
    }

    if (!this.player.alive) return;

    // Left Plasma Cannon
    if (b.leftCannonAlive) {
      const cx = b.x + 32;
      const cy = 305;
      b.leftAim = Math.atan2(this.player.y - 28 - cy, this.player.x - cx);
      b.leftFireCd -= dt;
      if (b.leftFireCd <= 0) {
        b.leftFireCd = 1.65;
        this.spawnProjectile(false, 'ENEMY', cx + Math.cos(b.leftAim) * 34, cy + Math.sin(b.leftAim) * 34, b.leftAim, 355, 1, false, 8);
        this.vfx.spawnMuzzleFlash(cx + Math.cos(b.leftAim) * 34, cy + Math.sin(b.leftAim) * 34, b.leftAim, 0xff9e1b);
        this.audio.playEnemyShoot();
      }
    }

    // Right Plasma Cannon (fires 2-round spread when core is below 60%)
    if (b.rightCannonAlive) {
      const cx = b.x + 118;
      const cy = 285;
      b.rightAim = Math.atan2(this.player.y - 28 - cy, this.player.x - cx);
      b.rightFireCd -= dt;
      if (b.rightFireCd <= 0) {
        b.rightFireCd = b.coreHp < b.coreMaxHp * 0.6 ? 1.35 : 1.95;
        const angles = b.coreHp < b.coreMaxHp * 0.6 ? [b.rightAim - 0.14, b.rightAim + 0.14] : [b.rightAim];
        for (const a of angles) {
          this.spawnProjectile(false, 'ENEMY', cx + Math.cos(a) * 34, cy + Math.sin(a) * 34, a, 345, 1, false, 8);
        }
        this.vfx.spawnMuzzleFlash(cx + Math.cos(b.rightAim) * 34, cy + Math.sin(b.rightAim) * 34, b.rightAim, 0xff9e1b);
        this.audio.playEnemyShoot();
      }
    }

    // Upper bunker sniper fire
    b.sniperFireCd -= dt;
    if (b.sniperFireCd <= 0) {
      b.sniperFireCd = 2.6;
      const sx = b.x + 34;
      const sy = 122;
      const ang = Math.atan2(this.player.y - 28 - sy, this.player.x - sx);
      this.spawnProjectile(false, 'ENEMY', sx, sy, ang, 370, 1, false, 6);
      this.audio.playEnemyShoot();
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.age += dt;

      if (pr.weapon === 'F' && pr.baseX !== undefined && pr.baseY !== undefined) {
        // Spiraling fireball trajectory!
        pr.baseX += pr.vx * dt;
        pr.baseY += pr.vy * dt;
        pr.spiralPhase = (pr.spiralPhase ?? 0) + dt * 22;
        pr.x = pr.baseX + Math.cos(pr.spiralPhase) * 20;
        pr.y = pr.baseY + Math.sin(pr.spiralPhase) * 20;
      } else {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
      }

      pr.sprite.x = pr.x;
      pr.sprite.y = pr.y;

      // Off-screen cull
      if (
        pr.x < this.cameraX - 80 ||
        pr.x > this.cameraX + GAME_WIDTH + 100 ||
        pr.y < -80 ||
        pr.y > GAME_HEIGHT + 80 ||
        pr.age > 3.2
      ) {
        this.removeProjectile(i);
        continue;
      }

      if (pr.fromPlayer) {
        let consumed = false;

        // Check flying capsules
        for (const cap of this.capsules) {
          if (!cap.alive || !cap.spawned) continue;
          if (Math.hypot(pr.x - cap.x, pr.y - cap.y) < 26 + pr.radius) {
            cap.alive = false;
            cap.gfx.visible = false;
            this.vfx.spawnExplosion(cap.x, cap.y, 0.9, 0x36f5ff);
            this.audio.playExplosion(0.75);
            this.spawnPickup(cap.x, cap.y, cap.drop);
            this.addScore(300);
            if (!pr.pierce) consumed = true;
            break;
          }
        }
        if (consumed) {
          this.removeProjectile(i);
          continue;
        }

        // Check enemies
        for (const e of this.enemies) {
          if (!e.alive || !e.active) continue;
          if (e.kind === 'pillbox' && e.openAmount < 0.5) continue;
          const ey = e.kind === 'pillbox' ? e.y : e.y - 24;
          if (Math.abs(pr.x - e.x) < 22 + pr.radius && Math.abs(pr.y - ey) < 26 + pr.radius) {
            e.hp -= pr.damage;
            e.flashTimer = 0.08;
            this.vfx.spawnImpactSparks(pr.x, pr.y, 0xffd166, 6);
            if (e.hp <= 0) {
              this.destroyEnemy(e);
            } else {
              this.audio.playHit(e.kind === 'turret' || e.kind === 'pillbox');
            }
            if (!pr.pierce) {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          this.removeProjectile(i);
          continue;
        }

        // Check Defense Wall Boss components
        if (this.boss.active && !this.boss.dead) {
          const b = this.boss;
          // Left Cannon
          if (b.leftCannonAlive && Math.hypot(pr.x - (b.x + 32), pr.y - 305) < 28 + pr.radius) {
            b.leftCannonHp -= pr.damage;
            b.leftCannonFlash = 0.08;
            this.vfx.spawnImpactSparks(pr.x, pr.y, 0xffb703, 7);
            this.audio.playHit(true);
            if (b.leftCannonHp <= 0) {
              b.leftCannonAlive = false;
              this.vfx.spawnExplosion(b.x + 32, 305, 1.4);
              this.audio.playExplosion(1.1);
              this.addShake(8, 0.25);
              this.addScore(1500);
            }
            if (!pr.pierce) {
              this.removeProjectile(i);
              continue;
            }
          }

          // Right Cannon
          if (b.rightCannonAlive && Math.hypot(pr.x - (b.x + 118), pr.y - 285) < 28 + pr.radius) {
            b.rightCannonHp -= pr.damage;
            b.rightCannonFlash = 0.08;
            this.vfx.spawnImpactSparks(pr.x, pr.y, 0xffb703, 7);
            this.audio.playHit(true);
            if (b.rightCannonHp <= 0) {
              b.rightCannonAlive = false;
              this.vfx.spawnExplosion(b.x + 118, 285, 1.4);
              this.audio.playExplosion(1.1);
              this.addShake(8, 0.25);
              this.addScore(1500);
            }
            if (!pr.pierce) {
              this.removeProjectile(i);
              continue;
            }
          }

          // Crimson Alien Core (y=512, generous 54px radius so ground & platform fire both hit!)
          if (Math.hypot(pr.x - (b.x + 68), pr.y - 512) < 54 + pr.radius) {
            b.coreHp = Math.max(0, b.coreHp - pr.damage);
            b.coreFlash = 0.07;
            this.vfx.spawnImpactSparks(pr.x, pr.y, 0xff3b54, 8);
            this.audio.playHit(true);
            if (b.coreHp <= 0) {
              b.dead = true;
              b.deathTimer = 2.6;
              this.hitStopTimer = 0.08;
              this.vfx.spawnExplosion(b.x + 68, 512, 2.2, 0xff3b54);
              this.audio.playExplosion(1.5);
              this.addShake(14, 0.5);
            }
            if (!pr.pierce) {
              this.removeProjectile(i);
              continue;
            }
          }
        }
      } else {
        // Enemy projectile vs Player
        if (this.player.alive) {
          const py = this.player.isProne ? this.player.y - 12 : this.player.y - 30;
          const hitH = this.player.isProne ? 14 : 26;
          if (Math.abs(pr.x - this.player.x) < 15 + pr.radius && Math.abs(pr.y - py) < hitH + pr.radius) {
            this.removeProjectile(i);
            this.damagePlayer();
            continue;
          }
        }
      }
    }
  }

  private removeProjectile(idx: number) {
    const pr = this.projectiles[idx];
    pr.sprite.parent?.removeChild(pr.sprite);
    pr.sprite.destroy({ children: true });
    this.projectiles.splice(idx, 1);
  }

  private spawnPickup(x: number, y: number, drop: PickupType) {
    const visual = createPickupVisual(drop, this.vfx.getGlowTexture());
    visual.x = x;
    visual.y = y;
    this.entityLayer.addChild(visual);
    this.pickups.push({
      x,
      y,
      vx: 75,
      vy: -280,
      drop,
      life: 14,
      visual,
    });
  }

  private updatePickups(dt: number) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      pk.vy = Math.min(540, pk.vy + 900 * dt);
      const prevY = pk.y;
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;

      // Land on platforms
      for (const pl of STAGE1_PLATFORMS) {
        if (pk.x >= pl.x && pk.x <= pl.x + pl.w && prevY <= pl.y + 8 && pk.y >= pl.y - 14) {
          pk.y = pl.y - 14;
          pk.vy = 0;
          pk.vx = 0;
          break;
        }
      }

      pk.visual.x = pk.x;
      pk.visual.y = pk.y + Math.sin(this.elapsed * 7) * 3;

      // Collect by player
      if (this.player.alive && Math.hypot(this.player.x - pk.x, this.player.y - 26 - pk.y) < 34) {
        this.applyPickup(pk.drop);
        pk.visual.parent?.removeChild(pk.visual);
        pk.visual.destroy({ children: true });
        this.pickups.splice(i, 1);
        continue;
      }

      if (pk.life <= 0 || pk.y > GAME_HEIGHT + 80) {
        pk.visual.parent?.removeChild(pk.visual);
        pk.visual.destroy({ children: true });
        this.pickups.splice(i, 1);
      }
    }
  }

  private applyPickup(drop: PickupType) {
    this.audio.playPickup();
    this.addScore(1000);
    this.vfx.spawnLight(this.player.x, this.player.y - 30, 170, 0x36f5ff, 0.7, 0.25);

    if (drop === 'R') {
      this.player.rapidFire = true;
    } else if (drop === 'B') {
      this.player.barrierTimer = 14;
    } else {
      this.player.weapon = drop;
    }
    this.emitHud();
  }

  private damagePlayer() {
    const p = this.player;
    if (!p.alive || p.invulnTimer > 0 || p.barrierTimer > 0) return;

    p.hp -= 1;
    if (p.hp <= 0) {
      this.killPlayer();
    } else {
      p.invulnTimer = 1.5;
      this.vfx.spawnImpactSparks(p.x, p.y - 28, 0xff3b54, 12);
      this.audio.playHit(false);
      this.addShake(7, 0.2);
      this.emitHud();
    }
  }

  private killPlayer() {
    const p = this.player;
    if (!p.alive) return;
    p.alive = false;
    p.lives -= 1;
    p.respawnTimer = 1.45;
    this.hitStopTimer = 0.06;
    this.vfx.spawnExplosion(p.x, p.y - 24, 1.35, 0xff2a42);
    this.audio.playPlayerDeath();
    this.addShake(11, 0.3);
    this.emitHud();
  }

  private updateCamera(dt: number) {
    // Classic forward-only Contra scrolling (with gentle freedom back within current screen)
    const targetX = Math.max(
      this.cameraX,
      Math.min(BOSS_LOCK_X, this.player.x - GAME_WIDTH * 0.36)
    );
    this.cameraX += (targetX - this.cameraX) * Math.min(1, dt * 8);
  }

  private applyCameraTransform(dt: number) {
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      shakeX = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      this.shakeIntensity *= 0.9;
    }

    this.worldContainer.x = Math.round(-this.cameraX + shakeX);
    this.worldContainer.y = Math.round(shakeY);

    // Multi-layer parallax scrolling
    this.farBgLayer.x = Math.round(-this.cameraX * 0.16);
    this.midBgLayer.x = Math.round(-this.cameraX * 0.42);
  }

  private emitHud() {
    this.onHudUpdate({
      phase: this.phase,
      heroId: this.heroId,
      heroPortraits: this.heroPortraits,
      heroFullSprites: this.heroFullSprites,
      score: this.score,
      hiScore: this.hiScore,
      lives: Math.max(0, this.player.lives),
      hp: Math.max(0, this.player.hp),
      maxHp: this.player.maxHp,
      weapon: this.player.weapon,
      rapidFire: this.player.rapidFire,
      barrierTimer: this.player.barrierTimer,
      difficulty: this.difficulty,
      konamiActive: this.konamiActive,
      bossActive: this.boss.active && !this.boss.dead,
      bossHp: Math.ceil(this.boss.coreHp),
      bossMaxHp: this.boss.coreMaxHp,
      fps: this.fps,
      stageProgress: Math.min(1, this.player.x / BOSS_LOCK_X),
      muted: this.audio.isMuted(),
    });
  }
}
