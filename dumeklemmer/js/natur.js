// Bäume aus Ästen und Blattkarten. Alle Texturen entstehen hier im Browser, die Jahreszeit steuert Blattmenge, Blattgröße und Farbe.
import * as THREE from 'three';

const TAU = Math.PI * 2, wuerfel = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), mische = (a, b, t) => a + (b - a) * t, klemme = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---- Texturen: 12 Kacheln in einem Atlas. Blätter: R Helligkeit, G Zufall je Blatt, A Abstand vom Rand (.5 am Rand, 1 in der Mitte)
const BUCHE = 0, EICHE = 1, AHORN = 2, KLEIN = 3, FICHTE = 4, KIEFER = 5, ZWEIG = 6, RINDE = 7, LAERCHE = 8, REIHEN = 3;
const FORM = {
  [BUCHE]: (p, q) => Math.max(Math.abs(q) / (.31 * Math.sin(Math.PI * klemme(p, .001, .999)) ** .8), Math.abs(2 * p - 1) ** 5),
  [EICHE]: (p, q) => Math.max(Math.abs(q) / (.3 * Math.sin(Math.PI * klemme(p, .001, .999) ** 1.3) ** .7 * (.76 + .24 * Math.cos(p * 25))), Math.abs(2 * p - 1) ** 5),
  [AHORN]: (p, q) => { const x = p - .42, w = Math.atan2(q, x); return Math.hypot(x, q) / (.24 + .3 * Math.abs(Math.cos(w * 2.5)) ** 1.6 * (Math.abs(w) > 2.3 ? .45 : 1)); },
  [KLEIN]: (p, q) => Math.max(Math.abs(q) / (.36 * Math.sin(Math.PI * klemme(p, .001, .999) ** .7) ** .9), Math.abs(2 * p - 1) ** 5),
  // Fichtenzweig als Ganzes: spitz zulaufend mit gezacktem Rand, und eine einzelne kräftige Nadel
  zweig: (p, q) => { const sg = (p * 11 + (q > 0 ? .5 : 0) - Math.abs(q) * 5) % 1; return Math.max(Math.abs(q) / (.15 * Math.min(1, p * 7 + .25) * (1 - p) ** .55 * (.62 + .38 * (1 - (sg + 1) % 1)) + 1e-4), Math.abs(2 * p - 1) ** 9); },
  nadel: (p, q) => Math.max(Math.abs(q) / (.075 * Math.min(1, p * 5 + .3, (1 - p) * 4 + .15)), Math.abs(2 * p - 1) ** 9),
};
class Kachel {
  constructor(n) { this.n = n; this.d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { this.d[i * 4] = 150; this.d[i * 4 + 1] = 128; } }
  /** malt ein Blatt mit Stiel bei x, y (0..1) in Richtung w */
  blatt(x, y, w, l, form, hell, zufall, breit = 1) {
    const { n, d } = this, c = Math.cos(w), s = Math.sin(w), R = l * 1.1, i0 = Math.max(1, Math.floor((x - R) * n)), i1 = Math.min(n - 2, Math.ceil((x + R) * n)), j0 = Math.max(1, Math.floor((y - R) * n)), j1 = Math.min(n - 2, Math.ceil((y + R) * n));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = i / n - x, b = j / n - y, p = (a * c + b * s) / l, q = (-a * s + b * c) / l / breit; if (p < -.1 || p > 1.05) continue; const e = form(p, q); if (e >= 1) continue; const o = (j * n + i) * 4, ader = Math.abs(q) < .022 ? -.13 : q > 0 ? .05 : -.05; d[o] = klemme(hell + ader + (p - .5) * .16) * 255; d[o + 1] = zufall * 255; d[o + 3] = (1 - .5 * e) * 255; }
  }
  strich(x0, y0, x1, y1, r0, r1, hell) { const { n, d } = this, m = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * n); for (let k = 0; k <= m; k++) { const t = k / m, x = mische(x0, x1, t) * n, y = mische(y0, y1, t) * n, r = mische(r0, r1, t) * n; for (let j = Math.floor(y - r - 1); j <= y + r + 1; j++) for (let i = Math.floor(x - r - 1); i <= x + r + 1; i++) { if (i < 1 || j < 1 || i > n - 2 || j > n - 2) continue; const a = klemme(r + .6 - Math.hypot(i - x, j - y)), o = (j * n + i) * 4; if (a * 255 > d[o + 3]) { d[o] = klemme(hell + (x - i) / Math.max(r, 1) * .18) * 255; d[o + 3] = a * 255; } } } }
}
/** Verzweigung für eine Karte: Linien und Stellen für Blätter */
function reisig(z) {
  const linien = [], stellen = [], ast = (x, y, w, l, r, t) => { const n = 5; for (let i = 0; i < n; i++) { const x1 = x + Math.cos(w) * l / n, y1 = y + Math.sin(w) * l / n, r1 = r * .86; linien.push([x, y, x1, y1, r, r1]); x = x1; y = y1; r = r1; if (t < 2 && i > 0) for (const s of t === 0 && z() < .5 ? [-1, 1] : z() < .8 ? [z() < .5 ? -1 : 1] : []) ast(x, y, w + s * (.5 + z() * .5), l * (.42 + z() * .22) * (1 - i * .06), r * .62, t + 1); w += (z() - .5) * .34 + (Math.PI / 2 - w) * .05; if (t > 0 || i > 2) stellen.push([x, y, w]); } };
  ast(.5, 0, Math.PI / 2, .62, .0085, 0); return { linien, stellen };
}
export function atlas(n = 512) {
  const T = [], z = wuerfel(11), rs = reisig(z), neu = (i) => (T[i] = new Kachel(n));
  for (const [k, zahl, l] of [[BUCHE, 170, .12], [EICHE, 150, .145], [AHORN, 120, .155], [KLEIN, 260, .078]]) {
    const t = neu(k), P = []; for (let i = 0; i < zahl; i++) { const s = rs.stellen[z() * rs.stellen.length | 0]; P.push([s[0] + (z() - .5) * .13, s[1] + (z() - .5) * .13, s[2] + (z() - .5) * 2.6]); }
    P.forEach(([x, y, w], i) => t.blatt(klemme(x, .1, .9), klemme(y, .06, .88), w, l * (.75 + z() * .5), FORM[k], .42 + .4 * i / zahl + z() * .16, z()));
  }
  { // Fichte: ein gefiederter Wedel, vorn spitz, dazwischen Luft. Zufall nur je Seitenzweig, sonst flirrt es
    const t = neu(FICHTE), N = 8; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const f = (i + (s > 0 ? .5 : 0)) / N, y = .04 + f * .74, l = .5 * Math.min(1, .55 + f * 1.8) * (1 - f) ** .6 * (.88 + z() * .2) + .06; t.blatt(.5, y, Math.PI / 2 - s * (.92 - f * .2 + (z() - .5) * .12), l, FORM.zweig, .42 + f * .22 + z() * .1, z(), 1.15); }
    t.blatt(.5, .0, Math.PI / 2, .97, FORM.zweig, .6, .5, .5); }
  { // Kiefer: wenige große Nadelbüschel mit Lücken
    const t = neu(KIEFER), O = [[.5, .3], [.27, .4], [.73, .42], [.42, .55], [.62, .6], [.2, .62], [.8, .66], [.35, .77], [.56, .8]]; O.forEach(([x, y], i) => { const g = z(), h = .4 + i / O.length * .2 + z() * .1; for (let k = 0; k < 28; k++) { const w = k / 28 * TAU + (z() - .5) * .2; t.blatt(x, y, w, (.17 + z() * .045) * (.86 + .14 * Math.sin(w)), FORM.nadel, h + .08 * Math.sin(w) + z() * .1, klemme(g + (z() - .5) * .2), .8); } }); }
  { // Lärche: dünner Zweig mit kleinen Rosetten
    const t = neu(LAERCHE); for (let i = 0; i < 24; i++) { const f = i / 23, s = i % 2 ? 1 : -1, y = .08 + f * .8, x = .5 + s * [.03, .17, .32][i % 3] * (1 - f * .7) + (z() - .5) * .04, g = z(), h = .42 + z() * .22; for (let k = 0; k < 10; k++) t.blatt(x, y, k / 10 * TAU + z() * .4, .085 + z() * .03, FORM.nadel, h + z() * .12, klemme(g + (z() - .5) * .1), 1.45); } }
  { const t = neu(ZWEIG); for (const [a, b, c, d, r, r1] of rs.linien) t.strich(a, b, c, d, Math.max(r, .0021), Math.max(r1, .0019), .6); }
  { // Rinde in vier Streifen: Buche glatt, Eiche rissig, Birke weiß, Kiefer rötlich
    const t = neu(RINDE), W = n / 4, g = 32, R = Float32Array.from({ length: g * g * 4 }, z), rausch = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, h = (i, j) => R[(((j % g) + g) % g) * g + (((i % 8) + 8) % 8) + s * 8], p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return mische(mische(h(a, b), h(a + 1, b), p), mische(h(a, b + 1), h(a + 1, b + 1), p), q); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = i / W | 0, u = (i % W) / W * 8, v = j / n * 32, a = rausch(u, v * .5, s), b = rausch(u, v * 3, s), o = (j * n + i) * 4; let c;
      if (s === 0) { const h = .82 + a * .22 + b * .08; c = [134 * h, 130 * h, 120 * h]; } else if (s === 1) { const riss = Math.abs(rausch(u, v * .28, 1) - .5) * 2, h = .5 + Math.min(1, riss * 2.4) * .55 + b * .12; c = [110 * h, 96 * h, 80 * h]; }
      else if (s === 2) { const strich = rausch(u * .5, v * 1.9, 2) > .73, h = .9 + b * .12; c = strich ? [58, 52, 48] : [226 * h, 222 * h, 212 * h]; if (j < n * .16 && a > .35 + j / n * 3) c = [70, 62, 56]; }
      else { const riss = Math.abs(rausch(u, v * .5, 3) - .5) * 2, h = .55 + Math.min(1, riss * 2.2) * .5, q = klemme(j / n * 2.2 - .4); c = [mische(108, 170, q) * h, mische(90, 118, q) * h, mische(76, 84, q) * h]; }
      t.d.set([Math.min(255, c[0]), Math.min(255, c[1]), Math.min(255, c[2]), 255], o); } }
  const d = new Uint8Array(n * 4 * n * REIHEN * 4); T.forEach((t, k) => { for (let j = 0; j < n; j++) d.set(t.d.subarray(j * n * 4, (j + 1) * n * 4), (((k >> 2) * n + j) * n * 4 + (k & 3) * n) * 4); });
  const x = new THREE.DataTexture(d, n * 4, n * REIHEN); x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.needsUpdate = true; return x;
}

