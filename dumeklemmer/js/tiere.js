// Tiere: Vögel und Rehe rund um den Spieler. Jede Art ist ein selbst gebautes Modell mit Gelenken im Vertexprogramm;
// wer wo auftaucht, hängt von Fläche, Jahres- und Tageszeit ab.
import * as THREE from 'three';

const F = (f) => new THREE.Color(f), zufall = (a = 1, b = 0) => b + Math.random() * (a - b), mische = (a, b, t) => a + (b - a) * t, klemme = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const wende = (a, b, s) => { const d = ((b - a + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; return a + klemme(d, -s, s); };

/** Baukasten. Vorn ist +z. teil = [Art, a, b, c]: 0 Rumpf, 1 Flügel (Seite, Spannweite, Tiefe), 2 Bein (Takt, Hüfte y, Hüfte z), 3 Hals und Kopf (Gewicht) */
export class Form {
  constructor() { this.p = []; this.f = []; this.t = []; this.i = []; }
  punkt(x, y, z, f, t) { this.p.push(x, y, z); this.f.push(f.r, f.g, f.b); this.t.push(...t); return this.p.length / 3 - 1; }
  /** Schlauch aus Ringen [z, y, halbe Breite, halbe Höhe, Farbe oben, Farbe unten?, Halsgewicht?] */
  schlauch(ringe, teil = [0, 0, 0, 0], n = 10, x = 0) {
    const alt = []; ringe.forEach(([z, y, rx, ry, oben, unten, g], q) => { const r = [], o = F(oben), u = F(unten ?? oben), t = g === undefined ? teil : [3, g, 0, 0]; for (let k = 0; k < n; k++) { const w = k / n * 6.2832, s = Math.sin(w); r.push(this.punkt(x + Math.cos(w) * rx, y + s * ry, z, s > -.25 ? o : u, t)); } if (q) for (let k = 0; k < n; k++) { const a = alt[k], b = alt[(k + 1) % n], c = r[k], d = r[(k + 1) % n]; this.i.push(a, b, d, a, d, c); } alt.splice(0, n, ...r); }); return this;
  }
  /** Rohr zwischen Punkten, für Beine, Hörner, Ohren */
  rohr(P, R, f, teil, n = 5) {
    let alt = null; const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); P.forEach((q, k) => { v.set(...(P[k + 1] ?? q)).sub(new THREE.Vector3(...(P[k + 1] ? q : P[k - 1]))).normalize(); a.set(1, 0, 0); if (Math.abs(v.x) > .9) a.set(0, 0, 1); b.crossVectors(v, a).normalize(); a.crossVectors(b, v); const r = []; const c = F(Array.isArray(f) ? f[k] : f); for (let i = 0; i < n; i++) { const w = i / n * 6.2832, C = Math.cos(w) * R[k], S = Math.sin(w) * R[k]; r.push(this.punkt(q[0] + a.x * C + b.x * S, q[1] + a.y * C + b.y * S, q[2] + a.z * C + b.z * S, c, teil)); } if (alt) for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.i.push(alt[i], alt[j], r[j], alt[i], r[j], r[i]); } alt = r; }); return this;
  }
  /** Flügelpaar; umriss je Schritt [Spannweite 0..1, Vorderkante z, Hinterkante z, Farbe vorn, Farbe hinten] */
  fluegel(umriss) { for (const s of [1, -1]) { let alt = null; for (const [u, v, h, f1, f2] of umriss) { const r = [0, .5, 1].map((c) => this.punkt(0, 0, mische(v, h, c), F(c < .6 ? f1 : f2), [1, s, u, c])); if (alt) for (let k = 0; k < 2; k++) s > 0 ? this.i.push(alt[k], alt[k + 1], r[k + 1], alt[k], r[k + 1], r[k]) : this.i.push(alt[k], r[k + 1], alt[k + 1], alt[k], r[k], r[k + 1]); alt = r; } } return this; }
  /** flacher Schwanz: [z, halbe Breite, Farbe] */
  schwanz(y, l) { let alt = null; for (const [z, b, f, dy = 0] of l) { const r = [-b, 0, b].map((x) => this.punkt(x, y + dy - Math.abs(x) * .15, z, F(f), [0, 0, 0, 0])); if (alt) for (let k = 0; k < 2; k++) this.i.push(alt[k], r[k + 1], alt[k + 1], alt[k], r[k], r[k + 1]); alt = r; } return this; }
  auge(x, y, z, r, g) { for (const s of [1, -1]) this.schlauch([[z - r, y, .0005, .0005, '#0a0908', undefined, g], [z, y, r * .6, r, '#0a0908', undefined, g], [z + r, y, .0005, .0005, '#0a0908', undefined, g]], undefined, 5, s * x); return this; }
  fertig() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.f, 3)); g.setAttribute('teil', new THREE.Float32BufferAttribute(this.t, 4)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}
