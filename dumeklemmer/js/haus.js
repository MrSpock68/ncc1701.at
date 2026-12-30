// Ein Haus aus Grundriss, Traufhöhe und Dachform.
import * as THREE from 'three';
import { farbe } from './bau.js';

const WAND = ['#f3efe6', '#ebe4d3', '#f6f3ee', '#e8dcc0', '#dfe0dc', '#efe2c8', '#b5735a', '#a4614b', '#c9a98c', '#f1ead9'].map(farbe);
const DACH = ['#8c4a37', '#7a4335', '#4a4b4f', '#5b4a42', '#3f4247', '#94533c', '#6a4a3e'].map(farbe);
const TUER = ['#5b3a26', '#2f4a3a', '#7c2f2a', '#39424d', '#e6e3da'].map(farbe);
const FLACH = farbe('#7d7f80'), PUTZ = farbe('#d9d6cd'), HOLZ = farbe('#6b5844'), TOR = farbe('#c8cac8'), KAMIN = farbe('#8a5546'), SOCKEL = farbe('#8f8b83'), SCHEUNE = ['#8a6f55', '#a4614b', '#b9b2a4'].map(farbe);
const eigene = (s) => (typeof s === 'string' && (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s) || s.toLowerCase() in THREE.Color.NAMES) ? farbe(s.toLowerCase()).map((v) => .05 + v * .85) : null);

function rechteck(r) { // kleinstes umschließendes Rechteck: Mitte, Firstrichtung, halbe Länge und Breite
  let best = null;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .5) continue;
    const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9;
    for (const p of r) { const s = p[0] * ux + p[1] * uz, t = -p[0] * uz + p[1] * ux; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    const f = (s1 - s0) * (t1 - t0); if (best && f >= best.f - .01) continue;
    const ms = (s0 + s1) / 2, mt = (t0 + t1) / 2, quer = t1 - t0 > s1 - s0;
    best = { f, x: ms * ux - mt * uz, z: ms * uz + mt * ux, ux: quer ? -uz : ux, uz: quer ? ux : uz, L: Math.max(s1 - s0, t1 - t0) / 2, B: Math.min(s1 - s0, t1 - t0) / 2 };
  }
  return best;
}
function weiten(r, d) { // Grundriss im Uhrzeigersinn nach außen versetzen
  const n = r.length, aus = [];
  for (let i = 0; i < n; i++) {
    const a = r[(i + n - 1) % n], b = r[i], c = r[(i + 1) % n], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const n1 = [-(b[1] - a[1]) / l1, (b[0] - a[0]) / l1], n2 = [-(c[1] - b[1]) / l2, (c[0] - b[0]) / l2];
    const k = d / Math.max(1 + n1[0] * n2[0] + n1[1] * n2[1], .5); aus.push([b[0] + (n1[0] + n2[0]) * k, b[1] + (n1[1] + n2[1]) * k]);
  }
  return aus;
}
function schneiden(r, a, b, c) { // Teil mit a·x + b·z + c >= 0
  const aus = [];
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], dp = a * p[0] + b * p[1] + c, dq = a * q[0] + b * q[1] + c;
    if (dp >= 0) aus.push(p);
    if (dp * dq < 0) { const t = dp / (dp - dq); aus.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return aus;
}
function flaeche(bau, r, loecher, hf, f) {
  if (r.length < 3) return; const v = (p) => new THREE.Vector2(p[0], p[1]);
  const alle = [r, ...loecher].flat(); let d; try { d = THREE.ShapeUtils.triangulateShape(r.map(v), loecher.map((l) => l.map(v))); } catch { return; }
  for (const [a, b, c] of d) {
    let A = alle[a], B = alle[b], C = alle[c]; if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0) [B, C] = [C, B];
    bau.dreieck([A[0], hf(A), A[1]], [B[0], hf(B), B[1]], [C[0], hf(C), C[1]], f);
  }
}

