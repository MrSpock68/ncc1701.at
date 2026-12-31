// Gelände, Kacheln nachladen, Straßen, Bäume, Schilder, Hindernisse.
import { VAR, artVon } from './wald.js';
import * as THREE from 'three';
import { Bau, farbe } from './bau.js';
import { haus, hausEcht, ZIFFERN } from './haus.js';
import * as S from './stoffe.js';
import { aufstellen } from './autobahn.js';
import { lampenStoff } from './licht.js';
const klemme = (v, a, b) => Math.min(b, Math.max(a, v));

const ZELLE = 16;
const F = Object.fromEntries(Object.entries({ asphalt: '#63656a', pflaster: '#8d8880', erde: '#8c7a5c', schotter: '#77706a', kies: '#9b9484', gras: '#7f8f4c', gehweg: '#a5a29b', wasser: '#46544a', ufer: '#6d6a4a', strich: '#e9e9e4', baustelle: '#a88d66',
  beton: '#a9a79f', gelaender: '#70777c', planke: '#b4babd', laerm: '#8fa8bc', laerm2: '#7f9ab0', schiene: '#4c4642', hecke: '#4c6b35', mauer: '#99948a', zaun: '#8b7355', mast: '#888d90', holz: '#80603f', gelb: '#f2c400', notruf: '#e8761a', rot: '#c22f2a', gruen: '#2f9e55', dunkel: '#24282b' }).map(([k, v]) => [k, farbe(v)]));
const RANG = { motorway: 9, motorway_link: 8, trunk: 8, primary: 7, secondary: 6, tertiary: 5, unclassified: 4, residential: 4, living_street: 4, pedestrian: 3, service: 3, track: 2, cycleway: 2, construction: 1 };

const NUMMER = S.nummernStoff(ZIFFERN);

export class Welt {
  constructor(szene) { this.lampenStand = 0; this.szene = szene; this.zellen = new Map(); this.offen = new Map(); this.arten = new Map(); this.reihe = []; this.laedt = 0; this.weite = 1400; }