/** Vogel aus Maßen: Rumpf, Hals und Kopf, Schnabel, Beine */
function vogel({ ruecken, bauch = ruecken, brust = bauch, kopf = ruecken, kehle = kopf, schnabel, bein, lang, dick, hoch, hals = 0, halsz = 0, kopfr, schnabell, schnabeld, beinl, fluegel, schwanz, beinr = .006, hocker }) {
  const f = new Form(), h = hoch, L = lang; f.schlauch([[-L * .52, h + L * .02, dick * .12, dick * .1, ruecken, bauch], [-L * .36, h + L * .01, dick * .55, dick * .5, ruecken, bauch], [-L * .12, h, dick * .95, dick * .95, ruecken, bauch], [L * .1, h + L * .01, dick, dick * 1.02, ruecken, brust], [L * .28, h + L * .05, dick * .8, dick * .85, ruecken, brust], [L * .38, h + L * .1, dick * .5, dick * .55, kopf, kehle], [L * .42, h + L * .13, dick * .2, dick * .2, kopf, kehle]]);
  const ky = h + L * .16 + hals, kz = L * .4 + halsz, n = 6, P = [[L * .27, h + L * .05, dick * .62], [L * .34 + halsz * .1, h + L * .1 + hals * .35, Math.max(kopfr * .75, dick * .34)], [L * .36 + halsz * .55, h + L * .13 + hals * .75, kopfr * .8]];
  f.rohr([...P.map((q) => [0, q[1], q[0]]), [0, ky, kz - kopfr * .2]], [...P.map((q) => q[2]), kopfr * .8], [kopf, kopf, kopf, kopf], [3, .55, 0, 0], 8); for (let i = f.t.length - 32 * 4, k = 0; k < 32; k++, i += 4) f.t[i + 1] = [0, .35, .75, 1][k >> 3];
  f.schlauch([[kz - kopfr * 1.15, ky, .002, .002, kopf, kehle, 1], [kz - kopfr * .7, ky + kopfr * .05, kopfr * .72, kopfr * .74, kopf, kehle, 1], [kz, ky + kopfr * .08, kopfr * .92, kopfr * .95, kopf, kehle, 1], [kz + kopfr * .7, ky, kopfr * .62, kopfr * .66, kopf, kehle, 1], [kz + kopfr * 1.05, ky - kopfr * .06, schnabeld * 1.1, schnabeld * 1.15, kopf, kehle, 1]], undefined, n + 2);
  f.schlauch([[kz + kopfr * .95, ky - kopfr * .06, schnabeld, schnabeld * 1.1, schnabel, undefined, 1], [kz + kopfr + schnabell * .55, ky - kopfr * .1, schnabeld * .7, schnabeld * .8, schnabel, undefined, 1], [kz + kopfr + schnabell, ky - kopfr * .28, .001, .001, schnabel, undefined, 1]], undefined, 6); f.auge(kopfr * .8, ky + kopfr * .22, kz + kopfr * .32, kopfr * .2, 1);
  for (const s of [1, -1]) { const x = s * dick * .45, t = [2, s > 0 ? 0 : 3.1416, h - dick * .55, 0]; f.rohr([[x, h - dick * .55, -L * .02], [x, h * .5, -L * .05], [x, .012, 0]], [beinr * (hocker ? 4 : 2.2), beinr * 1.1, beinr], [hocker ?? bein, bein, bein], t); for (const q of [-.5, 0, .5]) f.rohr([[x, .012, 0], [x + q * beinl * .5, .006, beinl * .62]], [beinr, beinr * .5], bein, t, 4); f.rohr([[x, .012, 0], [x, .006, -beinl * .35]], [beinr, beinr * .5], bein, t, 4); }
  if (schwanz) f.schwanz(h + L * .02, schwanz); f.fluegel(fluegel); return f.fertig();
}
const schwinge = (tief, v, h, spitze = .35, pfeil = 0) => [0, .15, .3, .45, .6, .75, .88, .96, 1].map((u) => { const b = u < .5 ? 1 : 1 - (1 - spitze) * ((u - .5) / .5) ** 2, r = tief * (u > .95 ? b * .55 : b), k = -pfeil * Math.max(0, u - .42) - (u < .42 ? 0 : 0); return [u, tief * .42 + k + (u < .45 ? u * tief * .35 : (.9 - u) * tief * .35), tief * .42 + k + (u < .45 ? u * tief * .35 : (.9 - u) * tief * .35) - r, v, u > .6 ? h : h]; });
function reh() {
  const f = new Form(), R = '#8d6a49', D = '#6e523a', B = '#b39a7d', W = '#efe8dc'; // Winterfell graubraun; der Sommerton kommt über die Farbe der Gruppe
  f.schlauch([[-.56, .72, .001, .001, W], [-.53, .72, .1, .13, W], [-.46, .72, .135, .16, R, B], [-.3, .71, .15, .175, R, B], [0, .68, .145, .165, R, B], [.24, .69, .14, .175, R, B], [.36, .72, .11, .15, R, B], [.44, .76, .06, .09, R, B]], undefined, 12);
  f.rohr([[0, .74, .32], [0, .9, .42], [0, 1.04, .5], [0, 1.1, .53]], [.105, .075, .062, .055], [R, R, R, R], [3, 0, 0, 0], 9); for (let k = 0, i = f.t.length - 36 * 4; k < 36; k++, i += 4) f.t[i + 1] = [0, .5, .9, 1][k / 9 | 0];
  f.schlauch([[.45, 1.12, .02, .02, R, B, 1], [.48, 1.13, .058, .062, R, B, 1], [.56, 1.12, .06, .066, R, B, 1], [.64, 1.085, .042, .046, R, W, 1], [.71, 1.06, .03, .032, D, W, 1], [.735, 1.055, .026, .026, '#1a1512', '#1a1512', 1], [.745, 1.055, .002, .002, '#1a1512', '#1a1512', 1]], undefined, 9); f.auge(.056, 1.135, .575, .014, 1);
  for (const s of [1, -1]) { f.rohr([[s * .045, 1.165, .48], [s * .1, 1.23, .46], [s * .13, 1.31, .45]], [.016, .034, .003], [R, D, D], [3, 1, 0, 0], 6); f.rohr([[s * .028, 1.17, .52], [s * .05, 1.27, .51], [s * .065, 1.37, .53]], [.011, .009, .002], '#5a4632', [3, 1, 1, 0], 5); f.rohr([[s * .054, 1.28, .51], [s * .06, 1.33, .58]], [.006, .002], '#5a4632', [3, 1, 1, 0], 4); }
  for (const [x, z, t] of [[.075, .3, 0], [-.075, .3, 3.1416], [.08, -.4, 3.1416], [-.08, -.4, 0]]) { const hin = z < 0, T = [2, t, .66, z]; f.rohr([[x, .68, z], [x, .46, z + (hin ? .05 : 0)], [x, .3, z - (hin ? .07 : 0)], [x, .06, z - (hin ? .03 : 0)], [x, 0, z]], [hin ? .085 : .06, hin ? .048 : .034, .021, .017, .022], [R, R, D, D, '#1f1a16'], T, 7); }
  return f.fertig();
}

