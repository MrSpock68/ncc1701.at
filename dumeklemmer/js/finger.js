// Touch-Bedienung: links unten ein Stick mit festem Platz, überall sonst wischen zum Umsehen, dazu Knöpfe.
const $ = (i) => document.getElementById(i), RADIUS = 58;

/** Zwei Finger auf einer Karte: melde(faktor, x, y) beim Spreizen, anfang() sobald der zweite Finger aufliegt */
export function spreizen(el, anfang, melde) {
  const f = new Map(), lage = () => { const [a, b] = [...f.values()], r = el.getBoundingClientRect(); return [Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top]; }; let vor = null;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; if (e.isPrimary) f.clear(); f.set(e.pointerId, [e.clientX, e.clientY]); if (f.size === 2) { vor = lage(); anfang(); } });
  el.addEventListener('pointermove', (e) => { if (!f.has(e.pointerId)) return; f.set(e.pointerId, [e.clientX, e.clientY]); if (f.size === 2) { const n = lage(); melde(n[0] / vor[0], n[1], n[2]); vor = n; } });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => f.delete(e.pointerId));
}

export class Finger {
  constructor(flaeche, ein) {
    this.ein = ein; this.stick = null; this.blick = null; this.v = [0, 0]; this.halten = new Map(); const s = $('stick'), k = s.firstElementChild;
    // Nur wer am Stick ansetzt, steuert. Er rückt unter den Daumen und kehrt beim Loslassen an seinen Platz zurück.
    const platz = () => [120, innerHeight - 120], amStick = (x, y) => { const [a, b] = platz(); return Math.hypot(Math.max(0, x - a), Math.max(0, b - y)) < RADIUS * 2; };
    const zeig = () => { s.classList.toggle('an', !!this.stick); s.classList.toggle('rennt', !!this.rennt); s.style.left = this.stick ? this.stick.x + 'px' : ''; s.style.top = this.stick ? this.stick.y + 'px' : ''; k.style.transform = `translate(${this.v[0] * RADIUS}px,${-this.v[1] * RADIUS}px)`; };
    flaeche.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return; const m = { id: e.pointerId, x: e.clientX, y: e.clientY };
      if (!this.stick && amStick(m.x, m.y)) { m.x = Math.max(m.x, RADIUS + 10); m.y = Math.min(m.y, innerHeight - RADIUS - 10); this.stick = m; this.rennt = false; this.v = [0, 0]; zeig(); } else if (!this.blick) this.blick = m;
    });
    addEventListener('pointermove', (e) => {
      if (this.stick?.id === e.pointerId) { const x = (e.clientX - this.stick.x) / RADIUS, y = (this.stick.y - e.clientY) / RADIUS, r = Math.hypot(x, y), l = Math.max(1, r); this.rennt = r > (this.rennt ? 1.15 : 1.4); this.v = [x / l, y / l]; zeig(); }
      else if (this.blick?.id === e.pointerId) { ein.maus[0] += (e.clientX - this.blick.x) * 1.9; ein.maus[1] += (e.clientY - this.blick.y) * 1.6; this.blick.x = e.clientX; this.blick.y = e.clientY; }
    });
    const los = (e) => { if (this.stick?.id === e.pointerId) { this.stick = null; this.rennt = false; this.v = [0, 0]; zeig(); } if (this.blick?.id === e.pointerId) this.blick = null; const b = this.halten.get(e.pointerId); if (b) { b.classList.remove('an'); this.halten.delete(e.pointerId); } };
    addEventListener('pointerup', los); addEventListener('pointercancel', los); this.weg = () => { for (const b of this.halten.values()) b.classList.remove('an'); this.halten.clear(); this.stick = this.blick = null; this.rennt = false; this.v = [0, 0]; zeig(); }; addEventListener('blur', this.weg);
    for (const b of document.querySelectorAll('[data-halt]')) b.addEventListener('pointerdown', (e) => { b.classList.add('an'); this.halten.set(e.pointerId, b); });
    for (const b of document.querySelectorAll('[data-tipp]')) b.addEventListener('click', () => { ein.neu.add(b.dataset.tipp); b.blur(); });
    for (const n of ['anzeige', 'bild']) $(n).addEventListener('contextmenu', (e) => e.preventDefault());
    // Der erste Finger, die erste Mausbewegung oder Taste entscheidet, welche Bedienung zu sehen ist
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.pointerType === 'pen') ein.zeig('finger'); else if (ein.modus === 'finger') ein.zeig(false); }, true);
    if (matchMedia('(hover:none) and (pointer:coarse)').matches) ein.zeig('finger');
  }
  /** trägt Stick und Knöpfe in den gemeinsamen Eingabezustand ein */
  dazu(z) {
    const an = (n) => [...this.halten.values()].some((b) => b.dataset.halt === n), [x, y] = this.v, zuFuss = (document.body.dataset.modus ?? 'fuss') === 'fuss';
    if (this.stick) { if (zuFuss) { const l = Math.hypot(x, y); if (l > .12) { z.x = x; z.y = y; if (this.rennt) z.schnell = 1; } } else if (Math.abs(x) > .06) { z.x = Math.sign(x) * Math.abs(x) ** 1.5; z.analog = true; } }
    if (an('gas')) z.gas = 1; if (an('bremse')) z.bremse = 1;
  }
}
