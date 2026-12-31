// Leben auf der Straße: geparkte Autos, entspannter Verkehr, Fußgänger und Radfahrer rund um den Spieler.
import * as THREE from 'three';
import { LACK, TYPEN, Reihe, autoReihen } from './wagen.js';
import { lage, offen, inWorten } from './rhythmus.js';
import { SATTEL, geht, leuteReihen, radelt } from './leute.js';

const { sin, cos, abs, min, max, hypot, atan2, PI, sign } = Math, W = Math.random, zw = (a, b) => a + W() * (b - a), klemme = (v, a = 0, b = 1) => min(b, max(a, v)), dreh = (a) => atan2(sin(a), cos(a)), wahl = (l) => l[Math.floor(W() * l.length)];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), G = new THREE.Vector3(1, 1, 1), GR = new THREE.Vector3(), F = (f) => new THREE.Color(f);
const JACKEN = ['#2b3a55', '#7a2f2f', '#3f5a43', '#1f2226', '#8b8f94', '#c8a24a', '#5b3f66', '#b9b2a4', '#2f6f7d', '#a8502e'].map(F), HOSEN = ['#2c3646', '#1d1e22', '#4a4a48', '#6a5a46', '#39465a'].map(F), HAARE = ['#2b1f18', '#5a4030', '#8a6a42', '#b8b2a8', '#16130f', '#a03c28'].map(F), RAEDER = ['#1d3f7a', '#8d1f1c', '#2a2c30', '#d8d8d4', '#3e6b46'].map(F);
/** Wie voll es ist: 1 war beim ersten Rundgang zu viel */
const DICHTE = .9;

class Kante {
  constructor(v, x0, z0) { [this.A, this.B, this.art, this.b, this.v, this.ein, this.la, this.lb] = v; this.b /= 10; const p = v[8], n = p.length / 2; this.x = new Float32Array(n); this.z = new Float32Array(n); this.s = new Float32Array(n); for (let i = 0; i < n; i++) { this.x[i] = x0 + p[i * 2] / 10; this.z[i] = z0 + p[i * 2 + 1] / 10; if (i) this.s[i] = this.s[i - 1] + hypot(this.x[i] - this.x[i - 1], this.z[i] - this.z[i - 1]); } this.l = this.s[n - 1]; this.hindAlle = this.hind = v[9] ?? []; this.um = v[10] ?? 0; this.gleis = v[11] ?? null; this.orte = []; this.sa = this.sl = 0; this.mx = this.x[n >> 1]; this.mz = this.z[n >> 1]; }
  /** Ort und Richtung bei Strecke d ab A */
  bei(d, o) { const { s, x, z } = this; let i = 1; while (i < s.length - 1 && s[i] < d) i++; const l = s[i] - s[i - 1] || 1, t = (d - s[i - 1]) / l, dx = (x[i] - x[i - 1]) / l, dz = (z[i] - z[i - 1]) / l; o.x = x[i - 1] + dx * t * l; o.z = z[i - 1] + dz * t * l; o.dx = dx; o.dz = dz; return o; }
  /** Strecke des nächsten Punkts, gesucht in der Nähe von d */
  lot(X, Z, d) { const { s, x, z } = this; let best = 1e9, g = d; for (let i = 1; i < s.length; i++) { if (s[i] < d - 12 || s[i - 1] > d + 14) continue; const dx = x[i] - x[i - 1], dz = z[i] - z[i - 1], q = dx * dx + dz * dz || 1, t = klemme(((X - x[i - 1]) * dx + (Z - z[i - 1]) * dz) / q), a = hypot(x[i - 1] + dx * t - X, z[i - 1] + dz * t - Z); if (a < best) { best = a; g = s[i - 1] + (s[i] - s[i - 1]) * t; } } return g; }
}
const T1 = {}, T2 = {}, T3 = {};
/** halbe Länge und Breite der Figur und ihrer Fahrzeuge */
const MASS = { fuss: [.2, .2], rad: [.85, .28], moped: [.95, .32], auto: [1.92, .87] };
/** Überschneiden sich zwei gedrehte Rechtecke um mehr als eine Handbreit? */
function ueberlappt(a, b, luft = .1) { const dx = b.x - a.x, dz = b.z - a.z; for (const w of [a.r, a.r + PI / 2, b.r, b.r + PI / 2]) { const s = sin(w), c = cos(w), halb = (o) => o.L * abs(sin(o.r) * s + cos(o.r) * c) + o.B * abs(cos(o.r) * s - sin(o.r) * c); if (abs(dx * s + dz * c) > halb(a) + halb(b) - luft) return false; } return true; }

