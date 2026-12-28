// Echte Staus und Baustellen: Meldungen der Autobahn GmbH, auf die Fahrbahnen der Welt gelegt.
import * as THREE from 'three';
import { ort } from './flieger.js';

const STRASSEN = ['A3', 'A44', 'A52', 'A524'], URL_ = 'https://verkehr.autobahn.de/o/autobahn/';
/** Tempo im Stau nach Art der Meldung, km/h */
const TEMPO = { STATIONARY_TRAFFIC: 7, QUEUING_TRAFFIC: 16, STOP_AND_GO: 16, SLOW_TRAFFIC: 45, HEAVY_TRAFFIC: 70 };

export class Autobahnlage {
  constructor(szene) { this.szene = szene; this.an = false; this.meldungen = []; this.warnungen = new Map(); this.baustellen = new Map(); this.stand = 0; this.naechste = [0, 0]; this.gesagt = new Set(); }
  /** Antwort der Schnittstelle in Meldungen übersetzen; nur was jetzt gilt und die Welt berührt */
  lesen(liste, art, rand = 8500) {
    const aus = []; for (const e of Array.isArray(liste) ? liste : []) {
      if (e?.future || !Array.isArray(e?.geometry?.coordinates)) continue; const p = []; let nah = false; for (const c of e.geometry.coordinates) { const lon = +c?.[0], lat = +c?.[1]; if (!(lat > 45 && lat < 56 && lon > 4 && lon < 17)) continue; const [x, z] = ort(lat, lon); p.push(x, z); if (Math.abs(x) < rand && Math.abs(z) < rand) nah = true; } if (!nah || p.length < 4) continue;
      const text = (e.description ?? []).join(' '), stau = art === 'warnung' && (e.abnormalTrafficType || /stau|stillstand|stockend/i.test(text)); let v = /stillstand/i.test(text) ? 8 : TEMPO[e.abnormalTrafficType] ?? 60; if (art === 'bau') v = 80;
      const [bahn, strecke] = String(e.title ?? '').split('|').map((s) => s.trim()); aus.push({ id: String(e.identifier), art: stau ? 'stau' : art === 'bau' ? 'bau' : 'hinweis', v, bahn: (bahn.match(/^A\d+/) ?? ['Autobahn'])[0], strecke, richtung: String(e.subtitle ?? '').split('->').pop().trim(), minuten: +e.delayTimeValue || 0, p });
    } return aus;
  }
  neu() { this.meldungen = [...this.warnungen.values(), ...this.baustellen.values()].flat(); this.stand++; }
  /** Warnungen alle fünf Minuten, Baustellen jede Stunde */
  async schritt(jetzt = performance.now()) {
    if (!this.an) return; const los = async (dienst, art, ziel) => { const l = await Promise.all(STRASSEN.map(async (a) => { try { const r = await fetch(URL_ + a + '/services/' + dienst, { signal: AbortSignal.timeout(12000), credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) return false; ziel.set(a, this.lesen((await r.json())[dienst], art)); return true; } catch { return false; } })); if (this.an && l.some(Boolean)) this.neu(); };
    if (jetzt >= this.naechste[0]) { this.naechste[0] = jetzt + 3e5; los('warning', 'warnung', this.warnungen); } if (jetzt >= this.naechste[1]) { this.naechste[1] = jetzt + 36e5; los('roadworks', 'bau', this.baustellen); }
  }
  aus() { this.an = false; this.warnungen.clear(); this.baustellen.clear(); this.naechste = [0, 0]; if (this.meldungen.length) this.neu(); }
  /** Meldung für eine Fahrbahn: gleiche Richtung, höchstens 22 m daneben; Stau geht vor Baustelle */
  fuer(x, z, dx, dz) {
    let best = null; for (const m of this.meldungen) { if (m.art === 'hinweis' || (best && best.v <= m.v)) continue; const p = m.p; for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], ux = p[i] - ax, uz = p[i + 1] - az, q = ux * ux + uz * uz; if (!q) continue; const t = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / q)), d = Math.hypot(ax + ux * t - x, az + uz * t - z); if (d < 22 && (ux * dx + uz * dz) / Math.sqrt(q) > .7) { best = m; break; } } } return best;
  }
  /** Baken am rechten Rand der Baustellen, mit Blinklicht */
  baken(orte, zeit) {
    if (!this.netz) { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#c8191e'; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(0, i * 64 + 40); g.lineTo(64, i * 64 - 24); g.lineTo(64, i * 64 + 8); g.lineTo(0, i * 64 + 72); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const f = new THREE.BoxGeometry(.25, 1, .05); f.translate(0, .62, 0); this.netz = new THREE.InstancedMesh(f, new THREE.MeshLambertMaterial({ map: t }), 200); const u = new THREE.BoxGeometry(.5, .12, .4); u.translate(0, .06, 0); this.fuss = new THREE.InstancedMesh(u, new THREE.MeshLambertMaterial({ color: '#2a2a2c' }), 200); const l = new THREE.SphereGeometry(.08, 10, 8); l.translate(0, 1.2, 0); this.licht = new THREE.InstancedMesh(l, new THREE.MeshBasicMaterial({ color: '#ffb000' }), 200); for (const n of [this.netz, this.fuss, this.licht]) { n.frustumCulled = false; n.count = 0; n.castShadow = n !== this.licht; this.szene.add(n); } }
    if (orte) { const M = new THREE.Matrix4(), n = Math.min(200, orte.length); for (let i = 0; i < n; i++) { const [x, y, z, w] = orte[i]; M.makeRotationY(w).setPosition(x, y, z); for (const m of [this.netz, this.fuss, this.licht]) m.setMatrixAt(i, M); } for (const m of [this.netz, this.fuss, this.licht]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } this.licht.material.color.set(zeit % 1.2 < .5 ? '#ffc21a' : '#4a3208');
  }
  /** Kurz fürs Menü: der schlimmste Stau, sonst nichts */
  worte() { const s = this.meldungen.filter((m) => m.art === 'stau').sort((a, b) => a.v - b.v || b.minuten - a.minuten)[0]; return s ? this.satz(s) : this.an && this.stand ? 'Autobahnen frei' : ''; }
  satz(m) { return m.art === 'stau' ? `Stau auf der ${m.bahn} Richtung ${m.richtung}${m.minuten ? `, ${m.minuten} Minuten` : ''}` : `Baustelle auf der ${m.bahn}, Tempo 80`; }
}