/** Fledermaus nach einer Kinderbuchidee: runder Kopf, große spitze Ohren, breites Grinsen, Bogenflügel, kleine Füße */
function fledermaus() {
  const f = new Form(), P = '#5b4a66', B = '#8d7690', G = '#c9a9ae', H = '#4d405e', D = '#1a1420', K = [3, 1, 0, 0]; f.schlauch([[-.09, .1, .002, .002, P, B], [-.075, .1, .026, .028, P, B], [-.03, .1, .042, .044, P, B], [.02, .105, .04, .042, P, B], [.05, .11, .02, .02, P, B]]);
  f.schlauch([[.02, .125, .002, .002, P, P, 1], [.035, .125, .04, .04, P, P, 1], [.065, .127, .056, .054, P, P, 1], [.095, .126, .05, .048, G, G, 1], [.113, .124, .03, .029, G, G, 1], [.12, .124, .002, .002, G, G, 1]], undefined, 14);
  for (const s of [1, -1]) { f.rohr([[s * .032, .16, .06], [s * .046, .192, .056], [s * .066, .236, .05]], [.02, .015, .001], [P, P, P], K, 6); f.rohr([[s * .034, .166, .068], [s * .046, .19, .064], [s * .06, .22, .058]], [.012, .009, .001], [G, G, G], K, 5); for (const [z, r, c] of [[.108, .0125, '#f6f2ea'], [.117, .0068, D]]) f.schlauch([[z - r * .5, .137, .0005, .0005, c, c, 1], [z, .137, r * .8, r, c, c, 1], [z + r * .5, .137, .0005, .0005, c, c, 1]], undefined, 8, s * .019); f.rohr([[s * .008, .154, .112], [s * .02, .16, .108], [s * .033, .154, .1]], [.0018, .0026, .0016], D, K, 4); f.rohr([[0, .112, .1185], [s * .01, .1055, .117], [s * .022, .1075, .112], [s * .033, .119, .102]], [.0024, .0028, .0026, .0018], D, K, 4); for (const q of [-.006, .006]) f.rohr([[s * .016, .062, -.06], [s * .016 + q, .044, -.056]], [.004, .002], D, [0, 0, 0, 0], 4); }
  f.schlauch([[.118, .12, .0005, .0005, D, D, 1], [.122, .12, .005, .004, D, D, 1], [.125, .12, .0005, .0005, D, D, 1]], undefined, 6);
  const u = [[0, .035, -.075], [.08, .04, -.052], [.17, .05, -.05], [.27, .062, -.072], [.33, .068, -.105], [.4, .072, -.062], [.5, .073, -.045], [.6, .07, -.058], [.68, .064, -.1], [.75, .06, -.048], [.84, .058, -.022], [.92, .062, -.024], [1, .085, .02]]; f.fluegel(u.map(([a, v, h]) => [a, v, h, H, a === .33 || a === .68 ? '#7a6688' : '#63527a'])); return f.fertig();
}
const S = '#23252b', SB = '#2b2f38';
/** Maße in Metern. flucht: Abstand, ab dem es türmt; lauf: Schritttempo; flug: Reisetempo; schlag: Flügelschläge je Sekunde */
export const TIERE = {
  kraehe: { name: 'Rabenkrähe', gruppe: [3, 9], hoechstens: 3, haeufig: 1, flucht: 13, lauf: .5, flug: 10.5, schlag: 3.6, amp: .75, groesse: 1.15, spann: .43, schulter: [.23, .05, .05], falt: .3, nick: [.55, .95], huefte: [.17, 0], bein: .3,
    form: () => vogel({ ruecken: S, bauch: '#121317', kopf: S, schnabel: '#0d0d0f', bein: '#0e0e10', lang: .34, dick: .062, hoch: .21, kopfr: .036, schnabell: .05, schnabeld: .011, beinl: .06, fluegel: schwinge(.15, SB, '#0f1013', .5), schwanz: [[-.12, .03, S], [-.2, .04, S], [-.29, .055, '#0f1013']] }) },
  elster: { name: 'Elster', gruppe: [1, 3], hoechstens: 2, haeufig: .8, flucht: 9, lauf: .7, huepft: 1, flug: 8, schlag: 6.5, amp: .8, groesse: 1.2, spann: .25, schulter: [.17, .04, .04], falt: .2, nick: [.55, .8], huefte: [.12, 0], bein: .3,
    form: () => vogel({ ruecken: '#14161c', bauch: '#f2f1ea', brust: '#15161b', kopf: '#121318', kehle: '#121318', schnabel: '#0c0c0e', bein: '#101012', lang: .22, dick: .045, hoch: .15, kopfr: .027, schnabell: .032, schnabeld: .008, beinl: .045, beinr: .004, fluegel: schwinge(.1, '#1b2c44', '#f0efe8', .5).map(([u, v, h, a, b]) => (u < .3 ? [u, v, h, '#f2f1ea', '#f2f1ea'] : [u, v, h, '#1b2c44', u > .55 ? b : '#1b2c44'])), schwanz: [[-.08, .018, '#14161c'], [-.18, .03, '#16343a'], [-.3, .032, '#1a4a3f'], [-.37, .008, '#14202a']] }) },
  taube: { name: 'Ringeltaube', gruppe: [2, 7], hoechstens: 2, haeufig: 1.1, flucht: 6, lauf: .35, flug: 12, schlag: 6, amp: .85, groesse: 1.12, spann: .34, schulter: [.15, .04, .045], falt: .24, nick: [.5, .85], huefte: [.1, 0], bein: .25,
    form: () => vogel({ ruecken: '#8590a0', bauch: '#b5b0b2', brust: '#a88a90', kopf: '#7d8b9c', kehle: '#8f9ba8', schnabel: '#d98a4a', bein: '#b04a48', lang: .27, dick: .056, hoch: .135, kopfr: .025, schnabell: .018, schnabeld: .007, beinl: .04, beinr: .005, fluegel: schwinge(.12, '#8792a2', '#565d69', .4).map(([u, v, h, a, b]) => [u, v, h, u > .4 && u < .5 ? '#f0f0ee' : a, u > .4 && u < .5 ? '#f0f0ee' : b]), schwanz: [[-.1, .028, '#8590a0'], [-.17, .04, '#8590a0'], [-.23, .05, '#3a3f48']] }) },
  gans: { name: 'Graugans', gruppe: [5, 14], hoechstens: 1, haeufig: .8, flucht: 7, weicht: 15, lauf: .55, flug: 14, schlag: 3.2, amp: .6, groesse: 1, spann: .72, schulter: [.42, .1, .1], falt: .52, nick: [.12, 2.1], huefte: [.3, -.02], bein: .3, streck: .24,
    form: () => vogel({ ruecken: '#8a7f72', bauch: '#d8d0c4', brust: '#a89c8c', kopf: '#94897a', kehle: '#a2978a', schnabel: '#e08a3c', bein: '#d9907a', lang: .62, dick: .125, hoch: .38, hals: .27, halsz: .04, kopfr: .043, schnabell: .05, schnabeld: .02, beinl: .1, beinr: .011, fluegel: schwinge(.24, '#a8a49e', '#5a5048', .42), schwanz: [[-.26, .06, '#8a7f72'], [-.34, .09, '#f0ede6'], [-.4, .1, '#6a6056']] }) },
  reiher: { name: 'Graureiher', gruppe: [1, 1], hoechstens: 1, haeufig: .7, flucht: 24, lauf: .3, flug: 9, schlag: 1.9, amp: .6, groesse: 1.05, spann: .82, schulter: [.6, .08, .075], falt: .46, nick: [.35, 1.5], huefte: [.5, -.03], bein: 1, streck: .2,
    form: () => vogel({ ruecken: '#8d979f', bauch: '#d9dcdc', brust: '#e6e6e2', kopf: '#e9e9e4', kehle: '#eeeeea', schnabel: '#d8a23c', bein: '#8a7a5a', lang: .48, dick: .085, hoch: .57, hals: .34, halsz: .05, kopfr: .032, schnabell: .13, schnabeld: .012, beinl: .11, beinr: .009, fluegel: schwinge(.3, '#99a3aa', '#33383f', .5), schwanz: [[-.2, .04, '#8d979f'], [-.31, .055, '#7f8a92']] }) },
  bussard: { name: 'Mäusebussard', gruppe: [1, 2], hoechstens: 1, haeufig: .8, flucht: 0, kreist: [38, 75, 26], flug: 8.5, schlag: 2.4, amp: .4, groesse: 1.25, spann: .57, schulter: [.2, .07, .06], falt: .36, nick: [.5, .3], huefte: [.15, 0], bein: .2, dieder: .16,
    form: () => vogel({ ruecken: '#5e4430', bauch: '#a98c68', brust: '#6e5138', kopf: '#6b4f38', schnabel: '#2a2622', bein: '#d0a838', lang: .42, dick: .078, hoch: .2, kopfr: .04, schnabell: .025, schnabeld: .012, beinl: .06, fluegel: schwinge(.25, '#7a5a40', '#c9b390', .62).map(([u, v, h, a, b]) => [u, v, h, a, u > .9 ? '#2e241c' : b]), schwanz: [[-.15, .05, '#8a6a4c'], [-.24, .1, '#a68a68'], [-.31, .14, '#5a4230']] }) },
  schwalbe: { name: 'Rauchschwalbe', gruppe: [5, 11], hoechstens: 1, haeufig: 1.3, flucht: 0, jagt: 1, flug: 11, schlag: 7, amp: .65, groesse: 1.35, spann: .155, schulter: [.03, .015, .016], falt: .1, nick: [0, 0], huefte: [.02, 0], bein: 0,
    form: () => vogel({ ruecken: '#1b2540', bauch: '#f0e6d8', brust: '#f0e6d8', kopf: '#1b2540', kehle: '#8a3322', schnabel: '#111', bein: '#222', lang: .13, dick: .019, hoch: .03, kopfr: .013, schnabell: .008, schnabeld: .004, beinl: .006, beinr: .001, fluegel: schwinge(.05, '#1b2540', '#232630', .15, .09), schwanz: [[-.05, .012, '#1b2540'], [-.08, .022, '#1b2540', 0], [-.085, .026, '#1b2540']] }) },
  fledermaus: { name: 'Fledermaus', gruppe: [3, 7], hoechstens: 3, haeufig: 1.6, flucht: 0, jagt: 1, flatter: 1, nah: 14, flug: 6.5, schlag: 8.5, amp: .85, groesse: 1.5, spann: .29, schulter: [.115, 0, .03], falt: .05, nick: [0, 0], huefte: [.1, 0], bein: 0, dieder: .12, form: fledermaus },
  reh: { name: 'Reh', gruppe: [2, 5], hoechstens: 1, haeufig: .7, flucht: 34, lauf: .45, rennt: 9.5, groesse: 1, spann: 0, schulter: [0, 0, 0], falt: 0, nick: [0, 2.2], huefte: [.66, 0], bein: 0, form: reh },
};
const VOR = `attribute vec4 teil,tun;attribute vec2 gang;uniform vec4 bau,bau2;uniform vec3 bau3;
void dreh(inout vec3 p,float w){float c=cos(w),s=sin(w);p.yz=mat2(c,s,-s,c)*p.yz;}
void gelenk(inout vec3 p,inout vec3 n){ // tun: Schlagtakt, Schlagweite, gefaltet, Kopf unten; gang: Schritttakt, Schrittweite
  int k=int(teil.x+.5);float falt=tun.z,nick=tun.w;
  if(k==1){float s=teil.z,c=teil.w,a=bau3.x+tun.y*sin(tun.x),b=a*.55+tun.y*.8*sin(tun.x-.9),i=min(s,.45),o=max(s-.45,0.),L=bau.w;vec3 g=vec3(teil.y*(bau.z*.6+L*(i*cos(a)+o*cos(b))),bau.x+bau.z*.45+L*(i*sin(a)+o*sin(b)),bau.y+p.z),z=vec3(teil.y*bau.z*(1.1-.35*abs(c-.4)),bau.x-bau.z*.45+c*(1.-.55*s)*bau.z*1.35,bau.y+bau.z*.7-(s*.8+(1.-c)*.12)*bau2.x);p=mix(g,z,falt);n=normalize(mix(vec3(-teil.y*sin(mix(a,b,step(.45,s))),1.,0.),vec3(teil.y,.35,0.),falt));}
  if(k==2){vec3 h=vec3(p.x,teil.z,teil.w);p-=h;float w=gang.y*sin(gang.x+teil.y);dreh(p,w*falt);dreh(n,w*falt);if(falt<1.){float f=1.-falt;p*=mix(1.,bau3.y,f);dreh(p,1.45*f);}p+=h;return;}
  if(k==3){if(teil.z>.5&&tun.x<.5)p=vec3(0.,1.1,.5); /* Geweih trägt nur der Bock, im Winter keiner */vec3 h=vec3(0.,bau2.w+bau.z*.5,bau2.z>1.?bau.y+bau.z*1.1:bau.z*1.5);if(bau.w<.01)h=vec3(0.,.78,.34);float w=nick*bau2.z*teil.y;p-=h;dreh(p,w);dreh(n,w);p+=h;p+=teil.y*(1.-falt)*bau3.z*vec3(0.,-1.,.85);/* im Flug den Hals strecken */}
  vec3 h=vec3(0.,bau2.w,0.);float w=nick*bau2.y;p-=h;dreh(p,w);dreh(n,w);p+=h;p.y+=abs(sin(gang.x))*gang.y*.02;
}
`;
/** Schwarm gleicher Tiere in einem Zeichenaufruf */
class Schar {
  constructor(szene, art, n) {
    const A = this.A = TIERE[art], g = A.form(), u = { bau: { value: new THREE.Vector4(A.schulter[0], A.schulter[1], A.schulter[2], A.spann) }, bau2: { value: new THREE.Vector4(A.falt, A.nick[0], A.nick[1], A.huefte[0]) }, bau3: { value: new THREE.Vector3(A.dieder ?? .06, A.bein, A.streck ?? 0) } }; this.u = u; this.tun = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.gang = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('tun', this.tun); g.setAttribute('gang', this.gang);
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), t = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { THREE.Material.prototype.onBeforeCompile.call(m, s); Object.assign(s.uniforms, u); s.vertexShader = VOR + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal,ganz=position;gelenk(ganz,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=ganz;'); }; m.customProgramCacheKey = () => 'tier';
    t.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = VOR + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position,leer=vec3(0.,1.,0.);gelenk(transformed,leer);'); }; t.customProgramCacheKey = () => 'tierschatten';
    const netz = this.netz = new THREE.InstancedMesh(g, m, n); netz.customDepthMaterial = t; netz.castShadow = netz.receiveShadow = true; netz.frustumCulled = false; netz.count = 0; szene.add(netz); this.platz = n;
  }
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), G = new THREE.Vector3();

export class Tiere {
  constructor(szene, welt, gras) { Object.assign(this, { szene, welt, gras }); this.scharen = {}; this.trupps = []; this.an = true; this.takt = 0; this.tag = 1; this.laut = () => {}; this.zugtakt = 40; this.ruf = 4; }
  leeren() { this.trupps = []; for (const s of Object.values(this.scharen)) s.netz.count = 0; }
  jahr(tag) { this.tag = tag; for (const t of [...this.trupps]) if (!this.saison(t.art)) this.weg(t); }
  weg(t) { this.trupps.splice(this.trupps.indexOf(t), 1); }
  /** wie wahrscheinlich eine Art jetzt ist, 0 bis 1 */
  saison(art) { const t = this.tag; if (art === 'schwalbe') return t > 104 && t < 268 ? 1 : 0; if (art === 'gans') return t > 270 || t < 75 ? 1 : .45; if (art === 'reiher') return .8; if (art === 'fledermaus') return t > 75 && t < 315 ? 1 : .55; /* eigentlich Winterschlaf, ein paar sind trotzdem unterwegs */ return 1; }
  licht(art, nacht) { if (art === 'fledermaus') return nacht > .35 ? 1 : 0; if (art === 'reh') return .25 + 1.2 * Math.min(1, nacht * 3); return nacht > .45 ? 0 : 1; }
  /** Ist hier der richtige Platz für die Art? */
  passt(art, x, z) {
    const w = this.welt, [k, , f] = w.flaeche(x, z), hoch = this.gras.hoeheBei(x, z); if (!w.gebaut(x, z)) return false; if (art === 'fledermaus') return k !== 6; const nahe = (R, n, ziel) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; if (w.flaeche(x + Math.cos(a) * R, z + Math.sin(a) * R)[0] === ziel) return true; } return false; }, haus = (R) => { for (const e of w.offen.values()) for (const h of e.adr) if (Math.hypot(h[0] - x, h[1] - z) < R) return true; return false; };
    if (art === 'kraehe') return (k === 3 || k === 2) && hoch < .32; if (art === 'elster') return (k === 1 || k === 2) && hoch < .3; if (art === 'taube') return k === 1 && haus(32); if (art === 'gans') return (k === 2 || k === 3 || k === 1) && hoch < .25 && (nahe(18, 8, 6) || nahe(42, 12, 6)) && !haus(25);
    if (art === 'reiher') return (k === 9 || k === 2 || k === 1) && (nahe(4, 6, 6) || nahe(8, 8, 6)) && !haus(18); if (art === 'reh') return (k === 2 || k === 3) && hoch < .7 && (nahe(24, 8, 4) || nahe(45, 10, 4)) && !haus(60); if (art === 'bussard') return k === 3 || k === 2; return k === 2 || k === 3 || k === 9 || k === 1;
  }
  suche(art, x, z, r0, r1, n = 14, weg) { for (let i = 0; i < n; i++) { const a = weg === undefined ? zufall(6.283) : weg + zufall(1.1, -1.1), r = zufall(r1, r0), X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (this.passt(art, X, Z)) return [X, Z]; } return null; }
  /** Trupp einer Art an einen Ort setzen */
  setze(art, x, z, zahl) {
    const A = TIERE[art], n = zahl ?? Math.max(1, Math.round(zufall(A.gruppe[1] + .49, A.gruppe[0] - .49) * .9)), t = { art, x, z, tiere: [], ruhe: 0, w: zufall(6.283), mitte: [x, z] };
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt(i) * (art === 'reh' ? 3.2 : art === 'gans' ? 1.6 : 1.3) + zufall(.6), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, y = this.welt.hoehe(X, Z); t.tiere.push({ x: X, z: Z, y, r: zufall(6.283), neig: 0, bank: 0, ph: zufall(6.283), amp: 0, falt: 1, pick: 0, gp: 0, ga: 0, tut: 'steht', zeit: zufall(3), gr: A.groesse * zufall(1.06, .94), bock: art === 'reh' && i === 0 ? 1 : 0, mut: zufall(1.15, .85), v: 0 }); }
    if (A.kreist) { t.hoch = zufall(A.kreist[1], A.kreist[0]); t.tiere.forEach((q, i) => { q.tut = 'kreist'; q.falt = 0; q.ph0 = i * 2.6 + zufall(); q.rad = A.kreist[2] * zufall(1.3, .8); q.zk = zufall(4, 8); }); } if (A.jagt) t.tiere.forEach((q) => { q.tut = 'jagt'; q.falt = 0; q.y += zufall(9, 2); q.v = A.flug; });
    this.trupps.push(t); return t;
  }
  /** Gänse ziehen in Keilform über die Stadt */
  keil(x, z) { const w = zufall(6.283), n = Math.round(zufall(17, 9)), hoch = zufall(75, 45), X = x - Math.sin(w) * 260 + Math.cos(w) * zufall(60, -60), Z = z - Math.cos(w) * 260 - Math.sin(w) * zufall(60, -60), t = this.setze('gans', X, Z, n); t.zug = 1; t.w = w; const y = this.welt.hoehe(x, z) + hoch; t.tiere.forEach((q, i) => { const s = i & 1 ? 1 : -1, l = Math.ceil(i / 2) * 2.1; q.x = X - Math.sin(w) * l * 1.7 + Math.cos(w) * s * l; q.z = Z - Math.cos(w) * l * 1.7 - Math.sin(w) * s * l; q.y = y; q.r = w; q.falt = 0; q.tut = 'zieht'; q.v = TIERE.gans.flug; }); return t; }
  auf(t, von, x, z) { // alle hoch, jeder mit eigener Schrecksekunde
    t.ruhe = 6; const A = TIERE[t.art], w = Math.atan2(t.mitte[0] - x, t.mitte[1] - z); let ziel = this.suche(t.art, t.mitte[0], t.mitte[1], 55, 150, 24, w) ?? this.suche(t.art, t.mitte[0], t.mitte[1], 60, 170, 12); t.verlaesst = !ziel; ziel ??= [t.mitte[0] + Math.sin(w) * 260, t.mitte[1] + Math.cos(w) * 260]; t.ziel = ziel; this.laut(t.art, Math.hypot(von.x - x, von.z - z), 'auf');
    t.tiere.forEach((q, i) => { if (q.tut === 'fliegt' || q.tut === 'flieht') return; const a = i * 2.4, r = Math.sqrt(i) * 1.7; q.hin = [ziel[0] + Math.cos(a) * r, ziel[1] + Math.sin(a) * r]; q.warte = zufall(.55) + (q === von ? 0 : .12); q.vor = q.tut; q.tut = A.rennt ? 'flieht' : 'fliegt'; });
  }
  schritt(dt, sp, nacht, kamera) {
    if (!this.an) return; const { x, z } = sp.p, w = this.welt, schnell = Math.abs(sp.tempo), laut = sp.sitz ? .4 /* wer still sitzt, darf näher dabei sein */ : sp.art === 'auto' || sp.art === 'moped' ? 1.5 : sp.art === 'rad' ? 1 : schnell > 3 ? 1.1 : .8;
    if ((this.takt -= dt) < 0) { this.takt = .5; this.nachschub(x, z, nacht, sp.richtung, kamera); }
    if ((this.zugtakt -= dt) < 0) { this.zugtakt = zufall(260, 120); if ((this.tag > 278 || this.tag < 70) && nacht < .4) this.keil(x, z); }
    if ((this.ruf -= dt) < 0) { this.ruf = zufall(9, 3); const l = this.trupps.filter((t) => Math.hypot(t.mitte[0] - x, t.mitte[1] - z) < 160); if (l.length) { const t = l[Math.floor(Math.random() * l.length)]; this.laut(t.art, Math.hypot(t.tiere[0].x - x, t.tiere[0].z - z, t.tiere[0].y - sp.p.y), 'ruf'); } else if (nacht > .6 && Math.random() < .13) this.laut('kauz', 60, 'ruf'); }
    for (const t of [...this.trupps]) {
      const A = TIERE[t.art]; let mx = 0, mz = 0, unruhig = null; t.ruhe -= dt; if (t.zug) for (const q of t.tiere) { q.x += Math.sin(t.w) * q.v * dt; q.z += Math.cos(t.w) * q.v * dt; q.amp = mische(q.amp, A.amp, dt * 3); q.ph += A.schlag * 6.283 * dt * (.96 + q.mut * .04); }
      else t.tiere.forEach((q) => { const d = Math.hypot(q.x - x, q.z - z); if (A.flucht && t.ruhe < 0 && d < A.flucht * laut * q.mut) unruhig = q; this[q.tut](q, dt, t, A, x, z, d); });
      if (unruhig) this.auf(t, unruhig, x, z); for (const q of t.tiere) { mx += q.x; mz += q.z; } t.mitte = [mx / t.tiere.length, mz / t.tiere.length]; const weit = Math.hypot(t.mitte[0] - x, t.mitte[1] - z); if (weit > (t.zug ? 330 : 240) || (t.verlaesst && weit > 170)) this.weg(t);
    }
    this.zeichne(w);
  }
  nachschub(x, z, nacht, richtung, kamera) {
    for (const t of [...this.trupps]) if (!this.licht(t.art, nacht) && Math.hypot(t.mitte[0] - x, t.mitte[1] - z) > 45) this.weg(t); // schlafen gehen, wenn keiner hinsieht
    if (nacht > .35) for (const e of this.welt.offen.values()) for (const q of e.quartiere ?? []) if (Math.hypot(q[0] - x, q[1] - z) < 170 && this.trupps.filter((t) => t.quartier === q).length < q[2]) { const t = this.setze('fledermaus', q[0] + zufall(6, -6), q[1] + zufall(6, -6), Math.round(zufall(13, 8))); t.quartier = q; } // hier wohnen besonders viele
    if (this.trupps.filter((t) => !t.quartier).length > 9) return; const l = Object.keys(TIERE), art = l[Math.floor(Math.random() * l.length)], A = TIERE[art], da = this.trupps.filter((t) => t.art === art && !t.zug && !t.quartier).length; if (da >= A.hoechstens || Math.random() > .5 * A.haeufig * this.saison(art) * this.licht(art, nacht)) return;
    const o = this.suche(art, x, z, art === 'reh' ? 95 : A.nah ?? (A.kreist ? 30 : 60), art === 'reh' ? 190 : A.nah ? 80 : 150, 5); if (!o) return; if (this.trupps.some((t) => Math.hypot(t.mitte[0] - o[0], t.mitte[1] - o[1]) < 28)) return; const t = this.setze(art, ...o); // außerhalb des Blickfelds sofort da, sonst fliegen sie ein
    if (!A.kreist && !A.jagt && !A.rennt) { G.set(o[0] - kamera.position.x, 0, o[1] - kamera.position.z).normalize(); kamera.getWorldDirection(P); if (G.dot(P) > .55 && Math.hypot(o[0] - x, o[1] - z) < 110) { const a = Math.atan2(o[0] - x, o[1] - z); t.tiere.forEach((q) => { q.hin = [q.x, q.z]; q.x += Math.sin(a) * 120 + zufall(8, -8); q.z += Math.cos(a) * 120 + zufall(8, -8); q.y = this.welt.hoehe(q.x, q.z) + 22 + zufall(4); q.tut = 'fliegt'; q.falt = 0; q.warte = 0; q.v = A.flug; q.r = a + Math.PI; }); } }
  }
  // --- Verhalten einzelner Tiere
  steht(q, dt, t, A, x, z, d) {
    q.falt = mische(q.falt, 1, Math.min(1, dt * 7)); q.amp = mische(q.amp, 0, dt * 8); q.ga = mische(q.ga, 0, Math.min(1, dt * 8)); q.neig = mische(q.neig, 0, dt * 6); q.bank = mische(q.bank, 0, dt * 6); q.y = this.welt.hoehe(q.x, q.z);
    const wach = A.flucht && d < A.flucht * 2; if (A.weicht && d < A.weicht) { q.r0 = Math.atan2(q.x - x, q.z - z) + zufall(.4, -.4); q.tut = 'geht'; q.zeit = 1.2; return; }
    q.unten ??= 0; q.pick = mische(q.pick, q.unten * (t.art === 'kraehe' || t.art === 'elster' || t.art === 'taube' ? .75 + .25 * Math.sin(q.zeit * 13) : 1), Math.min(1, dt * (t.art === 'reh' || t.art === 'reiher' ? 2.5 : 7)));
    if ((q.zeit -= dt) < 0) { const u = Math.random(); if (u < .45) { q.unten = wach && Math.random() < .7 ? 0 : t.art === 'reiher' ? (Math.random() < .2 ? 1 : 0) : 1; q.zeit = t.art === 'reiher' ? (q.unten ? .8 : zufall(9, 4)) : zufall(t.art === 'reh' ? 7 : 2.4, .7); } else if (u < .65) { q.unten = 0; q.zeit = zufall(2.5, .8); } else { q.unten = 0; q.tut = 'geht'; const zurueck = Math.hypot(q.x - t.x, q.z - t.z) > 9; q.r0 = zurueck ? Math.atan2(t.x - q.x, t.z - q.z) : q.r + zufall(1.6, -1.6); q.zeit = zufall(3, 1); } }
  }
  geht(q, dt, t, A) {
    q.falt = 1; q.amp = 0; q.pick = mische(q.pick, 0, Math.min(1, dt * 6)); q.r = wende(q.r, q.r0, dt * 3); const v = A.lauf * (A.weicht ? 1.3 : 1), X = q.x + Math.sin(q.r) * v * dt, Z = q.z + Math.cos(q.r) * v * dt, k = this.welt.flaeche(X, Z)[0];
    if (k === 0 || k === 6 || (t.art === 'reh' && k === 0)) { q.r0 = q.r + 2.4; q.zeit -= dt * 2; } else { q.x = X; q.z = Z; } q.y = this.welt.hoehe(q.x, q.z); q.gp += v * dt * (t.art === 'reh' ? 5.2 : A.huepft ? 26 : 9 / (A.huefte[0] * 3)); q.ga = mische(q.ga, t.art === 'reh' ? .38 : .5, Math.min(1, dt * 6)); if (A.huepft) q.y += Math.abs(Math.sin(q.gp * .5)) * .05; if ((q.zeit -= dt) < 0) { q.tut = 'steht'; q.zeit = zufall(2, .4); }
  }
  fliegt(q, dt, t, A) {
    if ((q.warte -= dt) > 0) { q.pick = mische(q.pick, 0, dt * 9); return; } const dx = q.hin[0] - q.x, dz = q.hin[1] - q.z, d = Math.hypot(dx, dz), boden = this.welt.hoehe(q.x, q.z), ueber = q.y - boden, reise = Math.min(17, 4 + d * .22), landen = d < 16;
    const r = Math.atan2(dx, dz), alt = q.r; q.r = wende(q.r, r, dt * (landen ? 4.5 : 1.9)); q.bank = mische(q.bank, klemme((q.r - alt) / dt * -.45, -.8, .8), dt * 4); const ziel = landen ? A.flug * klemme(d / 13, .14, 1) : A.flug; q.v = mische(q.v, ziel, Math.min(1, dt * (landen ? 3 : 1.6))); q.x += Math.sin(q.r) * q.v * dt; q.z += Math.cos(q.r) * q.v * dt;
    const soll = landen ? d * .42 : reise, steig = klemme((soll - ueber) * 1.4, -4.5, 3.6); q.y = Math.max(boden + .02, q.y + steig * dt); q.neig = mische(q.neig, landen ? -.45 * (1 - d / 16) : klemme(-steig * .09, -.4, .3), dt * 4); q.falt = mische(q.falt, 0, Math.min(1, dt * 11)); q.pick = mische(q.pick, 0, dt * 9); q.ga = 0;
    const gleitet = steig < -.6 && !landen; q.amp = mische(q.amp, gleitet ? .06 : A.amp * (steig > 1.5 || landen ? 1.15 : .8), dt * 7); q.ph += A.schlag * 6.283 * dt * (steig > 1.5 || landen ? 1.25 : 1) * q.mut; if (d < .45 || (landen && ueber < .06 && d < 2.5)) { q.tut = 'steht'; q.zeit = zufall(2); q.v = 0; q.unten = 0; t.x = q.hin[0]; t.z = q.hin[1]; }
  }
  flieht(q, dt, t, A) { // Reh springt in weiten Sätzen davon
    q.pick = mische(q.pick, 0, Math.min(1, dt * 8)); if ((q.warte -= dt) > 0) return; const dx = q.hin[0] - q.x, dz = q.hin[1] - q.z, d = Math.hypot(dx, dz); q.r = wende(q.r, Math.atan2(dx, dz), dt * 3.4); q.v = mische(q.v, A.rennt * klemme(d / 12, .2, 1), dt * 2.4); q.x += Math.sin(q.r) * q.v * dt; q.z += Math.cos(q.r) * q.v * dt; q.gp += dt * 13; q.ga = .75 * klemme(q.v / 7, .3, 1); const s = Math.sin(q.gp * .5); q.y = this.welt.hoehe(q.x, q.z) + Math.max(0, s) * .5 * klemme(q.v / 9); q.neig = -Math.cos(q.gp * .5) * .2 * klemme(q.v / 9); if (d < 1.5) { q.tut = 'steht'; q.neig = 0; q.v = 0; q.zeit = zufall(3, 1); t.x = q.x; t.z = q.z; }
  }
  kreist(q, dt, t, A) { const w = A.flug / q.rad; q.ph0 += w * dt; const y = this.welt.hoehe(t.x, t.z) + t.hoch + Math.sin(q.ph0 * .31) * 7, X = t.x + Math.sin(q.ph0) * q.rad, Z = t.z + Math.cos(q.ph0) * q.rad; t.x += dt * .5; q.x = X; q.z = Z; q.y = y; q.r = q.ph0 + Math.PI / 2; q.bank = -.38; q.falt = 0; if ((q.zk -= dt) < -1.6) q.zk = zufall(16, 7); q.amp = mische(q.amp, q.zk < 0 ? A.amp : .02, dt * 4); q.ph += A.schlag * 6.283 * dt; }
  jagt(q, dt, t, A) { const W = A.flatter; if (W) { const o = { x: q.x, z: q.z }; if (this.welt.stoss(o, .45, q.y)) { q.x = o.x; q.z = o.z; q.r0 = Math.atan2(t.x - q.x, t.z - q.z) + zufall(1.6, -1.6); q.zeit = .5; } } if ((q.zeit -= dt) < 0) { q.zeit = W ? zufall(.75, .16) : zufall(1.6, .4); q.r0 = Math.hypot(q.x - t.x, q.z - t.z) > 26 ? Math.atan2(t.x - q.x, t.z - q.z) + zufall(.7, -.7) : q.r + zufall(2.4, -2.4); q.soll = W ? zufall(10, 2) : zufall(12, 1.2); q.schlaegt = W || Math.random() < .62; } const alt = q.r; q.r = wende(q.r, q.r0 ?? q.r, dt * (W ? 7.5 : 3.6)); q.bank = mische(q.bank, klemme((q.r - alt) / dt * -.32, -1.1, 1.1), dt * 6); q.x += Math.sin(q.r) * A.flug * dt; q.z += Math.cos(q.r) * A.flug * dt; const b = this.welt.hoehe(q.x, q.z), s = klemme((b + (q.soll ?? 4) - q.y) * 1.3, -4, 4); q.y = Math.max(b + .7, q.y + s * dt); q.neig = mische(q.neig, -s * .1, dt * 5); q.amp = mische(q.amp, q.schlaegt ? A.amp : .04, dt * 10); q.ph += A.schlag * 6.283 * dt * q.mut; }
  zieht() {}
  zeichne() {
    const zahl = {}; for (const t of this.trupps) { const s = (this.scharen[t.art] ??= new Schar(this.szene, t.art, t.art === 'gans' ? 48 : t.art === 'fledermaus' ? 110 : 32)); let n = zahl[t.art] ?? 0; for (const q of t.tiere) { if (n >= s.platz) break; E.set(q.neig, q.r, q.bank); M.compose(P.set(q.x, q.y, q.z), Q.setFromEuler(E), G.setScalar(q.gr)); s.netz.setMatrixAt(n, M); s.tun.setXYZW(n, t.art === 'reh' ? (q.bock && this.tag > 85 && this.tag < 310 ? 1 : 0) : q.ph % 6.2832, q.amp, q.falt, q.pick); s.gang.setXY(n, q.gp, q.ga); n++; } zahl[t.art] = n; }
    for (const [a, s] of Object.entries(this.scharen)) { s.netz.count = zahl[a] ?? 0; s.netz.visible = s.netz.count > 0; if (!s.netz.count) continue; s.netz.instanceMatrix.needsUpdate = s.tun.needsUpdate = s.gang.needsUpdate = true; if (a === 'reh') s.netz.material.color.set(this.tag > 125 && this.tag < 275 ? '#ffd8b8' : '#ffffff'); }
  }
}
