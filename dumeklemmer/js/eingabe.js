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
  lies() {
    const u = (...k) => (k.some((q) => this.unten.has(q)) ? 1 : 0), z = {
      x: u('KeyD', 'ArrowRight') - u('KeyA', 'ArrowLeft'), y: u('KeyW', 'ArrowUp') - u('KeyS', 'ArrowDown'), gas: u('KeyW', 'ArrowUp'), bremse: u('KeyS', 'ArrowDown'),
      hand: u('Space'), schnell: u('ShiftLeft', 'ShiftRight'), bx: this.maus[0] * .0026 * this.empf[0], by: this.maus[1] * .0022 * this.empf[0] * this.empf[2], sx: 0, sy: 0, rad: this.rad, neu: new Set(this.neu),
    };
    this.finger?.dazu(z); this.maus = [0, 0]; this.rad = 0; this.neu.clear();
    let pads = []; try { pads = navigator.getGamepads?.() ?? []; } catch { /* im eingebetteten Fenster gesperrt */ }
    const p = [...pads].find((q) => q?.connected && q.buttons.length >= 12);
    if (p) {
      const x = tot(p.axes[0]), y = tot(p.axes[1]), rt = p.buttons[7]?.value ?? 0, lt = p.buttons[6]?.value ?? 0; z.sx = tot(p.axes[2] ?? 0) * this.empf[1]; z.sy = tot(p.axes[3] ?? 0) * this.empf[1] * this.empf[2]; const st = y > .5 ? 1 : y < -.5 ? -1 : 0; if (st && st !== this.stickAlt) z.neu.add(st > 0 ? 'pad-runter' : 'pad-hoch'); this.stickAlt = st;
      if (x || y || rt > .05 || lt > .05 || z.sx || z.sy) this.zeig(true);
      if (x) { z.x = Math.sign(x) * Math.abs(x) ** 1.5; z.analog = true; } if (y) z.y = -y;
      z.gas = Math.max(z.gas, rt); z.bremse = Math.max(z.bremse, lt); z.hand = Math.max(z.hand, p.buttons[0].pressed ? 1 : 0); z.schnell = Math.max(z.schnell, rt > .3 || p.buttons[10]?.pressed ? 1 : 0);
      p.buttons.forEach((b, i) => { if (b.pressed && !this.padAlt[i]) { this.zeig(true); if (PAD[i]) z.neu.add(PAD[i]); if (MENUE[i]) z.neu.add(MENUE[i]); if (i === 0) z.neu.add('ok'); } this.padAlt[i] = b.pressed; });
    } else this.padAlt = [];
    return z;
  }
}
