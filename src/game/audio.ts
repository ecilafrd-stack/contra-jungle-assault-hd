import { WeaponType } from './types';

type MusicTrack = 'none' | 'title' | 'stage' | 'boss' | 'victory';

const NOTE_FREQ: Record<string, number> = {
  E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, B2: 123.47,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private currentTrack: MusicTrack = 'none';
  private stepIndex = 0;
  private stepTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.34;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.72;
      this.sfxGain.connect(this.masterGain);

      // Pre-build 1.5s white noise buffer for explosions, snares, and gunfire punch
      const length = Math.floor(this.ctx.sampleRate * 1.5);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  // ==================== SYNTH-ROCK SEQUENCER ====================
  public playMusic(track: MusicTrack) {
    if (this.currentTrack === track) return;
    this.stopMusic();
    this.currentTrack = track;
    if (track === 'none') return;

    this.ensureContext();
    this.stepIndex = 0;

    const tempoMs =
      track === 'boss' ? 112 : track === 'stage' ? 128 : track === 'title' ? 165 : 145;

    this.stepTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      this.tickSequencer(track, this.stepIndex++);
    }, tempoMs);
  }

  public stopMusic() {
    if (this.stepTimer !== null) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this.currentTrack = 'none';
  }

  private tickSequencer(track: MusicTrack, step: number) {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;

    if (track === 'stage') {
      // Driving 1987 Contra-inspired jungle synth-rock groove (16-step pattern)
      const bassLine = ['E2', 'E2', 'G2', 'A2', 'E2', 'E2', 'B2', 'A2', 'C3', 'C3', 'D3', 'C3', 'B2', 'A2', 'G2', 'F2'];
      const leadLine = [
        'E4', null, 'G4', 'A4', 'B4', null, 'A4', 'G4',
        'E4', 'G4', 'A4', 'B4', 'D5', null, 'B4', 'A4',
        'C5', null, 'B4', 'A4', 'G4', null, 'E4', 'G4',
        'B4', 'A4', 'G4', 'E4', 'D4', null, 'E4', null,
      ];
      const bNote = bassLine[step % bassLine.length];
      const lNote = leadLine[step % leadLine.length];
      if (bNote) this.playSynthNote(NOTE_FREQ[bNote], t, 0.11, 'sawtooth', 0.28, 700);
      if (lNote) this.playSynthNote(NOTE_FREQ[lNote], t, 0.16, 'square', 0.19, 2600);
      if (step % 4 === 0) this.playKick(t, 0.45);
      if (step % 4 === 2) this.playSnare(t, 0.25);
      if (step % 2 === 1) this.playHat(t, 0.08);
    } else if (track === 'boss') {
      // Urgent heavy metal/FM boss theme
      const bassLine = ['E2', 'F2', 'E2', 'G2', 'E2', 'F2', 'A2', 'G2'];
      const leadLine = ['E4', 'F4', 'B4', 'A4', 'G4', 'F4', 'E4', 'D4', 'E5', null, 'D5', 'C5', 'B4', 'A4', 'G4', 'F4'];
      const bNote = bassLine[step % bassLine.length];
      const lNote = leadLine[step % leadLine.length];
      if (bNote) this.playSynthNote(NOTE_FREQ[bNote], t, 0.1, 'sawtooth', 0.34, 900);
      if (lNote) this.playSynthNote(NOTE_FREQ[lNote], t, 0.12, 'sawtooth', 0.22, 3400);
      if (step % 2 === 0) this.playKick(t, 0.5);
      if (step % 4 === 2) this.playSnare(t, 0.3);
    } else if (track === 'title') {
      // Heroic 80s synth brass pulse
      const arp = ['A2', 'E3', 'A3', 'C4', 'G2', 'D3', 'G3', 'B3', 'F2', 'C3', 'F3', 'A3', 'E2', 'B2', 'E3', 'G3'];
      const note = arp[step % arp.length];
      if (note) this.playSynthNote(NOTE_FREQ[note], t, 0.24, 'sawtooth', 0.18, 1200);
      if (step % 8 === 0) this.playKick(t, 0.35);
    } else if (track === 'victory') {
      const fanfare = ['C4', 'E4', 'G4', 'C5', null, 'G4', 'C5', 'E5', 'G5', null, null, null, null, null, null, null];
      const note = fanfare[step % fanfare.length];
      if (note) this.playSynthNote(NOTE_FREQ[note], t, 0.26, 'square', 0.24, 3000);
      if (step >= 12) this.stopMusic();
    }
  }

  private playSynthNote(
    freq: number,
    time: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    cutoff: number
  ) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, cutoff * 0.35), time + dur);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playKick(time: number, vol: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.12);
  }

  private playSnare(time: number, vol: number) {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.12);
  }

  private playHat(time: number, vol: number) {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.05);
  }

  // ==================== LAYERED ARCADE SFX ====================
  public playShoot(weapon: WeaponType) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const t = ctx.currentTime;

    if (weapon === 'L') {
      // Piercing sci-fi laser beam
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1180, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.16);
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.18);
      return;
    }

    if (weapon === 'S') {
      // Heavy iconic Spread Gun punch
      this.playNoiseBurst(t, 0.11, 1400, 0.34);
      this.playToneDrop(t, 420, 95, 0.12, 'sawtooth', 0.28);
      return;
    }

    if (weapon === 'F') {
      // Fireball plasma whoosh
      this.playNoiseBurst(t, 0.12, 950, 0.26);
      this.playToneDrop(t, 560, 160, 0.14, 'triangle', 0.25);
      return;
    }

    // Rifle & Machine Gun crisp ballistic crack
    this.playNoiseBurst(t, 0.065, weapon === 'M' ? 2300 : 1900, 0.25);
    this.playToneDrop(t, weapon === 'M' ? 360 : 300, 88, 0.07, 'square', 0.18);
  }

  public playEnemyShoot() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playToneDrop(ctx.currentTime, 520, 180, 0.08, 'triangle', 0.13);
  }

  public playHit(metallic = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const t = ctx.currentTime;
    if (metallic) {
      this.playToneDrop(t, 1240, 520, 0.06, 'square', 0.16);
    } else {
      this.playNoiseBurst(t, 0.05, 1100, 0.16);
    }
  }

  public playExplosion(scale = 1) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const t = ctx.currentTime;
    const dur = Math.min(0.65, 0.24 * scale);
    this.playNoiseBurst(t, dur, 420, Math.min(0.55, 0.32 * scale));
    this.playToneDrop(t, 130, 28, dur, 'sawtooth', Math.min(0.45, 0.28 * scale));
  }

  public playPickup() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, t + idx * 0.055);
      gain.gain.setValueAtTime(0.18, t + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.1);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t + idx * 0.055);
      osc.stop(t + idx * 0.055 + 0.11);
    });
  }

  public playKonami() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const t = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.06);
      gain.gain.setValueAtTime(0.24, t + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.06 + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t + idx * 0.06);
      osc.stop(t + idx * 0.06 + 0.18);
    });
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.09);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playPlayerDeath() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const t = ctx.currentTime;
    this.playNoiseBurst(t, 0.35, 650, 0.38);
    this.playToneDrop(t, 440, 62, 0.42, 'sawtooth', 0.3);
  }

  private playNoiseBurst(time: number, dur: number, freq: number, vol: number) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  private playToneDrop(
    time: number,
    startFreq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number
  ) {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), time + dur);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }
}