  async laden(fortschritt) {
    document.fonts?.load?.('700 40px DINish').catch(() => {}); const d = this.d = await (await fetch('./welt/welt.json')).json(); this.leben = []; fetch('./welt/leben.json').then((r) => r.json()).then((l) => { this.leben = l; }).catch(() => {}); fortschritt(.5);
    // Grobe Höhen für die ganze Stadt, die feinen kommen mit den Kacheln
    const roh = atob(d.hoehen), H = this.H = new Float32Array(d.gx * d.gz), _ = this.istFein = new Uint8Array(d.gx * d.gz), G = d.grob, cx = (d.gx - 1) / G + 1, w = (i, j) => { const q = (j * cx + i) * 2; return (roh.charCodeAt(q) | roh.charCodeAt(q + 1) << 8) / 100; }; d.hoehen = null;
    for (let j = 0; j < d.gz; j++) { const b = Math.min(j / G | 0, (d.gz - 1) / G - 1), t = j / G - b; for (let i = 0; i < cx - 1; i++) { const l = w(i, b) * (1 - t) + w(i, b + 1) * t, k = w(i + 1, b) * (1 - t) + w(i + 1, b + 1) * t; for (let u = 0; u < G; u++) H[j * d.gx + i * G + u] = l + (k - l) * u / G; if (i === cx - 2) H[j * d.gx + d.gx - 1] = k; } }
    const lade = new THREE.TextureLoader(), bild = await lade.loadAsync('./welt/boden.jpg'); bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 4; bild.flipY = false; this.bild = bild.image; fortschritt(.7);
    this.fein = new Map(); this.stadt = new Set(d.kacheln); this.bilder = new Map(d.bilder.map((k) => [k, null])); this.lade = lade;
    const stoff = this.fernStoff = S.bodenStoff(bild), je = this.je = d.kachel / d.raster, n1 = je + 1, voll = n1 * n1, rand = this.rand = []; for (let i = 0; i < je; i++) rand.push(i); for (let i = 0; i < je; i++) rand.push(i * n1 + je); for (let i = je; i > 0; i--) rand.push(je * n1 + i); for (let i = je; i > 0; i--) rand.push(i * n1);
    // Drei Feinheiten; eine Schürze am Rand verdeckt Fugen zwischen ihnen. Fern bekommt eigene, kleine Netze.
    this.feinheit = [1, 2].map((s) => this.netzIndex(je, s)); this.boden = [];
    for (let b = 0; b < d.nz; b++) for (let a = 0; a < d.nx; a++) {
      const g = this.gelaende(a, b, G, false), m = new THREE.Mesh(g, stoff); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -2; this.szene.add(m);
      this.boden.push({ m, fern: g, nah: null, k: a + '_' + b, a, b, x: (a + .5) * d.kachel - d.hx, z: (b + .5) * d.kachel - d.hz });
    }
    { // Rand: das Gelände läuft flach weiter, damit die Welt nicht abreißt
      const p = [], no = [], u = [], ix = [], R = 3500, rand = [], n4 = 32 / d.raster;
      for (let i = 0; i < d.gx; i += n4) rand.push([i, 0, 0, -1]); for (let j = 0; j < d.gz; j += n4) rand.push([d.gx - 1, j, 1, 0]);
      for (let i = d.gx - 1; i >= 0; i -= n4) rand.push([i, d.gz - 1, 0, 1]); for (let j = d.gz - 1; j >= 0; j -= n4) rand.push([0, j, -1, 0]); rand.push(rand[0]);
      rand.forEach(([i, j, x, z], q) => { const X = -d.hx + i * d.raster, Z = -d.hz + j * d.raster, h = H[j * d.gx + i], ex = i === 0 ? -1 : i === d.gx - 1 ? 1 : x, ez = j === 0 ? -1 : j === d.gz - 1 ? 1 : z;
        p.push(X, h, Z, X + ex * R, h, Z + ez * R); no.push(0, 1, 0, 0, 1, 0); const U = i / (d.gx - 1), V = j / (d.gz - 1); u.push(U, V, U, V); if (q) ix.push(q * 2 - 2, q * 2, q * 2 - 1, q * 2 - 1, q * 2, q * 2 + 1); });
      this.netz(p, no, u, ix, stoff).frustumCulled = false;
    }
    fortschritt(.8);
  }
  netzIndex(je, s) {
    const n1 = je + 1, voll = n1 * n1, ix = [], rand = []; for (let i = 0; i < je; i++) rand.push(i); for (let i = 0; i < je; i++) rand.push(i * n1 + je); for (let i = je; i > 0; i--) rand.push(je * n1 + i); for (let i = je; i > 0; i--) rand.push(i * n1);
    for (let j = 0; j < je; j += s) for (let i = 0; i < je; i += s) { const q = j * n1 + i; ix.push(q, q + n1 * s, q + s, q + s, q + n1 * s, q + n1 * s + s); } for (let i = 0; i < rand.length; i += s) { const k = (i + s) % rand.length; ix.push(rand[i], rand[k], voll + i, rand[k], voll + k, voll + i); }
    return new THREE.BufferAttribute(new Uint16Array(ix), 1);
  }
  /** Geländenetz einer Kachel; s = nur jeder s-te Punkt, eigen = uv auf das Bodenbild der Gruppe statt auf das der Stadt */
  gelaende(ka, kb, s, eigen) {
    const { d, H } = this, je = this.je / s, n1 = je + 1, voll = n1 * n1, N = voll + je * 4, p = new Float32Array(N * 3), no = new Float32Array(N * 3), u = new Float32Array(N * 2), h = (a, b) => H[Math.min(Math.max(b, 0), d.gz - 1) * d.gx + Math.min(Math.max(a, 0), d.gx - 1)];
    const G = d.gruppe, g0 = (ka / G | 0) * G, h0 = (kb / G | 0) * G, gb = Math.min(G, d.nx - g0) * this.je, gh = Math.min(G, d.nz - h0) * this.je;
    for (let q = 0; q < N; q++) {
      let i, j; if (q < voll) { i = q % n1; j = q / n1 | 0; } else { const r = q - voll, t = r % je; [i, j] = r < je ? [t, 0] : r < 2 * je ? [je, t] : r < 3 * je ? [je - t, je] : [0, je - t]; }
      const I = ka * this.je + i * s, J = kb * this.je + j * s, x = h(I - s, J) - h(I + s, J), z = h(I, J - s) - h(I, J + s), y = 2 * d.raster * s, l = Math.hypot(x, y, z);
      p[q * 3] = -d.hx + I * d.raster; p[q * 3 + 1] = h(I, J) - (q < voll ? 0 : 5); p[q * 3 + 2] = -d.hz + J * d.raster; no[q * 3] = x / l; no[q * 3 + 1] = y / l; no[q * 3 + 2] = z / l;
      u[q * 2] = eigen ? (I - g0 * this.je) / gb : I / (d.gx - 1); u[q * 2 + 1] = eigen ? (J - h0 * this.je) / gh : J / (d.gz - 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(s === 1 ? this.feinheit[1] : (this.fernIndex ??= this.netzIndex(je, 1))); return g;
  }
  /** Gelände einer Kachel mit feinen Feldern: das grobe Netz spart sie aus, dafür stehen dort 8 x 8 kleine */
  feinesGelaende(ka, kb, felder) {
    const g = this.gelaende(ka, kb, 1, true), { d, je } = this, n1 = je + 1, weg = new Set(felder.map(([i, j]) => j * n1 + i)), ix = [], alt = this.feinheit[0].array, P = Array.from(g.attributes.position.array), U = Array.from(g.attributes.uv.array), N = Array.from(g.attributes.normal.array), D = .25, s = d.raster / 8;
    for (let k = 0; k < alt.length; k += 6) if (k >= je * je * 6 || !weg.has(alt[k])) for (let q = 0; q < 6; q++) ix.push(alt[k + q]);
    for (const [i, j, h] of felder) { const o = P.length / 3, q = j * n1 + i, x0 = P[q * 3], z0 = P[q * 3 + 2], u0 = U[q * 2], v0 = U[q * 2 + 1], du = U[(q + 1) * 2] - u0, dv = U[(q + n1) * 2 + 1] - v0; h.forEach((y, n) => { const a = n % 9, b = n / 9 | 0, x = x0 + a * s, z = z0 + b * s, nx = this.hoehe(x - D, z) - this.hoehe(x + D, z), nz = this.hoehe(x, z - D) - this.hoehe(x, z + D), l = Math.hypot(nx, nz, 2 * D); P.push(x, y / 100, z); N.push(nx / l, 2 * D / l, nz / l); U.push(u0 + du * a / 8, v0 + dv * b / 8); if (a < 8 && b < 8) ix.push(o + n, o + n + 9, o + n + 1, o + n + 1, o + n + 9, o + n + 10); }); }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); e.setIndex(ix); e.userData.fein = true; g.dispose(); return e;
  }
  /** feine Höhen einer Kachel einsetzen (Format siehe packen() im Konverter) */
  hoehenEin(k, t, f) {
    const [a, b] = k.split('_').map(Number), { d, H, je } = this, r = atob(t); let q = 0, erst = 0;
    for (let j = 0; j <= je; j++) { let v = erst; for (let i = 0; i <= je; i++) { const c = r.charCodeAt(q++); if (c) v += c - 128; else { v = r.charCodeAt(q) | r.charCodeAt(q + 1) << 8; q += 2; } if (!i) erst = v; H[(b * je + j) * d.gx + a * je + i] = v / 20; } }
    for (const [i, j, h] of f ?? []) { const n = (b * je + j) * d.gx + a * je + i; this.fein.set(n, Float32Array.from(h, (v) => v / 100)); this.istFein[n] = 1; }
  }
  inStadt(x, z) { const { d } = this; return this.stadt.has(Math.floor((x + d.hx) / d.kachel) + '_' + Math.floor((z + d.hz) / d.kachel)); }
  nachbarn(k) { const [a, b] = k.split('_').map(Number), l = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) { const n = (a + i) + '_' + (b + j); if (this.stadt.has(n)) l.push(n); } return l; }
  /** Sind alle Kacheln im Umkreis fertig gebaut? Liefert den Anteil 0..1 */
  bereit(x, z, r) { let n = 0, f = 0; for (const b of this.boden) if (this.stadt.has(b.k) && Math.hypot(b.x - x, b.z - z) < r) { n++; if (this.offen.get(b.k)?.gruppe) f++; } return n ? f / n : 1; }
  netz(p, n, u, ix, stoff) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, stoff); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -2; this.szene.add(m); return m;
  }

  /** Höhe in einem feinen Feld (8 x 8 Teile, Stufen an der Stadtmauer) */
  feinHoehe(f, a, b) { const u = Math.min(a * 8, 7.999), v = Math.min(b * 8, 7.999), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * 9 + i; return p + q <= 1 ? f[k] + (f[k + 1] - f[k]) * p + (f[k + 9] - f[k]) * q : f[k + 10] + (f[k + 9] - f[k + 10]) * (1 - p) + (f[k + 1] - f[k + 10]) * (1 - q); }
  hoehe(x, z) {
    const { d, H } = this, u = Math.min(Math.max((x + d.hx) / d.raster, 0), d.gx - 1.001), v = Math.min(Math.max((z + d.hz) / d.raster, 0), d.gz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * d.gx + i; if (this.istFein[q]) return this.feinHoehe(this.fein.get(q), a, b);
    return a + b <= 1 ? H[q] + (H[q + 1] - H[q]) * a + (H[q + d.gx] - H[q]) * b : H[q + d.gx + 1] + (H[q + d.gx] - H[q + d.gx + 1]) * (1 - a) + (H[q + 1] - H[q + d.gx + 1]) * (1 - b);
  }
  /** Punkt o mindestens r Meter von Hauswänden wegschieben, Hecken und Geländer zählen nicht; liefert, ob etwas im Weg war */
  wandabstand(o, r, y) {
    let da = false; for (let k = 0; k < 3; k++) { let n = false; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { if ((i || j) && k) continue; for (const e of this.zellen.get(this.schluessel(o.x + i * r, o.z + j * r)) ?? []) { if (e.deck || e.bahn || e.hecke || e.zaun || e.planke || e.r || e.innen || y > e.oben + .25 || y < e.unten) continue; const dx = e.bx - e.ax, dz = e.bz - e.az, t = Math.min(1, Math.max(0, ((o.x - e.ax) * dx + (o.z - e.az) * dz) / (dx * dx + dz * dz || 1))), qx = o.x - e.ax - dx * t, qz = o.z - e.az - dz * t, q = Math.hypot(qx, qz); if (q < r - 1e-4 && q > 1e-5) { o.x += qx / q * (r - q); o.z += qz / q * (r - q); n = da = true; } } } if (!n) break; } return da;
  }
  /** Freier Blick von a nach b, was Vordächer angeht: Anteil 0..1 */
  vordachfrei(a, b) {
    let frei = 1; for (const e of this.offen.values()) for (const [x, y, z, w] of e.vordach ?? []) { if (Math.abs(x - a.x) > 9 || Math.abs(z - a.z) > 9 || Math.abs(y - a.y) > 7) continue; const S = Math.sin(w), C = Math.cos(w), lok = (p) => [(p.x - x) * C - (p.z - z) * S, p.y - y, (p.x - x) * S + (p.z - z) * C], A = lok(a), B = lok(b), M = [1.1, .3, .72]; let t0 = 0, t1 = 1; for (let i = 0; i < 3; i++) { const d = B[i] - A[i]; if (Math.abs(d) < 1e-6) { if (Math.abs(A[i]) > M[i]) t0 = 2; continue; } const u = (-M[i] - A[i]) / d, v = (M[i] - A[i]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t0 <= t1 && t0 < frei) frei = t0; } return frei;
  }
  /** Boden unter den Füßen: Gelände oder Brücke, die nicht höher als eine Stufe über y liegt */
  grund(x, z, y = 1e9) {
    let h = this.hoehe(x, z);
    for (const e of this.zellen.get(this.schluessel(x, z)) ?? []) if (e.deck) {
      const dx = e.bx - e.ax, dz = e.bz - e.az, t = ((x - e.ax) * dx + (z - e.az) * dz) / (dx * dx + dz * dz || 1); if (t < -.02 || t > 1.02) continue;
      const q = Math.hypot(e.ax + dx * t - x, e.az + dz * t - z), o = e.ah + (e.bh - e.ah) * t; if (q < e.w && o < y + 1.3 && o > h) h = o;
    }
    return h;
  }
  /** Liegt hier eine Brückenplatte ungefähr auf Höhe y? */
  aufPlatte(x, z, y) { return (this.zellen.get(this.schluessel(x, z)) ?? []).some((e) => { if (!e.deck) return false; const dx = e.bx - e.ax, dz = e.bz - e.az, t = ((x - e.ax) * dx + (z - e.az) * dz) / (dx * dx + dz * dz || 1); return t > -.02 && t < 1.02 && Math.hypot(e.ax + dx * t - x, e.az + dz * t - z) < e.w && Math.abs(e.ah + (e.bh - e.ah) * t - y) < .5; }); }
  schluessel(x, z) { return Math.floor(x / ZELLE) * 4096 + Math.floor(z / ZELLE); }
  eintragen(e, k, rand = 1) {
    for (let x = Math.floor((Math.min(e.ax, e.bx) - rand) / ZELLE); x <= Math.floor((Math.max(e.ax, e.bx) + rand) / ZELLE); x++) for (let z = Math.floor((Math.min(e.az, e.bz) - rand) / ZELLE); z <= Math.floor((Math.max(e.az, e.bz) + rand) / ZELLE); z++) {
      const s = x * 4096 + z; let l = this.zellen.get(s); if (!l) this.zellen.set(s, l = []); l.push(e); k.zellen.add(s);
    }
    e.k = k;
  }
  /** Autobahn unter den Füßen? Liefert Richtung nach außen und wie tief man drinsteht, sonst null */
  bahn(x, z, y) {
    let best = null; for (const e of this.zellen.get(this.schluessel(x, z)) ?? []) {
      if (!e.bahn) continue; const dx = e.bx - e.ax, dz = e.bz - e.az, t = ((x - e.ax) * dx + (z - e.az) * dz) / (dx * dx + dz * dz || 1); if (t < -.02 || t > 1.02) continue; const qx = x - e.ax - dx * t, qz = z - e.az - dz * t, q = Math.hypot(qx, qz), tief = e.r - q;
      if (tief > 0 && Math.abs(y - (e.ah + (e.bh - e.ah) * t)) < 2 && (!best || tief > best.tief)) best = { tief, x: qx / (q || 1), z: qz / (q || 1) };
    } return best;
  }
  bahnEin(e, art, b, k, decks) {
    const anfahrt = art === 'motorway_link' && !decks ? this.d.karte.filter(([r, , c]) => { if (r >= 8) return false; const o = c.box ??= c.reduce((m, v, i) => (i & 1 ? [m[0], Math.min(m[1], v), m[2], Math.max(m[3], v)] : [Math.min(m[0], v), m[1], Math.max(m[2], v), m[3]]), [1e9, 1e9, -1e9, -1e9]); for (let i = 0; i < k.length; i += 2) if (k[i] > o[0] - 40 && k[i] < o[2] + 40 && k[i + 1] > o[1] - 40 && k[i + 1] < o[3] + 40) return true; return false; }) : [];
    const frei = (x, z) => anfahrt.every(([, , c]) => { for (let i = 0; i < c.length - 2; i += 2) { const dx = c[i + 2] - c[i], dz = c[i + 3] - c[i + 1], t = Math.min(1, Math.max(0, ((x - c[i]) * dx + (z - c[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(c[i] + dx * t - x, c[i + 1] + dz * t - z) < b / 2 + 6) return false; } return true; });
    for (let i = 0; i < k.length / 2 - 1; i++) { // in kurzen Stücken; an Kreuzungen mit normalen Straßen bleibt die Auffahrt offen
      const [ax, az, bx, bz] = k.slice(i * 2, i * 2 + 4), n = art === 'motorway' || decks ? 1 : Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 5)); for (let s = 0; s < n; s++) { const p = (t) => [ax + (bx - ax) * t, az + (bz - az) * t], [x0, z0] = p(s / n), [x1, z1] = p((s + 1) / n); if (!frei(x0, z0) || !frei(x1, z1)) continue; const L = Math.hypot(x1 - x0, z1 - z0) * .06, h0 = this.hoehe(x0, z0), h1 = this.hoehe(x1, z1); this.eintragen({ bahn: true, ax: x0, az: z0, bx: x1, bz: z1, r: b / 2 + .9, ah: decks ? decks[i] : Math.max(h0, h1 - L), bh: decks ? decks[i + 1] : Math.max(h1, h0 - L) }, e, b / 2 + 1); }
    }
  }
  /** Kreis aus Wänden und Stämmen herausschieben; liefert die Stoßrichtung oder null */
  stoss(o, r, y) {
    let n = null;
    for (const e of this.zellen.get(this.schluessel(o.x, o.z)) ?? []) {
      if (e.deck || e.bahn || y > e.oben || y < e.unten) continue;
      const dx = e.bx - e.ax, dz = e.bz - e.az, t = Math.min(1, Math.max(0, ((o.x - e.ax) * dx + (o.z - e.az) * dz) / (dx * dx + dz * dz || 1)));
      const qx = o.x - e.ax - dx * t, qz = o.z - e.az - dz * t, q = Math.hypot(qx, qz), R = r + (e.r ?? 0);
      if (e.innen && q < R) { // Brückengeländer halten nur von der Fahrbahn aus; von draußen darf man zurück und wird sanft hineingeschoben
        const v = qx * e.innen[0] + qz * e.innen[1]; if (v < 0) continue; if (R - q > .42) { o.x += e.innen[0] * .12; o.z += e.innen[1] * .12; continue; }
      }
      if (q < R && q > 1e-5) { o.x += qx / q * (R - q); o.z += qz / q * (R - q); n = { x: qx / q, z: qz / q }; }
    }
    return n;
  }
  /** Wie weit ist die Sicht von a nach b frei (0..1)? Für die Kamera. */
  sicht(a, b) {
    let frei = 1; const l = Math.hypot(b.x - a.x, b.z - a.z), gesehen = new Set();
    for (let s = 0; s <= l + 4; s += 4) for (const e of this.zellen.get(this.schluessel(a.x + (b.x - a.x) * Math.min(1, s / (l || 1)), a.z + (b.z - a.z) * Math.min(1, s / (l || 1)))) ?? []) {
      if (e.deck || e.bahn || e.planke || e.r || e.hecke || e.zaun || gesehen.has(e)) continue; gesehen.add(e);
      const rx = b.x - a.x, rz = b.z - a.z, sx = e.bx - e.ax, sz = e.bz - e.az, n = rx * sz - rz * sx; if (Math.abs(n) < 1e-6) continue;
      const t = ((e.ax - a.x) * sz - (e.az - a.z) * sx) / n, u = ((e.ax - a.x) * rz - (e.az - a.z) * rx) / n;
      if (t > 0 && t < frei && u >= 0 && u <= 1 && a.y + (b.y - a.y) * t < e.oben + 1) frei = t;
    }
    return frei;
  }

  /** Steht zwischen a und b ein Geländer oder eine Leitplanke? */
  planke_(a, b) {
    const l = Math.hypot(b.x - a.x, b.z - a.z), rx = b.x - a.x, rz = b.z - a.z; for (let s = 0; s <= l + 4; s += 4) { const f = Math.min(1, s / (l || 1)); for (const e of this.zellen.get(this.schluessel(a.x + rx * f, a.z + rz * f)) ?? []) {
      if (!e.planke || e.poller || e.r || a.y + 1 < e.unten || a.y > e.oben) continue; const sx = e.bx - e.ax, sz = e.bz - e.az, n = rx * sz - rz * sx; if (Math.abs(n) < 1e-6) continue; const t = ((e.ax - a.x) * sz - (e.az - a.z) * sx) / n, u = ((e.ax - a.x) * rz - (e.az - a.z) * rx) / n; if (t > 0 && t < 1 && u >= 0 && u <= 1) return true;
    } } return false;
  }

  schritt(x, z, zeit = 40) { // zeit = ms, die pro Bild zum Bauen da sind
    // Laden (mit einem Ring Vorsprung, weil Wege über den Kachelrand laufen) → Höhen einsetzen → bauen, sobald die Nachbarn da sind
    let naechste = null; for (const b of this.boden) {
      const q = b.q = Math.hypot(b.x - x, b.z - z), e = this.offen.get(b.k); b.m.visible = q < this.weite + 900;
      if (!e) { if (q < this.weite + 740 && this.stadt.has(b.k) && (!naechste || q < naechste.q)) naechste = b; }
      else if (q > this.weite + 1300 && (e.gruppe || !e.arbeit)) this.raus(b.k, e);
      if (b.nah && b.m.geometry === b.nah) { const f = this.feinheit[Math.max(Math.abs(b.x - x), Math.abs(b.z - z)) < 706 ? 0 : 1]; if (!b.nah.userData.fein && b.nah.index !== f) b.nah.setIndex(f); }
    }
    if (naechste && this.laedt < 6) {
      const k = naechste.k, e = { k, zellen: new Set(), adr: [], gruppe: null }; this.offen.set(k, e); this.laedt++;
      const bild = this.bildFuer(...k.split('_').map(Number)).catch(() => 0); /* Bodenbild zuerst, damit feines Gelände und Bild zusammen erscheinen */ fetch(`./welt/k_${k}.json`).then((r) => r.json()).then(async (j) => { await bild; if (this.offen.get(k) !== e) return; if (j.H) this.hoehenEin(k, j.H, j.f); j.H = null; e.j = j; this.reihe.push(e); }, () => this.offen.delete(k)).finally(() => this.laedt--);
    }
    if (!this.arbeit && this.reihe.length) {
      const weg = (e) => { const [a, b] = e.k.split('_').map(Number); return this.boden[b * this.d.nx + a].q; }; this.reihe = this.reihe.filter((e) => this.offen.get(e.k) === e).sort((a, b) => weg(a) - weg(b));
      const i = this.reihe.findIndex((e) => weg(e) < this.weite + 200 && this.nachbarn(e.k).every((n) => { const o = this.offen.get(n); return o && (o.j || o.gruppe); })); if (i >= 0) { const [e] = this.reihe.splice(i, 1), j = e.j; e.arbeit = true; this.arbeit = this.bauen(e, j); }
    }
    for (const ende = performance.now() + zeit; this.arbeit && performance.now() < ende;) if (this.arbeit.next().done) this.arbeit = null;
  }
  get fertig() { return this.offen.size > 0 && !this.laedt && !this.arbeit && !this.reihe.some((e) => { const [a, b] = e.k.split('_').map(Number); return this.boden[b * this.d.nx + a].q < this.weite; }); }
  raus(k, e) {
    const [a, b] = k.split('_').map(Number), t = this.boden[b * this.d.nx + a]; if (t.nah) { t.m.geometry = t.fern; t.m.material = this.fernStoff; t.nah.dispose(); t.nah = null; }
    for (const w of e.waelder ?? []) this.baeume.weg(w);
    if (e.gruppe) this.szene.remove(e.gruppe); e.gruppe?.traverse((o) => { if (o.userData.eigen) { o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); else if (o.geometry && !o.userData.geteilt) o.geometry.dispose(); });
    for (const s of e.zellen) { const l = this.zellen.get(s)?.filter((q) => q.k !== e); if (l?.length) this.zellen.set(s, l); else this.zellen.delete(s); }
    this.offen.delete(k); if (e.lampen?.length) this.lampenStand++;
  }

  /** Gehweg unter der Fahrbahn; wo er nicht weitergeht, läuft er im Bogen aus. ende: Anfang links, rechts, Ende links, rechts */
  gehsteig(bau, k, b, ende) {
    const W = 1.7, n = k.length / 2; if (!ende) return this.band(bau, k, b + 2 * W, F.gehweg, false); const L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(k[i * 2] - k[i * 2 - 2], k[i * 2 + 1] - k[i * 2 - 1])); const l = L[n - 1], S = new Set(L);
    if (ende & 3) for (const d of [.12, .4, .85, 1.7]) if (d < l) S.add(d); if (ende & 12) for (const d of [.12, .4, .85, 1.7]) if (d < l) S.add(l - d);
    const s = [...S].sort((a, c) => a - c).filter((v, i, a) => !i || v - a[i - 1] > .03), aus = []; for (const v of s) { let i = 0; while (i < n - 2 && L[i + 1] < v) i++; const t = (v - L[i]) / (L[i + 1] - L[i] || 1); aus.push(k[i * 2] + (k[i * 2 + 2] - k[i * 2]) * t, k[i * 2 + 1] + (k[i * 2 + 3] - k[i * 2 + 1]) * t); }
    const bogen = (d) => (d >= W ? 1 : Math.sqrt(1 - (1 - Math.max(0, d) / W) ** 2)), breit = (v, q) => b / 2 + W * Math.min(ende & (1 << q) ? bogen(v) : 1, ende & (4 << q) ? bogen(l - v) : 1); this.band(bau, aus, b + 2 * W, F.gehweg, false, undefined, false, (v) => [breit(v, 0), breit(v, 1)]);
  }
  /** Dreieck auf dem Gelände; auf krummem Boden geteilt, bis es überall aufliegt */
  haften(bau, a, b, c, f, tiefe = 0) {
    const m = (p, q) => { const x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2; return [x, this.hoehe(x, z) + .03, z]; }, u = m(a, b), v = m(b, c), w = m(c, a), ab = (p, q, r) => Math.abs((p[1] + q[1]) / 2 - r[1]); if (tiefe > 3 || Math.max(ab(a, b, u), ab(b, c, v), ab(c, a, w)) < .025) return bau.dreieck(a, b, c, f);
    this.haften(bau, a, u, w, f, tiefe + 1); this.haften(bau, u, b, v, f, tiefe + 1); this.haften(bau, w, v, c, f, tiefe + 1); this.haften(bau, u, v, w, f, tiefe + 1);
  }
  band(bau, k, b, f, rueck, decks, wasser, seiten) { // Band, das dem Gelände folgt; Wasser liegt quer waagerecht
    const p = [], n = k.length / 2, krumm = !decks && !wasser && b > 1; let hn = [], weg = 0, quer = 0;
    for (let i = 0; i < n - 1; i++) {
      const ax = k[i * 2], az = k[i * 2 + 1], bx = k[i * 2 + 2], bz = k[i * 2 + 3], l = Math.hypot(bx - ax, bz - az); let t = Math.max(1, Math.ceil(l / (wasser ? 1.5 : b > 1 ? 3 : 4))); if (krumm && l > 1.2) { const nx = -(bz - az) / l * b / 2, nz = (bx - ax) / l * b / 2, h = (u, v) => this.hoehe(ax + (bx - ax) * u + nx * v, az + (bz - az) * u + nz * v); let ab = 0; for (let j = 0; j < t; j++) for (const v of [-1, 0, 1]) ab = Math.max(ab, Math.abs(h((j + .5) / t, v) - (h(j / t, v) + h((j + 1) / t, v)) / 2)); if (ab > .035) t = Math.max(t, Math.ceil(l / .9)); quer = Math.max(quer, Math.abs(h(.5, 0) - (h(.5, -1) + h(.5, 1)) / 2), Math.abs(h(.5, .5) - (h(.5, 0) + h(.5, 1)) / 2), Math.abs(h(.5, -.5) - (h(.5, 0) + h(.5, -1)) / 2)); }
      for (let s = 0; s < t; s++) { p.push([ax + (bx - ax) * s / t, az + (bz - az) * s / t]); if (decks) hn.push(decks[i] + (decks[i + 1] - decks[i]) * s / t); }
    }
    p.push([k[n * 2 - 2], k[n * 2 - 1]]); if (decks) hn.push(decks[n - 1]);
    const m = quer > .035 ? Math.max(3, Math.ceil(b / 1)) : Math.max(b > 2 ? 2 : 1, Math.ceil(b / 2.8)); let vor = null; const reihen = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[Math.max(i - 1, 0)], q = p[i], c = p[Math.min(i + 1, p.length - 1)]; let x1 = q[0] - a[0], z1 = q[1] - a[1], x2 = c[0] - q[0], z2 = c[1] - q[1]; const l1 = Math.hypot(x1, z1), l2 = Math.hypot(x2, z2);
      if (l1) { x1 /= l1; z1 /= l1; } if (l2) { x2 /= l2; z2 /= l2; } let x = x1 + x2, z = z1 + z2; const l = Math.hypot(x, z) || 1; x /= l; z /= l;
      weg += l1; const g = b / 2 / Math.max(.6, l1 && l2 ? x * x1 + z * z1 : 1), r = [], [ga, gb] = seiten?.(weg).map((v) => v * g / (b / 2)) ?? [g, g];
      for (let s = 0; s <= m; s++) { const o = -ga + (ga + gb) * s / m, X = q[0] - z * o, Z = q[1] + x * o; r.push([X, decks ? Math.max(hn[i], this.hoehe(X, Z)) : this.hoehe(X, Z) + .03, Z]); }
      if (wasser) { const h = Math.max(...r.map((v) => v[1])); for (const v of r) v[1] = h; } reihen.push(r);
    }
    const N = reihen.map((r, i) => { const a = reihen[Math.max(0, i - 1)], c = reihen[Math.min(reihen.length - 1, i + 1)], h = m >> 1, u = [c[h][0] - a[h][0], c[h][1] - a[h][1], c[h][2] - a[h][2]], q = [r[m][0] - r[0][0], r[m][1] - r[0][1], r[m][2] - r[0][2]]; let n = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l * (n[1] < 0 ? -1 : 1)); return n[1] > .2 ? n : [0, 1, 0]; }); // eine Normale je Querreihe, sonst sieht man jedes Dreieck
    reihen.forEach((r, i) => { if (vor) for (let s = 0; s < m; s++) { bau.viereck(r[s], vor[s], vor[s + 1], r[s + 1], f); const o = bau.n.length - 18, A = N[i], B = N[i - 1]; [A, B, B, A, B, A].forEach((n, j) => { for (let d = 0; d < 3; d++) bau.n[o + j * 3 + d] = n[d]; }); } vor = r; });
    if (rueck) for (const [q, r] of [[p[0], reihen[0]], [p.at(-1), reihen.at(-1)]].filter((_, i) => rueck === true || rueck[i])) for (let i = 0; i < 18; i++) { // runde Enden schließen Kreuzungen
      const e = (w) => { const X = q[0] + Math.cos(w) * b / 2, Z = q[1] + Math.sin(w) * b / 2; return [X, this.hoehe(X, Z) + .03, Z]; }, w = i * Math.PI / 9; bau.dreieck([q[0], this.hoehe(q[0], q[1]) + .03, q[1]], e(w + Math.PI / 9), e(w), f);
    }
    return reihen;
  }

  *bauen(e, j) { // gibt zwischendurch die Kontrolle ab, damit das Bild flüssig bleibt
    let takt = 0; const g = new THREE.Group(), wand = new Bau(true), dach = new Bau(), glatt = new Bau(), nummer = new Bau(true), unter = new Bau(), weg = new Bau(), erde = new Bau(), strich = new Bau(), beton = new Bau(), hoch = new Bau(), deck = new Bau();
    const dazu = (b, stoff, schatten, ordnung = 0) => { const q = b.geometrie(); if (!q) return; const m = new THREE.Mesh(q, stoff); m.castShadow = schatten; m.receiveShadow = true; m.renderOrder = ordnung; m.matrixAutoUpdate = false; g.add(m); };
    e.plan = new Path2D(); const stein = new Bau();
    for (const h of j.g) {
      for (let i = 0; i < h[0].length; i += 2) e.plan[i ? 'lineTo' : 'moveTo'](h[0][i], h[0][i + 1]); e.plan.closePath();
      haus(h, { wand, dach, glatt }, (ax, az, bx, bz, oben) => this.eintragen({ ax, az, bx, bz, oben }, e, 2));
      if (++takt % 8 === 0) yield; if (h[8]) { const [s, n] = h[8].split('|'); e.adr.push([h[0][0], h[0][1], s, n]); }
    }
    const [ka, kb] = e.k.split('_').map(Number), x0 = ka * this.d.kachel - this.d.hx, z0 = kb * this.d.kachel - this.d.hz;
    for (const h of j.h ?? []) {
      if (++takt % 8 === 0) yield;
      hausEcht(h, x0, z0, { wand, dach, glatt, nummer, stein, vordach: e.vordach ??= [] }, (ax, az, bx, bz, oben) => this.eintragen({ ax, az, bx, bz, oben }, e, 2), (x, z) => this.hoehe(x, z), (x, z, unten, oben) => this.eintragen({ planke: true, ax: x, az: z, bx: x, bz: z, r: .08, unten, oben }, e));
      h[3].forEach((i, n) => e.plan[n ? 'lineTo' : 'moveTo'](x0 + h[0][i * 3] / 20, z0 + h[0][i * 3 + 1] / 20)); e.plan.closePath(); if (h[7]) { const i = h[3][0] * 3, [s, n] = h[7].split('|'); e.adr.push([x0 + h[0][i] / 20, z0 + h[0][i + 1] / 20, s, n]); }
    }
    // Wege von unten nach oben: Bach, Gehweg, Erde, Asphalt, Striche
    for (const [a, b, k] of j.z) if (a === 'bach') this.band(unter, k, b + 1.1, F.ufer, true); for (const [a, b, k] of j.z) if (a === 'bach') this.band(unter, k, b, F.wasser, true, undefined, true);
    for (const [, b, , geh, , k] of j.s) if (geh & 1) this.gehsteig(unter, k, b, geh >> 3); // ohne runde Enden, sonst ragt der Gehweg über die Querstraße
    for (const [art, b, belag, ende, , k, decks] of [...j.s].sort((p, q) => (RANG[p[0]] ?? 1) + (p[2] ? 0 : .5) - (RANG[q[0]] ?? 1) - (q[2] ? 0 : .5))) {
      if (++takt % 3 === 0) yield; if (art === 'motorway' || art === 'motorway_link') this.bahnEin(e, art, b, k, decks);
      const f = art === 'construction' ? F.baustelle : [F.asphalt, F.pflaster, F.erde, F.schotter, F.kies, F.gras][belag];
      if (!decks) { this.band(belag > 1 ? erde : (RANG[art] ?? 1) < 3 ? unter : weg, k, b, f, art !== 'rail' && [!(ende & 2), !(ende & 4)]); if (art === 'rail') this.gleis(hoch, k, undefined, j.s); continue; }
      // Belag: 6 cm über der Platte, zu den Enden hin auslaufend. Gezeichnet und befahren wird dieselbe Höhe, sonst versinken die Räder
      const lage = [0]; for (let i = 2; i < k.length; i += 2) lage.push(lage.at(-1) + Math.hypot(k[i] - k[i - 2], k[i + 1] - k[i - 1])); const belagh = decks.map((h, i) => h + .06 * Math.min(1, Math.min(lage[i], lage.at(-1) - lage[i]) / 4));
      // Wo die Platte auf festem Boden aufliegt, kann eine Geländespitze durchragen: dort das Gelände mit Asphalt übermalen
      if (art !== 'rail') for (let i = 0; i < k.length / 2 - 1; i++) { const L = lage[i + 1] - lage[i], t = Math.max(1, Math.ceil(L / 2)), p = (s) => [k[i * 2] + (k[i * 2 + 2] - k[i * 2]) * s / t, k[i * 2 + 1] + (k[i * 2 + 3] - k[i * 2 + 1]) * s / t]; for (let s = 0; s < t; s++) { const m = p(s + .5), h = decks[i] + (decks[i + 1] - decks[i]) * (s + .5) / t, w = Math.atan2(p(1)[0] - p(0)[0], p(1)[1] - p(0)[1]); if ([-1, 0, 1].some((q) => this.hoehe(m[0] + Math.cos(w) * q * b / 2, m[1] - Math.sin(w) * q * b / 2) > h - .3)) this.band(weg, [...p(s), ...p(s + 1)], b, f, false); } }
      const ueber = (w) => b / 2 + .3 * Math.min(1, Math.max(0, Math.min(w, lage.at(-1) - w)) / 3), r = this.band(deck, k, b + .6, f, false, belagh, false, art === 'rail' || lage.at(-1) < 6 ? undefined : (w) => [ueber(w), ueber(w)]), n = r[0].length - 1, spur = { motorway: [-1.875, 1.875], primary: [0], secondary: [0], tertiary: [0] }[art];
      if (spur) for (const o of spur) for (let i = 1; i < r.length; i += 2) { const q = (z, v) => { const a = r[z][0], c = r[z][n], t = (o + v) / Math.hypot(c[0] - a[0], c[2] - a[2]) + .5; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + .025, a[2] + (c[2] - a[2]) * t]; }; deck.viereck(q(i, -.07), q(i - 1, -.07), q(i - 1, .07), q(i, .07), F.strich); }
      for (let i = 1; i < r.length; i++) for (const [s, v] of [[0, 1], [n, -1]]) {
        const p = r[i - 1][s], q = r[i][s], P = [p[0], p[1] - .7, p[2]], Q = [q[0], q[1] - .7, q[2]]; if (v > 0) hoch.viereck(P, Q, q, p, F.beton); else hoch.viereck(Q, P, p, q, F.beton);
        if (s === 0) for (let c = 0; c < n; c++) { const u = (w) => [w[0], w[1] - .7, w[2]]; hoch.viereck(u(r[i - 1][c]), u(r[i][c]), u(r[i][c + 1]), u(r[i - 1][c + 1]), F.beton); }
      }
      for (let i = 0; i < k.length / 2 - 1; i++) this.eintragen({ deck: true, ax: k[i * 2], az: k[i * 2 + 1], bx: k[i * 2 + 2], bz: k[i * 2 + 3], ah: belagh[i], bh: belagh[i + 1], w: b / 2 + .3 }, e, b);
      if (art === 'rail') this.gleis(hoch, k, decks);
    }
    dazu(stein, S.BRUCH, true); const mauer = new Bau(); for (const [art, x, z, w, br, unten, oben] of j.q ?? []) { // Brücken stehen auf Pfeilern und Widerlagern
      const c = Math.cos(w), s = Math.sin(w), H = oben - unten, an = (l, q) => [x + c * l + s * q, z - s * l + c * q], teil = (bau, l, q, y, bx, by, bz, f) => { const [X, Z] = an(l, q); bau.kasten(X, y, Z, bx, by, bz, w, f); };
      if (art === 0) { teil(mauer, 0, 0, unten, 1.5, H - .9, br - 1, [1, 1, 1]); for (const q of [-1, 1]) teil(hoch, 0, q * (br - .8) / 2, unten, 1.8, H, .9, F.beton); teil(hoch, 0, 0, oben - .95, 1.9, .95, br, F.beton); teil(hoch, 0, 0, unten, 1.9, 1.5, br, F.beton); } // Ziegel im Betonrahmen
      else { const d = Math.max(.7, Math.min(1.5, H * .1)), n = br > 5 ? 2 : 1; for (let i = 0; i < n; i++) teil(hoch, 0, n < 2 ? 0 : (i - .5) * (br - d), unten, d, H, d, F.beton); teil(hoch, 0, 0, oben - .9, d * 1.25, .9, br + .4, F.beton); teil(hoch, 0, 0, unten, d * 2, 1.35, n < 2 ? d * 2 : br + 1, F.beton); }
      const [ax, az] = an(0, -br / 2), [bx, bz] = an(0, br / 2); this.eintragen({ planke: true, ax, az, bx, bz, unten: unten - 2, oben: oben - .5 }, e, 2);
    } dazu(mauer, S.ZIEGEL, true);
    for (const t of j.t ?? []) t[6] ? this.steinbogen(g, beton, e, t) : this.tunnel(g, beton, e, t);
    for (const k of j.a ?? []) { // asphaltierte Zwickel und Ecken
      const v = []; for (let i = 0; i < k.length; i += 2) v.push(new THREE.Vector2(k[i], k[i + 1])); const h = v.map((p) => [p.x, this.hoehe(p.x, p.y) + .03, p.y]); let t; try { t = THREE.ShapeUtils.triangulateShape(v, []); } catch { continue; }
      for (let [a, b, c] of t) { if ((v[b].x - v[a].x) * (v[c].y - v[a].y) - (v[b].y - v[a].y) * (v[c].x - v[a].x) > 0) [b, c] = [c, b]; this.haften(weg, h[a], h[b], h[c], F.asphalt); }
    }
    yield; for (const [ax, az, bx, bz] of j.w) this.band(strich, [ax, az, bx, bz], .14, F.strich, false); for (let i = 0; i < (j.p?.length ?? 0); i += 4) this.band(strich, j.p.slice(i, i + 4), .1, F.strich, false);
    e.netz = j.v ?? []; if (j.c) { const n = j.c.length / 5, c = e.autos = new Float32Array(n * 8), park = e.parkart = new Uint8Array(n), [a, b] = e.k.split('_').map(Number), x0 = a * this.d.kachel - this.d.hx, z0 = b * this.d.kachel - this.d.hz; for (let i = 0; i < n; i++) { const [t, f, X, Z, r] = j.c.slice(i * 5, i * 5 + 5), x = x0 + X / 10, z = z0 + Z / 10, w = r / 100, S = Math.sin(w), C = Math.cos(w), H = (l, q) => this.hoehe(x + S * l + C * q, z + C * l - S * q), v = H(1.4, 0), h = H(-1.4, 0), li = H(0, .75), re = H(0, -.75); park[i] = t / 10 | 0; c.set([t % 10, f, x, z, w, (v + h + li + re) / 4 + .03, -Math.atan2(v - h, 2.8), Math.atan2(li - re, 1.5)], i * 8); } } // geparkte Autos stehen, wie der Boden es will
    yield; for (const [a, k] of j.l ?? []) this.planke(a === 2 ? beton : hoch, e, a, k);
    e.durchgaenge = []; for (const [, b, belag, , , k, decks] of j.s) if (belag !== 5 && !decks) for (let i = 0; i < k.length - 2; i += 2) e.durchgaenge.push([k[i], k[i + 1], k[i + 2] - k[i], k[i + 3] - k[i + 1], b / 2 + .25]);
    e.wegstuecke = []; for (const [art, b, belag, geh, , k] of j.s) if (belag !== 5) for (let i = 0; i < k.length - 2; i += 2) e.wegstuecke.push([k[i], k[i + 1], k[i + 2] - k[i], k[i + 3] - k[i + 1], b / 2 + .22 + (geh & 1 ? 1.7 : 0)]); e.hecken = []; const kerne = S.HECKENSTOFF.map(() => new Bau()); for (const [a, h, k, sorte] of j.z) if (a === 'hedge') { const s = sorte ?? Math.abs(Math.round(k[0] * 7 + k[1] * 3)) % 3; this.hecke(kerne[s], k, h, s, e); } else if (a !== 'bach') this.zaun(glatt, a, h, k, e); kerne.forEach((b, i) => dazu(b, S.HECKENSTOFF[i], true)); this.heckenStand = (this.heckenStand ?? 0) + 1;
    for (const [bel, p] of j.e ?? []) { const v = []; for (let i = 0; i < p.length; i += 2) v.push(new THREE.Vector2(p[i], p[i + 1])); let t; try { t = THREE.ShapeUtils.triangulateShape(v, []); } catch { continue; } const h = v.map((q) => [q.x, this.hoehe(q.x, q.y) + .03, q.y]); for (let [a, b, c] of t) { if ((v[b].x - v[a].x) * (v[c].y - v[a].y) - (v[b].y - v[a].y) * (v[c].x - v[a].x) > 0) [b, c] = [c, b]; this.haften(bel > 1 ? erde : unter, h[a], h[b], h[c], [F.asphalt, F.pflaster, F.erde, F.schotter, F.kies, F.gras][bel]); } } // gerundete Einmündungen von Wegen
    e.lampen = []; for (let i = 0; i < (j.u?.length ?? 0); i += 4) this.laterne(glatt, e, ...j.u.slice(i, i + 4)); yield;
    e.ampel = { p: [], u: [], a: [], p2: [], u2: [], a2: [] }; for (const n of j.n) this.ding(g, glatt, e, n);
    if (e.ampel.p.length) for (const [k, stoff] of [['', S.ampelStoff], ['2', S.maennchenStoff]]) { const q = new THREE.BufferGeometry(); for (const [n, l, m] of [['position', 'p' + k, 3], ['uv', 'u' + k, 2], ['art', 'a' + k, 3]]) q.setAttribute(n, new THREE.Float32BufferAttribute(e.ampel[l], m)); const m = new THREE.Mesh(q, stoff); m.matrixAutoUpdate = false; m.renderOrder = 1; g.add(m); } e.ampel = null;
    if (e.lampen.length) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(e.lampen.flatMap(([x, y, z, t, k]) => [x, y + k, z]), 3)); const m = new THREE.Points(q, lampenStoff); m.matrixAutoUpdate = false; m.renderOrder = 2; g.add(m); this.lampenStand++; }
    yield; dazu(wand, S.wandStoff, true); yield; dazu(dach, S.dachStoff, true); yield; dazu(glatt, S.glattStoff, true); dazu(nummer, NUMMER, false); yield; dazu(hoch, S.glattStoff, true); dazu(beton, S.betonStoff, true); dazu(deck, S.deckStoff, true); dazu(erde, S.wegStoff, false, -1.3); dazu(unter, S.wegStoff, false, -1.2); dazu(weg, S.wegStoff, false, -1); dazu(strich, S.wegStoff, false, -.8); // nach dem Gelände, vor allem anderen: so übermalt die Straße keine Reifen und Füße
    yield; yield* this.wald(e, g, j.b); yield;
    { const t = this.boden[kb * this.d.nx + ka], f = t.nah = j.f ? this.feinesGelaende(ka, kb, j.f) : this.gelaende(ka, kb, 1, true); this.bildFuer(ka, kb).then((s) => { if (t.nah === f) { t.m.geometry = f; t.m.material = s; } }, () => {}); } // beides zusammen, sonst klebt kurz das falsche Bild am Gelände
    this.szene.add(g); e.gruppe = g; e.j = null;
  }
  gleis(bau, k, decks, wege = []) {
    // Bahnübergang: auf befestigten Straßen keine Schwellen, die Schienen liegen bündig in der Fahrbahn
    const RILLE = [.02, .02, .022], x0 = Math.min(...k.filter((_, i) => i % 2 === 0)) - 9, x1 = Math.max(...k.filter((_, i) => i % 2 === 0)) + 9, z0 = Math.min(...k.filter((_, i) => i % 2)) - 9, z1 = Math.max(...k.filter((_, i) => i % 2)) + 9, stuecke = [];
    if (!decks) for (const [art, b, belag, , , w, d] of wege) if (art !== 'rail' && !d && belag < 2) for (let i = 0; i < w.length - 2; i += 2) { const [ax, az, bx, bz] = w.slice(i, i + 4); if (Math.max(ax, bx) > x0 && Math.min(ax, bx) < x1 && Math.max(az, bz) > z0 && Math.min(az, bz) < z1) stuecke.push([ax, az, bx - ax, bz - az, b / 2]); }
    const quert = (x, z, rand) => stuecke.some(([ax, az, dx, dz, r]) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z) < r + rand; });
    for (let i = 0; i < k.length / 2 - 1; i++) {
      const ax = k[i * 2], az = k[i * 2 + 1], bx = k[i * 2 + 2], bz = k[i * 2 + 3], l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l, nah = stuecke.length > 0, t = Math.ceil(l / (nah ? .5 : 5));
      const q = (s, o) => { const x = ax + (bx - ax) * s / t - uz * o, z = az + (bz - az) * s / t + ux * o; return [x, (decks ? Math.max(decks[i] + (decks[i + 1] - decks[i]) * s / t, this.hoehe(x, z)) : this.hoehe(x, z)) + .16, z]; };
      for (let s = 0; s < t; s++) for (const o of [-.72, .72]) { const a = q(s, o), b = q(s + 1, o); if (!nah || !quert((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, .1)) { bau.strecke(a, b, .13, F.schiene); continue; } const c = q(s, o * .87), d = q(s + 1, o * .87); a[1] -= .185; b[1] -= .185; c[1] -= .148; d[1] -= .148; bau.strecke(a, b, .13, F.schiene); bau.strecke(c, d, .05, RILLE); }
      for (let s = .5; s < l; s += 1.3) { const p = q(s / l * t, 0); if (nah && quert(p[0], p[2], .45)) continue; bau.kasten(p[0], p[1] - .13, p[2], .26, .1, 2.5, Math.atan2(-uz, ux), F.holz); }
    }
  }
  planke(bau, e, art, k) { // 0 = Brückengeländer, 1 = Leitplanke, 2 = Betonwand; alle halten auf
    if (art === 2) { // Betonwand unter einer Brücke, von beiden Seiten sichtbar
      for (let i = 3; i < k.length; i += 3) { const a = [k[i - 3], this.hoehe(k[i - 3], k[i - 2]) - .5, k[i - 2]], b = [k[i], this.hoehe(k[i], k[i + 1]) - .5, k[i + 1]], c = [k[i], k[i + 2], k[i + 1]], d = [k[i - 3], k[i - 1], k[i - 2]]; bau.viereck(a, b, c, d, F.beton); bau.viereck(b, a, d, c, F.beton); this.eintragen({ planke: true, ax: a[0], az: a[2], bx: b[0], bz: b[2], unten: Math.min(a[1], b[1]) - 1, oben: Math.max(c[1], d[1]) - .5 }, e, 2); }
      return;
    }
    if (art === 3) { // Lärmschutzwand auf Damm und Brücke: x, z, Boden, Höhe
      for (let i = 4; i < k.length; i += 4) { const [ax, az, ay, h, bx, bz, by] = k.slice(i - 4, i + 3), n = Math.hypot(bx - ax, bz - az) || 1, x = -(bz - az) / n * .06, z = (bx - ax) / n * .06; bau.kasten(ax, ay - .8, az, .22, h + 1.1, .28, Math.atan2(-(bz - az), bx - ax), F.gelaender);
        for (let q = -.5; q < h; q += .5) for (const s of [1, -1]) { const a = [ax + x * s, ay + q, az + z * s], b = [bx + x * s, by + q, bz + z * s], o = (v) => [v[0], v[1] + .5, v[2]], f = q < 0 ? F.beton : q % 1 ? F.laerm : F.laerm2; if (s > 0) bau.viereck(a, b, o(b), o(a), f); else bau.viereck(b, a, o(a), o(b), f); }
        this.eintragen({ planke: true, ax, az, bx, bz, unten: Math.min(ay, by) - 1.2, oben: Math.max(ay, by) + h }, e, 2); }
      return;
    }
    const P = []; for (let i = 0; i < k.length; i += 3) P.push([k[i], art ? this.hoehe(k[i], k[i + 1]) : k[i + 2] + .06, k[i + 1]]);
    P.forEach((p, i) => {
      bau.kasten(p[0], p[1] - (art ? .3 : 0), p[2], .09, art ? 1 : 1.05, .09, 0, F.gelaender); if (!i) return; const q = P[i - 1];
      if (art) { const n = Math.hypot(p[0] - q[0], p[2] - q[2]) || 1, x = -(p[2] - q[2]) / n * .07, z = (p[0] - q[0]) / n * .07; for (const h of [.42, .74]) { const a = [q[0] + x, q[1] + h, q[2] + z], b = [p[0] + x, p[1] + h, p[2] + z], c = [p[0] - x, p[1] + h, p[2] - z], d = [q[0] - x, q[1] + h, q[2] - z]; if (h > .5) bau.viereck(a, b, c, d, F.planke); else bau.viereck(b, a, d, c, F.planke); } for (const s of [1, -1]) { const a = [q[0] + x * s, q[1] + .42, q[2] + z * s], b = [p[0] + x * s, p[1] + .42, p[2] + z * s], o = (v) => [v[0], v[1] + .32, v[2]]; if (s > 0) bau.viereck(a, b, o(b), o(a), F.planke); else bau.viereck(b, a, o(a), o(b), F.planke); } }
      else for (const o of [.35, .68, 1.02]) bau.strecke([q[0], q[1] + o, q[2]], [p[0], p[1] + o, p[2]], .07, F.gelaender);
      let innen; if (!art) { const l = Math.hypot(p[0] - q[0], p[2] - q[2]) || 1, nx = -(p[2] - q[2]) / l, nz = (p[0] - q[0]) / l, x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, z = (p[2] + q[2]) / 2, da = (s) => Math.abs(this.grund(x + nx * s, z + nz * s, y) - y) < .4 && this.aufPlatte(x + nx * s, z + nz * s, y), a = da(.35), b = da(-.35); if (a !== b) innen = a ? [nx, nz] : [-nx, -nz]; }
      this.eintragen({ planke: true, innen, ax: q[0], az: q[2], bx: p[0], bz: p[2], unten: Math.min(p[1], q[1]) - 1.2, oben: Math.max(p[1], q[1]) + 1 }, e, 2);
    });
  }
  zaun(bau, art, h, k, e) {
    if (art === 'laerm') { // Lärmschutzwand: Pfosten und Felder
      for (let i = 0; i < k.length / 2 - 1; i++) { const [ax, az, bx, bz] = k.slice(i * 2, i * 2 + 4), l = Math.hypot(bx - ax, bz - az), t = Math.max(1, Math.round(l / 4)), w = Math.atan2(-(bz - az), bx - ax); this.eintragen({ ax, az, bx, bz, oben: Math.max(this.hoehe(ax, az), this.hoehe(bx, bz)) + h }, e, 1);
        for (let s = 0; s < t; s++) { const p = (v) => [ax + (bx - ax) * v / t, az + (bz - az) * v / t], a = p(s), m = p(s + .5), ha = this.hoehe(...a), hm = this.hoehe(...m); bau.kasten(a[0], ha - .3, a[1], .22, h + .35, .26, w, F.gelaender); for (let q = 0; q < h; q += .5) bau.kasten(m[0], hm - .2 + q, m[1], l / t, .47, .12, w, q % 1 ? F.laerm : F.laerm2); } }
      return;
    }
    // Wo ein Weg hindurchführt, bleibt ein Durchgang offen
    { const neu = []; for (let i = 0; i < k.length - 2; i += 2) { const [ax, az, bx, bz] = k.slice(i, i + 4), ux = bx - ax, uz = bz - az, l = Math.hypot(ux, uz), luecken = []; if (l < .05) continue;
      for (const [x, z, dx, dz, b] of e.durchgaenge) { if (Math.max(ax, bx) < Math.min(x, x + dx) || Math.min(ax, bx) > Math.max(x, x + dx) || Math.max(az, bz) < Math.min(z, z + dz) || Math.min(az, bz) > Math.max(z, z + dz)) continue; const n = ux * dz - uz * dx; if (Math.abs(n) < 1e-6) continue; const t = ((x - ax) * dz - (z - az) * dx) / n, v = ((x - ax) * uz - (z - az) * ux) / n; if (t < 0 || t > 1 || v < 0 || v > 1) continue; const q = Math.min(5, b * l * Math.hypot(dx, dz) / Math.abs(n)) / l; luecken.push([t - q, t + q]); }
      let von = 0; for (const [a, b] of luecken.sort((p, q) => p[0] - q[0])) { if (a > von) neu.push([von, a, ax, az, ux, uz]); von = Math.max(von, b); } if (von < 1) neu.push([von, 1, ax, az, ux, uz]); }
    if (art !== 'hedge') { for (const [a, b, x, z, dx, dz] of neu) { const p = [x + dx * a, z + dz * a, x + dx * b, z + dz * b]; if (Math.hypot(p[2] - p[0], p[3] - p[1]) < .15) continue; this.eintragen({ zaun: true, ax: p[0], az: p[1], bx: p[2], bz: p[3], oben: Math.max(this.hoehe(p[0], p[1]), this.hoehe(p[2], p[3]), this.hoehe((p[0] + p[2]) / 2, (p[1] + p[3]) / 2)) + h }, e, 1); this.zaunteil(bau, art, h, p); } return; } }
    this.zaunteil(bau, art, h, k);
  }
  zaunteil(bau, art, h, k) {
    const f = art === 'hedge' ? F.hecke : art === 'fence' ? F.zaun : F.mauer, d = art === 'hedge' ? .8 : .25;
    for (let i = 0; i < k.length / 2 - 1; i++) {
      const [ax, az, bx, bz] = k.slice(i * 2, i * 2 + 4), l = Math.hypot(bx - ax, bz - az), t = Math.ceil(l / 3), w = Math.atan2(-(bz - az), bx - ax);
      for (let s = 0; s < t; s++) {
        const p = (v) => { const x = ax + (bx - ax) * v / t, z = az + (bz - az) * v / t; return [x, this.hoehe(x, z), z]; }, a = p(s), b = p(s + 1), m = p(s + .5);
        if (art === 'fence') { bau.kasten(a[0], a[1], a[2], .09, h, .09, w, f); for (const o of [.45, .9]) bau.strecke([a[0], a[1] + h * o, a[2]], [b[0], b[1] + h * o, b[2]], .06, f); }
        else bau.kasten(m[0], Math.min(a[1], b[1]) - .2, m[2], l / t + .05, h + .2, d, w, f);
      }
    }
  }
  /** Tunnel durch einen Damm: Röhre, Portale und obendrauf die Decke mit den alten Geländehöhen */
  tunnel(g, bau, e, [b, licht, R, f0, f1, roh]) {
    const V = [-1, -.66, -.33, 0, .33, .66, 1], n = roh.length / 11, w = b / 2 + .55, { d } = this, Z = []; for (let i = 0; i < n; i++) { const [x, z, nx, nz, ...h] = roh.slice(i * 11, i * 11 + 11), y = f0 + (f1 - f0) * i / (n - 1), p = (o, v) => [x + nx * o, v, z + nz * o]; Z.push({ x, z, y, decke: y + licht, p, h: h.map((v, k) => (Math.abs(V[k]) * R < w + 1.5 ? Math.max(v, y + licht + .3) : v)) }); }
    const pos = [], uv = [], no = [], U = (q) => { pos.push(...q); uv.push((q[0] + d.hx) / (2 * d.hx), (q[2] + d.hz) / (2 * d.hz)); no.push(0, 1, 0); };
    for (let i = 1; i < n; i++) { const a = Z[i - 1], c = Z[i]; for (let k = 1; k < 7; k++) { const A = a.p(V[k - 1] * R, a.h[k - 1]), B = a.p(V[k] * R, a.h[k]), C = c.p(V[k] * R, c.h[k]), D = c.p(V[k - 1] * R, c.h[k - 1]); for (const q of [A, B, C, A, C, D]) U(q); }
      for (const s of [1, -1]) { const A = a.p(w * s, a.y - .4), B = c.p(w * s, c.y - .4), C = c.p(w * s, c.decke), D = a.p(w * s, a.decke); bau.viereck(A, B, C, D, F.beton); bau.viereck(B, A, D, C, F.beton); this.eintragen({ planke: true, ax: A[0], az: A[2], bx: B[0], bz: B[2], unten: Math.min(a.y, c.y) - 1, oben: Math.min(a.decke, c.decke) - .3 }, e, 1); }
      const A = a.p(-w, a.decke), B = a.p(w, a.decke), C = c.p(w, c.decke), D = c.p(-w, c.decke); bau.viereck(A, B, C, D, F.beton); bau.viereck(B, A, D, C, F.beton);
      this.eintragen({ deck: true, ax: a.x, az: a.z, bx: c.x, bz: c.z, ah: a.h[3], bh: c.h[3], w: R }, e, R); this.eintragen({ bahn: false, deck: true, roehre: true, ax: a.x, az: a.z, bx: c.x, bz: c.z, ah: -1e4, bh: -1e4, w, yu: Math.min(a.y, c.y), yo: Math.min(a.decke, c.decke) }, e, w); }
    for (const q of [Z[0], Z[n - 1]]) { const wand = (o1, o2, u1, u2, v1, v2) => { const A = q.p(o1, u1), B = q.p(o2, u2), C = q.p(o2, v2), D = q.p(o1, v1); bau.viereck(A, B, C, D, F.beton); bau.viereck(B, A, D, C, F.beton); }, hoch = (o) => { const t = (o / R + 1) / 2 * 6, i = Math.min(5, t | 0); return q.h[i] + (q.h[i + 1] - q.h[i]) * (t - i); };
      for (const s of [1, -1]) { const P = [w, R * .33, R * .66, R].filter((v, i) => !i || v > w); for (let i = 1; i < P.length; i++) wand(P[i - 1] * s, P[i] * s, q.y - 1, q.y - 1, Math.max(hoch(P[i - 1] * s), q.y) + .12, Math.max(hoch(P[i] * s), q.y) + .12); const A = q.p(w * s, 0), B = q.p(R * s, 0); this.eintragen({ planke: true, ax: A[0], az: A[2], bx: B[0], bz: B[2], unten: q.y - 1, oben: Math.min(q.decke, hoch(R * s), hoch(w * s)) - .4 }, e, 1); }
      wand(-w, w, q.decke, q.decke, Math.max(hoch(-w), q.decke + .3) + .12, Math.max(hoch(w), q.decke + .3) + .12); }
    const q = new THREE.BufferGeometry(); for (const [m, l, k] of [['position', pos, 3], ['uv', uv, 2], ['normal', no, 3]]) q.setAttribute(m, new THREE.Float32BufferAttribute(l, k)); q.computeVertexNormals(); { const N = q.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); } const m = new THREE.Mesh(q, this.deckelStoff ??= Object.assign(S.bodenStoff(this.fernStoff.map), { side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m);
  }
  /** Gemauerter Bahntunnel: Tonnengewölbe, zwei Portale aus Bruchstein mit hellem Bogen und Deckstein */
  steinbogen(g, bau, e, [b, licht, R, f0, , roh]) {
    const w = b / 2, n = roh.length / 11, k = licht - w, quader = new Bau(), DUNKEL = [.2, .17, .15], INNEN = [.1, .085, .075], HELL = [.44, .37, .29], N = 14, pos = [], uv = [], { d } = this, Z = []; for (let i = 0; i < n; i++) { const [x, z, nx, nz, ...h] = roh.slice(i * 11, i * 11 + 11); Z.push({ x, z, h, p: (o, y) => [x + nx * o, y, z + nz * o] }); }
    const bogen = Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * i / N; return [-Math.cos(a) * w, f0 + k + Math.sin(a) * w]; }), profil = [[-w, f0 - .6], ...bogen, [w, f0 - .6]], V = [-1, -.66, -.33, 0, .33, .66, 1], hoch = (q, o) => { const t = klemme((o / R + 1) * 3, 0, 5.999), i = t | 0; return q.h[i] + (q.h[i + 1] - q.h[i]) * (t - i); };
    for (let i = 1; i < n; i++) { const a = Z[i - 1], c = Z[i]; for (let j = 1; j < profil.length; j++) { const [o1, y1] = profil[j - 1], [o2, y2] = profil[j]; quader.viereck(a.p(o1, y1), c.p(o1, y1), c.p(o2, y2), a.p(o2, y2), INNEN); }
      for (let j = 1; j < 7; j++) { const A = a.p(V[j - 1] * R, a.h[j - 1]), B = a.p(V[j] * R, a.h[j]), C = c.p(V[j] * R, c.h[j]), D = c.p(V[j - 1] * R, c.h[j - 1]); for (const q of [A, B, C, A, C, D]) { pos.push(...q); uv.push((q[0] + d.hx) / (2 * d.hx), (q[2] + d.hz) / (2 * d.hz)); } }
      for (const s of [1, -1]) { const A = a.p(w * s, 0), B = c.p(w * s, 0); this.eintragen({ planke: true, ax: A[0], az: A[2], bx: B[0], bz: B[2], unten: f0 - 1, oben: f0 + k }, e, 1); } this.eintragen({ deck: true, ax: a.x, az: a.z, bx: c.x, bz: c.z, ah: a.h[3], bh: c.h[3], w: R }, e, R); this.eintragen({ bahn: false, deck: true, roehre: true, ax: a.x, az: a.z, bx: c.x, bz: c.z, ah: -1e4, bh: -1e4, w, yu: f0, yo: f0 + licht }, e, w); }
    for (const [q, r] of [[Z[0], Z[1]], [Z[n - 1], Z[n - 2]]]) { const vx = q.x - r.x, vz = q.z - r.z, vl = Math.hypot(vx, vz), vor = (p, t) => [p[0] + vx / vl * t, p[1], p[2] + vz / vl * t], oben = f0 + licht + 1.9, B = w + 2.1, wand = (o1, o2, u1, u2, v1, v2, t = .25, f = DUNKEL, ziel = quader) => ziel.viereck(vor(q.p(o1, u1), t), vor(q.p(o2, u2), t), vor(q.p(o2, v2), t), vor(q.p(o1, v1), t), f);
      for (let j = 1; j < profil.length; j++) { const [o1, y1] = profil[j - 1], [o2, y2] = profil[j]; if (Math.abs(o2 - o1) > 1e-4) wand(o1, o2, y1, y2, oben, oben); } for (const s of [1, -1]) { wand(w * s, B * s, f0 - .6, f0 - .6, oben, oben); for (const [o1, o2] of [[B, (B + R) / 2], [(B + R) / 2, R]]) wand(o1 * s, o2 * s, f0 - .6, f0 - .6, Math.min(oben, hoch(q, o1 * s) + .15), Math.min(oben, hoch(q, o2 * s) + .15), .05); const A = q.p(w * s, 0), C = q.p(R * s, 0); this.eintragen({ planke: true, ax: A[0], az: A[2], bx: C[0], bz: C[2], unten: f0 - 1, oben: oben - .3 }, e, 1); const u1 = vor(q.p(B * s, 0), .25), u2 = vor(q.p(B * s, 0), -1.6); quader.viereck([u1[0], f0 - .6, u1[2]], [u2[0], f0 - .6, u2[2]], [u2[0], oben, u2[2]], [u1[0], oben, u1[2]], DUNKEL); }
      for (let j = 0; j < N; j++) { const a0 = Math.PI * j / N, a1 = Math.PI * (j + 1) / N, P = (a, r_) => [-Math.cos(a) * r_, f0 + k + Math.sin(a) * r_], [i1, i2, o2, o1] = [P(a0, w - .02), P(a1, w - .02), P(a1, w + .5), P(a0, w + .5)], f = j & 1 ? HELL : HELL.map((c) => c * .82); quader.viereck(...[i1, i2, o2, o1].map(([o, y]) => vor(q.p(o, y), .36)), f); quader.viereck(vor(q.p(...i1), .36), vor(q.p(...i2), .36), vor(q.p(...i2), 0), vor(q.p(...i1), 0), f); }
      for (const s of [1, -1]) wand((w - .02) * s, (w + .5) * s, f0 - .6, f0 - .6, f0 + k, f0 + k, .36, HELL.map((c) => c * .9)); const M = vor(q.p(0, oben), -.45); bau.kasten(M[0], oben, M[2], 1.7, .38, B * 2 + .5, Math.atan2(-vz, vx), F.beton); }
    const m = new THREE.Mesh(quader.geometrie(), S.QUADER); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); h.computeVertexNormals(); { const q = h.attributes.normal; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) q.setXYZ(i, -q.getX(i), -q.getY(i), -q.getZ(i)); } const o = new THREE.Mesh(h, this.deckelStoff ??= Object.assign(S.bodenStoff(this.fernStoff.map), { side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; g.add(o);
  }
  /** Funkmast aus Stahlgitter: vier Stiele, Kreuzverband, Kabelleiter, Bühne mit Antennen, rot-weiße Spitze, Richtfunktrommeln */
  funkmast(g, bau, e, x, z, w, H) {
    const y0 = this.hoehe(x, z), C = Math.cos(w), Q = Math.sin(w), STAHL = [.085, .095, .09], ROT = [.62, .09, .04], WEISS = [.8, .8, .77], halb = (y) => { const t = y / H; return t < .62 ? 4.6 - (4.6 - 1.55) * (t / .62) : t < .86 ? 1.55 - .75 * ((t - .62) / .24) : .8; }, P = (a, y, b) => [x + C * a + Q * b, y0 + y, z - Q * a + C * b], farbe = (y) => (y > H * .86 ? (Math.floor((y - H * .86) / (H * .14) * 5 + 1e-6) & 1 ? WEISS : ROT) : STAHL), ECK = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const V3 = (a, b, k) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]].map((v) => v * k), st = (a, b, dick, f) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1, n = d.map((v) => v / l), s = Math.abs(n[1]) > .8 ? [C, 0, -Q] : [0, 1, 0], u0 = V3(n, s, 1), ul = Math.hypot(...u0), u = u0.map((v) => v / ul * dick / 2), v = V3(n, u, 1), e4 = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => [a.map((w_, i) => w_ + u[i] * p + v[i] * q), b.map((w_, i) => w_ + u[i] * p + v[i] * q)]); for (let i = 0; i < 4; i++) { const g1 = e4[i], g2 = e4[(i + 1) % 4]; bau.viereck(g1[0], g2[0], g2[1], g1[1], f); } }; /* Stäbe in jeder Richtung, auch senkrecht */ let y = -.3; while (y < H - .5) { const s = halb(Math.max(0, y)), hoehe = Math.min(Math.max(1.5, s * 1.35), H - y), y2 = H - y - hoehe < 1 ? H : y + hoehe, t = halb(y2), f = farbe(y + .1), d = (y > H * .84 ? .1 : .05) + s * .035, m = (y + y2) / 2, r = (s + t) / 2;
      ECK.forEach(([a, b], i) => { const [c, g] = ECK[(i + 1) % 4]; st(P(a * s, y, b * s), P(a * t, y2, b * t), d * 1.9, f); st(P(a * t, y2, b * t), P(c * t, y2, g * t), d, f); st(P(a * s, y, b * s), P(c * t, y2, g * t), d, f); st(P(c * s, y, g * s), P(a * t, y2, b * t), d, f); if (s > 1.9) { st(P(a * r, m, b * r), P(c * r, m, g * r), d * .8, f); for (const u of [.25, .75]) { const o = [a + (c - a) * u, b + (g - b) * u]; st(P(o[0] * s * (u < .5 ? 1 : 1), y + (y2 - y) * .25, o[1] * s), P(o[0] * t, y2, o[1] * t), d * .55, f); } } }); y = y2; }
    for (let v = 0; v < H * .84; v += 3) { const s = halb(v), t = halb(v + 3); for (const o of [-.28, .28]) st(P(s - .5 + o, v, s * .55), P(t - .5 + o, v + 3, t * .55), .07, STAHL); for (let k = 0; k < 3; k += .6) { const q = s + (t - s) * k / 3; st(P(q - .78, v + k, q * .55), P(q - .22, v + k, q * .55), .035, STAHL); } } // Kabelleiter
    for (const [hy, aus, n] of [[H * .56, 1.5, 3], [H * .72, .7, 2]]) { const s = halb(hy) + aus; ECK.forEach(([a, b], i) => { const [c, g] = ECK[(i + 1) % 4]; for (const v of [0, 1.1]) st(P(a * s, hy + v, b * s), P(c * s, hy + v, g * s), v ? .05 : .13, STAHL); st(P(a * halb(hy), hy - 1.6, b * halb(hy)), P(a * s, hy, b * s), .09, STAHL); st(P(a * s, hy, b * s), P(a * s, hy + 2.6, b * s), .08, STAHL); for (let k = 0; k < n; k++) { const u = (k + .5) / n, X = (a + (c - a) * u) * (s + .12), Zz = (b + (g - b) * u) * (s + .12), p = P(X, hy + .4, Zz); bau.kasten(p[0], p[1], p[2], .3, 2.1, .16, w + (i & 1 ? Math.PI / 2 : 0), F.strich); } }); }
    for (const [a, b, hy, r] of [[1, 1, H * .85, 1.05], [-1, 1, H * .85, 1.05], [0, -1, H * .82, .8]]) { const l = Math.hypot(a, b), ax = a / l, az = b / l, o = halb(hy) * 1.25, N = 14, ring = (v, q, f) => Array.from({ length: N }, (_, i) => { const t = i / N * 6.2832; return P(ax * (o + v) - az * Math.cos(t) * q, hy + Math.sin(t) * q, az * (o + v) + ax * Math.cos(t) * q); }), R1 = ring(.15, r), R2 = ring(1.25, r), M1 = P(ax * (o + .15), hy, az * (o + .15)), M2 = P(ax * (o + 1.32), hy, az * (o + 1.32)); for (let i = 0; i < N; i++) { const j = (i + 1) % N; bau.viereck(R1[i], R1[j], R2[j], R2[i], [.12, .13, .14]); bau.viereck(R1[j], R1[i], R2[i], R2[j], [.12, .13, .14]); bau.dreieck(R2[i], R2[j], M2, [.62, .63, .63]); bau.dreieck(R2[j], R2[i], M2, [.62, .63, .63]); bau.dreieck(R1[j], R1[i], M1, STAHL); bau.dreieck(R1[i], R1[j], M1, STAHL); } } // Richtfunktrommeln
    for (const [a, b] of ECK) { const p = P(a * 4.65, -.6, b * 4.65); bau.kasten(p[0], p[1], p[2], 1.5, 1, 1.5, w, F.beton); this.eintragen({ planke: true, ax: p[0], az: p[2], bx: p[0], bz: p[2], r: .5, unten: y0 - 2, oben: y0 + 6 }, e); } st(P(0, H, 0), P(0, H + 4.5, 0), .1, WEISS); const lampe = new THREE.SphereGeometry(.32, 10, 8); this.warnlicht ??= new THREE.MeshBasicMaterial({ color: '#ff2a14', fog: false }); for (const [a, v, b] of [[0, H + 4.6, 0], [1.5, H * .56 + 2.9, 1.5], [-1.5, H * .56 + 2.9, -1.5]]) { const p = P(a * (a ? halb(H * .56) * .67 + 1 : 1), v, b * (b ? halb(H * .56) * .67 + 1 : 1)), m = new THREE.Mesh(lampe, this.warnlicht); m.position.set(...p); g.add(m); } // rote Hindernisfeuer
  }
  /** Tunneldecke über einem Punkt, der in der Röhre liegt, sonst null */
  tunneldecke(x, z, y) { for (const e of this.zellen.get(this.schluessel(x, z)) ?? []) { if (!e.roehre || y < e.yu - 1 || y > e.yo) continue; const dx = e.bx - e.ax, dz = e.bz - e.az, t = ((x - e.ax) * dx + (z - e.az) * dz) / (dx * dx + dz * dz || 1); if (t > -.05 && t < 1.05 && Math.hypot(e.ax + dx * t - x, e.az + dz * t - z) < e.w + .3) return e.yo; } return null; }
  /** Schaukelgestell mit beweglichen Sitzen; geschaukelt wird quer zum Balken, vorn ist +z */
  schaukel(g, bau, e, x, z, w, n = 2) {
    const S_ = Math.sin(w), C = Math.cos(w), P = (q, y, l) => [x + C * q + S_ * l, y, z - S_ * q + C * l], y0 = this.hoehe(x, z), oben = y0 + 2.45, B = n * .72 + .35, ROT = [.42, .05, .03], stab = (a, b, d, f) => { const m = Math.hypot(b[0] - a[0], b[2] - a[2]); if (m > .02) bau.strecke(a, b, d, f); else bau.kasten(a[0], a[1], a[2], d, b[1] - a[1], d, w, f); };
    stab(P(-B - .15, oben, 0), P(B + .15, oben, 0), .11, F.holz); for (const q of [-B, B]) for (const l of [-1.05, 1.05]) { const f = P(q * 1.06, 0, l); stab([f[0], this.hoehe(f[0], f[2]) - .2, f[2]], P(q, oben, 0), .1, ROT); this.eintragen({ planke: true, ax: f[0], az: f[2], bx: f[0], bz: f[2], r: .08, unten: y0 - 1, oben: y0 + 2 }, e, 1); }
    this.schaukelForm ??= (() => { const b = new Bau(), K = [.3, .31, .32]; for (const s of [-1, 1]) for (let i = 0; i < 14; i++) b.kasten(s * .24, -1.84 + i * .1315, 0, i & 1 ? .022 : .01, .125, i & 1 ? .01 : .022, 0, K); b.kasten(0, -1.88, 0, .52, .035, .2, 0, [.03, .03, .035]); return b.geometrie(); })();
    for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * 1.4, m = new THREE.Mesh(this.schaukelForm, S.FEST ?? this.schaukelStoff ?? (this.schaukelStoff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); m.position.set(...P(q, oben - .05, 0)); m.rotation.order = 'YXZ'; m.rotation.y = w; m.castShadow = true; m.userData.geteilt = true; g.add(m); const p = P(q, y0, 0); (e.plaetze ??= []).push({ art: 'schaukel', x: p[0], y: this.hoehe(p[0], p[2]), z: p[2], w, drehpunkt: oben - .05, sitz: m }); }
  }
  spielgeraet(gr, bau, e, art, x, z, w) {
    const s = Math.sin(w), c = Math.cos(w), h = this.hoehe(x, z), P = (q, y, l) => [x + c * q + s * l, h + y, z - s * q + c * l], teil = (q, l, y, bx, by, bz, f) => { const p = P(q, y, l); bau.kasten(p[0], p[1], p[2], bx, by, bz, w, f); }, BLAU = [.03, .12, .32], GELB = [.75, .42, .02], ROT = [.45, .04, .03], fest = (q1, l1, q2, l2, r, o) => { const a = P(q1, 0, l1), b = P(q2, 0, l2); this.eintragen({ planke: true, ax: a[0], az: a[2], bx: b[0], bz: b[2], r, unten: h - 1, oben: h + o }, e, 1); };
    if (art === 'sandkasten') { for (const [q, l, bx, bz] of [[0, 1.5, 3.3, .3], [0, -1.5, 3.3, .3], [1.5, 0, .3, 2.7], [-1.5, 0, .3, 2.7]]) teil(q, l, -.1, bx, .36, bz, F.holz); const a = P(-1.4, .1, -1.4), b = P(1.4, .1, -1.4), d = P(1.4, .1, 1.4), g = P(-1.4, .1, 1.4); bau.viereck(a, g, d, b, [.62, .5, .3]); }
    else if (art === 'wippe') { // der Balken ist ein eigenes Netz und kippt um seine Mitte
      teil(0, 0, -.1, .26, .72, .26, BLAU); this.wippenForm ??= (() => { const b = new Bau(); b.kasten(0, -.06, 0, .14, .12, 3.2, 0, ROT); for (const v of [-1, 1]) { b.kasten(0, .05, v * 1.38, .3, .045, .32, 0, [.03, .03, .035]); b.kasten(0, .05, v * 1.02, .045, .3, .045, 0, GELB); b.kasten(0, .32, v * 1.02, .4, .04, .04, 0, GELB); } return b.geometrie(); })();
      const m = new THREE.Mesh(this.wippenForm, this.schaukelStoff ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.position.set(...P(0, .64, 0)); m.rotation.order = 'YXZ'; m.rotation.set(.27, w, 0); m.castShadow = true; m.userData.geteilt = true; gr.add(m); for (const v of [1, -1]) { const p = P(0, 0, v * 1.38); (e.plaetze ??= []).push({ art: 'wippe', x: p[0], y: this.hoehe(p[0], p[2]), z: p[2], w: v > 0 ? w + Math.PI : w, mitte: P(0, .64, 0), balken: m, seite: v, grund: h }); } fest(0, -1.3, 0, 1.3, .12, .8); }
    else { for (const q of [-.42, .42]) for (const l of [-1.75, -.95]) teil(q, l, -.15, .09, l < -1 ? 2.6 : 2.6, .09, F.holz); teil(0, -1.35, 1.5, .9, .07, .9, F.holz); for (let i = 1; i < 6; i++) teil(0, -1.77 - (6 - i) * .073, i * .27, .62, .045, .07, F.holz); for (const q of [-.33, .33]) bau.strecke(P(q, -.1, -2.24), P(q, 1.62, -1.76), .07, F.holz); for (const q of [-.43, .43]) teil(q, -1.35, 2.15, .05, .07, .85, ROT); // Rutsche: Turm hinten, Bahn nach vorn
      const bahn = [[-.92, 1.55], [-.5, 1.42], [.9, .55], [1.45, .34], [1.95, .3]]; for (let i = 1; i < bahn.length; i++) { const [l0, y0] = bahn[i - 1], [l1, y1] = bahn[i], A = P(-.27, y0, l0), B = P(.27, y0, l0), C = P(.27, y1, l1), D = P(-.27, y1, l1); bau.viereck(A, D, C, B, [.5, .53, .55]); bau.viereck(A, B, C, D, [.4, .42, .44]); for (const q of [-.29, .29]) { const a = P(q, y0 - .04, l0), b = P(q, y0 + .2, l0), d = P(q, y1 + .2, l1), g = P(q, y1 - .04, l1); bau.viereck(a, g, d, b, GELB); bau.viereck(a, b, d, g, GELB); } } teil(0, 1.8, -.1, .3, .4, .08, F.mast); fest(0, -1.6, 0, 1.7, .36, 1.9); const fuss = P(0, 0, -2.25); (e.plaetze ??= []).push({ art: 'rutsche', x: fuss[0], y: this.hoehe(fuss[0], fuss[2]), z: fuss[2], w, weg: [[-2.2, 0], [-1.72, 1.57], [-1.1, 1.57], ...bahn, [2.05, .3]].map(([l, y]) => P(0, y, l)) }); }
  }
  /** Straßenlaterne; Typ 0 Wohnstraße, 1 Hauptstraße mit Ausleger, 2 Fuß- und Radweg. Der Lampenkopf leuchtet über e.lampen */
  laterne(bau, e, x, z, w, typ) {
    const h = this.hoehe(x, z), S = Math.sin(w), C = Math.cos(w), H = [4.6, 7.6, 3.5][typ], arm = [.7, 1.7, 0][typ], X = x + S * arm, Z = z + C * arm; bau.kasten(x, h - .3, z, typ === 1 ? .14 : .1, H + .3, typ === 1 ? .14 : .1, w, F.mast);
    if (arm) { bau.kasten(x + S * arm / 2, h + H - .08, z + C * arm / 2, .07, .07, arm, w, F.mast); bau.kasten(X, h + H - .1, Z, .26, .12, .55, w, F.dunkel); bau.kasten(X, h + H - .13, Z, .2, .04, .45, w, F.strich); } else { bau.kasten(x, h + H - .05, z, .26, .28, .26, w, F.strich); bau.kasten(x, h + H + .23, z, .4, .06, .4, w, F.dunkel); }
    this.eintragen({ planke: true, ax: x, az: z, bx: x, bz: z, r: .06, unten: h - 1, oben: h + 3 }, e); e.lampen.push([X, h, Z, typ, H - .15]);
  }
  ding(g, bau, e, [art, x, z, w, t]) {
    if (art === 'funkmast') return this.funkmast(g, bau, e, x, z, w, t[0]);
    if (art === 'autobahn') return aufstellen(this, g, bau, e, [art, x, z, w, t], F);
    const h = this.hoehe(x, z), tafel = (q, y, dr, vor = .055) => { for (const s of [0, Math.PI]) { const m = new THREE.Mesh(TAFEL, q.stoff); m.userData.geteilt = true; m.scale.set(q.b, q.h, 1); m.position.set(x + Math.sin(dr + s) * vor, y, z + Math.cos(dr + s) * vor); m.rotation.y = dr + s; g.add(m); } };
    const mast = (l, d = .08) => { bau.kasten(x, h - .3, z, d, l + .3, d, 0, F.mast); this.eintragen({ ax: x, az: z, bx: x, bz: z, r: .06, oben: h + l }, e); };
    if (art === 'strasse') { mast(3); t.forEach(([n, dr], i) => tafel(S.schild('strasse', [n]), h + 2.8 - i * .36, dr)); }
    else if (art === 'ort') { const c = Math.cos(w) * .6, s = Math.sin(w) * .6; for (const v of [-1, 1]) bau.kasten(x + c * v, h - .3, z - s * v, .07, 2.8, .07, 0, F.mast); tafel(S.schild('ort', t), h + 1.95, w); }
    else if (art === 'bus_stop') { mast(2.7); tafel(S.schild('halt', ['H']), h + 2.55, w); if (t) tafel(S.schild('haltname', [t]), h + 2.12, w); }
    else if (art === 'maxh') { // vor alles hängen, was an der Brückenkante steht: Platte, Geländer, Lärmschutzwand
      let v = 2.5; const da = (v) => { const o = { x: x + Math.sin(w) * v, z: z + Math.cos(w) * v }; return this.grund(o.x, o.z) > h + 2 || this.stoss(o, .15, t[0]); }; while (v > .1 && !da(v)) v -= .1;
      tafel(S.schild('maxh', [t[1]]), t[0], w, v + .1);
    }
    else if (art === 'zugang') { mast(2.75); tafel(S.schild('verbot', [t[1] ? 'alle' : 'kfz']), h + 2.4, w); const z = [, ['Anlieger', 'frei'], ['Land- u. forstw.', 'Verkehr frei'], null, ['Privatweg']][t[0]]; if (z) tafel(S.schild('zusatz', z), h + 1.9, w); }
    else if (art === 'poller') { // so eng, dass ein Rad durchpasst, aber kein Auto
      const n = t[0] ? Math.max(1, Math.ceil((t[0] + .8) / 1.5)) + 1 : 1, C = Math.cos(w), Q = Math.sin(w); for (let i = 0; i < n; i++) { const o = n > 1 ? (i / (n - 1) - .5) * (t[0] + 1.6) : 0, X = x + C * o, Z = z - Q * o, y = this.hoehe(X, Z); bau.kasten(X, y - .2, Z, .13, 1.1, .13, w, F.strich); for (const v of [.35, .7]) bau.kasten(X, y + v, Z, .14, .15, .14, w, F.rot); this.eintragen({ planke: true, poller: true, ax: X, az: Z, bx: X, bz: Z, r: .07, unten: y - 1, oben: y + .9 }, e); }
    }
    else if (art === 'umlauf') { // zwei versetzte Bügel, in der Mitte ein Durchschlupf fürs Rad
      const C = Math.cos(w), Q = Math.sin(w), aussen = t[0] / 2 + .9; for (const s of [1, -1]) { const P = (o) => [x + C * o * s + Q * .55 * s, z - Q * o * s + C * .55 * s], [ax, az] = P(.62), [bx, bz] = P(aussen), ya = this.hoehe(ax, az), yb = this.hoehe(bx, bz); for (const [X, Z, y] of [[ax, az, ya], [bx, bz, yb]]) bau.kasten(X, y - .2, Z, .07, 1.2, .07, w, F.rot); for (const v of [.5, 1]) bau.strecke([ax, ya + v, az], [bx, yb + v, bz], .07, v > .8 ? F.rot : F.strich); this.eintragen({ planke: true, poller: true, ax, az, bx, bz, unten: Math.min(ya, yb) - 1, oben: Math.max(ya, yb) + 1 }, e); }
    }
    else if (art === 'tor' || art === 'schranke') { // stehen offen
      const C = Math.cos(w), Q = Math.sin(w), o = t[0] / 2 + .3, P = (s, v) => [x + C * o * s + Q * v, z - Q * o * s + C * v]; for (const s of art === 'tor' ? [1, -1] : [1]) { const [X, Z] = P(s, 0), y = this.hoehe(X, Z); bau.kasten(X, y - .3, Z, .14, 1.55, .14, w, F.mast); this.eintragen({ planke: true, ax: X, az: Z, bx: X, bz: Z, r: .08, unten: y - 1, oben: y + 1.2 }, e);
        if (art === 'tor') { const l = Math.min(2, o), [U, V] = P(s * 1.02, l), yu = this.hoehe(U, V); for (const v of [.25, .65, 1.05]) bau.strecke([X, y + v, Z], [U, yu + v, V], .06, F.gelaender); bau.kasten(U, yu + .2, V, .06, .9, .06, w, F.gelaender); }
        else for (let i = 0; i < 5; i++) { const q = (n) => { const d = n * t[0] / 5; return [X - C * d * .3, y + 1.1 + d * .95, Z + Q * d * .3]; }; bau.strecke(q(i), q(i + 1), .1, i % 2 ? F.strich : F.rot); } }
    }
    else if (art === 'street_lamp') this.laterne(bau, e, x, z, w, 0);
    else if (art === 'ampel') { // t: Versatz in Sekunden, Fußgängerampel, Länge des Auslegers
      const X0 = x, Z0 = z, H0 = h, S = Math.sin(w), C = Math.cos(w), kopf = (X, Y, Z) => { // Kontrastblende, Gehäuse, drei Schuten und Lampen; oben Rot
        bau.kasten(X - S * .06, Y - .1, Z - C * .06, .56, 1.24, .03, w, F.strich); bau.kasten(X - S * .085, Y - .1, Z - C * .085, .56, 1.24, .02, w, F.dunkel); bau.kasten(X - S * .04, Y - .07, Z - C * .04, .5, 1.18, .03, w, F.dunkel); bau.kasten(X + S * .06, Y, Z + C * .06, .32, 1.02, .22, w, F.dunkel);
        for (let i = 0; i < 3; i++) { const y = Y + .85 - i * .34, v = .19; bau.kasten(X + S * .25, y + .13, Z + C * .25, .28, .025, .2, w, F.dunkel); for (const q of [-1, 1]) bau.kasten(X + S * .23 + C * .13 * q, y - .02, Z + C * .23 - S * .13 * q, .025, .15, .16, w, F.dunkel);
          for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { e.ampel.p.push(X + S * v + C * a * .3, y + b * .3, Z + C * v - S * a * .3); e.ampel.u.push(a, b); e.ampel.a.push(t[0], t[1], i); } }
      };
      for (const [f, x, z, h] of [[w - Math.PI / 2, ...[X0, Z0, H0]], ...(t[3] ? [[w + Math.PI / 2, ...t[3], this.hoehe(...t[3])]] : [])]) { // Fußgängerseite: zur anderen Straßenseite gewandt, gegenüber ein eigener Mast
        if (f > w) { bau.kasten(x, h - .3, z, .1, 3.2, .1, 0, F.mast); this.eintragen({ ax: x, az: z, bx: x, bz: z, r: .06, oben: h + 2.9 }, e); }
        const P = Math.sin(f), Q = Math.cos(f), X = x + P * .19, Z = z + Q * .19, Y = h + 2.05; bau.kasten(X, Y, Z, .38, .74, .2, f, F.dunkel);
        for (let i = 0; i < 2; i++) { const y = Y + .55 - i * .36; bau.kasten(X + P * .17, y + .165, Z + Q * .17, .34, .025, .16, f, F.dunkel); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { e.ampel.p2.push(X + P * .112 + Q * a * .2, y + b * .2, Z + Q * .112 - P * a * .2); e.ampel.u2.push(a, b); e.ampel.a2.push(t[0], t[1], i); } }
      }
      mast(t[2] ? 5.9 : 3.5, .12); kopf(x + S * .1, h + 2.35, z + C * .1);
      if (t[2]) { bau.kasten(x - C * t[2] / 2, h + 5.75, z + S * t[2] / 2, t[2], .1, .1, w, F.mast); kopf(x - C * t[2] + S * .1, h + 4.75, z + S * t[2] + C * .1); }
    }
    else if (art === 'bench') { // Bank aus Latten, Lehne hinten (-z); man kann sich setzen und läuft nicht mehr hindurch
      const s = Math.sin(w), c = Math.cos(w), teil = (q, l, y, bx, by, bz, f) => bau.kasten(x + c * q + s * l, h + y, z - s * q + c * l, bx, by, bz, w, f); for (const l of [-.14, 0, .14]) teil(0, l, .41, 1.7, .04, .115, F.holz); for (const y of [.54, .72]) teil(0, -.25, y, 1.7, .12, .035, F.holz); for (const q of [-.62, .62]) { teil(q, 0, -.1, .06, .51, .4, F.mast); teil(q, -.225, .4, .05, .44, .035, F.mast); }
      (e.plaetze ??= []).push({ art: 'bank', x, y: h, z, w }); this.eintragen({ planke: true, ax: x - c * .72 - s * .05, az: z + s * .72 - c * .05, bx: x + c * .72 - s * .05, bz: z - s * .72 - c * .05, r: .14, unten: h - 1, oben: h + .85 }, e, 1);
    }
    else if (art === 'schaukel') this.schaukel(g, bau, e, x, z, w, t[0]);
    else if (art === 'quartier') (e.quartiere ??= []).push([x, z, t[0]]);
    else if (art === 'rutsche' || art === 'sandkasten' || art === 'wippe') this.spielgeraet(g, bau, e, art, x, z, w);
    else if (art === 'post_box') { mast(.6, .1); bau.kasten(x, h + .6, z, .5, .8, .4, w, F.gelb); }
  }
  bildFuer(a, b) {
    const k = (a / this.d.gruppe | 0) + '_' + (b / this.d.gruppe | 0); if (!this.bilder.get(k)) this.bilder.set(k, Promise.all([this.lade.loadAsync(`./welt/b_${k}.jpg`), this.artenLaden(k).catch(() => undefined)]).then(([t, arten]) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return S.bodenStoff(t, arten); }));
    return this.bilder.get(k);
  }
  /** Flächenarten zu einem Bodenbild: rot Art, grün Winkel, blau Feldfrucht. Einmal für den Prozessor, einmal für die Grafikkarte */
  async artenLaden(k) {
    const b = await createImageBitmap(await (await fetch(`./welt/a_${k}.png`)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), l = document.createElement('canvas'); l.width = b.width; l.height = b.height; const g = l.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, l.width, l.height).data; l.width = 0; this.arten.set(k, { d, b: b.width, h: b.height });
    const t = new THREE.DataTexture(d, b.width, b.height); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
  }
  /** [Art, Winkel in Grad, Feldfrucht] an einer Stelle; Art 0 ist befestigt oder unbekannt */
  flaeche(x, z) {
    const G = this.d.gruppe * this.d.kachel, a = Math.floor((x + this.d.hx) / G), b = Math.floor((z + this.d.hz) / G), q = this.arten.get(a + '_' + b); if (!q) return [0, 0, 0]; const m = 1536 / 2048, i = Math.floor((x + this.d.hx - a * G) * m), j = Math.floor((z + this.d.hz - b * G) * m); if (i >= q.b || j >= q.h) return [0, 0, 0]; const o = (j * q.b + i) * 4; return [q.d[o], q.d[o + 1], q.d[o + 2]];
  }
  /** Wegstücke im Rechteck als [x, z, dx, dz, halbe Breite mit Rand]: das Bodenraster ist für schmale Wege zu grob */
  wegeBei(x0, z0, x1, z1) {
    const aus = [], K = this.d.kachel; for (let b = Math.floor((z0 + this.d.hz) / K); b <= Math.floor((z1 + this.d.hz) / K); b++) for (let a = Math.floor((x0 + this.d.hx) / K); a <= Math.floor((x1 + this.d.hx) / K); a++) for (const w of this.offen.get(a + '_' + b)?.wegstuecke ?? []) { const [ax, az, dx, dz, r] = w; if (Math.max(ax, ax + dx) + r > x0 && Math.min(ax, ax + dx) - r < x1 && Math.max(az, az + dz) + r > z0 && Math.min(az, az + dz) - r < z1) aus.push(w); } return aus;
  }
  loch(i, x, z, dx, dz, l, b) { S.LOCH.loch.value[i].set(x, z, dx, dz); S.LOCH.lochmass.value[i].set(l, b); }
  gebaut(x, z) { return !!this.offen.get(Math.floor((x + this.d.hx) / this.d.kachel) + '_' + Math.floor((z + this.d.hz) / this.d.kachel))?.gruppe; }
  hecke(b, k, h, sorte, e) { // Kern mit gerundeter Krone, folgt dem Gelände
    const t = h < 1.1 ? .5 : .75; for (let i = 0; i < k.length - 2; i += 2) { const [ax, az, bx, bz] = k.slice(i, i + 4), l = Math.hypot(bx - ax, bz - az); if (l < .1) continue; const n = Math.max(1, Math.round(l / 1.6)), dx = (bx - ax) / l, dz = (bz - az) / l; this.eintragen({ hecke: true, ax, az, bx, bz, oben: Math.max(this.hoehe(ax, az), this.hoehe(bx, bz)) + h }, e, 1); e.hecken.push([ax, az, bx, bz, h, sorte, t]);
      const quer = (s) => { const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n, y = this.hoehe(x, z), w = Math.sin(x * 2.1 + z * 1.7) * .03; return [[-.42, -.15], [-.44, h * .8], [-.28, h * .96 + w], [.28, h * .96 + w], [.44, h * .8], [.42, -.15]].map(([o, v]) => [x - dz * o * t, y + v, z + dx * o * t]); }; let vor = quer(0); const ende = (r, um) => { for (let j = 1; j < 5; j++) um ? b.dreieck(r[0], r[j], r[j + 1], F.hecke) : b.dreieck(r[0], r[j + 1], r[j], F.hecke); }; ende(vor, false);
      for (let s = 1; s <= n; s++) { const r = quer(s); for (let j = 0; j < 5; j++) b.viereck(vor[j], r[j], r[j + 1], vor[j + 1], F.hecke); vor = r; } ende(vor, true); }
  }
  *wald(e, g, b) { // vier Blöcke je Kachel
    const { d } = this, [ka, kb] = e.k.split('_').map(Number), x0 = ka * d.kachel - d.hx, z0 = kb * d.kachel - d.hz, felder = [[], [], [], []]; e.waelder = [];
    for (let i = 0; i < b.length; i += 4) {
      if (i % 1600 === 0) yield; const x = x0 + b[i] / 10, z = z0 + b[i + 1] / 10, h = this.hoehe(x, z), gr = b[i + 2] / 10, f = (i / 4 * .618034 + .13) % 1, art = artVon(x, z, b[i + 3], gr);
      felder[(b[i] >= 2560) + (b[i + 1] >= 2560) * 2].push(x, h - .12, z, gr, art * VAR + (f * 17 % 1 > .5 ? 1 : 0), f); if (gr > 6) this.eintragen({ ax: x, az: z, bx: x, bz: z, r: gr * .02, oben: h + gr * .5 }, e);
    }
    for (const l of felder) if (l.length) { yield; const w = this.baeume.block(new Float32Array(l)); g.add(w.netz); e.waelder.push(w); }
  }
}
const TAFEL = new THREE.PlaneGeometry(1, 1);
