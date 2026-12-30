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
  /** Ein Schritt: weicher Aufsatz der Sohle, dazu je nach Boden Rascheln, Knirschen oder kaum etwas; jeder klingt etwas anders */
  tritt(boden, eile) {
    const c = this.c, n = c.currentTime, z = (a, b) => a + Math.random() * (b - a), korn = (art, f, q, wann, l, v) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.r; s.playbackRate.value = z(.7, 1.25); b.type = art; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, n + wann); g.gain.linearRampToValueAtTime(v, n + wann + l * .25); g.gain.exponentialRampToValueAtTime(.0002, n + wann + l); s.connect(b).connect(g).connect(this.aus); s.start(n + wann, Math.random()); s.stop(n + wann + l + .01); }, stark = (.8 + eile * .7) * z(.75, 1.1);
    this.links = !this.links; korn('lowpass', z(130, 190) * (this.links ? 1 : 1.08), .7, 0, z(.07, .1), .075 * stark); // Ferse
    if (boden === 'weg') { korn('bandpass', z(900, 1500), .8, .012, .035, .012 * stark); korn('bandpass', z(1600, 2600), .7, z(.07, .1), .05, .007 * stark); } // Sohle rollt ab
    else if (boden === 'laub') for (let i = 0; i < 6; i++) korn('bandpass', z(1800, 5200), 1.1, i * z(.014, .026), z(.02, .05), z(.006, .02) * stark); else if (boden === 'kies') for (let i = 0; i < 7; i++) korn('bandpass', z(1300, 3400), 2.2, i * z(.01, .02), z(.012, .03), z(.01, .024) * stark); else korn('bandpass', z(700, 1300), .6, .015, .09, .012 * stark); // Gras federt
  }
  /** Kleiner Zweitakter: eine Schleife aus einzelnen Auspuffstößen, die mit der Drehzahl schneller läuft */
  zweitakt(an, drehzahl, gas, n) {
    if (!an && !this.zg) return; if (!this.zg) {
      const c = this.c, R = c.sampleRate, takt = Math.round(R / 30), stoesse = 32, b = c.createBuffer(1, takt * stoesse, R), d = b.getChannelData(0); for (let i = 0; i < stoesse; i++) { const stark = .72 + Math.random() * .28, wo = i * takt + Math.round((Math.random() - .5) * takt * .05); let t = 0; for (let k = 0; k < takt * 1.6; k++) { const s = k / R, h = Math.exp(-s * 95), r = Math.random() * 2 - 1; t += (r - t) * .4; const j = (wo + k + d.length) % d.length; d[j] += stark * h * (Math.sin(2 * Math.PI * 118 * s) * .8 + Math.sin(2 * Math.PI * 265 * s + .6) * .35 + t * .75) * Math.min(1, k / 18); } }
      const s = this.zs = c.createBufferSource(), topf = c.createBiquadFilter(), koerper = c.createBiquadFilter(), f = this.zf = c.createBiquadFilter(); s.buffer = b; s.loop = true; topf.type = 'peaking'; topf.frequency.value = 340; topf.Q.value = 1.4; topf.gain.value = 7; koerper.type = 'highpass'; koerper.frequency.value = 70; f.type = 'lowpass'; f.Q.value = .4; this.zg = c.createGain(); this.zg.gain.value = 0; s.connect(topf).connect(koerper).connect(f).connect(this.zg).connect(this.aus); s.start(); this.zu = 0;
    } this.zu += (Math.random() - .5 - this.zu * .2) * .3; const u = .8 + drehzahl * 2.1 + gas * .25 + (drehzahl < .1 ? this.zu * .06 : 0); this.zs.playbackRate.setTargetAtTime(u, n, .07); this.zf.frequency.setTargetAtTime(650 + drehzahl * 900 + gas * 900, n, .08); this.zg.gain.setTargetAtTime(an ? .05 + gas * .045 : 0, n, .12);
  }
  /** Ansagegong, zwei weiche Töne */
  gong() { if (!this.c) return; for (const [f, w] of [[784, 0], [622, .32]]) for (const [m, v] of [[1, .1], [2.01, .03], [3.02, .012]]) this.piep(f * m, 1.1 / m, v, 'sine', w); }
  /** Druckluft der Bustüren */
  zisch(v) { if (!this.c || v < .01) return; const c = this.c, n = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.r; f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(5200, n); f.frequency.exponentialRampToValueAtTime(1700, n + .7); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v * .16, n + .03); g.gain.exponentialRampToValueAtTime(.0004, n + .8); s.connect(f).connect(g).connect(this.aus); s.start(n, Math.random()); s.stop(n + .85); }
  /** Dieselbrummen, menge 0..1, Tempo in m/s */
  /** S-Bahn: Rollen auf den Schienen und das leise Singen der Motoren */
  zug(menge, v) {
    const c = this.c; if (!c || (!menge && !this.zg)) return; const n = c.currentTime; if (!this.zg) { this.zg = c.createGain(); this.zg.gain.value = 0; this.zg.connect(this.aus); const q = c.createBufferSource(); q.buffer = this.r; q.loop = true; this.zf = c.createBiquadFilter(); this.zf.type = 'lowpass'; this.zr = c.createGain(); q.connect(this.zf).connect(this.zr).connect(this.zg); q.start(); this.zo = c.createOscillator(); this.zo.type = 'triangle'; this.zs = c.createGain(); this.zs.gain.value = 0; this.zo.connect(this.zs).connect(this.zg); this.zo.start(); }
    const f = Math.min(1, v / 30); this.zf.frequency.setTargetAtTime(140 + f * 900, n, .2); this.zr.gain.setTargetAtTime(.25 + f * .9, n, .2); this.zo.frequency.setTargetAtTime(90 + (v % 11) * 34 + v * 9, n, .15); this.zs.gain.setTargetAtTime(v > .4 && v < 17 ? .05 : .008, n, .3); this.zg.gain.setTargetAtTime(menge * .34, n, .2);
  }
  bus(menge, v) {
    const c = this.c; if (!c || (!menge && !this.bg)) return; const n = c.currentTime; if (!this.bg) { const f = this.bf = c.createBiquadFilter(); f.type = 'lowpass'; this.bg = c.createGain(); this.bg.gain.value = 0; this.bo = [[1, 'sawtooth', .5], [2.02, 'triangle', .6], [.5, 'sine', .8]].map(([m, art, s]) => { const o = c.createOscillator(), g = c.createGain(); o.type = art; g.gain.value = s; o.connect(g).connect(f); o.start(); return [o, m]; }); const r = c.createBufferSource(), rf = c.createBiquadFilter(), rg = c.createGain(); r.buffer = this.r; r.loop = true; rf.type = 'lowpass'; rf.frequency.value = 260; rg.gain.value = .5; r.connect(rf).connect(rg).connect(f); r.start(); f.connect(this.bg).connect(this.aus); }
    const gang = v < 5 ? v / 5 : v < 10 ? .35 + (v - 5) / 9 : .45 + (v - 10) / 12, f = 38 + gang * 34; for (const [o, m] of this.bo) o.frequency.setTargetAtTime(f * m, n, .25); this.bf.frequency.setTargetAtTime(170 + gang * 230, n, .2); this.bg.gain.setTargetAtTime(menge * .11, n, .2);
  }
  /** Nachhall wie zwischen Bäumen oder Hauswänden; liefert den Eingang */
  hall(nass, lang = 1.6) { const c = this.c, k = 'h' + lang; if (!this[k]) { const n = c.sampleRate * lang | 0, b = c.createBuffer(2, n, c.sampleRate); for (let q = 0; q < 2; q++) { const d = b.getChannelData(q); let t = 0; for (let i = 0; i < n; i++) { t += (Math.random() * 2 - 1 - t) * .35; d[i] = t * (1 - i / n) ** 3.2; } } this[k] = c.createConvolver(); this[k].buffer = b; this[k].connect(this.aus); } const g = c.createGain(); g.gain.value = nass; g.connect(this[k]); return g; }
  /** Waldkauz: weicher Pfeifton mit Atem. toene = [Beginn, Dauer, Hz am Anfang, Hz am Ende, Stärke, Beben] */
  heulen(v, toene) {
    const c = this.c, hall = this.hall(.9, 2.4); for (const [w, l, f0, f1, s, beben] of toene) { const n = c.currentTime + w, g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), h = c.createBufferSource(), hf = c.createBiquadFilter(), hg = c.createGain();
      for (const [q, m] of [[o, 1], [o2, 2]]) { q.frequency.setValueAtTime(f0 * m * .93, n); q.frequency.linearRampToValueAtTime(f0 * m, n + Math.min(.09, l * .3)); q.frequency.linearRampToValueAtTime(f1 * m, n + l); } g2.gain.value = .07; h.buffer = this.r; h.loop = true; hf.type = 'bandpass'; hf.frequency.value = f0; hf.Q.value = 5; hg.gain.value = .28;
      const a = v * s; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(a, n + Math.min(.12, l * .4)); if (beben) for (let t = .18, i = 0; t < l - .1; t += 1 / beben / 2, i++) g.gain.linearRampToValueAtTime(a * (i & 1 ? 1 : .35) * (1 - .45 * t / l), n + t); else g.gain.linearRampToValueAtTime(a * .8, n + l * .6); g.gain.linearRampToValueAtTime(0, n + l);
      o.connect(g); o2.connect(g2).connect(g); h.connect(hf).connect(hg).connect(g); g.connect(this.aus); g.connect(hall); o.start(n); o2.start(n); h.start(n, Math.random()); for (const q of [o, o2, h]) q.stop(n + l + .05); }
  }
  /** Autohupe: zwei Hörner im Dreiklang, obertonreich, durch den Trichter gefiltert */
  hupe(v, l = .42, toene = [405, 510]) {
    const c = this.c; if (!c) return; const n = c.currentTime, g = c.createGain(), form = c.createWaveShaper(), t = c.createBiquadFilter(), tief = c.createBiquadFilter(); form.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.6)); t.type = 'peaking'; t.frequency.value = 1500; t.Q.value = .8; t.gain.value = 9; tief.type = 'lowpass'; tief.frequency.value = 3400;
    for (const f of toene) for (const d of [-1.2, 1.2]) { const o = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .965, n); o.frequency.exponentialRampToValueAtTime(f, n + .035); o.detune.value = d * 3; a.gain.value = .24; o.connect(a).connect(form); o.start(n); o.stop(n + l + .12); }
    g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .018); g.gain.setValueAtTime(v * .92, n + l); g.gain.exponentialRampToValueAtTime(.0004, n + l + .1); form.connect(t).connect(tief).connect(g); g.connect(this.aus); g.connect(this.hall(.35, .9));
  }
  tier(art, abstand, was) {
    if (!this.c) return; const v = .5 / (1 + (abstand / 13) ** 1.5), z = (a, b) => a + Math.random() * (b - a); if (v < .004) return; if (was === 'auf' && art !== 'reh') for (let i = 0; i < 6; i++) setTimeout(() => this.puff(700, .08, v * .5), i * 75);
    if (art === 'kraehe') { const n = Math.round(z(2, 4)), f = z(430, 520); for (let i = 0; i < n; i++) this.ruf(.24, v * .5, [f, f * 1.12, f * .82], { w: i * .38, rau: 85, filter: 1350, guete: 1.6 }); }
    else if (art === 'elster') for (let i = 0, n = Math.round(z(6, 11)); i < n; i++) this.ruf(.055, v * .5, [900, 1150, 800], { w: i * .085, rau: 160, filter: 2500, guete: 1.4 });
    else if (art === 'taube') { const f = z(430, 470); [[0, .3], [.36, .62], [1.05, .5], [1.72, .24], [2.0, .3]].forEach(([w, l], i) => this.ruf(l, v * .34, [f * .94, f * (i === 1 ? 1.1 : 1.02), f * .92], { art: 'sine', w, rau: 0 })); }
    else if (art === 'gans') for (let i = 0, n = Math.round(z(2, 5)); i < n; i++) { const w = i * z(.3, .5), f = z(330, 430); this.ruf(.13, v * .5, [f, f * 1.1], { w, rau: 60, filter: 1000, guete: 1.5 }); this.ruf(.17, v * .5, [f * 1.55, f * 1.3], { w: w + .13, rau: 60, filter: 1300, guete: 1.5 }); }
    else if (art === 'schwalbe') for (let i = 0; i < 7; i++) this.ruf(.05, v * .22, [z(3600, 5200), z(3600, 5600)], { art: 'sine', w: i * z(.07, .11) });
    else if (art === 'fledermaus') for (let i = 0, n = Math.round(z(4, 9)); i < n; i++) this.ruf(.018, v * .12, [z(8200, 9800), z(6000, 7200)], { art: 'sine', w: i * z(.06, .1) });
    else if (art === 'bussard') this.ruf(.85, v * .55, [1900, 2350, 1750, 1500], { art: 'triangle', rau: 38 }); else if (art === 'reiher') this.ruf(.4, v * .6, [300, 340, 240], { rau: 70, filter: 900, guete: 1.4 });
    else if (art === 'reh') { if (was === 'auf') this.ruf(.22, v * .7, [330, 420, 210], { rau: 75, filter: 700, guete: 1.2 }); } else if (art === 'kauz') { const f = z(720, 800), p = z(2.2, 3.4); this.heulen(v * 2.2, [[0, .85, f, f * .93, 1, 0], [p, .16, f * .95, f * .93, .45, 0], [p + .55, 1.7, f * 1.02, f * .86, 1, 7.5]]); }
  }
  /** Regenrauschen, menge 0..1 */
  regen(menge) { if (!this.c) return; if (!this.rg) { const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(); s.buffer = this.r; s.loop = true; f.type = 'highpass'; f.frequency.value = 1400; this.rg = this.c.createGain(); this.rg.gain.value = 0; s.connect(f).connect(this.rg).connect(this.aus); s.start(); } this.rg.gain.setTargetAtTime(menge ? .012 + menge * .06 : 0, this.c.currentTime, .5); }
  /** Flugzeug in der Nähe, menge 0..1 */
  flugzeug(menge) { if (!this.c || (!menge && !this.fg)) return; if (!this.fg) { const s = this.c.createBufferSource(), f = this.ff = this.c.createBiquadFilter(); s.buffer = this.r; s.loop = true; f.type = 'lowpass'; this.fg = this.c.createGain(); this.fg.gain.value = 0; s.connect(f).connect(this.fg).connect(this.aus); s.start(); } this.ff.frequency.setTargetAtTime(160 + menge * 900, this.c.currentTime, .4); this.fg.gain.setTargetAtTime(menge * .34, this.c.currentTime, .4); }
  /** Rollgeräusch vorbeifahrender Autos, menge 0..1 */
  verkehr(menge) { if (!this.c || (!menge && !this.vg)) return; if (!this.vg) { const s = this.c.createBufferSource(), f = this.vf = this.c.createBiquadFilter(); s.buffer = this.r; s.loop = true; s.playbackRate.value = .8; f.type = 'lowpass'; this.vg = this.c.createGain(); this.vg.gain.value = 0; s.connect(f).connect(this.vg).connect(this.aus); s.start(0, 1); } this.vf.frequency.setTargetAtTime(240 + menge * 900, this.c.currentTime, .15); this.vg.gain.setTargetAtTime(menge * .2, this.c.currentTime, .15); }
  donner(w) { for (const [f, l, v, z] of [[140, 1.6, .5, 0], [80, 3.2, .7, .25], [60, 4, .4, .9]]) setTimeout(() => this.puff(f, l, v), (w + z) * 1000); }
  signal(art) { if (art === 'auto') this.hupe(.2, .4); else if (art === 'moped') this.piep(392, .38, .09, 'square'); else if (art === 'rad') for (const w of [0, .16]) { this.piep(2350, .5, .2, 'sine', w); this.piep(3520, .35, .1, 'sine', w); } else [0, .13].forEach((w, i) => this.piep(1500 + i * 500, .2, .1, 'sine', w)); }
  schritt(dt, s, e) {
    if (!this.c) return; const n = this.c.currentTime, v = Math.abs(s.tempo), a = s.art === 'auto', gang = v < 9 ? v / 9 : v < 17 ? .35 + (v - 9) / 12 : v < 28 ? .4 + (v - 17) / 18 : .5 + (v - 28) / 50;
    const m = s.art === 'moped', gm = v < 4 ? v / 4 : v < 8 ? .45 + (v - 4) / 8 : .5 + (v - 8) / 12; // drei Gänge, Zweitakter
    if (!m) this.mo.forEach((o, i) => o.frequency.setTargetAtTime((i ? .5 : 1) * (48 + gang * 150 + (e.gas ?? 0) * 12), n, .06));
    this.mf.frequency.setTargetAtTime(m ? 900 + gm * 900 + (e.gas ?? 0) * 900 : 300 + gang * 800 + (e.gas ?? 0) * 700, n, .08); this.ef.frequency.setTargetAtTime(210 + v * 62, n, .08); this.eg.gain.setTargetAtTime(s.art === 'rad' && v > .3 && v < 7.3 && Math.max(e.gas ?? 0, e.y ?? 0) > .1 ? .006 : 0, n, .12); // Elektromotor surrt
    this.mg.gain.setTargetAtTime(a ? .035 + (e.gas ?? 0) * .035 : 0, n, .1); this.zweitakt(m, gm, e.gas ?? 0, n);
    this.wf.frequency.setTargetAtTime(350 + v * 28, n, .2); this.wg.gain.setTargetAtTime(.012 + Math.min(.2, v * v * (a ? .00025 : s.art === 'rad' ? .00042 : .0012)), n, .2);
    if (s.krach > 1.5) this.puff(500, .35, Math.min(.8, s.krach * .06)); s.krach = 0;
    if (s.art === 'fuss' && v > .5 && !s.luft) { this.sch += dt * (3 + v * 1.35) / Math.PI; if (this.sch > 1) { this.sch = 0; this.tritt(this.boden?.(s) ?? 'weg', Math.min(1, v / 6)); } }
    if ((this.vogel -= dt * (this.singt ?? 1)) < 0) { this.vogel = 2 + Math.random() * 7; /* nachts still, im Frühling am lautesten */ const f = 2600 + Math.random() * 1800; for (let i = 0; i < 2 + Math.random() * 4; i++) this.piep(f + Math.random() * 500, .1, .022, 'sine', i * .12); }
  }
}
