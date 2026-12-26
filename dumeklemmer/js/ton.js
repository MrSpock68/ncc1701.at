// Kleine Klangwelt aus dem Synthesizer: Motor, Wind, Schritte, Klingel, Hupe, Vögel.
export class Ton {
  constructor() { this.an = true; this.laut = .6; this.sch = 0; this.vogel = 3; }
  start() {
    if (this.c) return void this.c.resume?.(); try { this.c = new AudioContext(); } catch { return; } const c = this.c, g = (v, z) => { const q = c.createGain(); q.gain.value = v; q.connect(z); return q; };
    this.aus = g(this.an ? this.laut : 0, c.destination); const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.r = b;
    this.mg = g(0, this.aus); const f = this.mf = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; f.connect(this.mg); this.mo = ['sawtooth', 'square'].map((t, i) => { const o = c.createOscillator(); o.type = t; o.detune.value = i * 9; o.connect(f); o.start(); return o; });
    this.ef = c.createOscillator(); this.ef.type = 'triangle'; this.eg = g(0, this.aus); this.ef.connect(this.eg); this.ef.start();
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; this.wf = c.createBiquadFilter(); this.wf.type = 'bandpass'; this.wf.Q.value = .6; this.wg = g(0, this.aus); s.connect(this.wf).connect(this.wg); s.start();
  }
  ruhe(ja) { if (ja) this.c?.suspend?.(); else this.c?.resume?.(); } // Seite im Hintergrund
  stelle(v) { this.laut = v; if (this.aus) this.aus.gain.value = this.an ? v : 0; }
  schalter() { this.an = !this.an; this.stelle(this.laut); return this.an; }
  piep(f, l, v, t = 'sine', w = 0) { if (!this.c) return; const n = this.c.currentTime + w, o = this.c.createOscillator(), g = this.c.createGain(); o.type = t; o.frequency.value = f; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .008); g.gain.exponentialRampToValueAtTime(.0005, n + l); o.connect(g).connect(this.aus); o.start(n); o.stop(n + l); }
  puff(f, l, v) { if (!this.c) return; const n = this.c.currentTime, s = this.c.createBufferSource(), q = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.r; q.type = 'lowpass'; q.frequency.value = f; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0005, n + l); s.connect(q).connect(g).connect(this.aus); s.start(n, Math.random()); s.stop(n + l); }
  /** Regenrauschen, menge 0..1 */
  regen(menge) { if (!this.c) return; if (!this.rg) { const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(); s.buffer = this.r; s.loop = true; f.type = 'highpass'; f.frequency.value = 1400; this.rg = this.c.createGain(); this.rg.gain.value = 0; s.connect(f).connect(this.rg).connect(this.aus); s.start(); } this.rg.gain.setTargetAtTime(menge ? .012 + menge * .06 : 0, this.c.currentTime, .5); }
  /** Flugzeug in der Nähe, menge 0..1 */
  flugzeug(menge) { if (!this.c || (!menge && !this.fg)) return; if (!this.fg) { const s = this.c.createBufferSource(), f = this.ff = this.c.createBiquadFilter(); s.buffer = this.r; s.loop = true; f.type = 'lowpass'; this.fg = this.c.createGain(); this.fg.gain.value = 0; s.connect(f).connect(this.fg).connect(this.aus); s.start(); } this.ff.frequency.setTargetAtTime(160 + menge * 900, this.c.currentTime, .4); this.fg.gain.setTargetAtTime(menge * .34, this.c.currentTime, .4); }
  donner(w) { for (const [f, l, v, z] of [[140, 1.6, .5, 0], [80, 3.2, .7, .25], [60, 4, .4, .9]]) setTimeout(() => this.puff(f, l, v), (w + z) * 1000); }
  signal(art) { if (art === 'auto') for (const f of [415, 523]) this.piep(f, .5, .16, 'square'); else if (art === 'moped') this.piep(392, .38, .09, 'square'); else if (art === 'rad') for (const w of [0, .16]) { this.piep(2350, .5, .2, 'sine', w); this.piep(3520, .35, .1, 'sine', w); } else [0, .13].forEach((w, i) => this.piep(1500 + i * 500, .2, .1, 'sine', w)); }
  schritt(dt, s, e) {
    if (!this.c) return; const n = this.c.currentTime, v = Math.abs(s.tempo), a = s.art === 'auto', gang = v < 9 ? v / 9 : v < 17 ? .35 + (v - 9) / 12 : v < 28 ? .4 + (v - 17) / 18 : .5 + (v - 28) / 50;
    const m = s.art === 'moped', gm = v < 4 ? v / 4 : v < 8 ? .45 + (v - 4) / 8 : .5 + (v - 8) / 12; // drei Gänge, Zweitakter
    if (m) this.mo.forEach((o, i) => o.frequency.setTargetAtTime((i ? 1.01 : .5) * (62 + gm * 150 + (e.gas ?? 0) * 26), n, .05)); else this.mo.forEach((o, i) => o.frequency.setTargetAtTime((i ? .5 : 1) * (48 + gang * 150 + (e.gas ?? 0) * 12), n, .06));
    this.mf.frequency.setTargetAtTime(m ? 900 + gm * 900 + (e.gas ?? 0) * 900 : 300 + gang * 800 + (e.gas ?? 0) * 700, n, .08); this.ef.frequency.setTargetAtTime(210 + v * 62, n, .08); this.eg.gain.setTargetAtTime(s.art === 'rad' && v > .3 && v < 7.3 && Math.max(e.gas ?? 0, e.y ?? 0) > .1 ? .014 : 0, n, .12); // Elektromotor surrt
    this.mg.gain.setTargetAtTime(a ? .035 + (e.gas ?? 0) * .035 : m ? .022 + (e.gas ?? 0) * .026 : 0, n, .1);
    this.wf.frequency.setTargetAtTime(350 + v * 28, n, .2); this.wg.gain.setTargetAtTime(.012 + Math.min(.2, v * v * (a ? .00025 : .0012)), n, .2);
    if (s.krach > 1.5) this.puff(500, .35, Math.min(.8, s.krach * .06)); s.krach = 0;
    if (s.art === 'fuss' && v > .5 && !s.luft) { this.sch += dt * (3 + v * 1.35) / Math.PI; if (this.sch > 1) { this.sch = 0; this.puff(900, .09, .12); } }
    if ((this.vogel -= dt) < 0) { this.vogel = 2 + Math.random() * 7; const f = 2600 + Math.random() * 1800; for (let i = 0; i < 2 + Math.random() * 4; i++) this.piep(f + Math.random() * 500, .1, .022, 'sine', i * .12); }
  }
}
