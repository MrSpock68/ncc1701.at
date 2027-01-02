// Große Karte, Minikarte und "Wo bin ich?".
import { spreizen } from './finger.js';
const FARBE = (r) => (r >= 8 ? '#e58a3a' : r >= 7 ? '#f3c766' : r >= 5 ? '#fbe9a0' : r >= 3 ? '#ffffff' : 'rgba(235,222,190,.75)'), BREIT = (r) => (r >= 8 ? 12 : r >= 5 ? 8 : r >= 4 ? 6 : r >= 3 ? 3.6 : 1.6);
const SCHRIFT = 'Bahnschrift, DINish, "DIN Alternate", "Roboto Condensed", Arial, sans-serif';

export class Karte {
  constructor(welt, gross, klein) {
    this.w = welt; this.g = gross; this.kl = klein; this.offen = false; this.zoom = .35; this.m = [0, 0]; this.ort = 0; const d = this.d = welt.d;
    const b = this.b = document.createElement('canvas'); b.width = d.hx / 2; b.height = d.hz / 2; const g = b.getContext('2d'); g.drawImage(welt.bild, 0, 0, b.width, b.height); const u = this.nurBoden = document.createElement('canvas'); u.width = b.width; u.height = b.height; u.getContext('2d').drawImage(b, 0, 0); g.scale(.25, .25); g.translate(d.hx, d.hz); this.wege(g, 1); welt.bild = null;
    let start = null; gross.addEventListener('pointerdown', (e) => { start = [e.clientX, e.clientY, ...this.m, false]; });
    gross.addEventListener('pointermove', (e) => { if (!start || !e.buttons) return; const x = e.clientX - start[0], y = e.clientY - start[1]; if (Math.hypot(x, y) > 5) start[4] = true; if (start[4]) { this.m = [start[2] - x / this.zoom, start[3] - y / this.zoom]; } });
    gross.addEventListener('pointerup', (e) => { if (start && !start[4]) { const r = gross.getBoundingClientRect(); this.ziel?.(this.m[0] + (e.clientX - r.width / 2) / this.zoom, this.m[1] + (e.clientY - r.height / 2) / this.zoom); } start = null; });
    spreizen(gross, () => { start = null; }, (f, x, y) => { const r = gross.getBoundingClientRect(), dx = x - r.width / 2, dy = y - r.height / 2, z = Math.min(3, Math.max(.12, this.zoom * f)); this.m = [this.m[0] + dx / this.zoom - dx / z, this.m[1] + dy / this.zoom - dy / z]; this.zoom = z; });
  }
  wege(g, q, f) { g.lineCap = g.lineJoin = 'round'; for (const [r, , k] of (this.sortiert ??= [...this.d.karte].sort((a, b) => a[0] - b[0]))) { if (f) { const o = k.box ??= this.kasten(k); if (o[0] > f[2] || o[2] < f[0] || o[1] > f[3] || o[3] < f[1]) continue; } g.beginPath(); for (let i = 0; i < k.length; i += 2) g.lineTo(k[i], k[i + 1]); g.strokeStyle = FARBE(r); g.lineWidth = BREIT(r) * q; g.stroke(); } }
  /** Wohin ein Klick führt: zur Straße, wenn sie nah genug ist, sonst auch auf kleine Wege. zoom = Bildpunkte je Meter */
  klickziel(x, z, zoom) { const s = this.naechster(x, z, 3), w = this.naechster(x, z, 1, false, 2); return w.q < s.q && s.q > 14 / zoom ? w : s; }
  /** nächster Weg: {q: Abstand, x, z, r: Richtung, name, rang} */
  naechster(x, z, mind = 0, nurName = false, hoechst = 9) {
    let best = { q: 1e9 }; for (const [r, n, k] of this.d.karte) { if (r < mind || r > hoechst || (nurName && (!n || n === 'Stadtbahn'))) continue; const o = k.box ??= this.kasten(k); if (o[0] - x > best.q || x - o[2] > best.q || o[1] - z > best.q || z - o[3] > best.q) continue; for (let i = 0; i < k.length - 2; i += 2) {
      const dx = k[i + 2] - k[i], dz = k[i + 3] - k[i + 1], t = Math.min(1, Math.max(0, ((x - k[i]) * dx + (z - k[i + 1]) * dz) / (dx * dx + dz * dz || 1))), a = k[i] + dx * t, b = k[i + 1] + dz * t, q = Math.hypot(a - x, b - z);
      if (q < best.q) best = { q, x: a, z: b, r: Math.atan2(dx, dz), name: n, rang: r }; } } return best;
  }
  kasten(k) { const m = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < k.length; i += 2) { m[0] = Math.min(m[0], k[i]); m[1] = Math.min(m[1], k[i + 1]); m[2] = Math.max(m[2], k[i]); m[3] = Math.max(m[3], k[i + 1]); } return m; }
  oeffnen(s) { this.offen = true; this.m = [s.p.x, s.p.z]; }
  steuern(dt, e) { this.zoom = Math.min(3, Math.max(.12, this.zoom * (1 - e.rad * .15) * (1 + (e.gas * (e.y ? 0 : 1) - e.bremse * (e.y ? 0 : 1) - e.sy) * dt * 1.5))); this.m[0] += e.x * 420 * dt / this.zoom; this.m[1] -= e.y * 420 * dt / this.zoom; if (e.neu.has('rechts') || e.neu.has('links')) { const n = this.d.orte.length; this.ort = (this.ort + (e.neu.has('rechts') ? 1 : n - 1)) % n; this.m = this.d.orte[this.ort].slice(1, 3); } if (e.neu.has('ok') || e.neu.has('sprung')) this.ziel?.(...this.m); }
  pfeil(g, x, y, w, s) { g.save(); g.translate(x, y); g.rotate(w); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .72, s * .8); g.lineTo(0, s * .4); g.lineTo(-s * .72, s * .8); g.closePath(); g.fillStyle = '#d3261f'; g.strokeStyle = '#fff'; g.lineWidth = s * .22; g.stroke(); g.fill(); g.restore(); }
  /** Stadtplan unten links: helle Karte mit Häusern und Straßennamen */
  mini(s, drehen) {
    const l = this.kl, r = devicePixelRatio || 1, W = Math.round(l.clientWidth * r), H = Math.round(l.clientHeight * r); if (!W) return; if (l.width !== W || l.height !== H) { l.width = W; l.height = H; }
    const g = l.getContext('2d'), z = (s.art === 'auto' ? .85 : s.art === 'rad' ? 1.15 : s.art === 'moped' ? 1 : 1.5) * r, w = drehen ? s.kw + Math.PI : 0, mx = W / 2, my = H / 2 + (drehen && s.art !== 'fuss' ? H * .15 : 0), R = Math.hypot(W, H) * .65 / z, x0 = s.p.x, y0 = s.p.z;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#f2ecda'; g.fillRect(0, 0, W, H); g.translate(mx, my); g.rotate(w); g.scale(z, z); g.translate(-x0, -y0);
    g.globalAlpha = .42; const a = x0 - R, b = y0 - R; g.drawImage(this.nurBoden, (a + this.d.hx) / 4, (b + this.d.hz) / 4, R / 2, R / 2, a, b, R * 2, R * 2); g.globalAlpha = 1;
    const da = this.d.karte.filter((k) => { const q = k[2].box ??= this.kasten(k[2]); return q[0] < x0 + R && q[2] > x0 - R && q[1] < y0 + R && q[3] > y0 - R; }).sort((p, q) => p[0] - q[0]);
    g.lineCap = g.lineJoin = 'round'; for (const rand of [1, 0]) for (const [q, , k] of da) { if (rand && q < 3) continue; g.beginPath(); for (let i = 0; i < k.length; i += 2) g.lineTo(k[i], k[i + 1]); g.strokeStyle = rand ? '#b9ae97' : q >= 8 ? '#e8975a' : q >= 6 ? '#f8d27a' : q >= 3 ? '#fff' : '#c4ab86'; g.lineWidth = (q >= 3 ? BREIT(q) * 1.15 : 1.4) + (rand ? 1.6 : 0); g.stroke(); }
    g.fillStyle = '#cfa792'; g.strokeStyle = '#a88470'; g.lineWidth = .5; for (const e of this.w.offen.values()) if (e.plan) { const [p, q] = e.k.split('_').map((v, i) => (+v + .5) * this.d.kachel - (i ? this.d.hz : this.d.hx)); if (Math.abs(p - x0) < R + 330 && Math.abs(q - y0) < R + 330) { g.fill(e.plan); g.stroke(e.plan); } }
    const P = (x, y) => { const X = (x - x0) * z, Y = (y - y0) * z; return [mx + X * Math.cos(w) - Y * Math.sin(w), my + X * Math.sin(w) + Y * Math.cos(w)]; };
    g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `600 ${12 * r}px ${SCHRIFT}`; const best = new Map(), belegt = [];
    for (const [q, n, k] of da) { if (!n || q < 3) continue; for (let i = 0; i < k.length - 2; i += 2) { const p = P(k[i], k[i + 1]), o = P(k[i + 2], k[i + 3]), lg = Math.hypot(o[0] - p[0], o[1] - p[1]), x = (p[0] + o[0]) / 2, y = (p[1] + o[1]) / 2; if (x < 25 * r || y < 14 * r || x > W - 25 * r || y > H - 14 * r) continue; const wert = Math.min(lg, 90 * r) - Math.hypot(x - mx, y - my) * .25; if (!best.has(n) || wert > best.get(n)[0]) best.set(n, [wert, x, y, Math.atan2(o[1] - p[1], o[0] - p[0])]); } }
    for (const [n, [, x, y, v]] of [...best].sort((p, q) => q[1][0] - p[1][0]).slice(0, 7)) { const b2 = g.measureText(n).width / 2; if (belegt.some(([p, q, c]) => Math.hypot(p - x, q - y) < (c + b2) * .75)) continue; belegt.push([x, y, b2]); g.save(); g.translate(x, y); g.rotate(Math.cos(v) < 0 ? v + Math.PI : v); g.strokeStyle = '#fffdf5'; g.lineWidth = 3.5 * r; g.strokeText(n, 0, 0); g.fillStyle = '#2a2a2a'; g.fillText(n, 0, 0); g.restore(); }
    for (const [a2, f] of [['rad', '#1d7a5a'], ['moped', '#d2521a'], ['auto', '#1d3f8c']]) { const t = s.steht[a2]; if (!t) continue; const [x, y] = P(t.x, t.z).map((v, i) => Math.min((i ? H : W) - 9 * r, Math.max(9 * r, v))); g.beginPath(); g.arc(x, y, 6 * r, 0, 7); g.fillStyle = f; g.strokeStyle = '#fff'; g.lineWidth = 2 * r; g.fill(); g.stroke(); }
    this.pfeil(g, mx, my, w + Math.PI - s.richtung, 10 * r);
    const k = Math.min(W, H) / 2 - 13 * r, X = W / 2 + Math.sin(w) * k * W / Math.min(W, H), Y = H / 2 - Math.cos(w) * k; g.beginPath(); g.arc(X, Y, 9 * r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#a3201a'; g.lineWidth = 1.5 * r; g.stroke(); g.fillStyle = '#a3201a'; g.font = `700 ${12 * r}px ${SCHRIFT}`; g.fillText('N', X, Y + r * .5);
  }
  zeichne(s) {
    const l = this.g, r = devicePixelRatio || 1, W = l.clientWidth, H = l.clientHeight; if (l.width !== Math.round(W * r)) { l.width = Math.round(W * r); } if (l.height !== Math.round(H * r)) l.height = Math.round(H * r);
    { const { hx, hz } = this.d; this.zoom = Math.max(this.zoom, Math.min(W / hx, H / hz) / 2); [[W, hx], [H, hz]].forEach(([q, h], i) => { const rand = h - q / 2 / this.zoom; this.m[i] = rand <= 0 ? 0 : Math.min(rand, Math.max(-rand, this.m[i])); }); } /* die Stadt bleibt im Bild */
    const g = l.getContext('2d'), z = this.zoom; g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = '#5c6a3f'; g.fillRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-this.m[0], -this.m[1]); g.drawImage(this.b, -this.d.hx, -this.d.hz, this.d.hx * 2, this.d.hz * 2); if (z > .3) this.wege(g, 1, [this.m[0] - W / 2 / z, this.m[1] - H / 2 / z, this.m[0] + W / 2 / z, this.m[1] + H / 2 / z]);
    g.setTransform(r, 0, 0, r, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const P = (x, y) => [(x - this.m[0]) * z + W / 2, (y - this.m[1]) * z + H / 2], da = [], frei = (x, y, b, h) => { const k = [x - b / 2, y - h / 2, x + b / 2, y + h / 2]; if (k[2] < 0 || k[3] < 0 || k[0] > W || k[1] > H || da.some((q) => k[0] < q[2] && k[2] > q[0] && k[1] < q[3] && k[3] > q[1])) return false; da.push(k); return true; };
    const text = (t, x, y, px, f, rand) => { g.font = `700 ${px}px ${SCHRIFT}`; if (!frei(x, y, g.measureText(t).width + 10, px + 6)) return; g.strokeStyle = rand; g.lineWidth = 4; g.strokeText(t, x, y); g.fillStyle = f; g.fillText(t, x, y); };
    for (const [n, x, y, a] of this.d.schrift) if (a === 'village' || z > .3) text(n, ...P(x, y), a === 'village' ? 30 : 16, '#fff', '#26301a');
    this.d.orte.forEach(([n, x, y], i) => { const [a, b] = P(x, y); g.beginPath(); g.arc(a, b, 7, 0, 7); g.fillStyle = '#f6c400'; g.strokeStyle = '#111'; g.lineWidth = 2; g.fill(); g.stroke(); if (!this.d.schrift.some((q) => q[0] === n)) text(n, a, b - 18, 15, '#111', '#f6c400'); });
    if (z > .55) for (const [q, n, k] of this.d.karte) { if (!n || q < 3) continue; const i = (k.length >> 2) * 2, [a, b] = P(k[i], k[i + 1]); if (a > 0 && a < W && b > 0 && b < H) text(n, a, b, 13, '#20262e', '#fff'); }
    this.pfeil(g, ...P(s.p.x, s.p.z), Math.PI - s.richtung, 13); if (document.body.classList.contains('pad')) { g.strokeStyle = '#1d3f8c'; g.lineWidth = 3; g.beginPath(); g.arc(W / 2, H / 2, 15, 0, 7); g.moveTo(W / 2 - 24, H / 2); g.lineTo(W / 2 + 24, H / 2); g.moveTo(W / 2, H / 2 - 24); g.lineTo(W / 2, H / 2 + 24); g.stroke(); }
  }
}
