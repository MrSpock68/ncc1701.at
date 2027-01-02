// Tastatur, Maus und Xbox-Controller zu einem gemeinsamen Zustand.
const TASTEN = { KeyF: 'ein', Tab: 'wechsel', Digit1: 'fuss', Digit2: 'rad', Digit3: 'moped', Digit4: 'auto', Numpad1: 'fuss', Numpad2: 'rad', Numpad3: 'moped', Numpad4: 'auto', NumpadEnter: 'ok', KeyM: 'karte', KeyR: 'strasse', KeyQ: 'wenden', KeyH: 'steuerung', KeyP: 'pause', Escape: 'zurueck', Enter: 'ok', KeyC: 'kamera', KeyN: 'ton', KeyT: 'zeit', KeyX: 'wetter', KeyJ: 'jahr', KeyE: 'hupe', Space: 'sprung' };
const PAD = { 0: 'sprung', 1: 'zurueck', 2: 'hupe', 3: 'ein', 4: 'davor', 5: 'wechsel', 8: 'karte', 9: 'pause', 10: 'laufen', 11: 'kamera', 12: 'strasse', 13: 'wenden', 14: 'links', 15: 'rechts' };
const MENUE = { 0: 'pad-ok', 9: 'pad-pause', 12: 'pad-hoch', 13: 'pad-runter', 14: 'pad-links', 15: 'pad-rechts' };
const tot = (v) => (Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86);

