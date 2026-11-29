import './style.css';
import { ContraEngine } from './game/engine';
import { getHeroDef, HERO_ROSTER, HeroId } from './game/heroes';
import { TouchControls } from './game/touchControls';
import { HudSnapshot, VisualSettings, WeaponType } from './game/types';

const WEAPON_META: Record<WeaponType, { icon: string; name: string }> = {
  RIFLE: { icon: 'R', name: 'PULSE RIFLE' },
  M: { icon: 'M', name: 'MACHINE GUN' },
  S: { icon: 'S', name: 'SPREAD GUN' },
  L: { icon: 'L', name: 'LASER BEAM' },
  F: { icon: 'F', name: 'FIREBALL' },
};

const shellEl = document.getElementById('game-shell')!;
const mountEl = document.getElementById('canvas-mount')!;
const uiEl = document.getElementById('ui-overlay')!;

let latestHud: HudSnapshot | null = null;
let vqDrawerOpen = false;
let konamiToastTimer: number | null = null;
let showKonamiToast = false;
let lastStructureKey = '';

const engine = new ContraEngine(
  mountEl,
  (snap) => {
    latestHud = snap;
    touchControls.setGameplayActive(snap.phase === 'PLAYING');
    renderUi();
  },
  () => {
    showKonamiToast = true;
    if (konamiToastTimer) clearTimeout(konamiToastTimer);
    konamiToastTimer = window.setTimeout(() => {
      showKonamiToast = false;
      renderUi(true);
    }, 3400);
    renderUi(true);
  }
);

const touchControls = new TouchControls(shellEl, engine.getTouchInput());

// Single delegated click listener on #ui-overlay — never loses clicks!
uiEl.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button');
  if (!target) return;

  if (target.dataset.hero) {
    engine.setHero(target.dataset.hero as HeroId);
    renderUi(true);
    return;
  }

  if (target.dataset.mode) {
    engine.setDifficulty(target.dataset.mode as 'CLASSIC' | 'MODERN');
    renderUi(true);
    return;
  }

  if (target.dataset.vq) {
    const key = target.dataset.vq as keyof VisualSettings;
    engine.updateVisualSettings({ [key]: !engine.visualSettings[key] });
    renderUi(true);
    return;
  }

  const action = target.dataset.action;
  if (action === 'start') {
    vqDrawerOpen = false;
    engine.startGame();
    renderUi(true);
  } else if (action === 'resume' || action === 'pause') {
    engine.togglePause();
    renderUi(true);
  } else if (action === 'title') {
    vqDrawerOpen = false;
    engine.returnToTitle();
    renderUi(true);
  } else if (action === 'toggle-mute') {
    engine.toggleMute();
    renderUi(true);
  } else if (action === 'toggle-vq') {
    vqDrawerOpen = !vqDrawerOpen;
    renderUi(true);
  } else if (action === 'close-vq') {
    vqDrawerOpen = false;
    renderUi(true);
  }
});

function renderVisualDrawer(s: VisualSettings): string {
  const row = (key: keyof VisualSettings, label: string) => `
    <div class="vq-row">
      <span>${label}</span>
      <button class="toggle-pill ${s[key] ? 'on' : ''}" data-vq="${key}">
        ${s[key] ? 'ON' : 'OFF'}
      </button>
    </div>
  `;

  return `
    <div class="vq-drawer">
      <div class="vq-title">
        <span>VISUAL QUALITY (WEBGL)</span>
        <button class="toggle-pill" data-action="close-vq">✕</button>
      </div>
      ${row('bloom', 'Additive Bloom & Glow')}
      ${row('dynamicLighting', 'Dynamic Muzzle/Blast Lights')}
      ${row('weather', 'Rain, Mist & Sunbeams')}
      ${row('screenShake', 'Impact Screen Shake')}
      ${row('showFps', 'FPS Performance Meter')}
    </div>
  `;
}

