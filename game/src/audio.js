// Synth sound effects: every sound is an oscillator, no audio files.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  // One short tone: frequency slides from `from` to `to` over `dur` seconds.
  tone(from, to, dur, type, gain) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  pickup(combo) {
    // Pitch climbs with the combo, so a long chain sounds like a ladder.
    const base = 520 + Math.min(combo, 8) * 60;
    this.tone(base, base * 1.5, 0.12, 'sine', 0.12);
  }

  hotPickup() {
    this.tone(880, 1320, 0.16, 'triangle', 0.14);
  }

  flare() {
    this.tone(180, 900, 0.25, 'sawtooth', 0.08);
  }

  hit() {
    this.tone(220, 55, 0.35, 'square', 0.16);
  }

  waveClear() {
    this.tone(440, 440, 0.1, 'sine', 0.1);
    setTimeout(() => this.tone(660, 660, 0.1, 'sine', 0.1), 110);
    setTimeout(() => this.tone(880, 880, 0.18, 'sine', 0.12), 220);
  }

  heronDown() {
    this.tone(330, 990, 0.5, 'triangle', 0.14);
  }

  gameOver() {
    this.tone(392, 392, 0.25, 'sine', 0.12);
    setTimeout(() => this.tone(311, 311, 0.25, 'sine', 0.12), 260);
    setTimeout(() => this.tone(233, 180, 0.5, 'sine', 0.12), 520);
  }
}
