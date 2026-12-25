// Schilderfabrik für die Autobahn: zeichnet Tafeln auf eine Zeichenfläche, stellt sie auf und blendet sie als Navi ein.
import * as THREE from 'three';
const BLAU = '#0a4c9c', DIN = (px, w = 700) => `${w} ${px}px DINish, Bahnschrift, "DIN Alternate", Arial, sans-serif`, Z = 64; // Z: Zeilenhöhe in Bildpunkten
const misst = document.createElement('canvas').getContext('2d'), breite = (t, px) => { misst.font = DIN(px); return misst.measureText(t).width; };
const eckig = (g, x, y, b, h, r) => { g.beginPath(); g.roundRect(x, y, b, h, r); };

// ---- Bausteine: jeder kennt Breite und Zeichenweg ----
const nummer = (r) => { // Autobahn: weiß auf blau im Sechseck, Bundesstraße: schwarz auf gelb
  const t = r.replace(/^[AB] ?/, ''), a = r[0] === 'A', b = Math.max(70, breite(t, 42) + (a ? 48 : 30));
  return { b, zeig: (g, x, y) => { g.lineWidth = 4; if (a) { g.beginPath(); for (const [i, [p, q]] of [[16, 5], [b - 16, 5], [b - 3, 28], [b - 16, 51], [16, 51], [3, 28]].entries()) g[i ? 'lineTo' : 'moveTo'](x + p, y + q); g.closePath(); g.fillStyle = BLAU; g.strokeStyle = '#fff'; g.fill(); g.stroke(); } else { eckig(g, x + 2, y + 5, b - 4, 46, 6); g.fillStyle = '#f7c600'; g.fill(); eckig(g, x + 6, y + 9, b - 12, 38, 3); g.strokeStyle = '#111'; g.lineWidth = 2.5; g.stroke(); }
    g.fillStyle = a ? '#fff' : '#111'; g.font = DIN(42); g.textAlign = 'center'; g.fillText(t, x + b / 2, y + 30); g.textAlign = 'left'; } };
};
const flieger = (g, x, y, s) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.scale(s, s); g.beginPath(); for (const [i, p] of [[0, -20], [3, -14], [3, -5], [19, 6], [19, 10], [3, 5], [2.5, 14], [8, 18.5], [8, 21], [0, 19], [-8, 21], [-8, 18.5], [-2.5, 14], [-3, 5], [-19, 10], [-19, 6], [-3, -5], [-3, -14]].entries()) g[i ? 'lineTo' : 'moveTo'](...p); g.closePath(); g.fill(); g.restore(); };
const symbol = (n) => ({ b: 54, zeig: (g, x, y) => {
  eckig(g, x + 1, y + 3, 50, 50, 6); g.fillStyle = '#fff'; g.fill(); g.fillStyle = '#111'; g.strokeStyle = '#111'; g.lineWidth = 4; g.lineCap = 'round'; const X = x + 26, Y = y + 28;
  if (n === 'airport') flieger(g, X, Y, .95);
  else if (n === 'rest_area' || n === 'parking') { eckig(g, x + 5, y + 7, 42, 42, 4); g.fillStyle = BLAU; g.fill(); g.fillStyle = '#fff'; g.font = DIN(38); g.textAlign = 'center'; g.fillText('P', X, Y + 2); g.textAlign = 'left'; }
  else if (n === 'fuel') { g.fillRect(X - 15, Y - 17, 20, 34); g.fillStyle = '#fff'; g.fillRect(X - 11, Y - 13, 12, 10); g.beginPath(); g.moveTo(X + 6, Y + 2); g.lineTo(X + 11, Y + 5); g.lineTo(X + 11, Y + 13); g.lineTo(X + 16, Y + 11); g.lineTo(X + 16, Y - 6); g.lineTo(X + 9, Y - 13); g.lineWidth = 3; g.stroke(); }
  else if (n === 'food') { g.beginPath(); g.moveTo(X - 9, Y - 17); g.lineTo(X - 9, Y + 17); g.moveTo(X - 15, Y - 17); g.lineTo(X - 15, Y - 7); g.lineTo(X - 3, Y - 7); g.lineTo(X - 3, Y - 17); g.moveTo(X + 10, Y + 17); g.lineTo(X + 10, Y - 17); g.quadraticCurveTo(X + 2, Y - 8, X + 5, Y + 2); g.lineTo(X + 10, Y + 2); g.stroke(); }
  else { g.font = DIN(27); g.textAlign = 'center'; g.fillText('WC', X, Y + 1); g.textAlign = 'left'; }
} });
const text = (t, px = 50) => ({ b: breite(t, px) + 8, zeig: (g, x, y) => { g.fillStyle = '#fff'; g.font = DIN(px); g.fillText(t, x, y + 30); } });
const pfeil = (g, x, y, h, f) => { // f: 0 geradeaus, 1 rechts, -1 links
  g.save(); g.translate(x, y); g.rotate(f * Math.PI / 4); g.scale(h / 100, h / 100); g.fillStyle = '#fff'; g.beginPath(); for (const [i, p] of [[0, -50], [34, -12], [34, 8], [10, -16], [10, 50], [-10, 50], [-10, -16], [-34, 8], [-34, -12]].entries()) g[i ? 'lineTo' : 'moveTo'](...p); g.closePath(); g.fill(); g.restore();
};