// ---- Arten: Wuchs, Blatt, Rinde, Kalender
const H1 = { fr: 0, he: 0 };
export const ARTEN = {
  buche: { name: 'Buche', kachel: BUCHE, rinde: 0, holz: '#8d877b', stamm: .27, r: .024, mitte: .62, rx: .29, ry: .345, aeste: 9, bueschel: 74, karte: .19, herbst: ['#d98a2e', '#b4531d'], ...H1 },
  eiche: { name: 'Eiche', kachel: EICHE, rinde: 1, holz: '#6b5644', stamm: .22, r: .031, mitte: .59, rx: .37, ry: .33, aeste: 10, bueschel: 82, karte: .2, knorrig: 1, herbst: ['#bd8d30', '#87571f'], fr: 12, he: 12 },
  ahorn: { name: 'Ahorn', kachel: AHORN, rinde: 1, holz: '#7a6a58', stamm: .26, r: .023, mitte: .62, rx: .27, ry: .34, aeste: 9, bueschel: 70, karte: .19, herbst: ['#f2ad1f', '#d6451c'], fr: 0, he: -5 },
  birke: { name: 'Birke', kachel: KLEIN, rinde: 2, holz: '#6a5a50', stamm: .27, r: .015, mitte: .63, rx: .175, ry: .37, aeste: 11, bueschel: 72, karte: .16, haengt: 1, herbst: ['#f4d23e', '#dcaa1f'], fr: -9, he: -4 },
  pappel: { name: 'Pappel', kachel: KLEIN, rinde: 1, holz: '#77695a', stamm: .1, r: .018, mitte: .54, rx: .1, ry: .45, aeste: 14, bueschel: 74, karte: .15, steil: 1, herbst: ['#ebca3d', '#c99b23'], fr: -2, he: -2 },
  fichte: { name: 'Fichte', kachel: FICHTE, rinde: 1, holz: '#5f4a3a', r: .016, nadel: .165, quirle: 22, farbe: ['#6b8c4c', '#3f6238'], trieb: '#8fb35c' },
  kiefer: { name: 'Kiefer', kachel: KIEFER, rinde: 3, holz: '#7d5640', stamm: .46, r: .017, mitte: .75, rx: .2, ry: .235, aeste: 11, bueschel: 84, karte: .115, wolken: 1, farbe: ['#7b9650', '#4f713f'], trieb: '#86a85c' },
  laerche: { name: 'Lärche', kachel: LAERCHE, rinde: 3, holz: '#7a6250', r: .0125, nadel: .15, quirle: 20, licht: 1, herbst: ['#ecbd3e', '#cd8c22'], fr: -10, he: 8 },
};
/** Heckenpflanzen: Thuja und Kirschlorbeer sind immergrün, Hainbuche behält im Winter ihr braunes Laub */
export const HECKEN = {
  thuja: { name: 'Thuja', kachel: FICHTE, rinde: 1, holz: '#4e4030', nadel: 1, farbe: ['#54793e', '#2f4f2b'], trieb: '#7da04e' },
  lorbeer: { name: 'Kirschlorbeer', kachel: BUCHE, rinde: 1, holz: '#4e4636', farbe: ['#5b8836', '#355c28'], trieb: '#8fb850' },
  hainbuche: { name: 'Hainbuche', kachel: BUCHE, rinde: 0, holz: '#6b5f50', herbst: ['#d0a040', '#a8692c'], fr: -3, he: 6, haelt: .8 },
};
/** ein Meter Hecke, Höhe und Tiefe 1: Blattkarten, die aus dem Kern ragen */
export function heckenform(art, saat = 3) {
  const A = HECKEN[art], z = wuerfel(saat), b = new Bau(), j = (v) => (z() - .5) * v, karte = (B, d, seite, k, M, innen) => b.karte(B, d.normalize(), seite.normalize(), k * .95, k, A.kachel, z() * .6, M, innen);
  for (const q of [1, -1]) for (let i = 0; i < 30; i++) { const r = i % 5, x = ((i / 5 | 0) + .5) / 6 - .5 + j(.16), y = -.08 + r * .195 + j(.08), d = V(j(.9), 1, q * (.12 + z() * .4)); karte(V(x, y, q * (.43 + z() * .05)), d, V(1, j(.5), j(.7)), .4 + z() * .12, V(x, y - .1, -q * 2), .22 + r * .11); }
  for (let i = 0; i < 12; i++) { const x = (i + .5) / 12 - .5 + j(.1), o = j(.8); karte(V(x, .82, o), V(j(1.4), .8, o * 2 + j(1)), V(j(1), j(.4), 1), .34, V(x, -1, 0), .6); } return b.fertig();
}
ARTEN.busch = { name: 'Busch', kachel: KLEIN, rinde: 1, holz: '#5e4c3c', stamm: .03, r: .012, mitte: .52, rx: .42, ry: .4, aeste: 7, bueschel: 34, karte: .36, busch: 1, herbst: ['#d9a23a', '#a8542a'], fr: -8, he: 3 };
const JAHR = [[95, 0, .9, '#c3dc66', '#a4cb4a'], [113, .78, .8, '#bfdc5e', '#98c743'], [134, 1, .62, '#96c04f', '#75a940'], [162, 1, .5, '#6d9a42', '#4c7a33'], [235, 1, .5, '#5b843a', '#43692e'], [272, 1, .5, '#86953a', '#5b7c2e'], [292, .94, .5, 0, 1], [311, .55, .52, 0, 1], [328, .08, .58, 1, 1], [338, 0, .6, 1, 1]];
const F = (f) => new THREE.Color(f);
/** Boden im Jahreslauf: Laubdecke im Wald (Stärke, Farbe) und Ton der Wiesen */
export const BODEN = { streu: { value: 0 }, streuFarbe: { value: F('#6b4a2c') }, wiese: { value: new THREE.Vector3(1, 1, 1) }, bluete: { value: 0 }, acker: { value: F('#8c7a55') } };
const ACKER = [[1, '#76744a'], [80, '#74824a'], [130, '#6f9246'], [175, '#a09a56'], [205, '#c4a862'], [225, '#bfa66c'], [268, '#a08860'], [285, '#7d6448'], [315, '#7c6d4a'], [366, '#76744a']];
const BODENJAHR = [[1, .8, '#54453a', .98, .93, .86], [75, .74, '#5d4c3c', 1, .97, .86], [118, .55, '#5c4c3a', .9, 1.08, .74], [170, .42, '#5d4b36', .97, 1.02, .8], [232, .45, '#5c4c3a', 1.12, 1.02, .82], [285, .6, '#7a5a38', 1.02, 1, .84], [312, .92, '#875c33', 1, .97, .84], [340, .85, '#654b36', .99, .94, .86], [366, .8, '#54453a', .98, .93, .86]];
export function bodenstand(tag) { let i = 0; while (i < BODENJAHR.length - 2 && tag > BODENJAHR[i + 1][0]) i++; const a = BODENJAHR[i], b = BODENJAHR[i + 1], t = klemme((tag - a[0]) / (b[0] - a[0])); BODEN.streu.value = mische(a[1], b[1], t); BODEN.streuFarbe.value.set(a[2]).lerp(F(b[2]), t); BODEN.wiese.value.set(...[3, 4, 5].map((k) => mische(a[k], b[k], t))); BODEN.bluete.value = .16 * Math.exp(-(((tag - 125) / 16) ** 2)) + .1 * Math.exp(-(((tag - 158) / 18) ** 2)); let j = 0; while (j < ACKER.length - 2 && tag > ACKER[j + 1][0]) j++; BODEN.acker.value.set(ACKER[j][1]).lerp(F(ACKER[j + 1][1]), klemme((tag - ACKER[j][0]) / (ACKER[j + 1][0] - ACKER[j][0]))); }
/** Blattmenge, Blattschwelle und zwei Farben einer Art an einem Tag des Jahres (1 bis 366) */
export function laubstand(a, tag) {
  const A = ARTEN[a] ?? HECKEN[a]; if (A.haelt && (tag > 318 || tag < 98)) return { menge: A.haelt, schwelle: .5, f1: F('#8d7048'), f2: F('#644a30') }; /* trockenes Laub bleibt bis zum Austrieb */ if (!A.herbst) { const t = Math.exp(-(((tag - 142) / 20) ** 2)); return { menge: 1, schwelle: .5, f1: F(A.farbe[0]).lerp(F(A.trieb), t * .8), f2: F(A.farbe[1]).lerp(F(A.trieb), t * .15) }; }
  const T = JAHR.map(([d, ...r]) => [d + (d < 200 ? A.fr : d > 260 ? A.he : 0), ...r]), farbe = (x) => F(typeof x === 'number' ? A.herbst[x] : x); let i = 0; while (i < T.length - 2 && tag > T[i + 1][0]) i++; const p = T[i], q = T[i + 1], t = klemme((tag - p[0]) / (q[0] - p[0]));
  return { menge: mische(p[1], q[1], t), schwelle: mische(p[2], q[2], t), f1: farbe(p[3]).lerp(farbe(q[3]), t), f2: farbe(p[4]).lerp(farbe(q[4]), t) };
}

