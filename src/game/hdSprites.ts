import { Texture } from 'pixi.js';
import { HERO_ROSTER, HeroId } from './heroes';

export interface ProcessedSprite {
  texture: Texture;
  portraitDataUrl: string;
  fullBodyDataUrl: string;
  width: number;
  height: number;
}

export interface HdSpritePack {
  heroes: Partial<Record<HeroId, ProcessedSprite>>;
  runner?: ProcessedSprite;
  sniper?: ProcessedSprite;
  turret?: ProcessedSprite;
}

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

/**
 * Studio-grade edge flood-fill chroma-key green removal + edge despill + tight auto-crop.
 * Protects interior greens (e.g. olive/teal camo) while cleanly removing exterior #00FF00 background.
 */
async function processChromaKeySprite(url: string, maxHeight = 320): Promise<ProcessedSprite> {
  const img = await loadHtmlImage(url);
  const scale = Math.min(1, maxHeight / img.height);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const isChromaGreen = (idx: number, strict: boolean): boolean => {
    const r = d[idx];
    const g = d[idx + 1];
    const b = d[idx + 2];
    const maxRB = Math.max(r, b);
    if (strict) {
      return g > 140 && g - maxRB > 52 && g > maxRB * 1.38;
    }
    return g > 72 && g - maxRB > 22 && g > maxRB * 1.14;
  };

  // 1. BFS Flood-fill from all 4 image borders
  const visited = new Uint8Array(w * h);
  const bgMask = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let qHead = 0;
  let qTail = 0;

  const tryPush = (x: number, y: number) => {
    const p = y * w + x;
    if (visited[p]) return;
    visited[p] = 1;
    if (isChromaGreen(p * 4, false)) {
      bgMask[p] = 1;
      queue[qTail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  while (qHead < qTail) {
    const p = queue[qHead++];
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) tryPush(x - 1, y);
    if (x < w - 1) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y < h - 1) tryPush(x, y + 1);
  }

  // 2. Also remove bright neon-green enclosed gaps (e.g., between legs / arms)
  for (let p = 0; p < w * h; p++) {
    if (!bgMask[p] && isChromaGreen(p * 4, true)) {
      bgMask[p] = 1;
    }
  }

  // 3. Apply transparency + green-spill suppression on boundary pixels
  for (let p = 0; p < w * h; p++) {
    const idx = p * 4;
    if (bgMask[p]) {
      d[idx + 3] = 0;
      continue;
    }
    const x = p % w;
    const y = (p - x) / w;
    let nearBg = 0;
    if (x > 0 && bgMask[p - 1]) nearBg++;
    if (x < w - 1 && bgMask[p + 1]) nearBg++;
    if (y > 0 && bgMask[p - w]) nearBg++;
    if (y < h - 1 && bgMask[p + w]) nearBg++;

    const r = d[idx];
    const g = d[idx + 1];
    const b = d[idx + 2];
    const maxRB = Math.max(r, b);

    if (nearBg > 0) {
      // Despill green fringe completely
      if (g > maxRB) {
        d[idx + 1] = maxRB;
      }
      if (g - maxRB > 14) {
        d[idx + 3] = Math.round(d[idx + 3] * (nearBg >= 2 ? 0.35 : 0.68));
      }
    } else if (g > maxRB + 28 && g > 110) {
      // Subtle despill for anti-aliased inner fringe
      d[idx + 1] = Math.round((g + maxRB) * 0.5);
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // 4. Tight bounding-box auto-crop so feet align accurately to anchor (0.5, 1.0)
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  const cropped = document.createElement('canvas');
  cropped.width = cropW;
  cropped.height = cropH;
  const cctx = cropped.getContext('2d')!;
  cctx.drawImage(work, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

  // 5. Generate crisp upper-body portrait dataURL for Character Select cards
  const portSize = 128;
  const port = document.createElement('canvas');
  port.width = portSize;
  port.height = portSize;
  const pctx = port.getContext('2d')!;
  const srcH = Math.min(cropH, Math.round(cropH * 0.62));
  const srcW = Math.min(cropW, Math.round(srcH * 1.05));
  const srcX = Math.max(0, Math.round((cropW - srcW) * 0.45));
  pctx.drawImage(cropped, srcX, 0, srcW, srcH, 0, 4, portSize, portSize);

  return {
    texture: Texture.from(cropped),
    portraitDataUrl: port.toDataURL('image/png'),
    fullBodyDataUrl: cropped.toDataURL('image/png'),
    width: cropW,
    height: cropH,
  };
}

export async function loadHdSpritePack(): Promise<HdSpritePack> {
  const pack: HdSpritePack = { heroes: {} };

  const heroJobs = HERO_ROSTER.map(async (hero) => {
    try {
      pack.heroes[hero.id] = await processChromaKeySprite(hero.spritePath, 320);
    } catch {
      // Fallback gracefully if asset missing
    }
  });

  const npcJobs = [
    processChromaKeySprite('./assets/sprites/npc_runner.jpg', 280)
      .then((res) => { pack.runner = res; })
      .catch(() => {}),
    processChromaKeySprite('./assets/sprites/npc_sniper.jpg', 280)
      .then((res) => { pack.sniper = res; })
      .catch(() => {}),
    processChromaKeySprite('./assets/sprites/npc_turret.jpg', 260)
      .then((res) => { pack.turret = res; })
      .catch(() => {}),
  ];

  await Promise.all([...heroJobs, ...npcJobs]);
  return pack;
}