/** Zeilen eines Astes: Nummern oben, dann die Ziele */
const zeilen = (p) => { const l = []; if (p.r.length || p.i.length) l.push([...p.r.map(nummer), ...p.i.map(symbol)]); p.z.forEach((z, i) => l.push([...(p.y[i] ? [symbol(p.y[i])] : []), text(z)])); return l; };
const breit = (z) => z.reduce((s, t) => s + t.b + 8, -8);

/** Blaue Tafel mit einem oder mehreren Ästen übereinander; ende: Entfernung in der Fußzeile */
export function zielTafel(aeste, ende) {
  const G = aeste.map((p) => { const l = zeilen(p); return { p, l, h: Math.max(l.length * Z, 92), b: Math.max(...l.map(breit), 60) }; }).sort((a, b) => b.p.h - a.p.h || Math.abs(a.p.f) - Math.abs(b.p.f)), innen = Math.max(...G.map((q) => q.b)), B = Math.ceil(innen + 34 + 92 + 34), H = 24 + G.reduce((s, q) => s + q.h + 22, 0) + (ende ? 58 : 0);
  return blatt(B, H, (g) => {
    let y = 24; G.forEach((q, i) => {
      if (i) { g.fillStyle = '#fff'; g.fillRect(8, y - 13, B - 16, 4); } const rechts = q.p.f > 0, x = rechts ? 30 : 30 + 96; pfeil(g, rechts ? B - 66 : 66, y + q.h / 2 - 2, Math.min(92, q.h * .9), q.p.f);
      let zy = y + (q.h - q.l.length * Z) / 2; for (const z of q.l) { let zx = x; for (const t of z) { t.zeig(g, zx, zy + 2); zx += t.b + 8; } zy += Z; } y += q.h + 22;
    });
    if (ende) { g.fillStyle = '#fff'; g.font = DIN(46); g.textAlign = 'center'; g.fillText(ende, B / 2, H - 42); g.textAlign = 'left'; }
  });
}
/** Ankündigung: Nummer der Anschlussstelle, Name, Entfernung */
export function ankuendigung(d) {
  const b1 = 88, nr = d.x ? breite(d.x, 44) + 14 : 0, B = Math.ceil(Math.max(b1 + nr + breite(d.n, 54), breite(d.d, 58)) + 80), H = 196;
  return blatt(B, H, (g) => {
    g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; // Zeichen für Kreuz oder Ausfahrt
    if (d.k) { for (const s of [1, -1]) { g.beginPath(); g.moveTo(36, 62 - s * 30); g.bezierCurveTo(60, 62 - s * 30, 72, 62 + s * 30, 96, 62 + s * 30); g.stroke(); } g.beginPath(); g.moveTo(66, 26); g.lineTo(66, 98); g.stroke(); } else { g.beginPath(); g.moveTo(52, 96); g.lineTo(52, 28); g.moveTo(52, 88); g.quadraticCurveTo(56, 62, 88, 44); g.stroke(); }
    let x = 30 + b1; if (d.x) { g.font = DIN(44); g.fillText(d.x, x, 64); x += nr; } g.font = DIN(54); g.fillText(d.n, x, 64); g.font = DIN(58); g.textAlign = 'center'; g.fillText(d.d, B / 2, 144); g.textAlign = 'left';
  });
}
function blatt(B, H, mal) { const l = document.createElement('canvas'); l.width = B; l.height = H; const g = l.getContext('2d'); g.fillStyle = '#fff'; eckig(g, 0, 0, B, H, 20); g.fill(); g.fillStyle = BLAU; eckig(g, 7, 7, B - 14, H - 14, 14); g.fill(); g.textBaseline = 'middle'; g.lineJoin = 'round'; mal(g); return l; }
function klein(d) {
  const l = document.createElement('canvas'), g = l.getContext('2d'), kreis = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); }; const an = (b, h) => { l.width = b; l.height = h; g.textBaseline = 'middle'; g.textAlign = 'center'; };
  if (d.a === 'tempo') { an(256, 256); if (d.v) { kreis(126, '#c1121c'); kreis(96, '#fff'); g.fillStyle = '#111'; g.font = DIN(d.v > 99 ? 96 : 118); g.fillText(d.v, 128, 134); } else { kreis(126, '#fff'); g.strokeStyle = '#888'; g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.stroke(); g.save(); g.beginPath(); g.arc(128, 128, 118, 0, 7); g.clip(); g.fillStyle = '#9a9a96'; if (d.u) { g.font = DIN(d.u > 99 ? 96 : 118); g.fillText(d.u, 128, 134); } g.strokeStyle = '#111'; g.lineWidth = 9; for (const o of [-40, -20, 0, 20, 40]) { g.beginPath(); g.moveTo(28 + o, 228 + o * .8); g.lineTo(228 + o, 28 + o * .8); g.stroke(); } g.restore(); } return [l, .84]; }
  if (d.a === 'bake') { an(200, 300); g.fillStyle = '#fff'; g.fillRect(0, 0, 200, 300); g.fillStyle = BLAU; g.fillRect(6, 6, 188, 288); g.fillStyle = '#fff'; for (let i = 0; i < d.v; i++) { const y = 250 - i * 66; g.beginPath(); g.moveTo(26, y); g.lineTo(174, y - 74); g.lineTo(174, y - 40); g.lineTo(26, y + 34); g.closePath(); g.fill(); } g.font = DIN(44); g.fillStyle = '#fff'; if (d.v < 3) g.fillText(d.v * 100 + ' m', 100, 40); else g.fillText('300 m', 100, 32); return [l, 1]; }
  if (d.a === 'ausfahrt') { an(420, 150); if (d.f < 0) { g.translate(420, 0); g.scale(-1, 1); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(345, 0); g.lineTo(420, 75); g.lineTo(345, 150); g.lineTo(0, 150); g.fill(); g.fillStyle = BLAU; g.beginPath(); g.moveTo(8, 8); g.lineTo(341, 8); g.lineTo(408, 75); g.lineTo(341, 142); g.lineTo(8, 142); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.font = DIN(78); g.fillText('Ausfahrt', d.f < 0 ? 235 : 185, 80); return [l, 2.2]; }
  an(150, 110); g.fillStyle = '#fff'; g.fillRect(0, 0, 150, 110); g.fillStyle = BLAU; g.fillRect(4, 4, 142, 102); g.fillStyle = '#fff'; g.font = DIN(36); g.fillText(d.n, 75, 30); g.font = DIN(50); g.fillText(d.v, 75, 76); return [l, .62];
}

