// Echte Flugzeuge: Joachims Empfänger → Archiv → öffentliche API. Sie fliegen rund 25 s verzögert, dafür flüssig.
import * as THREE from 'three';
import { Bau, farbe } from './bau.js';
import { LICHT } from './licht.js';

const ADRESSE = 'https://api.ncc1701.at/flieger/live', VERZUG = 25, TAKT = 5, FERN = 3900, { sin, cos, tan, sqrt, min, max, abs, PI, hypot, exp } = Math;

/** Länge und Breite in Grad → Meter in der Spielwelt (UTM 32, Ursprung wie in tools/welt_bauen.py) */
export function ort(lat, lon) {
  const n = 1 / 298.257222101 / (2 - 1 / 298.257222101), A = 6378137 / (1 + n) * (1 + n * n / 4), f = lat * PI / 180, l = (lon - 9) * PI / 180, k = 2 * sqrt(n) / (1 + n);
  const t = Math.sinh(Math.atanh(sin(f)) - k * Math.atanh(k * sin(f))), xi = Math.atan2(t, cos(l)), eta = Math.atanh(sin(l) / sqrt(1 + t * t)), a = [n / 2 - 2 * n * n / 3, 13 * n * n / 48]; let x = xi, y = eta;
  a.forEach((q, i) => { const j = 2 * (i + 1); x += q * sin(j * xi) * Math.cosh(j * eta); y += q * cos(j * xi) * Math.sinh(j * eta); });
  return [500000 + .9996 * A * y - 353060, 5687316 - .9996 * A * x];
}

// ---- Formen: [Länge, Spannweite, Rumpfdurchmesser, Triebwerke, Bauart]; d = Düsen unterm Flügel, h = am Heck, p = Propeller am Hochdecker, k = Kleinflugzeug, x = Hubschrauber
const GROSS = [64, 60, 5.8, 2, 'd'], VIER = [73, 72, 6.6, 4, 'd'], MITTEL = [38, 35, 4, 2, 'd'], KURZ = [32, 29, 3.2, 2, 'd'], HECK = [31, 25, 2.8, 2, 'h'], BIZ = [17, 17, 2, 2, 'h'], PROP = [27, 27, 2.8, 2, 'p'], KLEIN = [8.3, 11, 1.2, 1, 'k'], HELI = [11, 11, 1.8, 0, 'x'];
const TYPEN = [[/^A3(8|4)|^B74/, VIER], [/^A400/, [45, 42, 5.6, 4, 'p']], [/^C130|^C30J/, [30, 40, 4.4, 4, 'p']], [/^C17$|^K35|^C5M/, [53, 52, 6.2, 4, 'd']], [/^A3(0|1[0]|3|5)|^B7[678]|^MD11/, GROSS], [/^A2[01]N|^A32|^A31|^A19N|^B73|^B3[789]M|^B75|^P8/, MITTEL], [/^E(1[79]|29)|^BCS|^E75/, KURZ],
  [/^CRJ|^E1[34]5|^F100|^F70|^MD[89]/, HECK], [/^AT[47]|^DH8|^SF34|^C295|^D328/, PROP], [/^(EC|H1|H269|H6|A139|A169|A109|AS|R22|R44|R66|B06|B4[0-3]|NH90|B105|BK17)/, HELI], [/^(C25|C5[0-9]|C6[58]|C7[05]|CL|GL|E5|E35|FA|F2T|F9|LJ|H25|PC24|BE40|PRM|GA[56]|G2)/, BIZ], [/^(B350|BE[29]|PC12|C208|TBM|P180)/, [14, 16, 1.7, 2, 'p']], [/^(C1[0-9]{2}|C2[01][0-9]|P28|PA|DA[24]|SR2|DR40|BE3|BE5|M20|AA5)/, KLEIN]];
