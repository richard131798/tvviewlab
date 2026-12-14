/**
 * Zero-dependency WebAudio micro-SFX & mobile haptic engine (~2KB).
 * Synthesizes crisp, subtle tactile clicks, ticks, chords, and combo tones
 * on user gesture without downloading any audio files (0 LCP impact).
 */

const MUTE_KEY = '_sfx_muted';

class SoundFxEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = localStorage.getItem(MUTE_KEY) === '1';
      } catch {}
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(next: boolean): boolean {
    this.muted = Boolean(next);
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {}
    return this.muted;
  }

  toggleMute(): boolean {
    return this.setMuted(!this.muted);
  }

  haptic(ms = 8): void {
    try {
      if (!this.muted && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {}
  }

  private tone(freq: number, duration: number, type: OscillatorType, gainPeak: number, delay = 0, endFreq?: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.015);
    } catch {}
  }

  /** Crisp mechanical button tap */
  tap(): void {
    this.tone(520, 0.045, 'triangle', 0.06, 0, 220);
    this.haptic(6);
  }

  /** Subtle dial / slider detent click */
  tick(): void {
    this.tone(860, 0.022, 'sine', 0.035, 0, 620);
  }

  /** Warm major-7th success chime */
  success(): void {
    this.tone(523.25, 0.16, 'sine', 0.07, 0);
    this.tone(659.25, 0.18, 'sine', 0.065, 0.055);
    this.tone(783.99, 0.24, 'sine', 0.06, 0.11);
    this.haptic(12);
  }

  /** Ascending combo pitch for streaks */
  streak(level = 1): void {
    const semis = Math.min(12, Math.max(0, level - 1));
    const base = 440 * Math.pow(2, semis / 12);
    this.tone(base, 0.12, 'triangle', 0.065, 0, base * 1.12);
    this.tone(base * 1.5, 0.16, 'sine', 0.055, 0.045);
    this.haptic(10);
  }

  /** Soft muted wooden thud (never harsh buzzer) */
  error(): void {
    this.tone(185, 0.13, 'triangle', 0.08, 0, 118);
    this.haptic(18);
  }
}

export const sfx = new SoundFxEngine();
