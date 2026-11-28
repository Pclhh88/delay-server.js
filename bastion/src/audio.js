// Synthetische Soundeffekte über WebAudio (keine Audiodateien nötig).
export class Sfx {
  constructor() {
    this.ctx = null; this.enabled = true; this.last = {};
    try { this.enabled = localStorage.getItem('bastion.sound') !== 'off'; } catch { /* privat */ }
  }
  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.55;
        this.comp = this.ctx.createDynamicsCompressor();
        this.master.connect(this.comp); this.comp.connect(this.ctx.destination);
        const len = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, len, len);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  toggle() {
    this.enabled = !this.enabled;
    try { localStorage.setItem('bastion.sound', this.enabled ? 'on' : 'off'); } catch { /* privat */ }
    return this.enabled;
  }
  _env(g, t, a, d, v) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  noise(dur, freq, vol, type = 'lowpass', q = 0.8, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    src.playbackRate.value = 0.6 + Math.random() * 0.8;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); this._env(g, t, 0.005, dur, vol);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
  tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); this._env(g, t, 0.01, dur, vol);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  play(name, vol = 1) {
    if (!this.enabled || !this.ctx || vol < 0.03) return;
    const now = performance.now();
    const gap = { arrow: 45, hit: 40, place: 30, impact: 70, crumble: 60, death: 50 }[name] || 0;
    if (gap && now - (this.last[name] || 0) < gap) return;
    this.last[name] = now;
    switch (name) {
      case 'place': this.tone(260, 160, 0.09, 0.25 * vol, 'triangle'); this.noise(0.06, 1800, 0.12 * vol); break;
      case 'wood': this.tone(420, 300, 0.07, 0.18 * vol, 'square'); this.noise(0.05, 2500, 0.1 * vol, 'bandpass', 2); break;
      case 'error': this.tone(170, 120, 0.15, 0.2 * vol, 'square'); break;
      case 'arrow': this.noise(0.09, 3200, 0.12 * vol, 'highpass', 0.7); this.tone(900, 380, 0.08, 0.04 * vol, 'triangle'); break;
      case 'ballista': this.tone(140, 60, 0.18, 0.35 * vol, 'sawtooth'); this.noise(0.15, 900, 0.25 * vol); break;
      case 'hit': this.noise(0.06, 1400, 0.18 * vol, 'bandpass', 1.5); break;
      case 'impact': this.noise(0.55, 380, 0.7 * vol); this.tone(95, 35, 0.45, 0.6 * vol); break;
      case 'crumble': this.noise(0.8, 650, 0.5 * vol); this.noise(0.4, 2200, 0.12 * vol, 'bandpass', 1, 0.08); break;
      case 'throw': this.tone(180, 90, 0.3, 0.2 * vol, 'triangle'); this.noise(0.25, 600, 0.2 * vol); break;
      case 'death': this.tone(300, 140, 0.18, 0.08 * vol, 'triangle'); break;
      case 'coin': this.tone(880, 880, 0.08, 0.12 * vol, 'square'); this.tone(1320, 1320, 0.12, 0.1 * vol, 'square', 0.07); break;
      case 'horn':
        this.tone(110, 108, 1.4, 0.35 * vol, 'sawtooth'); this.tone(165, 160, 1.4, 0.18 * vol, 'sawtooth');
        this.tone(110, 98, 0.9, 0.3 * vol, 'sawtooth', 1.45); break;
      case 'victory':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.35, 0.15 * vol, 'triangle', i * 0.13)); break;
      case 'defeat':
        [392, 330, 262, 196].forEach((f, i) => this.tone(f, f * 0.98, 0.5, 0.18 * vol, 'sawtooth', i * 0.3)); break;
      case 'volley': for (let i = 0; i < 6; i++) this.noise(0.12, 3000, 0.08 * vol, 'highpass', 0.7, i * 0.05); break;
      case 'click': this.tone(700, 600, 0.04, 0.08 * vol, 'triangle'); break;
      default: break;
    }
  }
}