export class Eingabe {
  constructor(flaeche) {
    this.unten = new Set(); this.neu = new Set(); this.maus = [0, 0]; this.rad = 0; this.padAlt = []; this.pad = false; this.modus = false; this.stickAlt = 0; this.empf = [1, 1, 1];
    addEventListener('keydown', (e) => {
      if (e.target.matches?.('input') || e.ctrlKey || e.metaKey || e.altKey) return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) { this.unten.add(e.code); if (TASTEN[e.code]) this.neu.add(TASTEN[e.code]); } this.zeig(false);
    });
    addEventListener('keyup', (e) => this.unten.delete(e.code)); addEventListener('blur', () => this.unten.clear());
    let zieht = false; flaeche.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { zieht = true; this.fangen(flaeche); } }); // Finger und Stift: finger.js
    addEventListener('pointerup', () => { zieht = false; });
    addEventListener('pointermove', (e) => { if (document.pointerLockElement === flaeche || (zieht && e.pointerType === 'mouse' && e.target === flaeche)) { this.maus[0] += e.movementX; this.maus[1] += e.movementY; } });
    addEventListener('wheel', (e) => { this.rad += Math.sign(e.deltaY); }, { passive: true });
  }
  fangen(f) { try { f.requestPointerLock()?.catch?.(() => {}); } catch { /* dann eben mit Ziehen */ } }
  /** Bedienung, deren Tasten angezeigt werden: false = Tastatur, true = Controller, 'finger' = Touch */
  zeig(m) { if (m !== this.modus) { this.modus = m; this.pad = m === true; document.body.classList.toggle('pad', this.pad); document.body.classList.toggle('finger', m === 'finger'); } }
  /** Welcher Controller? Der zuletzt benutzte: Windows meldet manchmal noch ein zweites oder ein schlafendes Gerät */
  waehle(pads) {
    const l = [...pads].filter((q) => q && q.connected !== false && q.buttons.length >= 8 && q.axes.length >= 2); this.ruhe ??= new Map();
    for (const q of l) { const r = this.ruhe.get(q.index + q.id) ?? [...q.axes]; this.ruhe.set(q.index + q.id, r); if (q.buttons.some((b) => b.pressed || b.value > .3) || q.axes.some((a, i) => Math.abs(a - r[i]) > .4)) { if (this.padNr !== q.index) this.padAlt = []; this.padNr = q.index; } }
    return l.find((q) => q.index === this.padNr) ?? l.find((q) => q.mapping === 'standard') ?? l[0];
  }
  /** Auf die übliche Belegung bringen: [Achsen, Knöpfe]. Ohne Standardbelegung liegen Trigger auf Achsen und einige Knöpfe woanders */
  belegung(p) {
    const b = p.buttons.map((q) => Math.max(q.value || 0, q.pressed ? 1 : 0)), a = p.axes; if (p.mapping === 'standard' || (b.length >= 12 && a.length <= 4)) return [a, b];
    const o = Array(17).fill(0), zug = (v) => (v ? (v + 1) / 2 : 0), um = b.length >= 15 ? { 0: 0, 1: 1, 2: 3, 3: 4, 4: 6, 5: 7, 8: 10, 9: 11, 10: 13, 11: 14 } : { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 8: 6, 9: 7, 10: 9, 11: 10 }; for (const k in um) o[k] = b[um[k]] ?? 0;
    if (a.length >= 6) { o[6] = zug(a[2]); o[7] = zug(a[5]); if (a.length >= 8) { o[14] = a[6] < -.5 ? 1 : 0; o[15] = a[6] > .5 ? 1 : 0; o[12] = a[7] < -.5 ? 1 : 0; o[13] = a[7] > .5 ? 1 : 0; } return [[a[0], a[1], a[3], a[4]], o]; } return [a, o];
  }
  /** Ein Satz für die Seite Steuerung: Was kommt vom Controller an? */
  padText() {
    let p; try { p = this.waehle(navigator.getGamepads?.() ?? []); } catch { /* gesperrt */ } if (!p) return 'Kein Controller gefunden. Drück einmal eine Taste darauf.'; const N = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Ansicht', 'Menü', 'linker Stick', 'rechter Stick', 'hoch', 'runter', 'links', 'rechts', 'Xbox'], [a, b] = this.belegung(p), an = b.map((v, i) => (v > .05 ? N[i] ?? 'Taste ' + i : '')).filter(Boolean); if (Math.hypot(a[0], a[1]) > .2) an.push('linker Stick bewegt'); if (Math.hypot(a[2] ?? 0, a[3] ?? 0) > .2) an.push('rechter Stick bewegt');
    return `${p.id.split('(')[0].trim() || 'Controller'}${p.mapping === 'standard' ? '' : ', ungewohnte Belegung'}: ${an.join(', ') || 'gerade nichts gedrückt'}`;
  }
  lies() {
    const u = (...k) => (k.some((q) => this.unten.has(q)) ? 1 : 0), z = {
      x: u('KeyD', 'ArrowRight') - u('KeyA', 'ArrowLeft'), y: u('KeyW', 'ArrowUp') - u('KeyS', 'ArrowDown'), gas: u('KeyW', 'ArrowUp'), bremse: u('KeyS', 'ArrowDown'),
      hand: u('Space'), schnell: u('ShiftLeft', 'ShiftRight'), bx: this.maus[0] * .0026 * this.empf[0], by: this.maus[1] * .0022 * this.empf[0] * this.empf[2], sx: 0, sy: 0, rad: this.rad, neu: new Set(this.neu),
    };
    this.finger?.dazu(z); this.maus = [0, 0]; this.rad = 0; this.neu.clear();
    let pads = []; try { pads = navigator.getGamepads?.() ?? []; } catch { /* im eingebetteten Fenster gesperrt */ }
    const p = this.waehle(pads);
    if (p) {
      const [A, K] = this.belegung(p), x = tot(A[0]), y = tot(A[1]), rt = K[7] ?? 0, lt = K[6] ?? 0; z.sx = tot(A[2] ?? 0) * this.empf[1]; z.sy = tot(A[3] ?? 0) * this.empf[1] * this.empf[2]; const st = y > .5 ? 1 : y < -.5 ? -1 : 0; if (st && st !== this.stickAlt) z.neu.add(st > 0 ? 'pad-runter' : 'pad-hoch'); this.stickAlt = st;
      if (x || y || rt > .05 || lt > .05 || z.sx || z.sy) this.zeig(true);
      if (x) { z.x = Math.sign(x) * Math.abs(x) ** 1.5; z.analog = true; } if (y) z.y = -y;
      z.gas = Math.max(z.gas, rt); z.bremse = Math.max(z.bremse, lt); z.hand = Math.max(z.hand, K[0] > .5 ? 1 : 0); z.schnell = Math.max(z.schnell, rt > .3 || K[10] > .5 ? 1 : 0);
      K.forEach((v, i) => { const an = v > (i === 6 || i === 7 ? .3 : .5); if (an && !this.padAlt[i]) { this.zeig(true); if (PAD[i]) z.neu.add(PAD[i]); if (MENUE[i]) z.neu.add(MENUE[i]); if (i === 0) z.neu.add('ok'); } this.padAlt[i] = an; });
    } else this.padAlt = [];
    return z;
  }
}