/** b = {wand, dach, glatt}, kante(ax, az, bx, bz, oben) meldet Hindernisse */
export function haus(d, b, kante) {
  const [k, mitte, unten, h, form, dh, klasse, tuer, , loecher, , farben] = d, r = [];
  for (let i = 0; i < k.length; i += 2) r.push([k[i], k[i + 1]]);
  const z = Math.abs(Math.sin(k[0] * 12.9898 + k[1] * 78.233) * 43758.5453) % 1, z2 = (z * 97) % 1, trauf = mitte + h, R = rechteck(r); if (!R) return;
  const wand = eigene(farben[0]) ?? (klasse === 1 ? PUTZ : klasse === 3 ? WAND[7] : klasse === 4 ? WAND[4] : WAND[Math.floor(z * WAND.length)]);
  const dach = eigene(farben[1]) ?? (form === 0 ? FLACH : DACH[Math.floor(z2 * DACH.length)]);
  const quer = (p) => -(p[0] - R.x) * R.uz + (p[1] - R.z) * R.ux, laengs = (p) => (p[0] - R.x) * R.ux + (p[1] - R.z) * R.uz;
  const roh = form === 1 ? (p) => dh * (1 - Math.abs(quer(p)) / R.B) : form === 2 ? (p) => dh * Math.min(R.B - Math.abs(quer(p)), R.L - Math.abs(laengs(p))) / R.B
    : form === 3 ? (p) => dh * (quer(p) / R.B + 1) / 2 : () => 0;
  const oben = (p) => trauf + Math.max(0, roh(p));
  const innen = (loecher || []).map((l) => { const q = []; for (let i = 0; i < l.length; i += 2) q.push([l[i], l[i + 1]]); return q; });

  if (klasse === 2) { for (const p of r) b.glatt.kasten(p[0], unten - .3, p[1], .16, trauf - unten + .3, .16, 0, HOLZ); }
  else for (const [ring, aussen] of [[r, 1], ...innen.map((l) => [l, 0])]) for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .05) continue;
    if (aussen) kante(p[0], p[1], q[0], q[1], trauf);
    const sockel = Math.min(unten, mitte) - .6, stock = klasse === 3 ? h * 1.05 : 2.9, felder = l < 1.7 ? 0 : Math.max(1, Math.round(l / (klasse === 3 ? 4 : 3.1)));
    const A = [p[0], sockel, p[1]], B = [q[0], sockel, q[1]], C = [q[0], trauf, q[1]], D = [p[0], trauf, p[1]];
    if (klasse === 1 || !felder) b.glatt.viereck(A, B, C, D, wand);
    else {
      const o = Math.floor(z * 4 + i) / 4; b.wand.viereck(A, B, C, D, wand, [o, (sockel - mitte - .15) / stock / 4, o + felder / 4, (trauf - mitte - .15) / stock / 4]);
    }
    if (form && aussen) { // Giebel und Dachschrägen
      const teile = [0]; const n = form === 1 ? 0 : Math.ceil(l / 2);
      if (form === 1) { const a = quer(p), c = quer(q); if (a * c < 0) teile.push(a / (a - c)); } else if (form === 2) for (let t = 1; t < n; t++) teile.push(t / n);
      teile.push(1); const bei = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      for (let t = 1; t < teile.length; t++) {
        const u = bei(teile[t - 1]), v = bei(teile[t]), hu = oben(u), hv = oben(v); if (hu < trauf + .05 && hv < trauf + .05) continue;
        b.glatt.dreieck([u[0], trauf, u[1]], [v[0], trauf, v[1]], [v[0], hv, v[1]], wand); b.glatt.dreieck([u[0], trauf, u[1]], [v[0], hv, v[1]], [u[0], hu, u[1]], wand);
      }
    }
    if (aussen && i === tuer) {
      const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, w = Math.atan2(-uz, ux);
      b.glatt.kasten(mx, mitte - .4, mz, 1.35, 2.75, .16, w, WAND[2]); b.glatt.kasten(mx, mitte, mz, 1.05, 2.15, .24, w, TUER[Math.floor(z2 * TUER.length)]);
      b.glatt.kasten(mx - uz * .55, mitte - .9, mz + ux * .55, 1.7, .92, 1.1, w, FLACH);
    }
  }
  if (klasse === 1 && r.length === 4 && h < 3) { // Garagentor an der ersten kurzen Seite
    let best = null; for (let i = 0; i < 4; i++) { const p = r[i], q = r[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > 2.2 && (!best || l < best.l - .2)) best = { p, q, l }; }
    if (best && best.l < 7) { const { p, q, l } = best; b.glatt.kasten((p[0] + q[0]) / 2, mitte, (p[1] + q[1]) / 2, Math.min(l - .5, 5), 2.05, .12, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), TOR); }
  }
  // Dach
  const hf = (p) => trauf + roh(p) + .06, w = weiten(r, form ? .4 : .12), s = -R.uz, c = R.ux, m = -(R.x * s + R.z * c), a2 = R.ux, b2 = R.uz, m2 = -(R.x * a2 + R.z * b2);
  if (form === 1) { flaeche(b.dach, schneiden(w, s, c, m), [], hf, dach); flaeche(b.dach, schneiden(w, -s, -c, -m), [], hf, dach); }
  else if (form === 2) {
    const D = R.L - R.B, ab = (...e) => e.reduce((q, [x, y, v]) => schneiden(q, x, y, v), w);
    for (const g of [1, -1]) {
      flaeche(b.dach, ab([g * s, g * c, g * m], [g * s - a2, g * c - b2, g * m - m2 + D], [g * s + a2, g * c + b2, g * m + m2 + D]), [], hf, dach);
      flaeche(b.dach, ab([g * a2 - s, g * b2 - c, g * m2 - m - D], [g * a2 + s, g * b2 + c, g * m2 + m - D]), [], hf, dach);
    }
  } else flaeche(b.dach, w, innen, form ? hf : () => trauf + .12, dach);
  for (let i = 0; i < w.length; i++) { // Dachkante
    const p = w[i], q = w[(i + 1) % w.length], a = quer(p), e = quer(q), t = form === 1 && a * e < 0 ? a / (a - e) : 0, mitteP = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    for (const [u, v] of t ? [[p, mitteP], [mitteP, q]] : [[p, q]]) { const hu = form ? hf(u) : trauf + .12, hv = form ? hf(v) : trauf + .12; b.dach.viereck([u[0], hu - .22, u[1]], [v[0], hv - .22, v[1]], [v[0], hv, v[1]], [u[0], hu, u[1]], dach); }
  }
  if (form && klasse === 0 && z2 < .8) { const o = (z - .5) * R.L, q = R.B * .3, x = R.x + R.ux * o - R.uz * q, y = R.z + R.uz * o + R.ux * q; if (R.B > 2.5) b.glatt.kasten(x, trauf + roh([x, y]) - .4, y, .6, 1.7, .6, Math.atan2(-R.uz, R.ux), KAMIN); }
}

