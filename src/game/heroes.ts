export type HeroId = 'bill' | 'lance' | 'ariana' | 'lucia' | 'stanley' | 'probotector';

export interface HeroDef {
  id: HeroId;
  name: string;
  callsign: string;
  perkLabel: string;
  spritePath: string;
  accentColor: string;
  accentHex: number;
  speedMult: number;
  maxJumps: number;
  hasDash: boolean;
  hasHover: boolean;
  bonusHp: number;
  fireRateMult: number;
  displayHeight: number;
}

export const HERO_ROSTER: HeroDef[] = [
  {
    id: 'bill',
    name: 'BILL RIZER',
    callsign: 'CONTRA UNIT',
    perkLabel: 'Double Jump • Tactical Dash',
    spritePath: './assets/sprites/hero_bill.jpg',
    accentColor: '#ff3548',
    accentHex: 0xff3548,
    speedMult: 1.0,
    maxJumps: 2,
    hasDash: true,
    hasHover: false,
    bonusHp: 0,
    fireRateMult: 1.0,
    displayHeight: 82,
  },
  {
    id: 'lance',
    name: 'LANCE BEAN',
    callsign: 'CONTRA UNIT',
    perkLabel: 'Double Jump • Rapid Trigger',
    spritePath: './assets/sprites/hero_lance.jpg',
    accentColor: '#3b82f6',
    accentHex: 0x3b82f6,
    speedMult: 1.04,
    maxJumps: 2,
    hasDash: true,
    hasHover: false,
    bonusHp: 0,
    fireRateMult: 0.88,
    displayHeight: 82,
  },
  {
    id: 'ariana',
    name: 'ARIANA',
    callsign: 'GALUGA RESISTANCE',
    perkLabel: 'Double Jump • High-Speed Dash',
    spritePath: './assets/sprites/hero_ariana.jpg',
    accentColor: '#10b981',
    accentHex: 0x10b981,
    speedMult: 1.14,
    maxJumps: 2,
    hasDash: true,
    hasHover: false,
    bonusHp: 0,
    fireRateMult: 0.94,
    displayHeight: 79,
  },
  {
    id: 'lucia',
    name: 'LUCIA',
    callsign: 'CYBER COMMANDO',
    perkLabel: 'Double Jump • Plasma Hover',
    spritePath: './assets/sprites/hero_lucia.jpg',
    accentColor: '#2cf3ff',
    accentHex: 0x2cf3ff,
    speedMult: 1.06,
    maxJumps: 2,
    hasDash: false,
    hasHover: true,
    bonusHp: 0,
    fireRateMult: 0.92,
    displayHeight: 80,
  },
  {
    id: 'stanley',
    name: 'LT. IRONSIDE',
    callsign: 'HEAVY EXO-MARINE',
    perkLabel: 'Hover Jet • Heavy Armor (+1 HP)',
    spritePath: './assets/sprites/hero_stanley.jpg',
    accentColor: '#f59e0b',
    accentHex: 0xf59e0b,
    speedMult: 0.94,
    maxJumps: 1,
    hasDash: false,
    hasHover: true,
    bonusHp: 1,
    fireRateMult: 0.9,
    displayHeight: 88,
  },
  {
    id: 'probotector',
    name: 'PROBOTECTOR',
    callsign: 'COMBAT MECH RD-008',
    perkLabel: 'Hover Thruster • Armored (+1 HP)',
    spritePath: './assets/sprites/hero_probotector.jpg',
    accentColor: '#e11d48',
    accentHex: 0xe11d48,
    speedMult: 0.98,
    maxJumps: 1,
    hasDash: false,
    hasHover: true,
    bonusHp: 1,
    fireRateMult: 0.92,
    displayHeight: 86,
  },
];

export function getHeroDef(id: HeroId): HeroDef {
  return HERO_ROSTER.find((h) => h.id === id) ?? HERO_ROSTER[0];
}
