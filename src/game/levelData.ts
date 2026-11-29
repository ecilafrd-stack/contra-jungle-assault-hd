import {
  BridgeDef,
  CapsuleSpawnDef,
  EnemySpawnDef,
  PlatformDef,
  WaterZoneDef,
} from './types';

export const WATER_SURFACE_Y = 638;

export const STAGE1_PLATFORMS: PlatformDef[] = [
  // ==================== SECTION 1: JUNGLE CLIFF APPROACH (0 - 1620) ====================
  { id: 'p-start-low', x: 0, y: 575, w: 680, h: 150, oneWay: false, style: 'rock' },
  { id: 'p-start-main', x: 0, y: 395, w: 1620, h: 36, oneWay: true, style: 'grass' },
  { id: 'p-start-mid1', x: 520, y: 495, w: 280, h: 28, oneWay: true, style: 'grass' },
  { id: 'p-start-high1', x: 340, y: 270, w: 310, h: 28, oneWay: true, style: 'grass' },
  { id: 'p-start-mid2', x: 960, y: 530, w: 260, h: 28, oneWay: true, style: 'grass' },
  { id: 'p-start-high2', x: 860, y: 275, w: 380, h: 28, oneWay: true, style: 'grass' },
  { id: 'p-start-step', x: 1320, y: 530, w: 300, h: 32, oneWay: true, style: 'rock' },

  // ==================== BRIDGE 1 GAP: 1620 - 2100 (water below) ====================
  // Exploding Bridge 1 spans x=1620..2100 at y=395
  // Stepping stone under Bridge 1 so player can climb out of water easily
  { id: 'p-b1-step', x: 1960, y: 560, w: 150, h: 26, oneWay: true, style: 'rock' },

  // ==================== SECTION 2: DEEP CANOPY & RIVER (2100 - 3340) ====================
  { id: 'p-mid-main1', x: 2100, y: 395, w: 1240, h: 36, oneWay: true, style: 'grass' },
  { id: 'p-mid-low1', x: 2100, y: 550, w: 320, h: 180, oneWay: false, style: 'rock' },
  { id: 'p-mid-high1', x: 2240, y: 265, w: 360, h: 28, oneWay: true, style: 'grass' },
  { id: 'p-mid-low2', x: 2620, y: 535, w: 280, h: 28, oneWay: true, style: 'grass' },
  { id: 'p-mid-high2', x: 2760, y: 250, w: 390, h: 28, oneWay: true, style: 'grass' },
  { id: 'p-mid-low3', x: 3040, y: 545, w: 300, h: 200, oneWay: false, style: 'rock' },

  // ==================== BRIDGE 2 GAP: 3340 - 3820 (water below) ====================
  // Exploding Bridge 2 spans x=3340..3820 at y=395
  { id: 'p-b2-step', x: 3680, y: 560, w: 150, h: 26, oneWay: true, style: 'rock' },

  // ==================== SECTION 3: FORTRESS OUTSKIRTS (3820 - 5120) ====================
  { id: 'p-fort-main1', x: 3820, y: 395, w: 680, h: 36, oneWay: true, style: 'grass' },
  { id: 'p-fort-low1', x: 3820, y: 560, w: 460, h: 165, oneWay: false, style: 'rock' },
  { id: 'p-fort-high1', x: 3980, y: 268, w: 340, h: 28, oneWay: true, style: 'steel' },
  { id: 'p-fort-step1', x: 4460, y: 475, w: 340, h: 32, oneWay: true, style: 'steel' },
  { id: 'p-fort-high2', x: 4520, y: 315, w: 340, h: 28, oneWay: true, style: 'steel' },
  { id: 'p-fort-ground', x: 4400, y: 585, w: 2000, h: 140, oneWay: false, style: 'rock' },

  // ==================== SECTION 4: BOSS ARENA (5120 - 6400) ====================
  { id: 'p-boss-plat1', x: 5220, y: 455, w: 240, h: 26, oneWay: true, style: 'steel' },
  { id: 'p-boss-plat2', x: 5540, y: 360, w: 230, h: 26, oneWay: true, style: 'steel' },
  { id: 'p-boss-plat3', x: 5540, y: 485, w: 230, h: 26, oneWay: true, style: 'steel' },
  { id: 'p-boss-plat4', x: 5840, y: 455, w: 190, h: 26, oneWay: true, style: 'steel' },
];

