import { HeroId } from './heroes';

export type WeaponType = 'RIFLE' | 'M' | 'S' | 'L' | 'F';
export type PickupType = 'M' | 'S' | 'L' | 'F' | 'R' | 'B';
export type DifficultyMode = 'CLASSIC' | 'MODERN';
export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAMEOVER' | 'VICTORY';

export interface VisualSettings {
  bloom: boolean;
  dynamicLighting: boolean;
  weather: boolean;
  screenShake: boolean;
  showFps: boolean;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay: boolean;
  style: 'grass' | 'rock' | 'steel' | 'bridge';
}

export interface WaterZoneDef {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BridgeDef {
  id: string;
  x: number;
  y: number;
  segments: number;
  segmentWidth: number;
}

export type EnemyKind = 'runner' | 'sniper' | 'turret' | 'pillbox';

export interface EnemySpawnDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  drop?: PickupType;
}

export interface CapsuleSpawnDef {
  id: string;
  triggerX: number;
  y: number;
  drop: PickupType;
}

export interface HudSnapshot {
  phase: GamePhase;
  heroId: HeroId;
  heroPortraits: Partial<Record<HeroId, string>>;
  heroFullSprites: Partial<Record<HeroId, string>>;
  score: number;
  hiScore: number;
  lives: number;
  hp: number;
  maxHp: number;
  weapon: WeaponType;
  rapidFire: boolean;
  barrierTimer: number;
  difficulty: DifficultyMode;
  konamiActive: boolean;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  fps: number;
  stageProgress: number;
  muted: boolean;
}

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const LEVEL_WIDTH = 6400;
export const BOSS_LOCK_X = 5120;