function computeStructureKey(h: HudSnapshot, vq: VisualSettings): string {
  return [
    h.phase,
    h.heroId,
    Object.keys(h.heroPortraits).length,
    h.difficulty,
    h.konamiActive,
    showKonamiToast,
    vqDrawerOpen,
    h.muted,
    h.lives,
    h.hp,
    h.maxHp,
    h.weapon,
    h.rapidFire,
    h.barrierTimer > 0,
    h.bossActive,
    vq.bloom,
    vq.dynamicLighting,
    vq.weather,
    vq.screenShake,
    vq.showFps,
  ].join('|');
}

function updateLiveNumbers(h: HudSnapshot) {
  const scoreEl = document.getElementById('hud-score');
  if (scoreEl) scoreEl.textContent = String(h.score).padStart(6, '0');

  const hiScoreEl = document.getElementById('hud-hiscore');
  if (hiScoreEl) hiScoreEl.textContent = String(h.hiScore).padStart(6, '0');

  const fpsEl = document.getElementById('hud-fps');
  if (fpsEl) fpsEl.textContent = `${h.fps} FPS`;

  const shieldEl = document.getElementById('hud-shield-label');
  if (shieldEl) {
    shieldEl.textContent = h.barrierTimer > 0 ? `LIVES • SHIELD ${Math.ceil(h.barrierTimer)}s` : 'LIVES';
  }

  const bossPctEl = document.getElementById('hud-boss-pct');
  const bossFillEl = document.getElementById('hud-boss-fill');
  if (bossPctEl && bossFillEl && h.bossActive) {
    const pct = Math.max(0, Math.min(100, (h.bossHp / h.bossMaxHp) * 100));
    bossPctEl.textContent = `${Math.round(pct)}%`;
    bossFillEl.style.width = `${pct}%`;
  }
}