export const STAGE1_WATER: WaterZoneDef[] = [
  { x: 680, y: WATER_SURFACE_Y, w: 1420, h: 110 },
  { x: 2420, y: WATER_SURFACE_Y, w: 620, h: 110 },
  { x: 3340, y: WATER_SURFACE_Y, w: 480, h: 110 },
  { x: 4280, y: WATER_SURFACE_Y, w: 120, h: 110 },
];

export const STAGE1_BRIDGES: BridgeDef[] = [
  { id: 'bridge-1', x: 1620, y: 395, segments: 6, segmentWidth: 80 },
  { id: 'bridge-2', x: 3340, y: 395, segments: 6, segmentWidth: 80 },
];

export const STAGE1_ENEMIES: EnemySpawnDef[] = [
  // Section 1
  { id: 'e-1', kind: 'runner', x: 620, y: 395 },
  { id: 'e-2', kind: 'sniper', x: 760, y: 495 },
  { id: 'e-3', kind: 'runner', x: 890, y: 395 },
  { id: 'e-4', kind: 'pillbox', x: 1050, y: 355, drop: 'M' },
  { id: 'e-5', kind: 'sniper', x: 1160, y: 275 },
  { id: 'e-6', kind: 'turret', x: 1380, y: 530 },
  { id: 'e-7', kind: 'runner', x: 1480, y: 395 },
  { id: 'e-8', kind: 'sniper', x: 1560, y: 395 },

  // Bridge 1 guard
  { id: 'e-9', kind: 'runner', x: 1940, y: 395 },
  { id: 'e-10', kind: 'sniper', x: 2190, y: 395 },

  // Section 2
  { id: 'e-11', kind: 'turret', x: 2360, y: 395 },
  { id: 'e-12', kind: 'sniper', x: 2490, y: 265 },
  { id: 'e-13', kind: 'pillbox', x: 2680, y: 355, drop: 'S' },
  { id: 'e-14', kind: 'runner', x: 2760, y: 395 },
  { id: 'e-15', kind: 'runner', x: 2920, y: 395 },
  { id: 'e-16', kind: 'turret', x: 2980, y: 250 },
  { id: 'e-17', kind: 'sniper', x: 3180, y: 545 },
  { id: 'e-18', kind: 'turret', x: 3260, y: 395 },

  // Bridge 2 guard
  { id: 'e-19', kind: 'runner', x: 3650, y: 395 },
  { id: 'e-20', kind: 'sniper', x: 3910, y: 395 },

  // Section 3: Fortress Approach
  { id: 'e-21', kind: 'pillbox', x: 4120, y: 228, drop: 'L' },
  { id: 'e-22', kind: 'turret', x: 4240, y: 395 },
  { id: 'e-23', kind: 'runner', x: 4380, y: 395 },
  { id: 'e-24', kind: 'sniper', x: 4660, y: 315 },
  { id: 'e-25', kind: 'turret', x: 4720, y: 475 },
  { id: 'e-26', kind: 'pillbox', x: 4880, y: 545, drop: 'B' },
  { id: 'e-27', kind: 'runner', x: 4980, y: 585 },
  { id: 'e-28', kind: 'sniper', x: 5060, y: 585 },
];

export const STAGE1_CAPSULES: CapsuleSpawnDef[] = [
  { id: 'cap-1', triggerX: 460, y: 165, drop: 'R' },
  { id: 'cap-2', triggerX: 1520, y: 155, drop: 'S' },
  { id: 'cap-3', triggerX: 2880, y: 150, drop: 'F' },
  { id: 'cap-4', triggerX: 4320, y: 155, drop: 'S' },
];
