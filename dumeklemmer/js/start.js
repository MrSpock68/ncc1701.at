// Startauswahl: links die Stadtkarte zum Anklicken, rechts die Stadtteile und die Straßensuche.
import { spreizen } from './finger.js';
const $ = (i) => document.getElementById(i), SCHRIFT = 'Bahnschrift, DINish, "DIN Alternate", "Roboto Condensed", Arial, sans-serif';
const flach = (t) => t.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/str(\.|asse)?$/, 'str').replace(/[^a-z0-9]/g, '');

export class Startwahl {
  /** los(x, z, richtung | null, name): dort beginnen; naechster(x, z): nächste Straße */
  constructor(d, los, naechster) {
    this.d = d; this.los = los; this.naechster = naechster; this.zoom = 1; this.m = null; this.hell = null; this.punkt = null; const l = this.l = $('stadtkarte');
    const grenze = d.stadt.flat(), g = (v, i) => v.filter((_, k) => k % 2 === i), min = (a) => a.reduce((p, q) => Math.min(p, q)), max = (a) => a.reduce((p, q) => Math.max(p, q)); this.r = [min(g(grenze, 0)), min(g(grenze, 1)), max(g(grenze, 0)), max(g(grenze, 1))];
    const pfad = (ringe) => { const p = new Path2D(); for (const r of ringe) { for (let i = 0; i < r.length; i += 2) p[i ? 'lineTo' : 'moveTo'](r[i], r[i + 1]); p.closePath(); } return p; };
    this.stadt = pfad(d.stadt); this.teile = d.teile.map((t) => ({ name: t[0], x: t[1], z: t[2], w: t[3], km: t[4], n: t[5], p: pfad(t[6]), mitte: this.mitte(t[6]) })); this.wasser = pfad(d.wasser);
    this.wege = [[8, 10], [5, 8], [3, 5], [1, 3]].map(([a, b]) => { const p = new Path2D(); for (const [q, , k] of d.karte) if (q >= a && q < b) for (let i = 0; i < k.length; i += 2) p[i ? 'lineTo' : 'moveTo'](k[i], k[i + 1]); return p; });
    let z = null; l.addEventListener('pointerdown', (e) => { z = [e.offsetX, e.offsetY, ...this.m, false]; l.setPointerCapture(e.pointerId); });
    l.addEventListener('pointermove', (e) => { const k = this.k(); if (z && e.buttons) { if (Math.hypot(e.offsetX - z[0], e.offsetY - z[1]) > 5) z[4] = true; if (z[4]) this.m = [z[2] - (e.offsetX - z[0]) / k, z[3] - (e.offsetY - z[1]) / k]; } this.zeige(e.offsetX, e.offsetY); });
    l.addEventListener('pointerup', (e) => { if (z && !z[4]) { this.zeige(e.offsetX, e.offsetY); this.start(); } z = null; }); l.addEventListener('pointerleave', () => { this.punkt = null; this.hell = null; this.zeichne(); });
    spreizen(l, () => { z = null; }, (f, x, y) => this.naeher(f, x, y));
    l.addEventListener('wheel', (e) => { e.preventDefault(); this.naeher(e.deltaY < 0 ? 1.25 : .8, e.offsetX, e.offsetY); }, { passive: false }); $('naeher').onclick = () => this.naeher(1.5); $('weiter-weg').onclick = () => this.naeher(1 / 1.5);
    $('suche').oninput = () => this.liste(); $('suche').onkeydown = (e) => { if (e.key === 'Enter') $('wahl').querySelector('button')?.click(); if (e.key === 'Escape' && $('suche').value) { $('suche').value = ''; this.liste(); e.stopPropagation(); } };
    $('zufall').onclick = () => { const s = d.strassen[Math.floor(Math.random() * d.strassen.length)]; los(s[2], s[3], s[4], s[0]); };
    new ResizeObserver(() => this.zeichne()).observe(l); this.liste();
  }
  mitte(ringe) { const r = ringe.reduce((a, b) => (b.length > a.length ? b : a)); let f = 0, x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { const a = r[i], b = r[i + 1], c = r[(i + 2) % r.length], e = r[(i + 3) % r.length], q = a * e - c * b; f += q; x += (a + c) * q; z += (b + e) * q; } return [x / 3 / f, z / 3 / f]; }
  k() { const [a, b, c, e] = this.r; return Math.min(this.l.clientWidth / (c - a), this.l.clientHeight / (e - b)) * .96 * this.zoom; }
  ort(px, py) { const k = this.k(); return [this.m[0] + (px - this.l.clientWidth / 2) / k, this.m[1] + (py - this.l.clientHeight / 2) / k]; }
  naeher(f, px = this.l.clientWidth / 2, py = this.l.clientHeight / 2) { const [x, z] = this.ort(px, py); this.zoom = Math.min(14, Math.max(1, this.zoom * f)); const [a, b] = this.ort(px, py); this.m[0] += x - a; this.m[1] += z - b; if (this.zoom === 1) this.m = null; this.zeichne(); }
  zeige(px, py) { const [x, z] = this.ort(px, py), g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); this.hell = this.teile.find((t) => g.isPointInPath(t.p, x, z)) ?? null; this.punkt = this.hell ? { ...this.naechster(x, z, this.k()) } : null; this.zeichne(); }
  start() { const p = this.punkt; if (p) this.los(p.x, p.z, p.r, p.name || this.hell?.name); }
  liste() {
    const s = flach($('suche').value), w = $('wahl'); w.textContent = ''; w.classList.toggle('treffer', !!s);
    const knopf = (t, u, f, ueber) => { const b = document.createElement('button'), a = document.createElement('b'), c = document.createElement('span'); a.textContent = t; c.textContent = u; b.append(a, c); b.onclick = f; b.onpointerenter = b.onfocus = ueber; b.onpointerleave = () => { this.hell = this.punkt = null; this.zeichne(); }; w.append(b); };
    if (!s) for (const t of this.teile) knopf(t.name, `${String(t.km).replace('.', ',')} km² · ${t.n} Straßen`, () => this.los(t.x, t.z, t.w, t.name), () => { this.hell = t; this.punkt = { x: t.x, z: t.z }; this.zeichne(); });
    else {
      const o = this.d.orte.filter((q) => flach(q[0]).includes(s)).map(([n, x, z, r]) => [n, 'Ort', x, z, r]), a = this.d.strassen.filter((q) => flach(q[0]).includes(s)).sort((p, q) => flach(q[0]).startsWith(s) - flach(p[0]).startsWith(s)), l = [...o, ...a].slice(0, 14);
      for (const [n, t, x, z, r] of l) knopf(n, t, () => this.los(x, z, r, n), () => { this.hell = this.teile.find((q) => q.name === t) ?? null; this.punkt = { x, z }; this.zeichne(); });
      if (!l.length) { const p = document.createElement('p'); p.textContent = 'Keine Straße gefunden. Vielleicht anders geschrieben?'; w.append(p); }
    }
  }
  zeichne() {
    const l = this.l, r = devicePixelRatio || 1, W = l.clientWidth, H = l.clientHeight; if (!W || !H) return; if (l.width !== Math.round(W * r) || l.height !== Math.round(H * r)) { l.width = Math.round(W * r); l.height = Math.round(H * r); } const g = this.g = l.getContext('2d'); this.m ??= [(this.r[0] + this.r[2]) / 2, (this.r[1] + this.r[3]) / 2];
    const k = this.k(), P = (x, z) => [(x - this.m[0]) * k + W / 2, (z - this.m[1]) * k + H / 2]; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-this.m[0], -this.m[1]); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#2b3646'; g.fill(this.stadt); if (this.hell) { g.fillStyle = '#4a5a35'; g.fill(this.hell.p); }
    g.save(); g.clip(this.stadt); g.fillStyle = '#4f8fc0'; g.fill(this.wasser); if (this.zoom > 4) { g.strokeStyle = '#a08d68'; g.lineWidth = .7 / k; g.stroke(this.wege[3]); } if (this.zoom > 2.2) { g.strokeStyle = '#7b8798'; g.lineWidth = .8 / k; g.stroke(this.wege[2]); } g.strokeStyle = '#8f9bab'; g.lineWidth = 1.2 / k; g.stroke(this.wege[1]); g.strokeStyle = '#e8a33c'; g.lineWidth = 2.4 / k; g.stroke(this.wege[0]); g.restore();
    g.strokeStyle = '#ffffff50'; g.lineWidth = 1 / k; g.setLineDash([5 / k, 5 / k]); for (const t of this.teile) g.stroke(t.p); g.setLineDash([]); g.strokeStyle = '#e9ecf0'; g.lineWidth = 2 / k; g.stroke(this.stadt); if (this.hell) { g.strokeStyle = '#f6c400'; g.lineWidth = 2.5 / k; g.stroke(this.hell.p); }
    g.setTransform(r, 0, 0, r, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; const text = (t, x, y, f, px) => { g.font = `600 ${px}px ${SCHRIFT}`; g.lineWidth = 4; g.strokeStyle = '#141b26'; g.strokeText(t, x, y); g.fillStyle = f; g.fillText(t, x, y); };
    if (this.zoom > 1.5) for (const [n, x, z] of this.d.orte) { const [a, b] = P(x, z); g.fillStyle = '#fff'; g.fillRect(a - 3, b - 3, 6, 6); text(n, a, b - 13, '#fff', 13); }
    for (const t of this.teile) { const [a, b] = P(...t.mitte); text(t.name, a, b, t === this.hell ? '#f6c400' : '#d5dbe3', t === this.hell ? 21 : 17); }
    if (this.punkt) { const [a, b] = P(this.punkt.x, this.punkt.z); g.beginPath(); g.arc(a, b - 17, 9, Math.PI * .85, Math.PI * .15); g.lineTo(a, b); g.closePath(); g.fillStyle = '#f6c400'; g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke(); g.fill(); g.beginPath(); g.arc(a, b - 18, 3.2, 0, 7); g.fillStyle = '#111'; g.fill(); if (this.punkt.name) text(this.punkt.name, Math.min(W - 80, Math.max(80, a)), b + 14, '#fff', 14); }
  }
}