const FLAECHE = new THREE.PlaneGeometry(1, 1);
/** Stellt ein Schild auf. welt: Höhen und Hindernisse, bau: Netz für Masten, F: Farben */
export function aufstellen(welt, g, bau, e, [, x, z, w, d], F) {
  const [px, pz, br, b] = d.s, S = Math.sin(w), C = Math.cos(w), h = br ? welt.grund(px, pz) : welt.hoehe(px, pz), unten = br ? h : Math.min(h, welt.hoehe(x, z)) - .3, R = [-C, S]; // R zeigt vom Schild aus gesehen in Fahrtrichtung links
  const tafel = (l, X, Y, Z2, B) => { const H = B * l.height / l.width, t = new THREE.CanvasTexture(l); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(FLAECHE, new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .3, alphaTest: .5 })); m.userData.geteilt = m.userData.eigen = true; m.scale.set(B, H, 1); m.position.set(X + S * .08, Y + H / 2, Z2 + C * .08); m.rotation.y = w; m.castShadow = B > 2; g.add(m); return H; };
  const mast = (X, Z2, oben, dicke) => { bau.kasten(X, unten, Z2, dicke, oben - unten, dicke, w, F.mast); welt.eintragen({ planke: true, ax: X, az: Z2, bx: X, bz: Z2, r: dicke / 2, unten: h - 1.5, oben: h + 3 }, e); }, blech = (X, Y, Z2, B, H) => bau.kasten(X, Y + .03, Z2, B - .06, H - .06, .08, w, F.mast);
  if (d.a === 'notruf') { bau.kasten(x, h - .2, z, .32, 1.6, .26, w, F.notruf); bau.kasten(x + S * .14, h + 1.05, z + C * .14, .24, .2, .02, w, F.strich); welt.eintragen({ planke: true, ax: x, az: z, bx: x, bz: z, r: .15, unten: h - 1.5, oben: h + 1.4 }, e); return; }
  if (d.m === 'klein') { const [l, B] = klein(d), y = h + { tempo: 2, bake: .5, ausfahrt: 1.3, km: .9 }[d.a], H = B * l.height / l.width; if (d.a === 'ausfahrt') for (const s of [-.7, .7]) mast(x + C * s, z - S * s, y + H * .8, .09); else mast(x, z, y + H * .9, .08); if (d.a === 'bake' || d.a === 'km') blech(x, y, z, B, H); tafel(l, x, y, z, B); return; }
  const bilder = d.a === 'ziel' ? d.p.map((p) => zielTafel(p, d.e)) : [ankuendigung(d)];
  if (d.m === 'seite') { const l = bilder[0], B = Math.min(d.b, l.width / 72), H = B * l.height / l.width, y = h + 1.7; for (const s of [-.34, .34]) mast(x + C * B * s, z - S * B * s, y + H * .95, .16); blech(x, y, z, B, H); tafel(l, x, y, z, B); return; }
  // über der Fahrbahn: Brücke mit zwei Stielen oder Ausleger mit einem; q zählt quer zur Fahrbahn, rechts positiv
  const ort = (q) => [px + C * -q * -1, pz - S * q], n = bilder.length, platz = Math.min(7.4, (d.m === 'galgen' && n === 1 ? b * .62 : b * 1.12) / n), hoehe = h + 5.7, masse = bilder.map((l) => { const B = Math.min(platz - .25, l.width / 68, 5 * l.width / l.height); return [l, B, B * l.height / l.width]; }), hoch = Math.max(...masse.map((q) => q[2])), traeger = hoehe + hoch * .55;
  const rand = b / 2 + .85, r = ort(rand); mast(r[0], r[1], traeger + .3, .34); if (d.m === 'bruecke') { const l = ort(-rand); mast(l[0], l[1], traeger + .3, .34); }
  const von = d.m === 'bruecke' ? -rand : n === 1 ? rand - platz - .8 : -platz * n / 2, mitte = ort((von + rand) / 2); for (const v of [0, .8]) bau.kasten(mitte[0] - S * .25, traeger - .5 + v, mitte[1] - C * .25, rand - von, .14, .14, w, F.mast); for (let q = von + .6; q < rand; q += 1.5) { const o = ort(q); bau.kasten(o[0] - S * .25, traeger - .5, o[1] - C * .25, .08, .8, .08, w, F.mast); }
  masse.forEach(([l, B, H], i) => { const o = ort(n === 1 ? (d.m === 'galgen' ? rand - platz / 2 - .7 : 0) : (i + .5 - n / 2) * platz); blech(o[0], hoehe, o[1], B, H); tafel(l, o[0], hoehe, o[1], B); });
}

