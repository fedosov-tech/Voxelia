/* ================= VOXELIA — аудио-движок (WebAudio, без файлов) ================= */
'use strict';

const Audio2 = {
  ctx: null,
  master: null,
  musicGain: null,
  sfxGain: null,
  musicTimer: null,
  musicStep: 0,
  _started: false,

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.master);
      this.applyVolumes();
    } catch (e) { console.warn('audio unavailable'); }
  },

  applyVolumes() {
    if (!this.ctx) return;
    const s = Save.data ? Save.data.settings : defaultSettings();
    this.master.gain.value = (s.masterVolume / 100) * 0.9;
    this.musicGain.gain.value = (s.musicVolume / 100) * 0.5;
    this.sfxGain.gain.value = (s.sfxVolume / 100) * 0.9;
  },

  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },

  tone(freq, dur, type = 'sine', vol = 0.3, dest = null, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(t); o.stop(t + dur + 0.05);
  },

  slide(f1, f2, dur, type = 'sine', vol = 0.25) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.sfxGain);
    o.start(t); o.stop(t + dur + 0.05);
  },

  noise(dur, vol = 0.2, filterFreq = 800) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxGain);
    src.start(t);
  },

  click() { this.tone(600, 0.06, 'square', 0.12); },
  coin() { this.tone(880, 0.08, 'square', 0.15); this.tone(1320, 0.12, 'square', 0.15, null, 0.08); },
  buy() { this.tone(523, 0.1, 'triangle', 0.2); this.tone(659, 0.1, 'triangle', 0.2, null, 0.1); this.tone(784, 0.18, 'triangle', 0.2, null, 0.2); },
  jump() { this.slide(300, 600, 0.15, 'sine', 0.15); },
  hurt() { this.slide(300, 80, 0.25, 'sawtooth', 0.25); },
  shoot() { this.noise(0.08, 0.3, 2500); this.tone(200, 0.05, 'square', 0.15); },
  swing() { this.noise(0.1, 0.15, 1200); },
  hit() { this.tone(150, 0.1, 'square', 0.25); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.25, null, i * 0.15)); },
  lose() { [400, 350, 300, 200].forEach((f, i) => this.tone(f, 0.3, 'sawtooth', 0.2, null, i * 0.2)); },
  portal() { this.slide(200, 900, 0.4, 'sine', 0.2); },
  levelup() { [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.2, 'square', 0.18, null, i * 0.1)); },
  hatch() { this.tone(700, 0.1, 'sine', 0.2); this.tone(900, 0.1, 'sine', 0.2, null, 0.12); this.tone(1200, 0.2, 'sine', 0.2, null, 0.24); },
  zombieGrowl() { this.slide(120, 60, 0.6, 'sawtooth', 0.18); },

  startMusic(track = 'menu') {
    if (!this.ctx) return;
    this.stopMusic();
    const scales = {
      menu: [262, 330, 392, 523, 392, 330, 294, 247],
      hub: [294, 370, 440, 587, 440, 370, 330, 294],
      action: [220, 262, 330, 440, 330, 262, 247, 220],
    };
    const seq = scales[track] || scales.menu;
    this.musicStep = 0;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || document.hidden) return;
      const f = seq[this.musicStep % seq.length];
      this.tone(f, 0.4, 'triangle', 0.16, this.musicGain);
      if (this.musicStep % 4 === 0) this.tone(f / 4, 0.5, 'sine', 0.2, this.musicGain);
      if (this.musicStep % 8 === 4) this.tone((f / 2) * 1.5, 0.3, 'sine', 0.1, this.musicGain);
      this.musicStep++;
    }, 320);
  },

  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  },
};