const formVon = (f) => TYPEN.find(([m]) => m.test(f.typ ?? ''))?.[1] ?? ({ A1: KLEIN, B1: KLEIN, B4: KLEIN, A2: BIZ, A5: GROSS, A7: HELI }[f.kat] ?? MITTEL);
// Nur Farbtöne fürs Leitwerk, keine Logos
const LINIEN = { DLH: ['Lufthansa', '#0b1f4b'], EWG: ['Eurowings', '#8a1550'], CFG: ['Condor', '#d9a400'], TUI: ['TUI fly', '#3f9fd8'], SXS: ['SunExpress', '#1d4f9c'], PGT: ['Pegasus', '#f0b400'], THY: ['Turkish Airlines', '#c0141c'], TKJ: ['AJet', '#1f57b8'], KLM: ['KLM', '#1c9ad6'], AFR: ['Air France', '#14235e'], BAW: ['British Airways', '#1d2f6b'], SWR: ['Swiss', '#d01317'], AUA: ['Austrian', '#c8102e'], UAE: ['Emirates', '#b5121b'], QTR: ['Qatar Airways', '#5c0d34'], RYR: ['Ryanair', '#12307a'], EZY: ['easyJet', '#ef6b10'], EJU: ['easyJet Europe', '#ef6b10'], VLG: ['Vueling', '#e8b800'], IBE: ['Iberia', '#c3161c'], SAS: ['SAS', '#1a2a80'], FIN: ['Finnair', '#1b2a6b'], LOT: ['LOT', '#1b2d6e'], WZZ: ['Wizz Air', '#b0127b'], CXI: ['Corendon', '#d0202a'], FDX: ['FedEx', '#4d148c'], UPS: ['UPS', '#4a2c12'], BCS: ['DHL', '#d9a400'], GEC: ['Lufthansa Cargo', '#0b1f4b'], RCH: ['US Air Force', '#6d747a'], RRR: ['Royal Air Force', '#6d747a'], GAF: ['Luftwaffe', '#6d747a'], BAF: ['Belgian Air Force', '#6d747a'] };
const WEISS = farbe('#eef1f4'), GRAU = farbe('#a9b2ba'), DUNKEL = farbe('#3a4148'), MIL = farbe('#858d93'), MARINE = farbe('#27405f');

