// Bewegung zu Fuß, mit Rad, Moped und Auto, dazu die Kamera.
import * as THREE from 'three';
import { mensch, mitspieler, fahrrad, moped, auto } from './figuren.js';
const { sin, cos, abs, sign, min, max, exp, hypot, atan2, PI } = Math, dreh = (a) => atan2(sin(a), cos(a)), begr = (v, a, b) => min(b, max(a, v));
export const ART = { fuss: 'Zu Fuß', rad: 'Fahrrad', moped: 'Moped', auto: 'Auto' };

export class Spieler {
  constructor(szene, welt, kamera) {
    this.w = welt; this.k = kamera; this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.richtung = 0; this.lenk = 0; this.tempo = 0; this.luft = false; this.neig = [0, 0]; this.kw = 0; this.kh = .24; this.ruhe = 9; this.fern = 1; this.weite = 1; this.art = 'fuss';
    this.mensch = mensch(); this.fahrrad = fahrrad(); this.moped = moped(); this.auto = auto(); this.szene = szene; this.feld = 62; for (const f of [this.mensch, this.fahrrad, this.moped, this.auto]) { f.o.rotation.order = 'YXZ'; szene.add(f.o); } this.modell = { fuss: this.mensch, rad: this.fahrrad, moped: this.moped, auto: this.auto }; this.steht = { rad: null, moped: null, auto: null };
  }
  setze(x, z, r, bahn) { if (this.bus) { this.bus = null; this.oepnv.meinSitz = null; this.mensch.o.visible = true; this.mensch.o.rotation.set(0, 0, 0); } this.loslassen(); this.p.set(x, this.w.grund(x, z), z); this.v.set(0, 0, 0); this.tempo = 0; this.richtung = this.kw = r ?? this.richtung; this.ruhe = 9; this.sprung = true; if (!bahn) this.herholen(); }
  /** Rad und Auto neben die Straße stellen, da wo man gerade ist */
  herholen() {
    const n = this.art !== 'auto' && this.strasse?.(this.p.x, this.p.z), fern = n && n.q > 60; for (const a of ['rad', 'moped', 'auto']) if (a !== this.art) this.steht[a] = null; if (fern) this.stelle('auto', n.x, n.z, n.r); // mitten im Wald wartet das Auto an der nächsten Straße
    for (const [a, vor, seite] of [['rad', 2.6, -1.9], ['moped', 4.7, -1.9], ['auto', 8.6, -2.6]]) if (a !== this.art && !(fern && a === 'auto')) {
      const [L, B] = a === 'auto' ? [1.95, .95] : [.95, .35]; let gut = null; // fester, ebener Grund für alle vier Ecken, nichts dazwischen: sonst hängt das Auto über der Brückenkante
      for (const f of [1, -1, 1.8, -1.8, 2.8, -2.8, 4]) for (const s of [seite, -seite, 0]) if (!gut) { const v = vor * f - (f < 0 ? 1.5 : 0), p = this.neben(v, s); if (this.parkplatz(p, L, B, a === 'auto' ? 1.35 : .5)) gut = p; }
      gut ??= this.neben(vor, 0); this.stelle(a, gut.x, gut.z, this.richtung, gut.y);
    }
  }
  parkplatz(p, L, B, r) {
    const S = sin(this.richtung), C = cos(this.richtung), y = this.p.y + .5; if (abs(p.y - this.p.y) > 1.2 + hypot(p.x - this.p.x, p.z - this.p.z) * .12 || !this.w.inStadt(p.x, p.z)) return false;
    let tief = 1e9, hoch = -1e9; for (const l of [-L, 0, L]) for (const b of [-B, B]) { const h = this.w.grund(p.x + S * l + C * b, p.z + C * l - S * b, p.y + .4); tief = min(tief, h); hoch = max(hoch, h); } if (hoch - tief > (L > 1 ? .75 : .4)) return false;
    if (this.w.stoss({ x: p.x, z: p.z }, r, p.y) || this.w.stoss({ x: p.x + S * L * .6, z: p.z + C * L * .6 }, r, p.y) || this.w.stoss({ x: p.x - S * L * .6, z: p.z - C * L * .6 }, r, p.y) || this.w.sicht({ ...this.p, y }, { ...p, y: p.y + .5 }) < 1 || this.w.planke_(this.p, p)) return false;
    if ((this.hindernis?.(p.x, p.z) ?? []).some((h) => hypot(h.x - p.x, h.z - p.z) < h.L + L * .8)) return false; return !['rad', 'moped', 'auto'].some((a) => { const s = this.steht[a]; return s && hypot(s.x - p.x, s.z - p.z) < (L > 1 || a === 'auto' ? 2.9 : 1.3); });
  }
  neben(v, s) { const S = sin(this.richtung), C = cos(this.richtung), x = this.p.x + S * v + C * s, z = this.p.z + C * v - S * s; return { x, z, y: this.w.grund(x, z, this.p.y + 2) }; }
  stelle(a, x, z, r, von) { // von: Höhe, auf der es stehen soll, sonst landet es unter einer Brücke auf der Platte
    const y = this.w.grund(x, z, von), l = a === 'auto' ? 1.25 : .6, o = this.modell[a].o, vorn = this.w.grund(x + sin(r) * l, z + cos(r) * l, y), hint = this.w.grund(x - sin(r) * l, z - cos(r) * l, y);
    this.steht[a] = { x, y, z, r }; o.position.set(x, y, z); o.rotation.set(-atan2(vorn - hint, 2 * l), r, a === 'auto' ? 0 : .13);
  }
  /** Fahrzeug in Reichweite, oder null */
  nah() { let b = null, q = 3.4; if (this.art === 'fuss') for (const a of ['rad', 'moped', 'auto']) { const s = this.steht[a]; if (!s || abs(s.y - this.p.y) > 2.5) continue; const l = hypot(s.x - this.p.x, s.z - this.p.z) - (a === 'auto' ? .9 : 0); if (l < q) { q = l; b = a; } }
    this.platz = null; if (this.art === 'fuss' && !this.luft) for (const e of this.w.offen.values()) for (const s of e.plaetze ?? []) { const l = hypot(s.x - this.p.x, s.z - this.p.z); if (l < 1.75 && l < q && abs(s.y - this.p.y) < 1.2) { q = l; b = s.art; this.platz = s; } } return b; }
  /** Auf die nächste Bank oder Schaukel setzen */
  hinsetzen(s) {
    this.sitz = s; this.sitzt = 0; this.tempo = 0; this.v.set(0, 0, 0); this.neig[0] = this.neig[1] = 0; this.richtung = s.w; this.p.set(s.x, s.y, s.z); this.schwung = 0; if (s.art === 'schaukel') { const vorn = cos(this.kw - s.w) >= 0; this.richtung = vorn ? s.w : dreh(s.w + PI); this.winkel = -.12; this.dreht = 0; this.augen = true; this.kh = .06; this.kw = this.richtung; } else { this.augen = s.art === 'rutsche'; this.kw = s.w + (s.art === 'wippe' ? .9 : 0); this.kh = s.art === 'rutsche' ? .06 : .12; } this.ruhe = 0; this.strecke = 0; this.rutscht = 0; this.kipp = 0; if (s.art === 'wippe') { this.winkel = s.seite * .27; this.dreht = 0; this.freund ??= mitspieler(); this.freund.o.rotation.order = 'YXZ'; this.freund.o.scale.setScalar(this.freund.klein); this.szene.add(this.freund.o); }
  }
  loslassen() { const s = this.sitz; if (!s) return; if (s.sitz) s.sitz.rotation.x = 0; if (this.freund) this.szene.remove(this.freund.o); if (s.balken) s.balken.rotation.x = .27; this.sitz = null; this.kipp = 0; this.mensch.o.scale.setScalar(1); this.augen = false; this.k.up.set(0, 1, 0); this.mensch.o.rotation.set(0, 0, 0); this.weite = begr(this.weite, .5, 3); }
  aufstehen(weit = .75) { const s = this.sitz, r = this.richtung; this.loslassen(); this.p.x = s.x + sin(r) * weit; this.p.z = s.z + cos(r) * weit; this.p.y = this.w.grund(this.p.x, this.p.z, s.y + .6); this.w.stoss(this.p, .32, this.p.y); this.kh = .24; }
  /** Rutsche: Leiter hoch, hinsetzen, abwärts */
  rutschend(dt, e, s) {
    const W = s.weg, o = this.mensch.o, r = s.w, ort = (d) => { let i = 0; for (; i < W.length - 2; i++) { const l = hypot(W[i + 1][0] - W[i][0], W[i + 1][1] - W[i][1], W[i + 1][2] - W[i][2]); if (d <= l) break; d -= l; } const a = W[i], b = W[i + 1], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = min(1, d / l); return { i, t, p: a.map((v, k) => v + (b[k] - v) * t), steil: atan2(a[1] - b[1], hypot(b[0] - a[0], b[2] - a[2])), l }; }; const q = ort(this.strecke);
    if (q.i < 2) { this.strecke += dt * (q.i ? 1.1 : 1.25); this.mensch.gehen(dt, 1.6, false); o.position.set(...q.p); o.rotation.set(0, r, 0); this.fuesse = true; this.kipp += (0 - this.kipp) * min(1, dt * 8); return this.kamera(dt); } this.fuesse = false;
    this.rutscht = max(.35, this.rutscht + (9.81 * sin(q.steil) * .62 - this.rutscht * (q.steil < .1 ? 2.6 : .22)) * dt); this.strecke += this.rutscht * dt; this.kipp += (q.steil - this.kipp) * (1 - exp(-dt * 9)); this.mensch.rutschen(begr((this.rutscht - 1.2) / 1.6, 0, 1)); o.position.set(q.p[0], q.p[1] + .04, q.p[2]); o.rotation.set(this.kipp, r, 0);
    if (q.i === W.length - 2 && q.t > .92) { const E = W.at(-1), v = this.rutscht; this.loslassen(); this.p.set(E[0] + sin(r) * .55, 0, E[2] + cos(r) * .55); this.p.y = this.w.grund(this.p.x, this.p.z, s.y + .8); this.richtung = r; this.tempo = min(3, v); this.kh = .24; } this.kamera(dt);
  }
  /** Wippe: unten kräftig abstoßen; gegenüber sitzt jemand, der es auch tut */
  wippend(dt, e, s) {
    const G = .27, unten = this.winkel * s.seite; this.balz = (this.balz ?? 0) - dt; this.dreht -= this.dreht * .35 * dt; this.dreht += (unten >= 0 ? .55 : -.4) * s.seite * dt; this.winkel += this.dreht * dt; // Winkel positiv: die Seite +z ist unten
    const u = this.winkel * s.seite; if (u >= G) { this.winkel = G * s.seite; if (this.dreht * s.seite > .15) this.quietschen?.(.4); this.dreht = 0; if (e.y > .1 || e.y < -.1 || e.neu.has('sprung')) { this.dreht = -1.25 * s.seite; e.neu.delete('sprung'); } } else if (u <= -G) { this.winkel = -G * s.seite; if (this.dreht * s.seite < -.15) { this.balz = .16; this.quietschen?.(.3); } this.dreht = 0; if (this.balz < 0) this.dreht = 1.2 * s.seite; }
    s.balken.rotation.x = this.winkel; const M = s.mitte, set = (f, v, zeit, gr) => { const y = M[1] - sin(this.winkel) * v * 1.38 + .05, l = cos(this.winkel) * v * 1.38, ry = v > 0 ? s.balken.rotation.y + PI : s.balken.rotation.y, n = this.winkel * v; f.o.position.set(M[0] + sin(s.balken.rotation.y) * l, y + .02, M[2] + cos(s.balken.rotation.y) * l); f.o.rotation.set(-n, ry, 0); f.wippen((y - s.grund + .1) / gr, zeit); return -n; };
    this.kipp = set(this.mensch, s.seite, this.sitzt, 1); set(this.freund, -s.seite, this.sitzt + 2, this.freund.klein); this.kamera(dt);
  }
  /** Sitzen: auf der Bank ausruhen, auf der Schaukel mit vor und zurück Schwung holen */
  sitzend(dt, e) {
    const s = this.sitz, will = hypot(e.x, e.y); this.mensch.o.visible = true; this.sitzt += dt; this.p.set(s.x, s.y, s.z); this.tempo = 0; if (e.neu.has('kamera')) { this.augen = !this.augen; this.weite = 1; if (this.augen) this.kh = .06; else this.kh = .2; }
    if (s.art === 'bank') { this.mensch.rasten(this.sitzt); const S = sin(s.w), C = cos(s.w); this.mensch.o.position.set(s.x - S * .06, s.y, s.z - C * .06); this.mensch.o.rotation.set(0, s.w, 0); if (this.sitzt > .5 && (will > .3 || e.neu.has('sprung'))) { e.neu.delete('sprung'); return this.aufstehen(); } return this.kamera(dt); }
    if (s.art === 'rutsche') return this.rutschend(dt, e, s); if (s.art === 'wippe') return this.wippend(dt, e, s);
    const L = 1.86; for (let i = 0, n = Math.ceil(dt / .008), h = dt / n; i < n; i++) { const mit = e.y > .1 && this.dreht >= 0 ? 1 : e.y < -.1 && this.dreht <= 0 ? -1 : 0; // Schwung holen wirkt nur im richtigen Moment und immer weniger, je höher es geht
      this.dreht += (-9.81 / L * sin(this.winkel) - this.dreht * (will < .1 && abs(this.winkel) < .12 ? .5 : .055) + mit * .8 * max(0, 1 - Math.acos(begr(cos(this.winkel) - this.dreht ** 2 * L / 19.62, -1, 1)) / 1.2)) * h; this.winkel += this.dreht * h; }
    const beine = e.y > .1 ? 1 : e.y < -.1 ? -1 : begr(this.dreht * .35, -.6, .6); this.schwung += (beine - this.schwung) * (1 - exp(-dt * 5)); if (this.vorher && sign(this.vorher) !== sign(this.dreht) && abs(this.winkel) > .25) this.quietschen?.(abs(this.winkel)); this.vorher = this.dreht;
    if (e.neu.has('sprung') && this.sitzt > .4) { e.neu.delete('sprung'); const v = this.dreht * L, a = this.winkel, r = this.richtung, y = s.drehpunkt - cos(a) * L, x = s.x + sin(r) * sin(a) * L, z = s.z + cos(r) * sin(a) * L; this.loslassen(); this.p.set(x, max(y - .35, this.w.grund(x, z, y)), z); if (v < 0) this.richtung = dreh(r + PI); this.tempo = min(8, abs(v) * cos(a) * 1.15); this.v.y = max(1.2, abs(v) * abs(sin(a)) * 1.2 + 1.6); this.luft = true; this.kh = .24; return this.kamera(dt); } // abspringen
    const r = this.richtung, a = this.winkel, y = s.drehpunkt - cos(a) * L, o = this.mensch.o; this.mensch.schaukeln(this.schwung); o.rotation.set(-a, r, 0); o.position.set(s.x + sin(r) * sin(a) * L, y, s.z + cos(r) * sin(a) * L); s.sitz.rotation.x = -(cos(r - s.w) >= 0 ? a : -a); this.kamera(dt);
  }
  /** F oder Y: ein- oder aussteigen. Liefert true, wenn etwas passiert ist. */
  ein() {
    if (this.oepnv && this.art === 'fuss' && !this.sitz && this.oepnv.tut(this)) return this.oepnv.druecken(this) ? 'bus' : true; if (this.bus) return true;
    if (this.art !== 'fuss') {
      if (this.w.bahn(this.p.x, this.p.z, this.p.y)) return 'bahn';
      if (abs(this.tempo) > 4) return false; const a = this.art, r = this.richtung; let ziel = null;
      for (const [v, s] of [[0, 1.75], [0, -1.75], [-3.2, 0], [3.2, 0]]) { const p = this.neben(v, s); if (!this.w.stoss({ ...p }, .34, p.y) && this.w.sicht({ ...this.p, y: p.y + .5 }, { ...p, y: p.y + .5 }) === 1) { ziel = p; break; } }
      if (!ziel) return false; this.wechsel('fuss', true); this.stelle(a, this.p.x, this.p.z, r, this.p.y); this.p.set(ziel.x, ziel.y, ziel.z); this.v.set(0, 0, 0); this.tempo = 0; return true;
    }
    if (this.sitz) { if (this.sitz.art === 'rutsche' && this.strecke > .4) return true; if (this.sitz.art === 'wippe') { const s = this.sitz, q = s.w + PI / 2; this.loslassen(); this.p.set(s.x + sin(q) * .75, s.y, s.z + cos(q) * .75); this.p.y = this.w.grund(this.p.x, this.p.z, s.y + .6); this.kh = .24; } else this.aufstehen(); return true; }
    const a = this.nah(); if (!a) return false; if (this.platz) { this.hinsetzen(this.platz); return true; } const s = this.steht[a]; this.p.set(s.x, s.y, s.z); this.v.set(0, 0, 0); this.tempo = 0; this.richtung = s.r; this.wechsel(a, true); this.ruhe = 0; return true;
  }
  /** sofort wechseln; genau = das alte Fahrzeug wird woanders abgestellt */
  wechsel(a, genau) {
    const alt = this.art; if (a === alt) return; if (this.sitz) this.aufstehen(); this.art = a; this.steht[a] = null; (a === 'auto' ? this.auto.karosse : a === 'fuss' ? this.szene : this.modell[a].o).add(this.mensch.o); this.mensch.o.rotation.set(0, 0, 0);
    this.tempo = begr(this.tempo, -3, this.art === 'fuss' ? 5 : this.art === 'rad' ? 11 : this.art === 'moped' ? 13 : 60); this.lenk = 0; if (!genau && alt !== 'fuss') this.herholen();
  }
  schritt(dt, e) {
    if (e.bx || e.by || e.sx || e.sy) this.ruhe = 0; else this.ruhe += dt;
    this.kw = dreh(this.kw - e.bx - e.sx * 2.6 * dt); this.kh = begr(this.kh + e.by + e.sy * 1.7 * dt, -1.35, 1.3); if (e.rad) this.weite = begr(this.weite * (1 + e.rad * .12), .5, 3);
    if (this.bus) return this.oepnv.mitfahren(this, dt, e); if (this.sitz) return this.sitzend(dt, e); if (e.neu.has('kamera')) this.weite = this.weite < 1.3 ? 1.7 : this.weite < 2 ? 2.6 : 1;
    if (e.neu.has('wenden')) { if (this.art === 'fuss') { this.kw = dreh(this.kw + PI); this.richtung = dreh(this.richtung + PI); } else if (!this.wende) { this.wende = PI; this.wendeS = e.x > .2 ? -1 : 1; } } if (this.art === 'fuss') this.wende = 0; if (this.wende) e = { ...e, x: 0, y: 0, gas: 0, bremse: 0, hand: 0, schnell: 0 };
    const n = max(1, Math.ceil(max(abs(this.tempo), 5) * dt / .35)); for (let i = 0; i < n; i++) {
      const vor = { x: this.p.x, y: this.p.y + .5, z: this.p.z }; if (this.wende) this.wenden(dt / n); this[{ fuss: 'laufen', rad: 'radfahren', moped: 'mopedfahren', auto: 'autofahren' }[this.art]](dt / n, e);
      if (this.art !== 'auto') { // auf die Autobahn geht es nur mit dem Auto
        const b = this.w.bahn(this.p.x, this.p.z, this.p.y); if (b) { this.amRand = b.tief > 1.2 ? 'tief' : 'rand'; this.p.x += b.x * b.tief; this.p.z += b.z * b.tief; if (this.art !== 'fuss') this.tempo *= .9; }
      }
      if (!this.w.inStadt(this.p.x, this.p.z)) { this.p.x = vor.x; this.p.z = vor.z; this.tempo = 0; this.v.set(0, 0, 0); this.grenze = true; }
      if (this.w.sicht(vor, { x: this.p.x, y: vor.y, z: this.p.z }) < 1) { this.p.x = vor.x; this.p.z = vor.z; this.tempo = 0; this.v.set(0, 0, 0); } // nie durch eine Wand
    }
    const R = this.w.d, g = 40; this.p.x = begr(this.p.x, g - R.hx, R.hx - g); this.p.z = begr(this.p.z, g - R.hz, R.hz - g);
    for (const a of ['rad', 'moped']) { const s = this.modell[a].staender.rotation, z = this.art === a && abs(this.tempo) > .3 ? 1.75 : 0; s.x += (z - s.x) * min(1, dt * 7); s.z = s.x * (a === 'rad' ? .15 : -.27); } // eingeklappt liegt er am Rahmen an
    if (this.art === 'fuss') this.mensch.gehen(dt, this.tempo, this.luft);
    else if (this.art === 'rad') { this.fahrrad.rollen(dt, this.tempo, e.gas > .1 || e.y > .1); this.fahrrad.lenker.rotation.y = this.lenk; this.mensch.o.position.set(0, 0, -.24); this.mensch.radeln(this.fahrrad); }
    else if (this.art === 'moped') { this.moped.rollen(dt, this.tempo); this.moped.lenker.rotation.y = this.lenk; this.mensch.o.position.set(0, 0, -.27); this.mensch.knattern(this.moped); }
    else { this.auto.rollen(dt, this.tempo, this.lenk); this.mensch.sitzen(this.auto); }
    const o = this.modell[this.art].o; o.position.copy(this.p); o.rotation.set(this.neig[0], this.richtung, this.neig[1]); this.kamera(dt);
  }
  /** Auf der Stelle umdrehen: erst bremsen, dann schwenkt die Kamera mit */
  wenden(dt) {
    const b = exp(-dt * 6); this.tempo *= b; this.v.x *= b; this.v.z *= b; if (abs(this.tempo) > 2.5) return; const d = min(this.wende, dt * 3.2) * this.wendeS; this.wende -= abs(d); if (this.wende < 1e-4) this.wende = 0;
    this.richtung = dreh(this.richtung + d); this.kw = dreh(this.kw + d); this.v.x = sin(this.richtung) * this.tempo; this.v.z = cos(this.richtung) * this.tempo;
  }
  senkrecht(dt, neu) { // Boden halten oder fallen
    const p = this.p, h = this.w.grund(p.x, p.z, p.y);
    if (this.luft || neu) { this.v.y -= 9.81 * 1.5 * dt; p.y += this.v.y * dt; if (p.y <= h) { p.y = h; this.v.y = 0; this.luft = false; } else this.luft = true; }
    else if (p.y - h > .22 + abs(this.tempo) * dt * .5) { this.luft = true; this.v.y = min(0, this.v.y); } else { this.v.y = begr((h - p.y) / dt, -8, 8); p.y = h; }
  }
  laufen(dt, e) {
    const l = min(1, hypot(e.x, e.y)), ziel = l * (e.schnell ? 5.3 : 2.6);
    if (l > .05) { const w = this.kw - atan2(e.x, e.y); this.richtung = dreh(this.richtung + dreh(w - this.richtung) * (1 - exp(-dt * 11))); }
    this.tempo += (ziel - this.tempo) * (1 - exp(-dt * (this.luft ? 1.5 : 9))); if (this.tempo < .02) this.tempo = 0; this.umgehen();
    this.p.x += sin(this.richtung) * this.tempo * dt; this.p.z += cos(this.richtung) * this.tempo * dt; this.w.stoss(this.p, .32, this.p.y);
    const s = e.neu.has('sprung') && !this.luft; if (s) { this.v.y = 5.6; e.neu.delete('sprung'); } this.senkrecht(dt, s); this.neig[0] = this.neig[1] = 0;
  }
  umgehen() { this.anstoss(this.p, .32); }
  /** Kreis (Radius r) aus dem abgestellten Auto und Rad herausschieben; liefert die Stoßrichtung oder null */
  anstoss(o, r) {
    let n = null; for (const [a, L0, B0, fremd] of [['auto', 1.92, .87], ['rad', .85, .12], ['moped', .95, .16], ...(this.hindernis?.(o.x, o.z) ?? []).map((h) => ['', h.L, h.B, h])]) {
      const s = fremd ?? this.steht[a]; if (!s || abs(s.y - this.p.y) > 1.5) continue; const S = sin(s.r), C = cos(s.r), dx = o.x - s.x, dz = o.z - s.z, l = dx * S + dz * C, q = dx * C - dz * S, L = L0 + r, B = B0 + r; if (abs(l) >= L || abs(q) >= B) continue;
      let nl = 0, nq = 0; if (L - abs(l) < B - abs(q)) nl = sign(l) || 1; else nq = sign(q) || 1; const wl = nl ? nl * L : l, wq = nq ? nq * B : q; o.x = s.x + S * wl + C * wq; o.z = s.z + C * wl - S * wq; n = { x: S * nl + C * nq, z: C * nl - S * nq };
    } return n;
  }
  /** Tasten kennen nur ganz oder gar nicht: den Einschlag sanft aufbauen und schnell zurücknehmen. Der Stick wirkt direkt. */
  lenkwunsch(dt, x, analog) {
    if (analog) return (this.ein_ = x); const v = this.ein_ ?? 0, auf = x && sign(x) === (sign(v) || sign(x)); this.ein_ = v + begr(x - v, -dt * (auf ? 3.6 : 7), dt * (auf ? 3.6 : 7)); return sign(this.ein_) * abs(this.ein_) ** 1.15;
  }
  steigung(l) { const s = sin(this.richtung) * l, c = cos(this.richtung) * l, y = this.p.y + .3, a = this.w.grund(this.p.x + s, this.p.z + c, y), b = this.w.grund(this.p.x - s, this.p.z - c, y); return begr(atan2(a - b, 2 * l), -.5, .5); }
  quer(l) { const s = cos(this.richtung) * l, c = -sin(this.richtung) * l, y = this.p.y + .3; return begr(atan2(this.w.grund(this.p.x + s, this.p.z + c, y) - this.w.grund(this.p.x - s, this.p.z - c, y), 2 * l), -.4, .4); }
  radfahren(dt, e) {
    const gas = max(e.gas, max(0, e.y)), br = max(e.bremse, max(0, -e.y)), st = this.steigung(.6);
    if (!this.luft) {
      const top = e.schnell ? 12 : 7; if (gas > .05 && this.tempo < top * gas) this.tempo += (e.schnell ? 4.4 : 3.9) // der Motor hilft bis 25 km/h, darüber wird gestrampelt
        * gas * dt * (1 - max(0, this.tempo) / (top * 1.4));
      if (br > .05) this.tempo = this.tempo > .3 ? max(0, this.tempo - 8 * br * dt) : max(-2.4, this.tempo - 3 * dt); if (e.hand) this.tempo -= sign(this.tempo) * min(abs(this.tempo), 9 * dt);
      this.tempo -= sin(st) * 5 * dt; this.tempo -= this.tempo * abs(this.tempo) * .006 * dt + sign(this.tempo) * min(abs(this.tempo), .22 * dt);
    }
    const z = -this.lenkwunsch(dt, e.x, e.analog) * .62 / (1 + abs(this.tempo) * .16); this.lenk += (z - this.lenk) * (1 - exp(-dt * 7)); this.richtung = dreh(this.richtung + this.tempo * Math.tan(this.lenk) / 1.07 * dt);
    if (!this.luft && abs(this.tempo) < 1.4 && abs(e.x) > .1) { const d = -e.x * 2 * (1 - abs(this.tempo) / 1.4) * dt; this.richtung = dreh(this.richtung + d); this.kw = dreh(this.kw + d); } // im Stand das Rad herumheben
    this.p.x += sin(this.richtung) * this.tempo * dt; this.p.z += cos(this.richtung) * this.tempo * dt; this.prall(.45, .5); this.senkrecht(dt);
    const g = 1 - exp(-dt * 9), kipp = -begr(atan2(this.tempo * this.tempo * Math.tan(this.lenk) / 1.07, 9.81), -.6, .6); this.neig[0] += (-st - this.neig[0]) * g; this.neig[1] += (kipp - this.neig[1]) * g;
  }
  /** Fünfzig Kubik: zieht am Berg nicht viel weg und hört bei knapp 50 auf */
  mopedfahren(dt, e) {
    const gas = max(e.gas, max(0, e.y)), br = max(e.bremse, max(0, -e.y)), st = this.steigung(.6), v = this.tempo;
    if (!this.luft) {
      if (gas > .05) this.tempo += v < -.2 ? 6 * dt : 3.4 * gas * (this.aufWeg ? 1 : .7) * max(0, 1 - (max(0, v) / 13.8) ** 2.4) * dt;
      if (br > .05) this.tempo = this.tempo > .3 ? max(0, this.tempo - 7 * br * dt) : max(-1.6, this.tempo - 2.5 * dt); if (e.hand) this.tempo -= sign(this.tempo) * min(abs(this.tempo), 8 * dt);
      this.tempo -= sin(st) * 4.5 * dt; this.tempo -= this.tempo * abs(this.tempo) * .0012 * dt + sign(this.tempo) * min(abs(this.tempo), (gas > .05 ? .05 : .9) * dt);
    }
    const z = -this.lenkwunsch(dt, e.x, e.analog) * min(.6, atan2(1.25 * 6, max(v * v, 1))); this.lenk += (z - this.lenk) * (1 - exp(-dt * 7)); this.richtung = dreh(this.richtung + this.tempo * Math.tan(this.lenk) / 1.2 * dt);
    if (!this.luft && abs(this.tempo) < 1.2 && abs(e.x) > .1) { const d = -e.x * 1.6 * (1 - abs(this.tempo) / 1.2) * dt; this.richtung = dreh(this.richtung + d); this.kw = dreh(this.kw + d); }
    this.p.x += sin(this.richtung) * this.tempo * dt; this.p.z += cos(this.richtung) * this.tempo * dt; this.prall(.5, .5); this.senkrecht(dt);
    const g = 1 - exp(-dt * 8), kipp = -begr(atan2(this.tempo * this.tempo * Math.tan(this.lenk) / 1.2, 9.81), -.6, .6); this.neig[0] += (-st - this.neig[0]) * g; this.neig[1] += (kipp - this.neig[1]) * g;
  }
  autofahren(dt, e) {
    const st = this.steigung(1.25), s = sin(this.richtung), c = cos(this.richtung); let vor = this.v.x * s + this.v.z * c, seit = this.v.x * c - this.v.z * s;
    if (!this.luft) {
      if (this.schritttempo && vor > this.schritttempo) { vor -= (vor - this.schritttempo) * min(1, dt * 2.5); e = { ...e, gas: 0 }; } // Wirtschaftsweg
      const f = this.aufWeg ? 1 : .55; if (e.gas > .03) vor += (vor < -.5 ? 11 : 8.3 * f * (1 - max(0, vor) / (this.aufWeg ? 58 : 24))) * e.gas * dt;
      if (e.bremse > .03) vor = vor > .5 ? max(0, vor - 13 * e.bremse * dt) : vor > -8 ? vor - 4.5 * e.bremse * dt : vor; if (e.hand) vor -= sign(vor) * min(abs(vor), 6 * dt);
      vor -= sin(st) * 6 * dt; vor -= vor * abs(vor) * .0011 * dt + sign(vor) * min(abs(vor), (this.aufWeg ? .35 : 1.4) * dt); seit *= exp(-dt * (e.hand ? 1.3 : this.aufWeg ? 8 : 4.5));
    }
    // Je schneller, desto weniger Einschlag: so viel, wie Querbeschleunigung angenehm ist
    const x = this.lenkwunsch(dt, e.x, e.analog), quer = e.hand ? 12 : 7.2 - min(3, abs(vor) * .08), z = -x * min(.58, Math.atan(2.5 * quer / max(vor * vor, 1))); this.lenk += (z - this.lenk) * (1 - exp(-dt * 8));
    if (this.hilfe && abs(e.x) < .05 && abs(this.lenk) < .02 && vor > 7 && this.aufWeg && !this.luft && this.wegR !== undefined) { // Lenkhilfe: ohne Lenken sanft dem Straßenverlauf folgen
      let d = dreh(this.wegR - this.richtung); if (abs(d) > PI / 2) d = dreh(d + PI); if (abs(d) < .3) this.richtung = dreh(this.richtung + begr(d * 1.8, -.35, .35) * min(1, vor / 14) * dt);
    }
    let gier = vor * Math.tan(this.lenk) / 2.5; const g = (e.hand ? 14 : 9.5) / max(abs(vor), 1); gier = begr(gier, -g, g); if (this.luft) gier *= .1; this.richtung = dreh(this.richtung + gier * dt);
    this.v.x = s * vor + c * seit; this.v.z = c * vor - s * seit; this.tempo = vor; this.p.x += this.v.x * dt; this.p.z += this.v.z * dt; this.prall(1.25, .92); this.senkrecht(dt);
    const q = 1 - exp(-dt * 12); if (!this.luft) { this.neig[0] += (-st - this.neig[0]) * q; this.neig[1] += (this.quer(.8) - this.neig[1]) * q; }
    const k = this.auto.karosse.rotation; k.z += (begr(gier * vor * .006, -.07, .07) - k.z) * q; k.x += ((e.bremse > .1 && vor > 1 ? .025 : e.gas > .1 ? -.02 : 0) - k.x) * q;
  }
  prall(l, r) { // vorn und hinten je ein Kreis
    for (const f of [l, -l]) {
      const o = { x: this.p.x + sin(this.richtung) * f, z: this.p.z + cos(this.richtung) * f }, x = o.x, z = o.z, n = this.anstoss(o, r) ?? this.w.stoss(o, r, this.p.y); if (!n) continue;
      this.p.x += o.x - x; this.p.z += o.z - z;
      if (this.art === 'auto') { const t = this.v.x * n.x + this.v.z * n.z; if (t < 0) { this.krach = max(this.krach ?? 0, -t); this.v.x -= n.x * t * 1.2; this.v.z -= n.z * t * 1.2; } this.richtung += (n.x * cos(this.richtung) - n.z * sin(this.richtung)) * sign(f) * min(.03, abs(this.tempo) * .004); }
      else { const t = (sin(this.richtung) * n.x + cos(this.richtung) * n.z) * sign(this.tempo); if (t < 0) { this.krach = max(this.krach ?? 0, abs(this.tempo * t)); this.tempo *= 1 + t * .9; } }
    }
  }
  /** Blick aus den eigenen Augen; auf der Schaukel kippt der Horizont mit */
  augenblick() {
    const s = this.sitz, a = s.art === 'schaukel' ? this.winkel : -(this.kipp ?? 0) * (s.art === 'rutsche' ? .3 : 1), r = this.richtung, q = this.qa ??= new THREE.Quaternion(), e = this.ea ??= new THREE.Euler(0, 0, 0, 'YXZ'), k = this.k; e.set(-a * .8, r, 0); q.setFromEuler(e); const kopf = new THREE.Vector3(0, s.art === 'bank' ? 1.42 : this.fuesse && s.art === 'rutsche' ? 1.62 : .92, s.art === 'schaukel' ? .06 - this.schwung * .16 : s.art === 'bank' ? .12 : .08).applyQuaternion(q), o = this.mensch.o.position; k.position.set(o.x + kopf.x, o.y + kopf.y, o.z + kopf.z);
    const w = this.kw - r, c = cos(this.kh), v = new THREE.Vector3(sin(w) * c, -sin(this.kh), cos(w) * c).applyQuaternion(q); k.up.set(0, 1, 0).applyQuaternion(q); k.lookAt(k.position.x + v.x, k.position.y + v.y, k.position.z + v.z); for (const m of this.versteckt ?? []) m.visible = true; this.versteckt = null; this.sprung = true;
  }
  kamera(dt) {
    if (this.sitz && this.augen) return this.augenblick(); this.k.up.set(0, 1, 0);
    const f = this.art, ab = { fuss: 4.6, rad: 5.6, moped: 5.8, auto: 7.6 }[f] * this.weite, hoch = this.sitz ? 1.1 : { fuss: 1.55, rad: 1.6, moped: 1.5, auto: 1.35 }[f];
    if (f !== 'fuss' && this.ruhe > .9 && abs(this.tempo) > .8) { const r = this.tempo < -1 ? this.richtung + PI : this.richtung; this.kw = dreh(this.kw + dreh(r - this.kw) * (1 - exp(-dt * 3.2))); this.kh += (.24 - this.kh) * (1 - exp(-dt * 1.2)); }
    const a = (this.blick ??= new THREE.Vector3()); const z = new THREE.Vector3(this.p.x, this.p.y + hoch, this.p.z); if (this.sprung) a.copy(z); else { a.x = z.x; a.z = z.z; a.y += (z.y - a.y) * (1 - exp(-dt * 14)); }
    const c = cos(this.kh), b = new THREE.Vector3(a.x - sin(this.kw) * c * ab, a.y + sin(this.kh) * ab, a.z - cos(this.kw) * c * ab), s = min(this.w.sicht(a, b), this.w.vordachfrei(a, b), this.oepnv?.blickfrei(a, b) ?? 1), w = s < 1 ? max(s * .5, s - .35 / ab) : 1;
    this.fern = this.sprung || w < this.fern ? w : this.fern + (w - this.fern) * (1 - exp(-dt * 4)); b.lerpVectors(a, b, this.fern); b.y = max(b.y, this.w.grund(b.x, b.z, max(b.y, this.p.y + .5)) + .45); if (this.p.y - this.w.hoehe(this.p.x, this.p.z) > 1.5) b.y = max(b.y, this.p.y + .45); /* auf einer Brücke bleibt auch die Kamera oben, selbst neben dem Geländer */ { const c = this.w.tunneldecke(this.p.x, this.p.z, this.p.y + .5) ?? this.w.tunneldecke(b.x, b.z, this.p.y + .5); if (c !== null) b.y = min(b.y, c - .3); }
    { // Abstand zu Wänden auch zur Seite: sonst schneidet die nahe Bildebene ein Loch hinein
      const q = { x: b.x, z: b.z }; let eng = false; if (this.w.wandabstand(q, .5, b.y)) { const c = new THREE.Vector3(q.x, b.y, q.z); if (this.w.sicht(a, c) === 1) b.copy(c); const p = { x: b.x, z: b.z }; eng = this.w.wandabstand(p, .49, b.y); } const n = eng ? .05 : this.w.wandabstand({ x: b.x, z: b.z }, 1.1, b.y - 1.6) ? .1 : .3; /* auch Fensterbänke, Dachkanten und Vordächer ragen in den Nahbereich */ if (this.k.near !== n) { this.k.near = n; this.k.updateProjectionMatrix(); }
    }
    this.k.position.copy(b); const nah = b.distanceTo(z) < (f === 'auto' ? 2.6 : 1.5); for (const m of this.versteckt ?? []) m.visible = true; this.versteckt = null; if (nah) { this.versteckt = [this.modell[f].o]; this.modell[f].o.visible = false; } /* so dicht dran sähe man in den Kopf hinein */ if (this.kh < 0) this.k.lookAt(b.x + sin(this.kw) * c, b.y - sin(this.kh), b.z + cos(this.kw) * c); else this.k.lookAt(a); /* Blick nach oben: der Winkel gilt, auch wenn der Boden die Kamera aufhält */ const fv = this.feld + (f === 'auto' ? min(16, abs(this.tempo) * .35) : 0); if (abs(fv - this.k.fov) > .05) { this.k.fov = fv; this.k.updateProjectionMatrix(); } this.sprung = false;
  }
}