function renderUi(forceRebuild = false) {
  if (!latestHud) return;
  const h = latestHud;
  const vq = engine.visualSettings;

  const nextKey = computeStructureKey(h, vq);
  if (!forceRebuild && nextKey === lastStructureKey) {
    updateLiveNumbers(h);
    return;
  }
  lastStructureKey = nextKey;

  const toastHtml = showKonamiToast
    ? `<div class="konami-toast">★ KONAMI CODE ACTIVATED — 30 LIVES ★</div>`
    : '';

  if (h.phase === 'TITLE') {
    const activeHero = getHeroDef(h.heroId);
    const heroCardsHtml = HERO_ROSTER.map((hero) => {
      const portUrl = h.heroPortraits[hero.id] || hero.spritePath;
      return `
        <button class="hero-card ${h.heroId === hero.id ? 'selected' : ''}" data-hero="${hero.id}" style="--hero-accent:${hero.accentColor}">
          <img class="hero-portrait" src="${portUrl}" alt="${hero.name}" />
          <div class="hero-card-name">${hero.name}</div>
        </button>
      `;
    }).join('');

    uiEl.innerHTML = `
      ${toastHtml}
      <div class="screen-backdrop">
        <div class="title-art-bg" style="background-color:#050912;background-image: url('./assets/title-art.jpg')"></div>

        <div class="title-top-row">
          <div class="edition-pill">OPERATION GALUGA HD ROSTER • WEBGL 60+ FPS</div>
          <div class="hud-actions">
            <button class="icon-btn ${vqDrawerOpen ? 'active' : ''}" data-action="toggle-vq">⚙ VISUALS</button>
            <button class="icon-btn" data-action="toggle-mute">${h.muted ? '🔇 MUTED' : '🔊 AUDIO'}</button>
          </div>
        </div>

        <div class="title-hero" style="max-width:740px;">
          <div class="logo-main">CONTRA</div>
          <div class="logo-sub">JUNGLE ASSAULT HD</div>

          <div class="hero-roster-wrap">
            <div class="hero-roster-label">SELECT HERO — 6 PLAYABLE COMMANDOS</div>
            <div class="hero-grid">${heroCardsHtml}</div>
            <div class="hero-perk-bar">
              <span class="hero-perk-pill" style="border-color:${activeHero.accentColor};color:${activeHero.accentColor}">${activeHero.callsign}</span>
              <span>${activeHero.perkLabel}</span>
            </div>
          </div>

          <div class="mode-selector" style="margin-top:14px;max-width:540px;">
            <button class="mode-card ${h.difficulty === 'CLASSIC' ? 'selected' : ''}" data-mode="CLASSIC">
              <div class="mode-title">ARCADE CLASSIC</div>
              <div class="mode-desc">1-hit kill, ${h.konamiActive ? '30' : '3'} lives.</div>
            </button>
            <button class="mode-card ${h.difficulty === 'MODERN' ? 'selected' : ''}" data-mode="MODERN">
              <div class="mode-title">MODERN HD</div>
              <div class="mode-desc">${3 + activeHero.bonusHp}-HP armor bar, ${h.konamiActive ? '30' : '3'} lives.</div>
            </button>
          </div>

          <div class="cta-row" style="margin-top:16px;">
            <button class="btn-primary" data-action="start">DEPLOY AS ${activeHero.name}</button>
            <div class="hud-card">
              <div class="hud-label">HI-SCORE</div>
              <div class="hud-value" id="hud-hiscore">${String(h.hiScore).padStart(6, '0')}</div>
            </div>
          </div>
        </div>

        <div class="title-footer">
          <div class="controls-strip">
            <span><span class="keycap">WASD</span>/<span class="keycap">ARROWS</span> 8-Way Aim</span>
            <span><span class="keycap">J</span>/<span class="keycap">Z</span> Fire</span>
            <span><span class="keycap">SPACE</span> Jump / 2×Jump / Hover</span>
            <span><span class="keycap">C</span>/<span class="keycap">E</span> Dash</span>
            <span><span class="keycap">SHIFT</span> Aim-Lock</span>
          </div>
          <div class="konami-hint">
            ${h.konamiActive ? '★ 30 LIVES ARMED ★' : 'TIP: ↑↑↓↓←→←→BA • GAMEPAD READY'}
          </div>
        </div>
      </div>
      ${vqDrawerOpen ? renderVisualDrawer(vq) : ''}
    `;
    return;
  }

  const wMeta = WEAPON_META[h.weapon];
  const livesDisplay =
    h.lives <= 5
      ? Array.from({ length: h.lives }, () => `<span class="life-pip"></span>`).join('')
      : `<span class="life-pip"></span><span style="font-family:Orbitron;font-size:13px;font-weight:900;margin-left:4px;">×${h.lives}</span>`;

  const hpBarHtml =
    h.maxHp > 1
      ? `<div class="hp-row">${Array.from(
          { length: h.maxHp },
          (_, i) => `<div class="hp-seg ${i < h.hp ? 'filled' : ''}"></div>`
        ).join('')}</div>`
      : '';

  const bossBarHtml = h.bossActive
    ? `
      <div class="boss-bar-wrap">
        <div class="boss-bar-header">
          <span>FORTRESS DEFENSE WALL — ALIEN CORE</span>
          <span id="hud-boss-pct">${Math.round((h.bossHp / h.bossMaxHp) * 100)}%</span>
        </div>
        <div class="boss-bar-track">
          <div class="boss-bar-fill" id="hud-boss-fill" style="width:${(h.bossHp / h.bossMaxHp) * 100}%"></div>
        </div>
      </div>
    `
    : '';

  let modalHtml = '';
  if (h.phase === 'PAUSED') {
    modalHtml = `
      <div class="center-modal">
        <div class="modal-card">
          <div class="modal-title">PAUSED</div>
          <p style="color:#94a3b8;font-size:14px;margin-bottom:22px;">Stage 1 — Jungle Assault (${Math.round(h.stageProgress * 100)}% to Fortress)</p>
          <div style="display:flex;gap:12px;justify-content:center;">
            <button class="btn-primary" data-action="resume">RESUME</button>
            <button class="btn-secondary" data-action="title">TITLE</button>
          </div>
        </div>
      </div>
    `;
  } else if (h.phase === 'GAMEOVER') {
    modalHtml = `
      <div class="center-modal">
        <div class="modal-card">
          <div class="modal-title gameover">MISSION FAILED</div>
          <div class="modal-stats">
            <div class="stat-box">
              <div class="hud-label">FINAL SCORE</div>
              <div class="hud-value">${String(h.score).padStart(6, '0')}</div>
            </div>
            <div class="stat-box">
              <div class="hud-label">HI-SCORE</div>
              <div class="hud-value">${String(h.hiScore).padStart(6, '0')}</div>
            </div>
          </div>
          <div style="display:flex;gap:12px;justify-content:center;">
            <button class="btn-primary" data-action="start">RETRY STAGE 1</button>
            <button class="btn-secondary" data-action="title">TITLE</button>
          </div>
        </div>
      </div>
    `;
  } else if (h.phase === 'VICTORY') {
    modalHtml = `
      <div class="center-modal">
        <div class="modal-card">
          <div class="modal-title victory">STAGE 1 CLEARED!</div>
          <p style="color:#cbd5e1;font-size:14px;">The Red Falcon Defense Wall has been obliterated.</p>
          <div class="modal-stats">
            <div class="stat-box">
              <div class="hud-label">FINAL SCORE</div>
              <div class="hud-value">${String(h.score).padStart(6, '0')}</div>
            </div>
            <div class="stat-box">
              <div class="hud-label">HI-SCORE</div>
              <div class="hud-value">${String(h.hiScore).padStart(6, '0')}</div>
            </div>
          </div>
          <div style="display:flex;gap:12px;justify-content:center;">
            <button class="btn-primary" data-action="start">PLAY AGAIN</button>
            <button class="btn-secondary" data-action="title">TITLE</button>
          </div>
        </div>
      </div>
    `;
  }

  const activeHero = getHeroDef(h.heroId);
  const heroAvatarUrl = h.heroPortraits[h.heroId] || activeHero.spritePath;

  uiEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-group">
        <div class="hud-card hud-hero-card" style="--hero-accent:${activeHero.accentColor}">
          <img class="hud-hero-avatar" src="${heroAvatarUrl}" alt="${activeHero.name}" />
          <div>
            <div class="hud-label" id="hud-shield-label">${activeHero.name} ${h.barrierTimer > 0 ? '• SHIELD ' + Math.ceil(h.barrierTimer) + 's' : ''}</div>
            <div class="hud-lives">${livesDisplay}</div>
            ${hpBarHtml}
          </div>
        </div>

        <div class="hud-card">
          <div class="hud-label">SCORE</div>
          <div class="hud-value" id="hud-score">${String(h.score).padStart(6, '0')}</div>
        </div>

        <div class="hud-card weapon-badge">
          <div class="weapon-icon">${wMeta.icon}</div>
          <div>
            <div class="hud-label">WEAPON ${h.rapidFire ? '• RAPID' : ''}</div>
            <div class="weapon-name">${wMeta.name}</div>
          </div>
        </div>
      </div>

      <div class="hud-actions">
        ${vq.showFps ? `<div class="fps-badge" id="hud-fps">${h.fps} FPS</div>` : ''}
        <button class="icon-btn ${vqDrawerOpen ? 'active' : ''}" data-action="toggle-vq">⚙ VISUALS</button>
        <button class="icon-btn" data-action="toggle-mute">${h.muted ? '🔇' : '🔊'}</button>
        <button class="icon-btn" data-action="pause">⏸</button>
      </div>
    </div>

    ${bossBarHtml}
    ${vqDrawerOpen ? renderVisualDrawer(vq) : ''}
    ${modalHtml}
  `;
}

engine.init();