/** Blick nach +z, Mitte im Ursprung */
function baue([L, B, D, n, art], leit, mil) {
  const b = new Bau(), R = D / 2, F = mil ? MIL : WEISS, G = mil ? MIL : GRAU, N = 8, h = art === 'k' || art === 'x' ? .5 : 1;
  const ringe = art === 'x' ? [[-L * .5, .12, .5], [-L * .12, .3, .45], [0, 1, 0], [L * .2, 1, 0], [L * .32, .3, -.3]] : [[-L / 2, .1, .55], [-L * .28, .85, .12], [-L * .16, 1, 0], [L * .36, 1, 0], [L * .45, .7, -.1], [L / 2, .12, -.3]];
  const P = ([z, r, y], i) => { const w = i / N * 2 * PI; return [cos(w) * R * r, sin(w) * R * r + y * R, z]; };
  for (let k = 0; k < ringe.length - 1; k++) for (let i = 0; i < N; i++) b.viereck(P(ringe[k], i), P(ringe[k], i + 1), P(ringe[k + 1], i + 1), P(ringe[k + 1], i), k === ringe.length - 2 && i < 4 && i > 0 && h === 1 ? DUNKEL : i > 4 ? G : F);
  const flaeche = (a, c, t0, t1, d, f) => { const o = (p, s) => [p[0], p[1] + s * d, p[2]], v = [p2(a, t0), p2(c, t1)]; for (const s of [.5, -.5]) b.viereck(o(v[0][0], s), o(v[1][0], s), o(v[1][1], s), o(v[0][1], s), f); b.viereck(o(v[0][0], -.5), o(v[1][0], -.5), o(v[1][0], .5), o(v[0][0], .5), f); };
  const p2 = (p, t) => [[p[0], p[1], p[2] + t / 2], [p[0], p[1], p[2] - t / 2]], roehre = (x, y, z, l, r, f) => { for (let i = 0; i < 6; i++) { const q = (j, e) => [x + cos(j * PI / 3) * r * (e < 0 ? .7 : 1), y + sin(j * PI / 3) * r * (e < 0 ? .7 : 1), z + e * l / 2]; b.viereck(q(i, -1), q(i + 1, -1), q(i + 1, 1), q(i, 1), f); b.dreieck(q(i, 1), q(i + 1, 1), [x, y, z + l * .4], DUNKEL); b.dreieck(q(i, -1), q(i + 1, -1), [x, y, z - l / 2], DUNKEL); } };
  const leitwerk = (y0, hoch, tiefe, z, f) => { for (const s of [.5, -.5]) b.viereck([s * .3 * h, y0, z + tiefe / 2], [s * .3 * h, y0, z - tiefe / 2], [s * .15 * h, y0 + hoch, z - tiefe * .75], [s * .15 * h, y0 + hoch, z - tiefe * .25], f); };
  if (art === 'x') { // Rotor als dünne Scheibe
    leitwerk(0, 1.6, 1.2, -L * .47, leit); const y = R * 1.5; b.kasten(0, R * .8, L * .06, .3, R * .7, .3, 0, DUNKEL); for (let i = 0; i < 4; i++) b.kasten(cos(i * PI / 2 + .4) * B / 4, y, L * .06 + sin(i * PI / 2 + .4) * B / 4, B / 2, .06, .35, i * PI / 2 + .4, DUNKEL); for (const s of [-1, 1]) b.kasten(s * R, -R * 1.5, L * .08, .12, .12, L * .3, 0, DUNKEL); return b.geometrie();
  }
  const oben = art === 'p' || art === 'k', y = oben ? R * .85 : -R * .45, pfeil = oben ? 0 : B * .22, wz = L * .04, v = oben ? 0 : B * .045, wurzel = oben ? B * .1 : L * .19, spitze = wurzel * (oben ? .6 : .26);
  for (const s of [-1, 1]) {
    flaeche([s * R * .5, y, wz], [s * B / 2, y + v, wz - pfeil], wurzel, spitze, oben ? .25 * h : .5, G);
    const T = art === 'h' || (art === 'p' && L > 20), hy = T ? R + L * .15 : R * .4; flaeche([0, hy, -L * (T ? .47 : .42)], [s * B * .18, hy + (T ? 0 : B * .02), -L * .47], L * .09, L * .045, .25 * h, G);
    if (!oben && n) flaeche([s * B / 2, y + v, wz - pfeil], [s * B / 2 * 1.01, y + v + B * .045, wz - pfeil - spitze * .5], spitze, spitze * .4, .15, leit);
    if (art === 'd') for (const q of n === 4 ? [.3, .56] : [.32]) roehre(s * B / 2 * q, y + v * q - D * .32, wz - pfeil * q + wurzel * .42, D * 1.05, D * (n === 4 ? .24 : .29), mil ? MIL : leit);
    if (art === 'h') roehre(s * (R + D * .28), R * .35, -L * .3, L * .15, D * .24, G);
    if (art === 'p') for (const q of n === 4 ? [.28, .55] : [.3]) { const x = s * B / 2 * q; roehre(x, y - .3, wz + wurzel * .5, wurzel * 1.6, D * .17, F); b.kasten(x, y - .3 - B * .045, wz + wurzel * 1.35, .22, B * .09, .1, 0, DUNKEL); b.kasten(x, y - .4, wz + wurzel * 1.35, B * .09, .22, .1, 0, DUNKEL); }
  }
  if (art === 'k') b.kasten(0, -B * .08, L / 2, .1, B * .16, .06, 0, DUNKEL);
  leitwerk(R * .5, L * .16, L * .13, -L * .41, leit); return b.geometrie();
}

