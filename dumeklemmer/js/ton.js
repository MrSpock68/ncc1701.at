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
  /** Rufe der Tiere, alles gerechnet: Tonhöhenverlauf mit Rauheit, leiser mit dem Abstand */
  ruf(l, v, f, { art = 'sawtooth', w = 0, rau = 0, filter = 0, guete = 3 } = {}) { const c = this.c, n = c.currentTime + w, o = c.createOscillator(), g = c.createGain(); o.type = art; f.forEach((x, i) => (i ? o.frequency.linearRampToValueAtTime(x, n + l * i / (f.length - 1)) : o.frequency.setValueAtTime(x, n))); if (rau) { const m = c.createOscillator(), mg = c.createGain(); m.type = 'square'; m.frequency.value = rau; mg.gain.value = f[0] * .22; m.connect(mg).connect(o.frequency); m.start(n); m.stop(n + l); } g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + Math.min(.03, l * .2)); g.gain.setValueAtTime(v, n + l * .6); g.gain.linearRampToValueAtTime(0, n + l); let q = o; if (filter) { q = c.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = filter; q.Q.value = guete; o.connect(q); } q.connect(g).connect(this.aus); o.start(n); o.stop(n + l + .02); }
  tier(art, abstand, was) {
    if (!this.c) return; const v = .5 / (1 + (abstand / 13) ** 1.5), z = (a, b) => a + Math.random() * (b - a); if (v < .004) return; if (was === 'auf' && art !== 'reh') for (let i = 0; i < 6; i++) setTimeout(() => this.puff(700, .08, v * .5), i * 75);
    if (art === 'kraehe') { const n = Math.round(z(2, 4)), f = z(430, 520); for (let i = 0; i < n; i++) this.ruf(.24, v * .5, [f, f * 1.12, f * .82], { w: i * .38, rau: 85, filter: 1350, guete: 1.6 }); }
    else if (art === 'elster') for (let i = 0, n = Math.round(z(6, 11)); i < n; i++) this.ruf(.055, v * .5, [900, 1150, 800], { w: i * .085, rau: 160, filter: 2500, guete: 1.4 });
    else if (art === 'taube') { const f = z(430, 470); [[0, .3], [.36, .62], [1.05, .5], [1.72, .24], [2.0, .3]].forEach(([w, l], i) => this.ruf(l, v * .34, [f * .94, f * (i === 1 ? 1.1 : 1.02), f * .92], { art: 'sine', w, rau: 0 })); }
    else if (art === 'gans') for (let i = 0, n = Math.round(z(2, 5)); i < n; i++) { const w = i * z(.3, .5), f = z(330, 430); this.ruf(.13, v * .5, [f, f * 1.1], { w, rau: 60, filter: 1000, guete: 1.5 }); this.ruf(.17, v * .5, [f * 1.55, f * 1.3], { w: w + .13, rau: 60, filter: 1300, guete: 1.5 }); }
    else if (art === 'schwalbe') for (let i = 0; i < 7; i++) this.ruf(.05, v * .22, [z(3600, 5200), z(3600, 5600)], { art: 'sine', w: i * z(.07, .11) });
    else if (art === 'fledermaus') for (let i = 0, n = Math.round(z(4, 9)); i < n; i++) this.ruf(.018, v * .12, [z(8200, 9800), z(6000, 7200)], { art: 'sine', w: i * z(.06, .1) });
    else if (art === 'bussard') this.ruf(.85, v * .55, [1900, 2350, 1750, 1500], { art: 'triangle', rau: 38 }); else if (art === 'reiher') this.ruf(.4, v * .6, [300, 340, 240], { rau: 70, filter: 900, guete: 1.4 });
    else if (art === 'reh') { if (was === 'auf') this.ruf(.22, v * .7, [330, 420, 210], { rau: 75, filter: 700, guete: 1.2 }); } else if (art === 'kauz') { this.ruf(.7, v * 1.6, [760, 800, 740], { art: 'sine' }); this.ruf(1.3, v * 1.6, [700, 830, 800, 690], { art: 'sine', w: 2.1, rau: 11 }); }
  }
  /** Regenrauschen, menge 0..1 */
  regen(menge) { if (!this.c) return; if (!this.rg) { const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(); s.buffer = this.r; s.loop = true; f.type = 'highpass'; f.frequency.value = 1400; this.rg = this.c.createGain(); this.rg.gain.value = 0; s.connect(f).connect(this.rg).connect(this.aus); s.start(); } this.rg.gain.setTargetAtTime(menge ? .012 + menge * .06 : 0, this.c.currentTime, .5); }
  /** Flugzeug in der Nähe, menge 0..1 */
  flugzeug(menge) { if (!this.c || (!menge && !this.fg)) return; if (!this.fg) { const s = this.c.createBufferSource(), f = this.ff = this.c.createBiquadFilter(); s.buffer = this.r; s.loop = true; f.type = 'lowpass'; this.fg = this.c.createGain(); this.fg.gain.value = 0; s.connect(f).connect(this.fg).connect(this.aus); s.start(); } this.ff.frequency.setTargetAtTime(160 + menge * 900, this.c.currentTime, .4); this.fg.gain.setTargetAtTime(menge * .34, this.c.currentTime, .4); }
  /** Rollgeräusch vorbeifahrender Autos, menge 0..1 */
  verkehr(menge) { if (!this.c || (!menge && !this.vg)) return; if (!this.vg) { const s = this.c.createBufferSource(), f = this.vf = this.c.createBiquadFilter(); s.buffer = this.r; s.loop = true; s.playbackRate.value = .8; f.type = 'lowpass'; this.vg = this.c.createGain(); this.vg.gain.value = 0; s.connect(f).connect(this.vg).connect(this.aus); s.start(0, 1); } this.vf.frequency.setTargetAtTime(240 + menge * 900, this.c.currentTime, .15); this.vg.gain.setTargetAtTime(menge * .2, this.c.currentTime, .15); }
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
    if ((this.vogel -= dt * (this.singt ?? 1)) < 0) { this.vogel = 2 + Math.random() * 7; /* nachts still, im Frühling am lautesten */ const f = 2600 + Math.random() * 1800; for (let i = 0; i < 2 + Math.random() * 4; i++) this.piep(f + Math.random() * 500, .1, .022, 'sine', i * .12); }
  }
}