// ---- Formen, Höhe 1
class Bau {
  constructor() { this.p = []; this.n = []; this.u = []; this.w = []; }
  punkt(p, n, u, v, k, z, a) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.w.push(k, z, a); }
  /** Rohr entlang von Punkten, Rinde in Streifen s */
  rohr(P, R, seiten, s) { const lang = [Math.max(.004, P[0].y)]; for (let i = 1; i < P.length; i++) lang.push(lang[i - 1] + P[i].distanceTo(P[i - 1])); const ring = P.map((p, i) => { const d = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), a = V(0, 0, 1).cross(d); if (a.lengthSq() < .01) a.set(1, 0, 0); a.normalize(); const b = d.clone().cross(a); return Array.from({ length: seiten + 1 }, (_, k) => { const w = k / seiten * TAU, n = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); return [p.clone().addScaledVector(n, R[i]), n]; }); }); for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < seiten; k++) for (const [a, b] of [[i, k], [i, k + 1], [i + 1, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]]) this.punkt(ring[a][b][0], ring[a][b][1], (s + .06 + .88 * b / seiten) / 4, klemme(lang[a], .004, .996), RINDE, 0, 1); }
  /** Blattkarte: wächst bei b in Richtung d, Normalen weg von der Kronenmitte */
  karte(b, d, seite, breit, lang, k, z, mitte, innen) { const E = [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]].map(([x, y]) => { const p = b.clone().addScaledVector(seite, x * breit).addScaledVector(d, y * lang), n = p.clone().sub(mitte).normalize(); n.y += .25; return [p, n.normalize(), x + .5, y]; }); for (const i of [0, 1, 2, 0, 2, 3]) this.punkt(...E[i], k, z, klemme(innen + E[i][3] * .35)); }
  fertig() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('teil', new THREE.Float32BufferAttribute(this.w, 3)); g.computeBoundingSphere(); return g; }
}
/** grob: genau dieselben Äste und Karten, nur jede zweite Karte und dafür etwas größer. So fällt der Wechsel nicht auf */
export function baum(art, saat = 1, grob = false) {
  const A = ARTEN[art], z = wuerfel(saat * 977 + art.length * 31), b = new Bau(), streu = (f) => V(z() - .5, z() - .5, z() - .5).multiplyScalar(2 * f);
  if (A.nadel) { // Quirle rund um den Stamm
    b.rohr([V(0, -.02, 0), V(0, .3, 0), V(0, .97, 0)], [A.r * 1.25, A.r, .002], 7, A.rinde);
    const O = V(0, 1, 0), G = grob ? 1.28 : 1;
    for (let q = 0; q < A.quirle; q++) { const f = q / (A.quirle - 1), y = (A.licht ? .13 : .08) + f ** .93 * (A.licht ? .8 : .84), r = A.nadel * (1 - f) ** .86 + .018, n = Math.round(mische(A.licht ? 5 : 7, 4, f)), w0 = q * 2.39996;
      for (let i = 0; i < n; i++) { // Ast: fällt erst ab und hebt vorn die Spitze; daran kleine Wedel nach beiden Seiten
        const w = w0 + (i + (z() - .5) * .5) / n * TAU, l = r * (.78 + z() * .4), hebt = mische(A.licht ? -.1 : -.42, .75, f ** 1.3) + (z() - .5) * .22, a = V(Math.cos(w), hebt, Math.sin(w)).normalize(), s = V(-Math.sin(w), 0, Math.cos(w)), B = V(0, y + (z() - .5) * .028, 0), m = B.clone().addScaledVector(a, l * .55), E = m.clone().addScaledVector(a.clone().add(V(0, .28, 0)).normalize(), l * .45), M = V(0, y - .1, 0);
        if (!grob || A.licht) b.rohr([B, E], [.0036 * (1.2 - f), .0008], 3, A.rinde); const oben = a.clone().cross(s).multiplyScalar(-1);
        const wedel = (P, d, k, breit, innen, nur = true) => { d.normalize(); const e = d.clone().cross(O).normalize(), h = e.clone().cross(d), t = (z() - .5) * 1.5, zz = z(); if (nur) b.karte(P, d, e.multiplyScalar(Math.cos(t)).addScaledVector(h, Math.sin(t)), k * breit, k, A.kachel, zz, M, innen); };
        wedel(B.clone().lerp(E, .5), E.clone().sub(m), Math.max(.035, l * .7 * G), .62, .55); const Z = f > .85 ? 3 : 6;
        for (let k = 0; k < Z; k++) { const g = .16 + k / Z * .66, P = g < .55 ? B.clone().lerp(m, g / .55) : m.clone().lerp(E, (g - .55) / .45), v = k % 2 ? 1 : -1, d = a.clone().multiplyScalar(.75).addScaledVector(s, v * (.85 + z() * .3)).add(V(0, A.licht ? -.45 - z() * .4 : -.18 - z() * .3, 0)); wedel(P, d, Math.max(.028, l * (A.licht ? .66 : .58) * (1.12 - g * .55)) * G, A.licht ? .72 : .68, .12 + g * .5, !grob || k % 2 === (i & 1)); } } }
    for (const s of [V(1, 0, 0), V(0, 0, 1)]) b.karte(V(0, .9, 0), O.clone(), s, .05, .1, A.kachel, .3, V(0, .8, 0), .6); return b.fertig();
  }
  const M = V(0, A.mitte, 0), huelle = (v, f) => V(v.x * A.rx * f, v.y * A.ry * f + A.mitte, v.z * A.rx * f), krumm = A.knorrig ? .05 : .018, gipfel = huelle(V(0, 1, 0), A.steil ? .85 : .55);
  const S = [V(0, -.02, 0), V(0, .015, 0)], R = [A.r * 1.55, A.r * 1.12], n = 6; for (let i = 1; i <= n; i++) { const f = i / n; S.push(V(Math.sin(i * 2.1 + saat) * krumm * f, gipfel.y * f, Math.cos(i * 1.7 + saat) * krumm * f)); R.push(Math.max(.0035, A.r * (1 - f * .9))); } b.rohr(S, R, grob ? 5 : 8, A.rinde);
  const amStamm = (y) => { let i = 0; while (i < S.length - 2 && S[i + 1].y < y) i++; return S[i].clone().lerp(S[i + 1], klemme((y - S[i].y) / (S[i + 1].y - S[i].y))); }, haken = [], enden = [];
  for (let i = 0; i < A.aeste; i++) { const f = (i + .5) / A.aeste, w = i * 2.39996 + saat, hoch = mische(-.42, .75, f), q = Math.sqrt(1 - hoch * hoch), E = huelle(V(Math.cos(w) * q, hoch, Math.sin(w) * q), A.wolken ? .72 + z() * .2 : .62), y0 = Math.min(mische(A.stamm, gipfel.y * .86, f), E.y - (A.steil ? .1 : -.01)), B = amStamm(y0), m = B.clone().lerp(E, .45).add(V(0, A.steil ? -.01 : .03, 0)).add(streu(A.knorrig ? .035 : .015)), m2 = B.clone().lerp(E, .75).add(V(0, .02, 0)).add(streu(A.knorrig ? .035 : .012)), r = A.r * mische(.55, .25, f); const K = new THREE.CatmullRomCurve3([B, m, m2, E]), P = K.getPoints(grob ? 4 : 7); b.rohr(P, P.map((_, k) => r * mische(1, .2, (k / (P.length - 1)) ** .8)), grob ? 4 : 6, A.rinde); enden.push(E); for (const t of [.35, .5, .65, .82, 1]) { const h = K.getPoint(t); h.weg = K.getTangent(t); haken.push(h); } }
  for (let y = A.stamm + .02; y < gipfel.y; y += .04) haken.push(Object.assign(amStamm(y), { weg: V(0, 1, 0) })); haken.push(Object.assign(gipfel.clone(), { weg: V(0, 1, 0) }));
  for (let i = 0; i < A.bueschel; i++) { const f = (i + .5) / A.bueschel, hoch = mische(-.72, 1, f), q = Math.sqrt(Math.max(0, 1 - hoch * hoch)), w = i * 2.39996 + z() * .5, v = V(Math.cos(w) * q, hoch, Math.sin(w) * q), tief = i % 4 === 3 ? .5 : .8 + z() * .22, P = A.wolken ? (i % 12 === 11 ? gipfel : enden[i % enden.length]).clone().add(V((z() - .5) * .15, (z() - .3) * .075, (z() - .5) * .15)) : huelle(v, tief), aus = P.clone().sub(M).multiply(V(1, .8, 1)).normalize();
    const d = aus.clone().multiplyScalar(.9).add(V(0, A.haengt ? -1.5 * (1 - Math.max(0, hoch)) + .3 : A.steil ? 1.5 : .35, 0)).add(streu(.3)).normalize(), k = A.karte * (.82 + z() * .36), B = P.clone().addScaledVector(d, -k * .62); let H = haken[0], best = 9; for (const h of haken) { const e = h.distanceTo(B) + Math.max(0, h.y - B.y + .015) * 3; if (e < best) { best = e; H = h; } }
    const L = H.distanceTo(B), fein = art === 'birke' ? 1 : A.rinde; if (grob) b.rohr([H, B], [.003, .0014], 3, fein); else b.rohr(new THREE.CatmullRomCurve3([H, H.clone().addScaledVector(H.weg, L * .28).lerp(B, .2), B.clone().addScaledVector(d, -L * .22), B]).getPoints(4), [.0032, .0027, .0022, .0017, .0012], 3, fein); /* schwingt vom Ast weg in den Zweig */ const s = d.clone().cross(V(z() - .5, z() * .4, z() - .5)).normalize(), t = d.clone().cross(s), innen = tief < .6 ? .1 : .55, kk = grob ? k * 1.18 : k; b.karte(B, d, s, kk, kk, A.kachel, z(), M, innen); const zz = z(); if (!grob) b.karte(B, d.clone().addScaledVector(s, .35).normalize(), t, k, k, A.kachel, zz, M, innen); }
  return b.fertig();
}