const mitte = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), glatt = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Ort zur Zeit t: Kurve durch die Punkte; davor null, danach höchstens 12 s geradeaus weiter. Punkte: [Zeit, x, y, z] */
export function lage(s, t) {
  const n = s.length; if (n < 2 || t < s[0][0] || t > s[n - 1][0] + 12) return null; let i = n - 2; while (i > 0 && s[i][0] > t) i--; const b = s[i], c = s[i + 1], d = c[0] - b[0], u = (t - b[0]) / d;
  if (u > 1) return [1, 2, 3].map((k) => c[k] + (c[k] - b[k]) * (u - 1) * (k === 2 ? .5 : 1)); // Nachbarpunkte auf gleichen Zeitabstand bringen, sonst ruckelt es bei ungleichen Pausen
  const a = s[i - 1], e = s[i + 2]; return [1, 2, 3].map((k) => { const A = a ? b[k] - (b[k] - a[k]) / (b[0] - a[0]) * d : 2 * b[k] - c[k], E = e ? c[k] + (e[k] - c[k]) / (e[0] - c[0]) * d : 2 * c[k] - b[k]; return mitte(A, b[k], c[k], E, u); });
}

export class Flieger {
  constructor(szene, kamera, schild) {
    this.szene = szene; this.k = kamera; this.schild = schild; this.an = true; this.da = new Map(); this.formen = new Map(); this.warten = 0; this.pause = TAKT; this.uhr = null; this.laut = 0; this.t = 0; this.blick = 0;
    const g = this.lg = new THREE.BufferGeometry(), M = 64 * 5; for (const [n, k] of [['position', 3], ['color', 3], ['kraft', 1]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(M * k), k)); g.setDrawRange(0, 0);
    this.lichter = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { hoehe: { value: 800 } }, vertexShader: 'uniform float hoehe;attribute vec3 color;attribute float kraft;varying vec4 c;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;c=vec4(color,min(1.,kraft));gl_PointSize=clamp((.45+.55*kraft)*(7.+1500./max(-m.z,1.))*hoehe/800.,3.,70.);}', fragmentShader: 'varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(c.rgb*(smoothstep(.5,.2,r)*1.3+pow(1.-r,2.)*.7)*c.a,1.);}' }));
    this.lichter.frustumCulled = false; this.lichter.renderOrder = 3; szene.add(this.lichter);
    const s = this.streif = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([-6, 0, 0, 6, 0, 0, 22, 0, -5000, -22, 0, -5000], 3)); s.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, .75, 1, 1, 1, .75, 1, 1, 1, 0, 1, 1, 1, 0], 4)); s.setIndex([0, 1, 2, 0, 2, 3]);
  }
  /** Neue Daten einarbeiten (auch für den Test) */
  nimm(d, jetzt = performance.now() / 1000) {
    const u = d.jetzt - jetzt; this.uhr = this.uhr === null || abs(this.uhr - u) > 30 ? u : max(this.uhr, u); // die schnellste Antwort geht am genauesten
    for (const f of d.flieger) {
      let q = this.da.get(f.id); if (!q) { q = { ...f, spur: [], neig: 0, ruf: f.ruf }; this.da.set(f.id, q); } q.ruf ??= f.ruf; const l = q.spur.at(-1)?.[0] ?? 0;
      for (const [t, la, lo, h] of f.spur) if (t > l + .3) { const [x, z] = ort(la, lo); q.spur.push([t, x, h, z]); } if (q.spur.length > 60) q.spur.splice(0, q.spur.length - 60);
    }
    for (const [id, q] of this.da) if ((q.spur.at(-1)?.[0] ?? 0) < d.jetzt - VERZUG - 20) this.weg(id, q);
  }
  async hole() {
    this.warten = 1e9; const ab = new AbortController(), t = setTimeout(() => ab.abort(), 8000);
    try { const r = await fetch(ADRESSE, { signal: ab.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw 0; this.nimm(await r.json()); this.pause = TAKT; } catch { this.pause = min(120, this.pause * 2); } clearTimeout(t); this.warten = this.pause;
  }
  weg(id, q) { if (q.o) { this.szene.remove(q.o); q.stoff.dispose(); q.streif.material.dispose(); } this.da.delete(id); }
  leeren() { for (const [id, q] of [...this.da]) this.weg(id, q); this.lg.setDrawRange(0, 0); this.schild.hidden = true; this.laut = 0; }
  koerper(q) {
    const form = formVon(q), linie = q.ruf?.slice(0, 3), ton = q.mil ? '#6d747a' : LINIEN[linie]?.[1], k = form.join() + (ton ?? '') + q.mil; if (!this.formen.has(k)) this.formen.set(k, baue(form, ton ? farbe(ton) : MARINE, q.mil));
    q.stoff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, transparent: true }); q.o = new THREE.Mesh(this.formen.get(k), q.stoff); q.o.renderOrder = 2; q.o.frustumCulled = false; q.o.rotation.order = 'YXZ'; q.form = form;
    q.streif = new THREE.Mesh(this.streif, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); q.streif.frustumCulled = false; q.streif.renderOrder = 1; q.streif.position.z = -form[0] / 2; q.o.add(q.streif); this.szene.add(q.o);
    const z = LINIEN[linie]?.[0]; q.text = [q.ruf ?? (form === HELI ? 'Hubschrauber' : form === KLEIN ? 'Kleinflugzeug' : 'Flugzeug'), z, q.name ? q.name.replace(/\b(AIRBUS|BOEING|CESSNA|EMBRAER|BOMBARDIER|DASSAULT|PIPER|ROBIN|DIAMOND|BEECH)\b/, (s) => s[0] + s.slice(1).toLowerCase()).replace(/(Airbus) A-/, '$1 A') : q.typ].filter(Boolean);
  }
  /** wetter: Lage aus wetter.js, sicht: (a, b) → 1, wenn kein Haus dazwischen steht, hoehe: Bildhöhe */
  schritt(dt, wetter, sicht, hoehe) {
    if (!this.an) return; if ((this.warten -= dt) < 0) this.hole(); if (this.uhr === null) return;
    this.t += dt; const jetzt = performance.now() / 1000 + this.uhr - VERZUG, K = this.k.position, P = this.lg.attributes, N = LICHT.nacht.value, vorn = this.k.getWorldDirection(new THREE.Vector3()), v = new THREE.Vector3(); let n = 0, laut = 0, best = null, nah = cos(.16);
    const licht = (q, x, y, z, f, kraft) => { if (n >= 320 || kraft < .03) return; v.set(x, y, z).applyMatrix4(q.o.matrixWorld); P.position.setXYZ(n, v.x, v.y, v.z); P.color.setXYZ(n, ...f); P.kraft.setX(n++, kraft); };
    for (const q of this.da.values()) {
      const a = lage(q.spur, jetzt), b = a && (lage(q.spur, jetzt + 1) ?? a), c = a && (lage(q.spur, jetzt - 1) ?? a); if (!a) { if (q.o) q.o.visible = false; continue; } if (!q.o) this.koerper(q); q.o.visible = true;
      const dx = b[0] - c[0], dy = b[1] - c[1], dz = b[2] - c[2], w = Math.atan2(dx, dz), g = hypot(dx, dz); // Schräglage aus der Kurve
      if (g > 6) { const w1 = Math.atan2(b[0] - a[0], b[2] - a[2]), w0 = Math.atan2(a[0] - c[0], a[2] - c[2]), dreh = b === a || c === a ? 0 : Math.atan2(sin(w1 - w0), cos(w1 - w0)); q.w = w; q.neig += (max(-.5, min(.5, -Math.atan(dreh * g / 2 / 9.81))) - q.neig) * min(1, dt * .8); }
      const rx = a[0] - K.x, ry = a[1] - K.y, rz = a[2] - K.z, d = hypot(rx, ry, rz), naeher = min(1, FERN / d), klein = q.form[1], gross = max(1, d * .0045 / klein); // Weit weg: näher heran und verkleinert, sieht gleich aus. Winzige bleiben als Punkt erkennbar
      q.o.position.set(K.x + rx * naeher, K.y + ry * naeher, K.z + rz * naeher); q.o.scale.setScalar(naeher * gross); q.o.rotation.set(-Math.atan2(dy, max(g, 1)) - (a[1] < 1500 ? .04 : .02), q.w ?? 0, q.neig); q.o.updateMatrixWorld();
      const decke = wetter.w > .85 ? 1 - glatt(700, 1300, a[1]) : wetter.w > .6 ? 1 - .5 * glatt(1500, 3000, a[1]) : 1, klar = exp(-d / max(200, wetter.sicht * .55)) * decke; q.stoff.opacity = min(1, klar * 1.15); q.o.visible = klar > .015;
      const st = q.streif; st.visible = a[1] > 8000 && wetter.w < .85; if (st.visible) { st.material.opacity = klar * Math.max(1 - N * .8, Math.min(.9, LICHT.streif.value.r * (1 - LICHT.streif.value.g) * 2.2 * (1 - N * .35))); st.material.color.copy(LICHT.streif.value); /* hoch oben scheint die Sonne noch, wenn es unten dämmert */ st.scale.set(1 / gross, 1, 1 / gross); }
      if (klar > .015) { const [L, B] = q.form, blitz = (this.t + q.id * .37) % 1.2 < .07 ? 1.6 : 0, s = klar * (.35 + .65 * N); licht(q, B / 2, 0, -B * .1, [1, .1, .08], s * .8); licht(q, -B / 2, 0, -B * .1, [.1, 1, .25], s * .8); /* links rot, rechts grün */ licht(q, 0, 0, -L / 2, [1, 1, 1], s * .6 + blitz * s); licht(q, 0, B * .06, 0, [1, .12, .08], (this.t + q.id * .61) % 1.3 < .1 ? s * 1.3 : 0);
        if (a[1] < 3000 && q.form !== KLEIN) { const zu = -(sin(q.w ?? 0) * rx + cos(q.w ?? 0) * rz) / d; licht(q, 0, -1, L * .3, [1, .96, .85], klar * (.25 + 2.2 * max(0, zu) ** 3) * (.6 + .4 * N)); } }
      const punkt = (rx * vorn.x + ry * vorn.y + rz * vorn.z) / d; if (klar > .05 && punkt > nah) { nah = punkt; best = [q, a, d]; }
      laut = max(laut, (q.form === KLEIN ? .35 : q.form === HELI ? .8 : q.form[3] === 4 ? 1.3 : 1) * (450 / max(d, 250)) ** 1.5);
    }
    for (const k in P) P[k].needsUpdate = true; this.lg.setDrawRange(0, n); this.lichter.material.uniforms.hoehe.value = hoehe; this.laut = laut > .02 ? min(1, laut) : 0;
    if (best && (this.blick -= dt) < 0) { this.blick = .3; const [q, a, d] = best, r = min(1, 400 / d); this.frei = sicht(K, { x: K.x + (a[0] - K.x) * r, y: K.y + (a[1] - K.y) * r, z: K.z + (a[2] - K.z) * r }) === 1 ? q : null; }
    const [q, a, d] = best ?? []; this.schild.hidden = !q || this.frei !== q; if (this.schild.hidden) return;
    v.copy(q.o.position).project(this.k); const text = `${q.text.join(' · ')}\n${Math.round(a[1] / 10) * 10} m hoch, ${(d / 1000).toFixed(1).replace('.', ',')} km entfernt`; if (this.schild.textContent !== text) this.schild.textContent = text;
    this.schild.style.left = `${min(88, max(12, (v.x + 1) * 50))}%`; this.schild.style.top = `${min(88, max(6, (1 - v.y) * 50))}%`;
  }
}