export class Verkehr {
  constructor(szene, welt, zeit) { Object.assign(this, { szene, welt, zeit }); this.kacheln = new Map(); this.knoten = new Map(); this.kanten = new Set(); this.autos = []; this.leute = []; this.geparkt = []; this.nah = []; this.an = true; this.grenze = [24, 20]; this.stand = -1; this.x = this.z = 1e9; this.takt = 0; this.sicht = 340; this.hupen = () => {}; this.laut = 0; this.reihen = null; this.t = 0; this.fuelle = 1; /* Regler im Menü */ this.bahn = null; this.sp = null; this.standen = {}; this.lage = lage(new Date()); this.soll = [0, 0]; this.warte = [0, 0]; this.rechne = 0; this.frisch = true; this.parkSatz = 0; this.busse = []; this.gaeste = []; this.quer = []; }
  stufe(autos, leute, sicht) { this.grenze = [autos, leute]; /* Zahl der ganz feinen Figuren */ this.fein = leute < 10 ? 3 : leute < 20 ? 6 : 12; this.sicht = sicht; this.x = 1e9; }
  leeren() { this.frisch = true; this.warte = [0, 0]; this.autos.length = this.leute.length = 0; for (const k of this.knoten.values()) k.halter = null; }
  // ---- Netz aus den geladenen Kacheln
  netz() {
    const { offen, d } = this.welt; let neu = false;
    for (const [k, e] of offen) if (e.netz && !this.kacheln.has(k)) { const [a, b] = k.split('_').map(Number), x0 = a * d.kachel - d.hx, z0 = b * d.kachel - d.hz, l = e.netz.map((v) => new Kante(v, x0, z0)); this.parken(e); for (const q of l) { q.kachel = e; this.freieBahn(q); this.orteAn(q); this.kanten.add(q); for (const n of [q.A, q.B]) { if (!this.knoten.has(n)) this.knoten.set(n, { k: [], halter: null, bis: 0 }); this.knoten.get(n).k.push(q); } } this.kacheln.set(k, l); neu = true; }
    for (const [k, l] of this.kacheln) if (!offen.get(k)?.netz) { for (const q of l) { this.kanten.delete(q); q.weg = true; for (const n of [q.A, q.B]) { const o = this.knoten.get(n); if (o) { o.k.splice(o.k.indexOf(q), 1); if (!o.k.length) this.knoten.delete(n); } } } this.kacheln.delete(k); neu = true; }
    if (neu) { this.autos = this.autos.filter((a) => !a.k.weg); this.leute = this.leute.filter((a) => !a.k.weg); }
  }
  /** Läden und Lokale, die an diesem Weg liegen; jeder zählt insgesamt einmal */
  orteAn(k) {
    if (k.art === 4) return; if (this.lebenStand !== this.welt.leben) { this.lebenStand = this.welt.leben; this.gitter = new Map(); for (const o of this.welt.leben) { const s = Math.floor(o[0] / 64) + '_' + Math.floor(o[1] / 64); if (!this.gitter.has(s)) this.gitter.set(s, []); this.gitter.get(s).push(o); o.wege = o.wege ?? 0; } }
    const a = Math.floor(k.mx / 64), b = Math.floor(k.mz / 64); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of this.gitter.get((a + i) + '_' + (b + j)) ?? []) if (hypot(k.mx - o[0], k.mz - o[1]) < 48 + k.l * .3) { k.orte.push(o); o.wege += k.l; }
  }
  /** Welche Parkplätze sind besetzt? Liegt je Kachel fest, solange sie geladen ist, damit kein Auto vor den Augen verschwindet */
  parken(e) {
    if (!e.autos || e.parkSatz === this.parkSatz) return; e.parkSatz = this.parkSatz; const c = e.autos, n = c.length / 8, p = this.lage.parken; e.da = new Uint8Array(n); const g = e.parkGitter = new Set();
    for (let i = 0; i < n; i++) { const x = c[i * 8 + 2], z = c[i * 8 + 3], h = abs(sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; if (h < p[e.parkart[i]]) { e.da[i] = 1; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) g.add(Math.round(x / 2) + u + '_' + (Math.round(z / 2) + v)); } }
  }
  /** nur wo wirklich ein Auto steht, weichen die anderen aus */
  freieBahn(k) { const h = k.hindAlle, { offen: O, d } = this.welt; if (!h.length) return; k.hind = []; for (let i = 0; i < h.length; i += 3) { const o = k.bei((h[i] + h[i + 1]) / 2, T1), q = (k.b / 2) * h[i + 2]; const X = o.x - o.dz * q, Z = o.z + o.dx * q, g = O.get(Math.floor((X + d.hx) / d.kachel) + '_' + Math.floor((Z + d.hz) / d.kachel))?.parkGitter; if (!g || g.has(Math.round(X / 2) + '_' + Math.round(Z / 2))) k.hind.push(h[i], h[i + 1], h[i + 2]); } }
  /** Meldung für die Fahrbahn, auf der die Figur gerade ist */
  aufBahn(sp) { const { x, y, z } = sp.p; for (const k of this.kanten) if (k.meldung && hypot(k.mx - x, k.mz - z) < k.l / 2 + 12) { const o = k.bei(k.lot(x, z, 0) || k.l / 2, T1); for (let s = 0; s <= k.l; s += 6) { k.bei(s, o); if (hypot(o.x - x, o.z - z) < 7 && abs(this.welt.grund(o.x, o.z, y + 1.5) - y) < 2) return k.meldung; } } return null; }
  /** Staus und Baustellen auf die Fahrbahnen legen */
  bahnlage(x, z) {
    const B = this.bahn; if (!B) return; const orte = []; for (const k of this.kanten) { if (k.art !== 4 || k.b < 9) continue; if (k.lageStand !== B.stand) { k.lageStand = B.stand; const o = k.bei(k.l / 2, T1), r = k.ein || 1; k.meldung = B.fuer(o.x, o.z, o.dx * r, o.dz * r); }
      if (k.meldung?.art === 'bau' && hypot(k.mx - x, k.mz - z) < 520 + k.l / 2) for (let s = 7; s < k.l; s += 15) { const o = k.bei(s, T1), r = k.ein || 1, q = (k.b / 2 - .35) * r, X = o.x - o.dz * q, Z = o.z + o.dx * q; if (hypot(X - x, Z - z) < 480) orte.push([X, this.welt.grund(X, Z, 1e3), Z, atan2(o.dx * r, o.dz * r)]); } } B.baken(orte, this.t);
  }
  /** Wie viele Autos und Leute gehören gerade in diese Gegend? */
  bedarf(x, z) {
    const L = this.lage, jetzt = new Map(), auf = (o) => { let v = jetzt.get(o); if (v === undefined) jetzt.set(o, v = offen(o[4], L.wochentag, L.minute) ? o[3] * (o[2] === 1 ? L.lokal : L.laden) : 0); return v; }; let a = 0, l = 0, eng = 0;
    for (const k of this.kanten) {
      const d = hypot(k.mx - x, k.mz - z), km = k.l / 1000; k.sa = k.sl = 0; if (d > 300 + k.l / 2) continue; if (this.erlaubt(k, true)) { const g = k.art === 4 ? (k.meldung?.art === 'stau' ? 40 + 2600 / (k.meldung.v + 8) : L.autos[5]) * (k.b > 9 ? 1 : .4) : (k.v >= 45 ? L.autos[4] : L.autos[k.um]) * (k.v < 20 ? .4 : 1); let e = km * g; if (k.art !== 4 && k.orte.length) for (const o of k.orte) e += auf(o) * .1 * k.l / o.wege; k.sa = e; if (k.meldung?.art === 'stau') eng += e; else a += e; }
      if (d < 120 + k.l / 2 && k.art !== 4) { let e = km * L.leute[k.um] * (k.art === 2 ? 1.2 : k.art === 3 ? 1 : k.art === 5 ? (k.um === 2 ? .9 : .2) : k.um === 2 ? .35 : .3); for (const o of k.orte) e += auf(o) * .75 * k.l / o.wege * (k.art === 5 ? .4 : 1); l += k.sl = e; }
    } this.stauPlatz = min(this.grenze[0] * 1.4, eng); this.platz = this.grenze[0] + this.stauPlatz; /* ein Stau braucht eigene Autos */ this.soll = [min(this.grenze[0], a * DICHTE * this.fuelle) + this.stauPlatz, min(this.grenze[1], l * DICHTE * this.fuelle)];
  }
  erlaubt(k, auto) { return auto ? k.art === 1 || k.art === 2 || k.art === 4 : k.art !== 4; }
  /** nächste Kante hinter dem Ende von k in Richtung r */
  weiter(a, auto) {
    const { k, r } = a, n = this.knoten.get(r > 0 ? k.B : k.A), o = k.bei(r > 0 ? k.l : 0, T1), w = atan2(o.dx * r, o.dz * r), l = []; if (!n) return null; let summe = 0;
    for (const q of n.k) { if (q === k || !this.erlaubt(q, auto)) continue; for (const s of q.A === q.B ? [1, -1] : [q.A === (r > 0 ? k.B : k.A) ? 1 : -1]) { if (auto && q.ein && q.ein !== s) continue; const p = q.bei(s > 0 ? 0 : q.l, T2), d = abs(dreh(atan2(p.dx * s, p.dz * s) - w)); if (auto && d > 2.5) continue; const m = this.knoten.get(s > 0 ? q.B : q.A), sack = auto && m && !m.k.some((x) => x !== q && this.erlaubt(x, true)) ? .04 : 1, g = Math.exp(-d * (auto ? 1.1 : .5)) * sack * (auto ? (q.v >= 45 ? 1.6 : .8) * (q.art === 4 && k.art !== 4 ? .4 : 1) : q.art === 5 ? .3 : q.art === 1 ? .5 : 1.2); l.push([q, s, g]); summe += g; } }
    if (!l.length) return null; let z = W() * summe; for (const e of l) if ((z -= e[2]) <= 0) return e; return l[0];
  }
  /** Punkt auf dem Weg, d Meter voraus, quer um q nach rechts versetzt */
  voraus(a, d, q, o) { let k = a.k, r = a.r, s = a.s + d; if (s > k.l && a.n) { s -= k.l; [k, r] = a.n; s = min(s, k.l); q = a.nq ?? q; } k.bei(r > 0 ? s : k.l - s, o); o.dx *= r; o.dz *= r; o.x += -o.dz * q; o.z += o.dx * q; return o; }
  // ---- Nachschub
  neu(auto, sp, kamera, ziel, wo) {
    const { x, z } = wo ?? sp.p, R = auto ? 300 : 120, l = [], stauda = auto ? this.autos.filter((a) => a.k.meldung?.art === 'stau').length : 0, voll = stauda >= (this.stauPlatz ?? 0), sonst = !voll && this.autos.length - stauda >= this.soll[0] - this.stauPlatz; let summe = 0; for (const k of this.kanten) { if (!this.erlaubt(k, auto) || k.l < (auto ? 12 : 4)) continue; const d = hypot(k.mx - x, k.mz - z); if (d > R + k.l / 2) continue; const g = wo ? (d < k.l / 2 + 7 && k.art !== 5 ? 1 / (1 + k.lot(wo.x, wo.z, k.l / 2)) : 0) : auto ? k.sa : k.sl; if (g <= 0 || (auto && this.stauPlatz && (k.meldung?.art === 'stau' ? voll : sonst))) continue; l.push([k, g]); summe += g; } if (!l.length) return;
    let w = W() * summe, k = l[0][0]; for (const e of l) if ((w -= e[1]) <= 0) { k = e[0]; break; } let r = auto && k.ein ? k.ein : W() < .5 ? 1 : -1, s = W() * k.l; if (wo) { let q = 9; for (const e of l) for (let v = 0; v <= e[0].l; v += 1.5) { const p = e[0].bei(v, T1), m = hypot(p.x - wo.x, p.z - wo.z); if (m < q) { q = m; k = e[0]; s = r > 0 ? v : k.l - v; } } if (q >= 9) return; } const o = k.bei(r > 0 ? s : k.l - s, T1), d = hypot(o.x - x, o.z - z); if (!wo && (d > R || d < (auto ? (ziel && k.meldung?.art === 'stau' ? 14 : 45) : 18))) return; if (auto && this.busse.some((b) => hypot(b.x - o.x, b.z - o.z) < 16)) return;
    kamera.getWorldDirection(P); const vorn = ((o.x - x) * P.x + (o.z - z) * P.z) / d > .45; if (!ziel && !wo && vorn && d < (auto ? 170 : 70)) return; const spur = k.art === 4 ? wahl(k.meldung?.art === 'stau' ? [-3.75, 0, 3.75] : [-3.75, 0, 3.75, 3.75, 3.75]) : 0, liste = auto ? this.autos : this.leute; if (!wo && liste.some((a) => hypot(a.x - o.x, a.z - o.z) < (auto ? (k.meldung?.art === 'stau' ? (abs((a.spur ?? 9) - spur) < 1 ? 9 : 3) : 16) : 4))) return;
    const a = { k, r, s, x: o.x, z: o.z, r0: 0, w: atan2(o.dx * r, o.dz * r), v: 0, off: 0, n: null, y: this.welt.grund(o.x, o.z, 1e3), neig: 0, rad: 0, geduld: 0, eile: zw(.86, 1.04) };
    if (auto) { a.typ = wahl([0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 5]); a.farbe = LACK[wahl([0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 8, 9])]; a.L = TYPEN[a.typ].L; a.spur = spur; a.v = min(k.v * .6, k.meldung?.art === 'stau' ? k.meldung.v : 999) / 3.6; }
    else { const rad = !k.orte.length ? W() < (k.um === 2 ? this.lage.radGruen : this.lage.rad) && (k.art !== 3 || k.b > 1.7) : W() < this.lage.rad * .5; Object.assign(a, { rad_: rad, seite: W() < .5 ? 1 : -1, tempo: rad ? zw(4, 6) : zw(1.05, 1.6), gr: rad ? 1 : wahl([1, 1, 1.03, .97, .94, .72]) * zw(.98, 1.02), jacke: wahl(JACKEN), hose: wahl(HOSEN).toArray(), haar: wahl(HAARE).toArray(), dinge: [rad && W() < .7 ? 4 : this.sommer ? wahl([1, 1, 2]) : wahl([1, 1, 2, 2, 3]), W() < .22 ? 1 : 0, wahl([0, 0, 0, .04, .1, .1, .3, .6, .85]), W() < .25 ? 2 : 0], breit: zw(.93, 1.09), schaut: 0, farbe: wahl(RAEDER), ph: W() * 6, pause: 0, lenk: 0 }); a.v = a.tempo; }
    a.n = this.weiter(a, auto); a.off = auto ? this.spur(a) : this.gehspur(a); a.x += -o.dz * r * a.off; a.z += o.dx * r * a.off; if (this.welt.hoehe(a.x, a.z) < a.y - 40) return; a.y = this.hoehe(a, 1e3); if (wo) { a.x = wo.x; a.z = wo.z; a.y = wo.y; a.rad_ = false; if (a.dinge[0] === 4) a.dinge[0] = 1; a.tempo = min(a.tempo, 1.6); a.v = .6; } liste.push(a); if (wo) return a; if (!auto && !a.rad_ && a.gr > .9 && W() < (k.um === 2 ? .42 : this.lage.abend && k.orte.length ? .45 : .2)) this.begleiter(a, k); return a;
  }
  /** zu zweit unterwegs: geht neben a her */
  begleiter(a, k) { const seite = k.art === 2 ? a.seite : -a.seite, b = { ...a, mit: a, neben: seite * .68, gr: min(1.03, a.gr * zw(.93, 1.02)), jacke: wahl(JACKEN), hose: wahl(HOSEN).toArray(), haar: wahl(HAARE).toArray(), dinge: [this.sommer ? wahl([1, 2, 2]) : wahl([1, 2, 2, 3]), W() < .15 ? 1 : 0, a.dinge[2], 0], breit: zw(.93, 1.05), ph: a.ph + zw(-.6, .6), schaut: 0 }; b.x -= cos(a.w) * b.neben; b.z += sin(a.w) * b.neben; this.leute.push(b); }
  hoehe(a, von = a.y + .6) { return this.welt.grund(a.x, a.z, von); }
  /** Seitenversatz auf der Fahrbahn: rechts, neben parkenden Autos weiter innen */
  /** Straße mit Bahn: Versatz des Gleises der eigenen Richtung */
  gleisspur(k, s, r) { const g = k.gleis, n = g.length / 2 - 1, t = klemme(s / 8, 0, n), i = min(n - 1, Math.floor(t)), f = min(1, (s - i * 8) / max(.1, min(8, k.l - i * 8))), j = r > 0 ? 1 : 0; return (g[i * 2 + j] + (g[i * 2 + 2 + j] - g[i * 2 + j]) * f) / 100 * (r > 0 ? 1 : -1); }
  spur(a) {
    const k = a.k; if (k.gleis) { a.eng = false; return this.gleisspur(k, a.r > 0 ? a.s : k.l - a.s, a.r); } if (k.art === 4) return k.b > 9 ? a.spur : 0; if (k.ein) return 0; const frei = min(k.b / 2 - 1.05, 1.75); let q = frei; a.eng = false; const h = k.hind; for (let i = 0; i < h.length; i += 3) { if (h[i + 2] * a.r < 0) continue; const u = a.r > 0 ? h[i] : k.l - h[i + 1], o = a.r > 0 ? h[i + 1] : k.l - h[i]; if (o < a.s - 2.5 || u > a.s + 6 + a.v * 1.5) continue; q = min(q, k.b / 2 - 2.55); if (u < a.s + 4 + a.v) a.eng = true; } return q;
  }
  gehspur(a) { const q = this.gehspur_(a), k = a.k; if (!k.gleis) return q; const s = a.r > 0 ? a.s : k.l - a.s; return q > 0 ? max(q, this.gleisspur(k, s, a.r) + 2.3) : min(q, -this.gleisspur(k, s, -a.r) - 2.3); }
  gehspur_(a) { const k = a.k; if (a.rad_) { if (k.art === 3 || k.art === 5) return k.b * .2; let q = k.b / 2 - .7; const h = k.hind; for (let i = 0; i < h.length; i += 3) if (h[i + 2] * a.r > 0) { const u = a.r > 0 ? h[i] : k.l - h[i + 1], o = a.r > 0 ? h[i + 1] : k.l - h[i]; if (o > a.s - 1 && u < a.s + 9) q = k.b / 2 - 1.75; } return q; } return k.art === 3 ? a.seite * k.b * .2 : k.art === 2 ? a.seite * (k.b / 2 + 1.12) : a.seite * (k.b / 2 + (k.art === 5 ? -.35 : .35)); }
  rot(k, r) { const l = r > 0 ? k.lb : k.la; if (l < 0) return false; const fuss = l >= 100, p = (this.zeit.value + (fuss ? l - 100 : l)) % 40, g = fuss ? 22 : 14; return p > g; }
  // ---- Fahren
  fahren(a, dt, sp) {
    const k = a.k, rest = k.l - a.s, stau = k.meldung?.art === 'stau', welle = stau ? k.meldung.v * max(.12, 1 + .9 * sin(this.t * .14 + (a.x + a.z) * .018)) : k.meldung ? 80 : 999, vmax = min(a.typ === 4 ? 27 : 99, min(k.v, welle) / 3.6) * a.eile; let soll = vmax, warum = '';
    const halt = (d, name) => { const v = d < .4 ? 0 : Math.sqrt(2 * 2.4 * max(0, d - .4)); if (v < soll) { soll = v; warum = name; return true; } return false; };
    // Kurven und Abbiegen: vorher langsamer
    { const o = this.voraus(a, 0, 0, T1), u = o.dx, w = o.dz; for (const d of [6 + a.v * .5, 11 + a.v * 1.2]) { const q = this.voraus(a, d, 0, T2), c = abs(dreh(atan2(q.dx, q.dz) - atan2(u, w))); if (c > .16) soll = min(soll, max(3.4, 15 / (1 + c * 4.2))); } }
    const n = this.knoten.get(a.r > 0 ? k.B : k.A), kreuz = n && k.art !== 4 && (n.arme ??= 0, n.k.filter((q) => q.art < 3).length > 2);
    if (this.rot(k, a.r) && rest > 6.5) halt(rest - 9, 'ampel'); else if (kreuz && rest < 9 + a.v * 1.1) { const jetzt = this.t; if (!n.halter || n.halter === a || n.bis < jetzt || n.halter.k === k) { if (!n.halter || n.halter === a || n.bis < jetzt) { n.halter = a; n.bis = jetzt + 6; } } else if (rest > 3) halt(rest - 7.5, 'vorfahrt'); }
    if (a.vor?.halter === a && a.vor !== n) { if (a.s < 8 && k.art !== 4) a.vor.bis = this.t + 1; else a.vor.halter = null; } // die Kreuzung bleibt belegt, bis man durch ist
    // Was vorn im Weg ist
    const S = sin(a.w), C = cos(a.w), pruef = (x, z, y, l, breit, v, name) => { const dx = x - a.x, dz = z - a.z, f = dx * S + dz * C; if (f < .5 || f > 9 + a.v * 2.2 + l) return; if (abs(y - a.y) > 3) return; const bieg = this.voraus(a, f, a.off, T3), q = min(abs(dx * C - dz * S), hypot(bieg.x - x, bieg.z - z)); if (q > breit) return; const d = f - a.L / 2 - l; if (name === 'spieler') a.spieler = true; const h = d - 2.2 + v * v / 5; return halt(max(0, h), name); };
    a.spieler = false; let vorn = null; for (const b of this.autos) if (b !== a && abs(b.x - a.x) < 70 && abs(b.z - a.z) < 70) { const gleich = cos(b.w - a.w); if (gleich < -.5) { if (a.eng && b.k === k && hypot(b.x - a.x, b.z - a.z) < 26 && a.off < .45 && !b.wartet) { a.wartet = true; halt(3.5, 'eng'); } continue; } if (pruef(b.x, b.z, b.y, b.L / 2, 1.75, gleich > .3 ? b.v * gleich : 0, 'auto')) vorn = b; if (b.v < .4 && hypot(b.x - a.x, b.z - a.z) < 6.5 && abs(b.y - a.y) < 2 && (b.x - a.x) * S + (b.z - a.z) * C > -.5) { const A = { x: a.x + S * .9, z: a.z + C * .9, r: a.w, L: a.L / 2, B: TYPEN[a.typ].B / 2 }; if (ueberlappt(A, { x: b.x, z: b.z, r: b.w, L: b.L / 2, B: TYPEN[b.typ].B / 2 }) && halt(0, 'auto')) vorn = b; } } if (warum !== 'eng') a.wartet = false;
    if (!k.gleis) for (const [x, z] of this.quer) { const f = (x - a.x) * S + (z - a.z) * C; if (f < 4.2 || f > 12 + a.v * 2.6) continue; const o = this.voraus(a, f, a.off, T3); if (hypot(o.x - x, o.z - z) < 3.2) halt(f - 6.2, 'ampel'); } // die Bahn hat Vorrang
    for (const b of this.busse) { if (b.teil && a.bahnfrei > this.t) continue; /* steht der Bahn im Weg und soll wegfahren */ if (abs(b.x - a.x) > 80 || abs(b.z - a.z) > 80 || abs(b.y - a.y) > 3) continue; const gleich = cos(b.w - a.w); if (gleich > -.5) pruef(b.x, b.z, b.y, 6.1, b.teil ? 2.9 : 2.15, gleich > .3 ? b.v * gleich : 0, 'auto'); const A = { x: a.x + S * (1 + a.v * .35), z: a.z + C * (1 + a.v * .35), r: a.w, L: a.L / 2, B: TYPEN[a.typ].B / 2 }; if (hypot(b.x - a.x, b.z - a.z) < 14 && (b.x - a.x) * S + (b.z - a.z) * C > -3 && ueberlappt(A, { x: b.x, z: b.z, r: b.w, L: 6.05, B: 1.3 })) halt(0, 'auto'); }
    for (const b of this.leute) pruef(b.x, b.z, b.y, .4, b.rad_ ? 1.45 : 1.25, b.rad_ && cos(b.w - a.w) > .5 ? b.v : 0, 'leute'); if (!sp.bus) pruef(sp.p.x, sp.p.z, sp.p.y, sp.art === 'auto' ? 2 : .5, sp.art === 'auto' ? 1.95 : 1.35, cos(sp.richtung - a.w) > .6 ? max(0, sp.tempo) : 0, 'spieler'); for (const t of ['rad', 'moped', 'auto']) { const p = sp.steht[t]; if (p) pruef(p.x, p.z, p.y, t === 'auto' ? 1.9 : .8, t === 'auto' ? 1.8 : 1.1, 0, 'hindernis'); }
    a.steht = stau || warum === 'ampel' || (warum === 'auto' && !!vorn?.steht); // wer in der Schlange vor der Ampel steht, wartet geduldig
    a.geduld = a.v < .3 && soll < .5 && !a.steht ? a.geduld + dt : max(0, a.geduld - dt * 2); if (a.spieler && a.geduld > 4) { a.geduld = -6; this.hupen(hypot(sp.p.x - a.x, sp.p.z - a.z)); } if (warum !== 'spieler' && a.geduld > 7) { soll = max(soll, 2.2); if (a.geduld > 16) a.fort = true; a.um = 2.2; } a.um = max(0, (a.um ?? 0) - dt);
    const dv = klemme((soll - a.v) * 1.6, -6.5, a.v < 6 ? 2.4 : 1.5); a.v = max(0, a.v + dv * dt); a.bremst = dv < (stau ? -.12 : -.9) || a.v < (stau ? 1.4 : .2) ? 1 : 0; a.warum = warum;
    // Lenken: einem Punkt auf der eigenen Spur nachfahren
    const spur = this.spur(a) - (a.um > 0 && !k.ein ? 1.7 : 0); a.off += klemme(spur - a.off, -dt * 1.3, dt * 1.1); a.nq = a.n ? a.n[0].gleis ? this.gleisspur(a.n[0], a.n[1] > 0 ? 0 : a.n[0].l, a.n[1]) : (a.n[0].art === 4 ? (a.n[0].b > 9 ? 3.75 : 0) : a.n[0].ein ? 0 : min(a.n[0].b / 2 - 1.05, 1.75)) : a.off; const o = this.voraus(a, 3.6 + a.v * .42, a.off, T1), w = dreh(atan2(o.x - a.x, o.z - a.z) - a.w), g = a.v / 4.6 * dt; a.w = dreh(a.w + klemme(w * min(1, a.v * dt * .55), -g, g)); a.x += sin(a.w) * a.v * dt; a.z += cos(a.w) * a.v * dt; a.rad += a.v * dt / .315; a.lenk = w;
    this.folgen(a, true);
    const y = this.hoehe(a), v = this.welt.grund(a.x + S * 1.3, a.z + C * 1.3, y + .6), h = this.welt.grund(a.x - S * 1.3, a.z - C * 1.3, y + .6); a.y += (y - a.y) * min(1, dt * 14); a.neig += (-atan2(klemme(v - h, -1, 1), 2.6) - a.neig) * min(1, dt * 9);
  }
  /** Strecke nachführen, am Ende auf die nächste Kante */
  folgen(a, auto) {
    const k = a.k, d = k.lot(a.x, a.z, a.r > 0 ? a.s : k.l - a.s); const alt = a.s; a.s = a.r > 0 ? d : k.l - d; if (!auto) a.s = max(a.s, alt + a.v * .012); /* an engen Ecken nicht stehen bleiben */ if (a.s < k.l - (auto ? .8 : .35)) return; if (!a.n) { a.fort = true; return; } const n = this.knoten.get(a.r > 0 ? k.B : k.A); a.vor = n; [a.k, a.r] = a.n; a.s = 0; const d2 = a.k.lot(a.x, a.z, a.r > 0 ? 0 : a.k.l); a.s = max(0, a.r > 0 ? d2 : a.k.l - d2); a.n = this.weiter(a, auto);
  }
  /** Liegt das Ziel hinten, bei einer Drehrichtung bleiben */
  wende(a, w) { if (abs(w) < 1.6) a.rum = 0; else a.rum ||= sign(w); return a.rum && sign(w) !== a.rum ? w + a.rum * 2 * PI : w; }
  // ---- Gehen und Radeln
  gehen(a, dt, sp, regen) {
    if (a.mit) { const m = a.mit; if (!m.k.weg && this.leute.includes(m)) { const x = m.x - cos(m.w) * a.neben, z = m.z + sin(m.w) * a.neben, f = min(1, dt * 4), X = a.x, Z = a.z; a.x += (x - a.x) * f; a.z += (z - a.z) * f; a.v += (hypot(a.x - X, a.z - Z) / max(dt, .001) - a.v) * min(1, dt * 6); a.w = dreh(a.w + dreh(m.w - a.w) * min(1, dt * 4)); a.ph += dt * a.v * 3.8 / a.gr; a.k = m.k; a.pause = m.pause; const y = this.hoehe(a); a.y += (y - a.y) * min(1, dt * 12); return; } a.fort = true; a.mit = null; }
    if (a.pause > 0) { a.pause -= dt; a.v = max(0, a.v - dt * 3); } else { a.v += (a.tempo * (regen && !a.rad_ ? 1.15 : 1) - a.v) * min(1, dt * 2); if (!a.rad_ && W() < dt * .012) a.pause = zw(2, 7); }
    const dx = sp.p.x - a.x, dz = sp.p.z - a.z, d = hypot(dx, dz), f = dx * sin(a.w) + dz * cos(a.w); let weich = 0, frei = true; if (d < (a.rad_ ? 7 : 2.6) && f > 0) { const q = dx * cos(a.w) - dz * sin(a.w); if (abs(q) < 1.2) { frei = false; weich = a.seit ||= q > 0 ? 1 : -1; /* einmal entscheiden, dabei bleiben */ if (a.rad_ && d < 2.6) a.v = max(0, a.v - dt * 9); else if (d < 1.1) a.v = max(0, a.v - dt * 5); } if (!a.rad_ && d < 2.4 && !a.gruss) { a.gruss = true; this.gruss?.(); } }
    if (a.rad_) for (const b of this.autos) { const X = b.x - a.x, Z = b.z - a.z, v = X * sin(a.w) + Z * cos(a.w); if (v > 0 && v < 6 && abs(X * cos(a.w) - Z * sin(a.w)) < 1.4 && cos(b.w - a.w) > -.3) a.v = min(a.v, max(0, (v - 3.2) * 2)); }
    const o0 = this.gehspur(a); a.off += klemme(o0 - a.off, -dt * 1.1, dt * 1.1); a.nq = undefined; if (a.n) { const t = a.k, r = a.r; [a.k, a.r] = a.n; const s = a.s; a.s = 0; a.nq = this.gehspur(a); a.s = s; a.k = t; a.r = r; } const o = this.voraus(a, a.rad_ ? 2.2 + a.v * .35 : 1.5, a.off, T1), w0 = (a.weich = (a.weich ?? 0) + (weich - (a.weich ?? 0)) * min(1, dt * 3.5), this.wende(a, dreh(atan2(o.x - a.x, o.z - a.z) - a.w)) - a.weich * .55), w = klemme(w0 * (a.rad_ ? 3 : 4), a.rad_ ? -1.6 : -3, a.rad_ ? 1.6 : 3) * min(1, a.v / .5); if (frei) a.seit = 0; a.dreht = (a.dreht ?? 0) + (w - (a.dreht ?? 0)) * min(1, dt * 9); a.w = dreh(a.w + a.dreht * dt); a.lenk += (a.dreht - a.lenk) * min(1, dt * 5); a.x += sin(a.w) * a.v * dt; a.z += cos(a.w) * a.v * dt; a.ph += dt * (a.rad_ ? 1.2 + a.v * .85 : a.v * 3.8 / a.gr); a.rad += a.v * dt / .35; this.folgen(a, false); const y = this.hoehe(a); a.y += (y - a.y) * min(1, dt * 12);
    if (a.rad_) { const S = sin(a.w) * .5, C = cos(a.w) * .5; a.neig += (-atan2(klemme(this.welt.grund(a.x + S, a.z + C, a.y + .6) - this.welt.grund(a.x - S, a.z - C, a.y + .6), -.5, .5), 1) - a.neig) * min(1, dt * 8); }
  }
  // ---- Takt
  schritt(dt, sp, { kamera, nacht, regen, tag, art, wetter, grad }) {
    this.t += dt; this.auge = kamera.position; this.reihen ??= { autos: autoReihen(this.szene, 90, 700), leute: leuteReihen(this.szene, Reihe, this.fein ?? 10, 150) }; const { x, z } = sp.p; this.sommer = tag > 95 && tag < 285;
    if ((this.takt -= dt) < 0) { this.takt = .4; this.netz(); const st = this.welt.heckenStand; if (st !== this.stand) { this.stand = st; this.x = 1e9; } }
    if ((this.rechne -= dt) < 0) {
      this.rechne = 2; const d = new Date(), st = { morgen: 8, tag: 14, abend: 18.5, nacht: 23 }[art]; if (st) d.setHours(st, st % 1 * 60); this.lage = lage(d, { wetter, grad, tag, dunkel: nacht }); { const w = inWorten(d, this.lage); if (w !== this.worte) { this.worte = w; this.neueWorte?.(); } } if (this.lebenStand !== this.welt.leben) for (const k of this.kanten) { k.orte = []; this.orteAn(k); }
      if (this.artAlt !== art) { this.artAlt = art; this.parkSatz++; for (const e of this.welt.offen.values()) this.parken(e); for (const k of this.kanten) this.freieBahn(k); this.x = 1e9; } this.bahnlage(x, z); this.bedarf(x, z);
    }
    if (hypot(x - (this.warX ?? x), z - (this.warZ ?? z)) > 150) this.leeren(); this.warX = x; this.warZ = z;
    if (this.an) {
      const voll = this.frisch && this.kanten.size && this.welt.bereit(x, z, 160) >= 1; if (voll) { this.frisch = false; this.bedarf(x, z); }
      for (const [l, auto, n, tau, R] of [[this.autos, true, 0, 48, 300], [this.leute, false, 1, 95, 120]]) { // Ankünfte sind Zufall: mal kommen drei auf einmal, mal minutenlang niemand
        const S = this.soll[n]; if (voll) { let z_ = 0, p = Math.exp(-S), f = W(); while (f > p && z_ < 60) { f -= p; z_++; p *= S / z_; } this.warte[n] = z_; for (let i = 0; i < 260 && this.warte[n] > 0; i++) if (this.neu(auto, sp, kamera, true)) this.warte[n]--; this.warte[n] = 0; }
        else if (dt) { const eile = S > 4 ? 1 + 3 * klemme(1.1 - l.length / S) : 1; /* wo viel los ist, rücken Lücken schneller nach */ if (W() < S * dt * (eile / tau + abs(sp.tempo) / R / 1.6)) this.warte[n] = min(3, this.warte[n] + 1); if (this.warte[n] > 0 && l.length < (auto ? this.platz : this.grenze[n]) * 1.15 && this.neu(auto, sp, kamera)) this.warte[n]--; }
      }
      for (const a of this.autos) this.fahren(a, dt, sp); for (const a of this.leute) this.gehen(a, dt, sp, regen > .1); const weit = (a, R) => hypot(a.x - x, a.z - z) > R || a.k.weg; for (const [l, R, n] of [[this.autos, 390, 45], [this.leute, 165, 25]]) for (let i2 = l.length - 1; i2 >= 0; i2--) { const a = l[i2]; if (weit(a, R) || (a.fort && (hypot(a.x - x, a.z - z) > n || a.k.art === 4 /* hier endet die Welt */))) l.splice(i2, 1); else if (a.fort) { a.fort = false; a.r = -a.r; if (a.k.ein && this.autos === l) a.r = -a.r; a.s = max(0, a.k.l - a.s); a.n = this.weiter(a, l === this.autos); } } }
    this.sp = sp; { let anders = false; for (const a of ['rad', 'moped', 'auto']) if (this.standen[a] !== sp.steht[a]) { this.standen[a] = sp.steht[a]; anders = true; } if (anders || hypot(x - this.x, z - this.z) > 9) this.parkplaetze(x, z); } this.zeichne(nacht, regen > .1, x, z);
    let l = 0; for (const a of this.autos) l = max(l, (.25 + min(1, a.v / 14)) * (a.v > .4 ? 1 : .35) * (9 / max(9, hypot(a.x - x, a.z - z, a.y - sp.p.y))) ** 1.25); this.laut = l > .012 ? min(1, l) : 0;
  }
  /** Rechtecke der eigenen Fahrzeuge und der Figur */
  eigene() { const s = this.sp; if (!s || s.bus) return []; const l = []; for (const a in MASS) { const p = a === s.art ? { x: s.p.x, y: s.p.y, z: s.p.z, r: s.richtung } : s.steht[a]; if (p) l.push({ x: p.x, y: p.y, z: p.z, r: p.r, L: MASS[a][0], B: MASS[a][1] }); } return l; }
  /** geparkte Autos im Umkreis neu einsammeln; Höhe und Neigung liegen fest */
  parkplaetze(x, z) {
    this.x = x; this.z = z; const eigene = this.eigene(); /* wo die Figur gerade abgesetzt wurde oder ihre Fahrzeuge stehen, parkt niemand anders */ if (eigene.length) { for (const e of this.welt.offen.values()) { const c = e.autos; if (!c || !e.da) continue; for (let i = 0; i < c.length; i += 8) if (e.da[i / 8]) for (const o of eigene) if (abs(o.x - c[i + 2]) < 5 && abs(o.z - c[i + 3]) < 5 && ueberlappt(o, { x: c[i + 2], z: c[i + 3], r: c[i + 4], L: TYPEN[c[i]].L / 2, B: TYPEN[c[i]].B / 2 })) e.da[i / 8] = 0; } this.autos = this.autos.filter((a) => !eigene.some((o) => abs(o.y - a.y) < 2.5 && ueberlappt(o, { x: a.x, z: a.z, r: a.w, L: a.L / 2, B: TYPEN[a.typ].B / 2 }))); } const l = this.geparkt = []; this.nah = []; const R = this.sicht; for (const e of this.welt.offen.values()) { const c = e.autos; if (!c) continue; for (let i = 0; i < c.length; i += 8) { const d = hypot(c[i + 2] - x, c[i + 3] - z); if (d > R || (e.da && !e.da[i / 8])) continue; l.push([c, i, d]); if (d < 26) this.nah.push({ x: c[i + 2], z: c[i + 3], y: c[i + 5], r: c[i + 4], L: TYPEN[c[i]].L / 2, B: TYPEN[c[i]].B / 2 }); } } l.sort((a, b) => a[2] - b[2]);
  }
  zeichne(nacht, regen, x, z) {
    const { autos, leute } = this.reihen; for (const [a, b] of autos) { a.leer(); b.leer(); } const setze = (t, d, farbe, w) => { const r = autos[t][d < 34 && autos[t][0].n < autos[t][0].platz ? 0 : 1]; r.setze(M, farbe, { zust: w }); }, AUS = [0, 0, 0, 0];
    for (const [c, i] of this.geparkt) { E.set(c[i + 6], c[i + 4], c[i + 7]); M.compose(P.set(c[i + 2], c[i + 5], c[i + 3]), Q.setFromEuler(E), G); setze(c[i], hypot(c[i + 2] - x, c[i + 3] - z), LACK[c[i + 1]], AUS); }
    for (const a of this.autos) { E.set(a.neig, a.w, 0); M.compose(P.set(a.x, a.y + .02, a.z), Q.setFromEuler(E), G); setze(a.typ, hypot(a.x - x, a.z - z), a.farbe, [nacht > .1 || regen ? 1 : .12, a.bremst, a.rad % 6.2832, 0]); } for (const [a, b] of autos) { a.fertig(); b.fertig(); }
    for (const k in leute) for (const r of leute[k]) r.leer(); const { x: kx, y: ky, z: kz } = this.auge ?? { x, y: 0, z }, fern = (a) => (a.x - kx) ** 2 + (a.z - kz) ** 2 + (a.y - ky) ** 2; // die Nächsten zuerst, sie bekommen das feine Netz
    for (const a of [...this.leute, ...this.gaeste].sort((p, q) => fern(p) - fern(q))) {
      const nah = fern(a) < 320, setz = (k, farbe, w) => { const r = leute[k][nah && leute[k][0].n < min(this.fein ?? 10, leute[k][0].platz) ? 0 : 1]; r.setze(M, farbe, w); }, schirm = regen && !a.rad_ && !a.trocken ? 1 : 0, h = a.pose ? { ...a.pose, rumpf: [...a.pose.rumpf] } : a.rad_ ? radelt(a.ph) : geht(a.ph, a.v, schirm);
      E.set(a.neig, a.w, a.rad_ ? klemme(-a.lenk * a.v * .06, -.22, .22) : 0); Q.setFromEuler(E); a.schaut += ((a.pause > 0 ? sin(this.t * .7 + a.gr * 40) * .7 : 0) - a.schaut) * .04; h.rumpf[3] = a.schaut; const y = a.y + (a.pose ? 0 : .035), werte = { ...h, dinge: [a.dinge[0], a.dinge[1], a.dinge[2], a.dinge[3] + schirm], hose: a.hose, haar: a.haar };
      if (a.rad_) { M.compose(P.set(a.x, y, a.z), Q, G); setz('rad', a.farbe, { ...werte, bein: [a.rad % 6.2832, a.ph % 6.2832, 0, 0] }); P.set(0, 0, SATTEL).applyQuaternion(Q); P.x += a.x; P.y += y; P.z += a.z; M.compose(P, Q, G); } else M.compose(P.set(a.x, y, a.z), Q, GR.set(a.gr * a.breit, a.gr, a.gr * a.breit)); setz('mensch', a.jacke, werte);
    } for (const k in leute) for (const r of leute[k]) r.fertig();
  }
  /** Was dem Spieler im Weg steht: Rechtecke mit Mitte, Richtung und halben Maßen */
  hindernis(x, z) { if (hypot(x - this.x, z - this.z) > 18) this.parkplaetze(x, z); /* nach einem Ortswechsel zuerst neu umsehen */ const l = []; for (const n of this.nah) if (abs(n.x - x) < 6 && abs(n.z - z) < 6) l.push(n); for (const a of this.autos) if (abs(a.x - x) < 7 && abs(a.z - z) < 7) l.push({ x: a.x, z: a.z, y: a.y, r: a.w, L: a.L / 2, B: TYPEN[a.typ].B / 2 }); for (const a of this.leute) if (abs(a.x - x) < 3 && abs(a.z - z) < 3) l.push({ x: a.x, z: a.z, y: a.y, r: a.w, L: a.rad_ ? .8 : .2, B: .2 }); if (!this.sp?.bus) for (const b of this.busse) if (abs(b.x - x) < 14 && abs(b.z - z) < 14) l.push({ x: b.x, z: b.z, y: b.y, r: b.w, L: 6, B: 1.27, teil: b.teil }); return l.filter((q) => !q.teil); }
}