// ---- Material: ein Lambert-Stoff je Art, damit Laternen, Nässe und Schnee aus licht.js weiter wirken
export const TAFEL = `uniform sampler2D blaetter;uniform float menge,schwelle,zweige,kn,fuell;uniform vec3 f1,f2,holz;varying vec2 vB;varying vec3 vT;varying vec2 vBl;
vec2 ort(float k){k=floor(k+.5);/* 3.9999 statt 4 träfe die falsche Kachel */return (vec2(mod(k,4.),floor(k/4.+.01))+clamp(vB,.003,.997))/vec2(4.,${REIHEN}.);}
// Farbe und Deckung; die Deckung geht über die Kantenglättung der Grafikkarte, das hält das Laub ruhig
// Übergang zwischen den Stufen: Karte für Karte, Holz als feines Muster
bool fort(){float n=vT.x>6.5&&vT.x<7.5?fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))):vT.y;return n>=vBl.x||n<vBl.y;}
vec4 pflanze(){vec2 g=vB*kn,gx=dFdx(g),gy=dFdy(g);float gross=dot(gx,gx)+dot(gy,gy),flach=abs(gx.x*gy.y-gx.y*gy.x)*2./max(gross,1e-6),mip=max(0.,.5*log2(gross*.5)),rand=exp2(mip)*.8/kn,m=min(mip,3.5);
bool rinde=vT.x>6.5&&vT.x<7.5;vec4 t=texture2D(blaetter,ort(vT.x)),r=texture2D(blaetter,ort(${ZWEIG}.));float a=t.a*(1.+m*fuell),b=r.a*(1.+m*.3),da=clamp((a-schwelle)/max(fwidth(a),.02)+.5,0.,1.),db=clamp((b-.46)/max(fwidth(b),.02)+.5,0.,1.);
if(rinde)return vec4(pow(t.rgb,vec3(2.2)),1.);if(flach<.13||vB.x<rand||vB.x>1.-rand||vB.y>1.-rand)return vec4(0.); // Karte von der Kante gesehen, oder Nachbarkachel
float h=t.g*.5+vT.y*.5;if(da>.3&&h<menge)return vec4(mix(f1,f2,clamp(t.g*.7+vT.y*.6-.15,0.,1.))*(.42+.95*t.r)*mix(.5,1.12,vT.z),da);
if(zweige>.5&&vT.y<.62)return vec4(holz*(.5+.8*r.r),db);return vec4(0.);}
`;
// Für den Schatten genügt der Umriss: ein, höchstens zwei Zugriffe
const UMRISS = `uniform sampler2D blaetter;uniform float menge,schwelle,zweige;varying vec2 vB;varying vec3 vT;
void umriss(){if(vT.x>6.5&&vT.x<7.5)return;float k=floor(vT.x+.5);vec2 u=clamp(vB,.01,.99);if(menge>.001){vec4 t=texture2D(blaetter,(vec2(mod(k,4.),floor(k/4.+.01))+u)/vec2(4.,${REIHEN}.));if(t.a>schwelle*.9&&t.g*.5+vT.y*.5<menge)return;}
if(zweige<.5||vT.y>.62||texture2D(blaetter,(vec2(${ZWEIG % 4}.,${ZWEIG >> 2}.)+u)/vec2(4.,${REIHEN}.)).a<.3)discard;}
`;
export function baumstoff(art, tafel) {
  const A = ARTEN[art] ?? HECKEN[art], stelle = { value: new THREE.Vector2() }, u = { blaetter: { value: tafel }, menge: { value: 1 }, schwelle: { value: .5 }, zweige: { value: A.farbe ? 0 : 1 }, kn: { value: tafel.image.height / REIHEN }, fuell: { value: A.kachel === KIEFER ? .1 : A.licht ? .3 : A.nadel ? .24 : .2 }, f1: { value: F('#fff') }, f2: { value: F('#fff') }, holz: { value: F(A.holz) }, wehen: STURM.zeit, stark: STURM.stark };
  const einbau = (tiefe, blende) => (s) => { if (!tiefe) THREE.Material.prototype.onBeforeCompile.call(null, s); /* Laternen, Nässe, Schnee */ Object.assign(s.uniforms, u, { blende: blende ?? { value: new THREE.Vector4(-2, -1, 1e6, 2e6) }, stelle }); s.vertexShader = 'attribute vec3 teil;varying vec2 vB;varying vec3 vT;varying vec2 vBl;uniform float wehen,stark;uniform vec4 blende;uniform vec2 stelle;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=uv;vT=teil;vBl=vec2(1.,0.);{float q=wehen+position.y*3.;\n#ifdef USE_INSTANCING\nfloat fern=distance(instanceMatrix[3].xz,stelle);vBl=clamp(vec2((fern-blende.x)/(blende.y-blende.x),(fern-blende.z)/(blende.w-blende.z)),0.,1.);\nq+=instanceMatrix[3].x*.31+instanceMatrix[3].z*.23;\n#endif\nfloat w=stark*position.y*position.y;transformed.x+=w*(sin(q*1.1)*.012+sin(q*2.7+teil.y*6.)*.004*step(teil.x,6.5));transformed.z+=w*(cos(q*.9)*.009+sin(q*3.1+teil.y*9.)*.004*step(teil.x,6.5));}'); 
    s.fragmentShader = (tiefe ? UMRISS : TAFEL) + (tiefe ? s.fragmentShader.replace('#include <map_fragment>', 'umriss();') : s.fragmentShader.replace('#include <map_fragment>', 'if(fort())discard;vec4 bl=pflanze();if(bl.a<.12)discard;diffuseColor*=bl;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')); };
  const neu = (blende) => { const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }) /* Deckung nur für die Kanten, die Bildfläche bleibt undurchsichtig */; m.onBeforeCompile = einbau(false, blende); m.customProgramCacheKey = () => 'baum'; return m; }, m = neu(), t = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); t.onBeforeCompile = einbau(true); t.customProgramCacheKey = () => 'baumtiefe';
  return { stoff: m, neu, ort: stelle, tiefe: t, u, stelle(tag) { const l = laubstand(art, tag); u.menge.value = l.menge < .5 ? Math.sqrt(l.menge / 2) : 1 - Math.sqrt((1 - l.menge) / 2); /* Summe zweier Zufälle: gleichmäßig rieseln */ u.schwelle.value = l.schwelle; u.f1.value.copy(l.f1); u.f2.value.copy(l.f2); return l; } };
}
export const STURM = { zeit: { value: 0 }, stark: { value: 1 } };
/** Einzelnes Blatt für Laubfall und Streu */
export function blattform() { const f = new THREE.Shape(); f.moveTo(-.12, 0); f.quadraticCurveTo(-.03, .095, .07, .045); f.lineTo(.125, 0); f.lineTo(.07, -.045); f.quadraticCurveTo(-.03, -.095, -.12, 0); const g = new THREE.ShapeGeometry(f, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getY(i)) * .55 + p.getX(i) ** 2 * 1.5); g.computeVertexNormals(); return g; }