/** Echtes Gebäude aus LoD2: alle Wand- und Dachflächen sind vermessen. b = {wand, dach, glatt, nummer} */
const BRUCH = [.43, .39, .33], KRONE = [.3, .28, .25];
export function hausEcht(d, x0, z0, b, kante, gelaende, pfosten) {
  const [e, waende, daecher, grund, y0, klasse, tuer, adr, farben, zufall, d10, nachbarn] = d, durch = (klasse !== 2 && klasse !== 8 && d10) || null, ohne = klasse === 2 && d10 ? d10 : [], z = zufall / 9973, z2 = (z * 97) % 1, P = []; for (let i = 0; i < e.length; i += 3) P.push([x0 + e[i] / 20, y0 + e[i + 2] / 20, z0 + e[i + 1] / 20]);
  const hoch = P.reduce((m, p) => Math.max(m, p[1]), -1e9), offen = klasse === 2 || klasse === 8, alt = klasse === 6 || klasse === 7, B0 = b.stein ?? b.glatt; let umfang = 0;
  const wand = eigene(farben[0]) ?? (klasse === 1 ? PUTZ : klasse === 5 ? SCHEUNE[Math.floor(z * 3)] : klasse === 3 ? WAND[7] : klasse === 4 ? WAND[4] : WAND[Math.floor(z * WAND.length)]), dach = eigene(farben[1]) ?? DACH[Math.floor(z2 * DACH.length)];
  const g0 = grund.map((i) => P[i]); for (let i = 0; i < g0.length; i++) { const p = g0[i], q = g0[(i + 1) % g0.length]; if (offen) { if (Math.hypot(q[0] - p[0], q[2] - p[2]) > 1 && !ohne.includes(i)) { pfosten?.(p[0], p[2], y0 - 1, hoch); const o = Math.min(...daecher.flat().map((n) => P[n]).filter((v) => Math.hypot(v[0] - p[0], v[2] - p[2]) < .15).map((v) => v[1]), hoch); b.glatt.kasten(p[0], y0 - .4, p[2], .14, o - y0 + .35, .14, 0, HOLZ); } } else if (y0 - gelaende(p[0], p[2]) < 2 && !durch?.[1].includes(i)) kante(p[0], p[2], q[0], q[2], hoch); }
  if (klasse === 8) for (let i = 0; i < g0.length; i++) { // Schutzhütte: Bretterwände und Bänke, zum Weg hin offen
    const p = g0[i], q = g0[(i + 1) % g0.length], l = Math.hypot(q[0] - p[0], q[2] - p[2]); if (i === tuer || l < .7) continue; const mx = g0.reduce((m, v) => m + v[0], 0) / g0.length, mz = g0.reduce((m, v) => m + v[2], 0) / g0.length, x = (p[0] + q[0]) / 2, zz = (p[2] + q[2]) / 2, w = Math.atan2(-(q[2] - p[2]) / l, (q[0] - p[0]) / l); let nx = (q[2] - p[2]) / l, nz = -(q[0] - p[0]) / l; if ((mx - x) * nx + (mz - zz) * nz < 0) { nx = -nx; nz = -nz; }
    const y = Math.min(gelaende(p[0], p[2]), gelaende(q[0], q[2]), gelaende(x, zz)), o = Math.max(gelaende(p[0], p[2]), gelaende(q[0], q[2])); b.glatt.kasten(x, y - .3, zz, l, .3 + o - y + .12, .07, w, HOLZ); for (let k = 0; k < 7; k++) b.glatt.kasten(x, o + .12 + k * .165, zz, l, .15, .045, w, HOLZ.map((v) => v * (k & 1 ? .92 : 1.06)));
    if (l > 1.5) { const Y = o + .4, t = l - .7; b.glatt.kasten(x + nx * .28, Y, zz + nz * .28, t, .05, .38, w, HOLZ.map((v) => v * 1.35)); for (const s of [-1, 1]) b.glatt.kasten(x + nx * .28 + (q[0] - p[0]) / l * s * t * .4, y - .1, zz + nz * .28 + (q[2] - p[2]) / l * s * t * .4, .07, Y - y + .1, .3, w, HOLZ); }
    kante(p[0], p[2], q[0], q[2], o + 1.3);
  }
  const lichte = Math.min(3.9, hoch - y0 - .4); if (durch) { const v = g0.map((p) => new THREE.Vector2(p[0], p[2])); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v, [])) { const f = (p) => [p[0], y0 + lichte, p[2]]; b.dach.dreieck(f(g0[i]), f(g0[j]), f(g0[k]), PUTZ); } }
  const glattW = wand.map((v) => v * .84); // Fassadenbild ist etwas dunkler als reine Farbe, sonst sieht man Flicken
  if (!offen) waende.forEach((w, nr) => {
    let r = w.map((i) => P[i]), a = null, c = null, q = 0; for (const u of r) for (const v of r) { const l = Math.hypot(v[0] - u[0], v[2] - u[2]); if (l > q) { q = l; a = u; c = v; } } if (q < .08) return;
    // a → c in Laufrichtung der Unterkante, damit die Außenseite stimmt
    let nx = 0, nz = 0; r.forEach((p, i) => { const v = r[(i + 1) % r.length]; nx += (p[1] - v[1]) * (p[2] + v[2]); nz += (p[0] - v[0]) * (p[1] + v[1]); }); let ux = (c[0] - a[0]) / q, uz = (c[2] - a[2]) / q; if (-uz * nx + ux * nz < 0) { ux = -ux; uz = -uz; [a, c] = [c, a]; }
    const s = (p) => (p[0] - a[0]) * ux + (p[2] - a[2]) * uz, L = q, unten = Math.min(...r.map((p) => p[1])), boden = unten - y0 < .6, tor = durch?.[0].includes(nr), tief = tor ? y0 + lichte : boden ? unten - 1.6 : unten; r = r.map((p) => [p[0], boden && p[1] - unten < .6 ? tief : p[1], p[2]]);
    const an = (t) => { const o = r.filter((p) => Math.abs(s(p) - t) < .1).map((p) => p[1]); return o.length > 1 || (o.length && o[0] > tief + .5) ? Math.max(...o) : tief; }, trauf = Math.min(an(0), an(L)), bei = (t, y, o = 0) => [a[0] + ux * t - uz * o, y, a[2] + uz * t + ux * o];
    const voll = trauf - (tor ? tief : Math.max(unten, y0)), fenster = klasse !== 1 && klasse < 5 && L > 1.7 && voll > 1.9;
    if (trauf > tief + .1) {
      if (fenster) { const st = klasse === 3 ? 1 : Math.max(1, Math.round(voll / 2.85)), sh = voll / st, n = Math.max(1, Math.round(L / (klasse === 3 ? 4.5 : 3.1))), o = Math.floor(z * 4 + nr) / 4, u0 = tor ? tief : Math.max(unten, y0); const v0 = Math.floor(z2 * 4) / 4, zu = Array.from({ length: n }, (_, i) => { let k = 0; if (tor || !boden) return 0; const g = Math.max(...[.25, .5, .75].map((f) => { const p = bei(L * (i + f) / n, 0, .35); return gelaende(p[0], p[2]); })); while (k < st - 1 && g > u0 + (k + .24) * sh) k++; return k; }); // wo das Gelände höher steht als die Fensterbank, bleibt die Wand zu
        for (let i = 0; i < n;) { let j = i + 1; while (j < n && zu[j] === zu[i]) j++; const t0 = L * i / n, t1 = L * j / n, k = zu[i], y = k ? u0 + k * sh : tief; b.wand.viereck(bei(t0, y), bei(t1, y), bei(t1, trauf), bei(t0, trauf), wand, [o + i / 4, v0 + (y - u0) / sh / 4, o + j / 4, v0 + st / 4]); if (k) b.glatt.viereck(bei(t0, tief), bei(t1, tief), bei(t1, y), bei(t0, y), glattW); i = j; } if (tief < u0) b.glatt.viereck(bei(0, tief, .03), bei(L, tief, .03), bei(L, u0 + .25, .03), bei(0, u0 + .25, .03), SOCKEL); }
      else (alt ? B0 : b.glatt).viereck(bei(0, tief), bei(L, tief), bei(L, trauf), bei(0, trauf), alt ? BRUCH : glattW);
      if (klasse === 7 && voll > 6) { const u = umfang; umfang += L; for (const [v, o] of [[.4, 0], [.68, 2.6]]) if (Math.floor((u + o) / 5.2) !== Math.floor((umfang + o) / 5.2)) { const w = Math.atan2(-uz, ux), y = Math.max(unten, y0) + voll * v, [x, , t] = bei(L / 2, y); b.glatt.kasten(x, y - .12, t, .5, 1.34, .1, w, [.36, .33, .29]); b.glatt.kasten(x, y, t, .17, 1.1, .16, w, [.02, .02, .02]); } } // Schießscharten
    }
    const oben = trauf > tief + .1 ? halb(r, trauf) : r; if (oben.length > 2) { // Giebel
      const v = oben.map((p) => new THREE.Vector2(s(p), p[1])); let t; try { t = THREE.ShapeUtils.isClockWise(v) ? (oben.reverse(), v.reverse()) : v; for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(t, [])) (alt ? B0 : b.glatt).dreieck(oben[i], oben[j], oben[k], alt ? BRUCH : glattW); } catch { /* entartet */ }
      const first = Math.max(...oben.map((p) => p[1])), sp = oben.filter((p) => p[1] > first - .05).reduce((m, p, i, l) => m + s(p) / l.length, 0); if (klasse === 0 && first - trauf > 2.7 && L > 5 && sp > L * .25 && sp < L * .75) { const o = Math.floor(z * 4) / 4; b.wand.viereck(bei(sp - 1.15, trauf + .05, .04), bei(sp + 1.15, trauf + .05, .04), bei(sp + 1.15, trauf + 2.15, .04), bei(sp - 1.15, trauf + 2.15, .04), wand, [o, 0, o + .25, .25]); }
    }
    if (nr === tuer) {
      const w = Math.atan2(-uz, ux), m = L / 2, vorn = bei(m, 0, .8), grundT = gelaende(vorn[0], vorn[2]), y = Math.max(y0, unten, klasse === 1 || klasse === 5 ? -1e9 : Math.min(grundT + .04, trauf - 2.5)), [x, , t] = bei(m, y); // am Hang liegt die Tür auf Gehweghöhe
      if (klasse === 1) { if (trauf - y > 1.9) b.glatt.kasten(x, y, t, Math.min(L - .4, 5), Math.min(2.1, trauf - y - .1), .1, w, TOR); return; } if (klasse === 5) { b.glatt.kasten(x, y, t, Math.min(L - .4, 3.6), Math.min(3.2, voll - .2), .1, w, HOLZ); return; }
      b.glatt.kasten(x, y - .4, t, 1.35, 2.7, .16, w, WAND[2]); b.glatt.kasten(x, y, t, 1.05, 2.12, .24, w, TUER[Math.floor(z2 * TUER.length)]); const st = bei(m, y, .55); b.glatt.kasten(st[0], y - .9, st[2], 1.7, .92, 1.1, w, FLACH); for (let k = 1, n = Math.min(9, Math.ceil((y - grundT - .12) / .18)); k < n; k++) { const q = bei(m, y, .55 + k * .15); b.glatt.kasten(q[0], grundT - .4, q[2], 1.7, y - k * .18 - grundT + .42, 1.1 + k * .3, w, FLACH); } const v = bei(m, y, .45); b.glatt.kasten(v[0], y + 2.36, v[2], 1.7, .08, .95, w, FLACH); b.vordach?.push([v[0], y + 2.4, v[2], w]);
      if (adr) schildNr(b.nummer, adr.split('|')[1], bei, m + .82, y + 1.55);
    }
  });
  // Dächer
  const zahl = new Map(), ks = (i, j) => { const u = P[i], v = P[j], f = (p) => Math.round(p[0] * 10) + ',' + Math.round(p[2] * 10), a = f(u), c = f(v); return a < c ? a + ';' + c : c + ';' + a; };
  for (const w of daecher) w.forEach((i, n) => { const k = ks(i, w[(n + 1) % w.length]); zahl.set(k, (zahl.get(k) ?? 0) + 1); });
  let hell = null; for (const [dn, w] of daecher.entries()) {
    const r = w.map((i) => P[i]); let nx = 0, ny = 0, nz = 0; r.forEach((p, i) => { const v = r[(i + 1) % r.length]; nx += (p[1] - v[1]) * (p[2] + v[2]); ny += (p[2] - v[2]) * (p[0] + v[0]); nz += (p[0] - v[0]) * (p[1] + v[1]); }); const l = Math.hypot(nx, ny, nz); if (l < .02) continue; nx /= l; ny /= l; nz /= l; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const flach = ny > .985, stein = klasse === 6 || (alt && (ny > .9 || Math.max(...r.map((p) => p[1])) - Math.min(...r.map((p) => p[1])) < 1.3)), f = stein ? (ny > .9 ? KRONE : BRUCH) : flach ? (eigene(farben[1]) ?? FLACH) : dach; if (!flach && (!hell || l > hell.l)) hell = { l, r, nx, ny, nz }; const v = r.map((p) => new THREE.Vector2(p[0], p[2])); if (Math.abs(ny) < .05) continue;
    let t; try { t = THREE.ShapeUtils.triangulateShape(v, []); } catch { continue; } for (const [i, j, k] of t) { let A = r[i], B = r[j], D = r[k]; if ((B[0] - A[0]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[0] - A[0]) > 0) [B, D] = [D, B]; (stein ? (ny > .9 ? b.glatt : B0) : b.dach).dreieck([A[0], A[1] + .02, A[2]], [B[0], B[1] + .02, B[2]], [D[0], D[1] + .02, D[2]], f); }
    const uhr = THREE.ShapeUtils.area(v) > 0 ? 1 : -1, w2 = flach ? .06 : klasse === 1 || offen ? .15 : .32, N = w.length, h = flach ? .3 : .17; if (stein) continue;
    // Dachüberstand, nur an freien Kanten; an Ecken auf Gehrung, damit nichts übersteht
    const aus = r.map((p, i) => { const j = (i + 1) % N, q = r[j], lg = Math.hypot(q[0] - p[0], q[2] - p[2]); return lg < .15 || zahl.get(ks(w[i], w[j])) > 1 || nachbarn?.includes(dn * 64 + i) ? null : [(q[2] - p[2]) / lg * uhr, -(q[0] - p[0]) / lg * uhr]; });
    const punkt = (i, eigen, andere) => { let [x, z] = eigen; if (andere) { const k = 1 / Math.max(.4, 1 + x * andere[0] + z * andere[1]); x = (x + andere[0]) * k; z = (z + andere[1]) * k; } const p = r[i]; return [p[0] + x * w2, p[1] + .02 - (flach ? 0 : (nx * x + nz * z) / ny * w2), p[2] + z * w2]; };
    for (let i = 0; i < N; i++) { const o = aus[i]; if (!o) continue; const j = (i + 1) % N, p = r[i], q = r[j], p2 = punkt(i, o, aus[(i + N - 1) % N]), q2 = punkt(j, o, aus[j]), n = (v) => [v[0], v[1] - h, v[2]], a = (v) => [v[0], v[1] + .02, v[2]];
      b.dach.viereck(a(p), a(q), q2, p2, f); b.dach.viereck(n(p2), n(q2), q2, p2, f); if (!flach) b.dach.viereck(n(p), n(q), n(q2), n(p2), f);
      if (!aus[(i + N - 1) % N]) b.dach.viereck(n(p), n(p2), p2, a(p), f); if (!aus[j]) b.dach.viereck(n(q2), n(q), a(q), q2, f); }
  }
  if (hell && klasse === 0 && z2 < .75) { const p = [...hell.r].sort((u, v) => v[1] - u[1]), m = hell.r.reduce((q, v) => [q[0] + v[0] / hell.r.length, q[1] + v[1] / hell.r.length, q[2] + v[2] / hell.r.length], [0, 0, 0]), t = .62, x = m[0] + ((p[0][0] + p[1][0]) / 2 - m[0]) * t, k = m[2] + ((p[0][2] + p[1][2]) / 2 - m[2]) * t, y = m[1] - ((x - m[0]) * hell.nx + (k - m[2]) * hell.nz) / hell.ny; b.glatt.kasten(x, y - .5, k, .6, 1.5, .6, z * 0 + Math.atan2(hell.nx, hell.nz), KAMIN); }
}
function halb(r, y) { const aus = []; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], a = p[1] - y, c = q[1] - y; if (a >= -.001) aus.push(p); if (a * c < 0 && Math.abs(a) > .001 && Math.abs(c) > .001) { const t = a / (a - c); aus.push([p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t]); } } return aus.some((p) => p[1] > y + .05) ? aus : []; }
export const ZIFFERN = '0123456789abcdefghijklmnop-/ ';
function schildNr(bau, nr, bei, t, y) { // blaues Emailleschild, ein Feld je Zeichen
  const s = nr.toLowerCase().slice(0, 5), b = .15, h = .24; [...s].forEach((c, i) => { let k = ZIFFERN.indexOf(c); if (k < 0) k = ZIFFERN.length - 1; const u = k / ZIFFERN.length, t0 = t + i * b; bau.viereck(bei(t0, y, .05), bei(t0 + b, y, .05), bei(t0 + b, y + h, .05), bei(t0, y + h, .05), [1, 1, 1], [u, 0, u + 1 / ZIFFERN.length, 1]); });
}
