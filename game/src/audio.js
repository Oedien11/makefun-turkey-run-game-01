// audio.js — all sound is synthesized with WebAudio, no audio files.
// A gobble is two quick descending blips; the oven hums low; the farmer's
// footsteps thud when he gets close. Created lazily on the first gesture so
// browsers allow it, and silenced entirely with M.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ovenHum = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopOvenHum();
    return this.muted;
  }

  blip(freq, dur, type = 'sine', vol = 0.16, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  jump() { this.blip(320, 0.16, 'sine', 0.14, 620); }
  slide() { this.blip(220, 0.12, 'triangle', 0.1, 140); }
  corn() { this.blip(880, 0.09, 'sine', 0.14, 1320); this.blip(1320, 0.1, 'sine', 0.08, 1760); }

  gobble() {
    if (!this.ctx || this.muted) return;
    [0, 0.09, 0.18].forEach((d, i) => {
      setTimeout(() => this.blip(520 - i * 90, 0.09, 'square', 0.06, 300 - i * 40), d * 1000);
    });
  }

  thud() { this.blip(90, 0.22, 'sawtooth', 0.2, 55); }
  knifeWhoosh() { this.blip(1400, 0.18, 'sawtooth', 0.05, 300); }
  hide() { this.blip(440, 0.14, 'sine', 0.1, 660); this.blip(660, 0.12, 'sine', 0.08, 880); }

  caught() {
    if (!this.ctx || this.muted) return;
    [392, 311, 233, 175].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.3, 'triangle', 0.16), i * 170);
    });
  }

  escaped() {
    if (!this.ctx || this.muted) return;
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.22, 'triangle', 0.15), i * 130);
    });
  }

  startOvenHum() {
    if (!this.ctx || this.muted || this.ovenHum) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    gain.gain.value = 0.025;
    osc.connect(gain).connect(this.ctx.destination);
    osc.start();
    this.ovenHum = { osc, gain };
  }

  stopOvenHum() {
    if (!this.ovenHum) return;
    try { this.ovenHum.osc.stop(); } catch (e) { /* already stopped */ }
    this.ovenHum = null;
  }
}