/** Navi: sucht die eigene Fahrbahn und zeigt die Tafeln des nächsten Abzweigs */
export class Navi {
  constructor(d) { this.d = d.navi ?? { g: [], s: [] }; this.alt = null; this.el = document.getElementById('navi'); this.kasten = this.d.s.map(([k]) => { const m = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < k.length; i += 2) { m[0] = Math.min(m[0], k[i]); m[1] = Math.min(m[1], k[i + 1]); m[2] = Math.max(m[2], k[i]); m[3] = Math.max(m[3], k[i + 1]); } return m; }); }
  /** Nächster Abzweig in Fahrtrichtung r: {g, d} oder null */
  suche(x, z, r) {
    let best = null; const S = Math.sin(r), C = Math.cos(r); this.d.s.forEach(([k, g, rest], n) => {
      const m = this.kasten[n]; if (x < m[0] - 12 || x > m[2] + 12 || z < m[1] - 12 || z > m[3] + 12) return; let q = 12, da = null;
      for (let i = 0; i < k.length - 2; i += 2) { const dx = k[i + 2] - k[i], dz = k[i + 3] - k[i + 1], L = Math.hypot(dx, dz); if (!L || (dx * S + dz * C) / L < .6) continue; const t = Math.min(1, Math.max(0, ((x - k[i]) * dx + (z - k[i + 1]) * dz) / (L * L))), a = Math.hypot(k[i] + dx * t - x, k[i + 1] + dz * t - z) + (n === this.zuletzt ? -1.5 : 0); if (a < q) { q = a; da = [i, (1 - t) * L]; } }
      if (da && (!best || q < best.q)) { let d = da[1] + rest; for (let i = da[0] + 2; i < k.length - 2; i += 2) d += Math.hypot(k[i + 2] - k[i], k[i + 3] - k[i + 1]); best = { q, g, d, n }; }
    }); this.zuletzt = best?.n; return best;
  }
  zeig(an, x, z, r) {
    const f = an ? this.suche(x, z, r) : null, G = f && this.d.g[f.g], eng = innerWidth < 700 || innerHeight < 500, ab = G ? (eng ? 600 : [600, 1200, 2050][G.k]) : 0, da = G && f.d < ab && f.d > (eng ? 90 : 40); // kurz davor ist die echte Tafel groß genug
    this.el.hidden = !da; if (!da) { this.alt = null; return null; }
    const schluessel = f.g + (eng ? 'e' : ''); if (schluessel !== this.alt) { this.alt = schluessel; const l = this.el.firstElementChild, p = eng && G.k ? G.p.filter((q) => !q.h) : G.p; l.replaceChildren(...p.map((q) => zielTafel([q]))); this.el.children[1].children[0].textContent = [G.x && G.k === 1 && !G.r ? 'Ausfahrt ' + G.x : '', G.n].filter(Boolean).join(' · '); }
    const d = f.d, t = d > 950 ? (Math.round(d / 100) / 10).toFixed(1).replace('.', ',') + ' km' : d > 60 ? Math.round(d / 50) * 50 + ' m' : 'jetzt'; this.el.children[1].children[1].textContent = t; return { ...G, d };
  }
}
