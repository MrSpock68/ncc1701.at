// Start- und Pausenmenü, Optionen (bleiben im Browser gespeichert), Bedienung mit Maus, Tastatur und Controller.
const $ = (i) => document.getElementById(i), MERK = 'ratingen3d.optionen';
export const OPTIONEN = [
  ['Grafik'],
  ['qualitaet', 'Qualität', 'wahl', 'hoch', { sparsam: 'Sparsam', niedrig: 'Niedrig', mittel: 'Mittel', hoch: 'Hoch', ultra: 'Ultra' }],
  ['weite', 'Sichtweite', 'regler', 1.4, [.8, 3, .2], (v) => v.toFixed(1).replace('.', ',') + ' km'],
  ['feld', 'Sichtfeld', 'regler', 62, [45, 90, 1], (v) => v + '°'],
  ['anpassen', 'Auflösung sinkt, wenn es ruckelt', 'schalter', true],
  ['bps', 'Bilder pro Sekunde zeigen', 'schalter', false],
  ['Stimmung'],
  ['tageszeit', 'Tageszeit', 'wahl', 'uhr', { uhr: 'Wie draußen', morgen: 'Morgen', tag: 'Tag', abend: 'Abend', nacht: 'Nacht' }],
  ['wetter', 'Wetter', 'wahl', 'draussen', { draussen: 'Wie draußen', klar: 'Heiter', wolken: 'Bedeckt', niesel: 'Niesel', regen: 'Regen', nebel: 'Nebel', schnee: 'Schnee', gewitter: 'Gewitter' }],
  ['jahreszeit', 'Jahreszeit', 'wahl', 'draussen', { draussen: 'Wie draußen', winter: 'Winter', fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst' }],
  ['verkehr', 'Verkehr und Fußgänger', 'schalter', true],
  ['bus', 'Busse, S6 und U72 nach Fahrplan', 'schalter', true],
  ['dichte', 'Wie viel los ist', 'regler', 100, [20, 200, 10], (v) => v + ' %'],
  ['stau', 'Echte Staus und Baustellen', 'schalter', true],
  ['tiere', 'Tiere', 'schalter', true],
  ['flieger', 'Echte Flugzeuge am Himmel', 'schalter', true],
  ['Stadtplan und Navi'],
  ['plan', 'Größe', 'wahl', 'mittel', { aus: 'Aus', klein: 'Klein', mittel: 'Mittel', gross: 'Groß' }],
  ['drehen', 'Dreht sich mit', 'schalter', true],
  ['navi', 'Autobahnschilder einblenden', 'schalter', true],
  ['Ton und Eingabe'],
  ['laut', 'Lautstärke', 'regler', 60, [0, 100, 5], (v) => v + ' %'],
  ['lenkhilfe', 'Lenkhilfe: Auto folgt der Straße', 'schalter', true],
  ['maus', 'Maus und Wischen', 'regler', 100, [30, 250, 10], (v) => v + ' %'],
  ['stick', 'Stick-Empfindlichkeit', 'regler', 100, [30, 250, 10], (v) => v + ' %'],
  ['umkehr', 'Blick hoch und runter umkehren', 'schalter', false],
];
const STANDARD = Object.fromEntries(OPTIONEN.filter((o) => o.length > 1).map((o) => [o[0], o[3]]));
const TASTEN = [
  ['Zu Fuß', [['Laufen', 'W A S D', 'Linker Stick', 'Stick unten links'], ['Sprinten', 'Umschalt', 'RT', 'Stick weit hinausziehen'], ['Springen', 'Leertaste', 'A', 'Springen'], ['Umsehen', 'Maus', 'Rechter Stick', 'Daneben wischen'], ['Einsteigen, aufsteigen', 'F', 'Y', 'Gelber Knopf']]],
  ['Mit Rad, Moped und Auto', [['Gas, Bremse', 'W, S', 'RT, LT', 'Pedale rechts'], ['Lenken', 'A, D', 'Linker Stick', 'Stick unten links'], ['Handbremse', 'Leertaste', 'A'], ['Wenden', 'Q', 'Steuerkreuz runter', 'Wenden'], ['Rad: kräftiger treten', 'Umschalt', 'RT'], ['Klingel, Hupe', 'E', 'X', 'Hupe'], ['Aussteigen', 'F', 'Y', 'Gelber Knopf']]],
  ['Spiel', [['Direkt wechseln: Fuß, Rad, Moped, Auto', '1, 2, 3, 4', 'LB, RB', 'Oben rechts'], ['Karte', 'M', 'Ansicht-Taste', 'Karte'], ['Pause', 'Esc', 'Menü-Taste', 'Pause'], ['Zurück auf die Straße', 'R', 'Steuerkreuz hoch', 'Zur Straße'], ['Kamera-Abstand', 'C', 'Rechter Stick drücken', 'Kamera'], ['Ton an, aus', 'N', 'In den Optionen'], ['Tageszeit', 'T', 'In den Optionen', 'In den Optionen'], ['Wetter', 'X', 'In den Optionen', 'In den Optionen'], ['Jahreszeit', 'J', 'In den Optionen', 'In den Optionen']]],
];

export class Menue {
  constructor(tun) { // tun: weiter(), karte(), geaendert(optionen, schluessel), grafikkarte
    this.tun = tun; this.offen = true; this.lief = false; this.seit = 0; this.standard = { ...STANDARD, ...tun.vorgabe }; this.o = { ...this.standard }; try { const g = JSON.parse(localStorage.getItem(MERK)) ?? {}; if (!('wetter' in g)) delete g.tageszeit; /* neue Vorgabe: wie draußen */ for (const k in STANDARD) if (typeof g[k] === typeof STANDARD[k]) this.o[k] = g[k]; } catch { /* nichts gemerkt */ }
    const eintraege = [['weiter', () => tun.weiter()], ['karte', () => tun.karte()], ['start', () => this.zeige('start')], ['optionen', () => this.zeige('optionen')], ['steuerung', () => this.zeige('steuerung')], ['quellen', () => this.zeige('quellen')]];
    for (const [n, f] of eintraege) $('m-' + n).onclick = f; for (const b of document.querySelectorAll('.zurueck')) b.onclick = () => this.zurueck(); $('standard').onclick = () => { this.o = { ...this.standard }; this.baue(); this.merke(); $('standard').focus(); };
    $('tasten').innerHTML = TASTEN.map(([t, z]) => `<section><h3>${t}</h3>${z.map(([a, k, p, f]) => `<div class="zeile${f ? '' : ' ohne'}"><span>${a}</span><kbd class="t">${k}</kbd><kbd class="p">${p}</kbd><kbd class="f">${f ?? ''}</kbd></div>`).join('')}</section>`).join('');
    this.baue(); addEventListener('keydown', (e) => { if (!this.offen) return; const r = { ArrowUp: 'hoch', ArrowDown: 'runter', ArrowLeft: 'links', ArrowRight: 'rechts' }[e.code]; if (r) this.gehe(r); });
  }
  merke(k) { try { localStorage.setItem(MERK, JSON.stringify(this.o)); } catch { /* geht auch ohne */ } this.tun.geaendert(this.o, k); }
  baue() {
    const z = $('optionsliste'); z.textContent = '';
    for (const [k, n, art, , w, f] of OPTIONEN) {
      if (!n) { const h = document.createElement('h3'); h.textContent = k; z.append(h); if (k === 'Grafik' && this.karte) this.grafik(z); continue; }
      const d = document.createElement('div'), s = document.createElement('span'), aus = document.createElement('output'); d.className = 'zeile'; d.tabIndex = 0; d.role = 'group'; d.ariaLabel = n; s.textContent = n; d.append(s);
      const zeig = () => { const v = this.o[k]; aus.textContent = art === 'wahl' ? w[v] : art === 'regler' ? f(v) : v ? 'An' : 'Aus'; if (r) r.value = v; d.classList.toggle('an', v === true); }; let r = null;
      const setze = (v) => { this.o[k] = v; zeig(); this.merke(k); };
      d.aendern = (s) => { const v = this.o[k]; if (art === 'schalter') setze(!v); else if (art === 'wahl') { const l = Object.keys(w); setze(l[(l.indexOf(v) + s + l.length) % l.length]); } else setze(+Math.min(w[1], Math.max(w[0], v + s * w[2])).toFixed(2)); };
      if (art === 'regler') { r = document.createElement('input'); Object.assign(r, { type: 'range', min: w[0], max: w[1], step: w[2], tabIndex: -1, ariaLabel: n }); r.oninput = () => setze(+r.value); d.append(r, aus); }
      else if (art === 'wahl') { const p = [-1, 1].map((q) => { const b = document.createElement('button'); b.tabIndex = -1; b.textContent = q < 0 ? '‹' : '›'; b.ariaLabel = n + (q < 0 ? ' zurück' : ' weiter'); b.onclick = () => d.aendern(q); return b; }); d.append(p[0], aus, p[1]); }
      else { const b = document.createElement('button'); b.className = 'schalter'; b.tabIndex = -1; b.ariaLabel = n; b.onclick = () => d.aendern(1); d.append(aus, b); }
      z.append(d); zeig();
    }
  }
  grafik(z) { const d = document.createElement('div'); d.className = 'zeile fest'; d.innerHTML = '<span>Grafikkarte</span><output></output>'; d.lastChild.textContent = this.karte; z.append(d); }
  oeffnen(ort) { this.offen = true; this.seit = performance.now(); document.body.classList.add('menue'); $('titel').textContent = 'Pause'; $('unter').textContent = ort || 'Ratingen'; this.zeige(null); }
  schliessen() { this.offen = false; this.lief = true; document.body.classList.remove('menue', 'waehlt'); document.activeElement?.blur?.(); }
  zeige(n) { this.seite = n; document.body.classList.toggle('waehlt', n === 'start'); if (n === 'start') requestAnimationFrame(() => this.tun.startwahl()); for (const s of ['start', 'optionen', 'steuerung', 'quellen']) { $('s-' + s).hidden = s !== n; $('m-' + s).classList.toggle('gewaehlt', s === n); } if (n) ($('s-' + n).querySelector('.zeile[tabindex],#wahl button') ?? $('s-' + n).querySelector('.zurueck')).focus({ preventScroll: true }); else (this.vorher ? $('m-' + this.vorher) : $('m-weiter')).focus(); this.vorher = n; }
  zurueck() { if (this.seite) this.zeige(null); else if (this.lief && performance.now() - this.seit > 350) this.tun.weiter(); }
  gehe(r) {
    const a = document.activeElement; if (r === 'links' || r === 'rechts') { if (a?.aendern) a.aendern(r === 'links' ? -1 : 1); return; }
    const w = this.seite ? $('s-' + this.seite) : $('liste'), l = [...w.querySelectorAll('button:not([tabindex="-1"]),[tabindex="0"]')], i = l.indexOf(a), n = l[(i + (r === 'hoch' ? -1 : 1) + l.length) % l.length]; n?.focus(); n?.scrollIntoView({ block: 'nearest' });
  }
  steuern(neu) { // Controller; Eingabetaste und Pfeile erledigt der Browser
    for (const r of ['hoch', 'runter', 'links', 'rechts']) if (neu.has('pad-' + r)) this.gehe(r);
    if (neu.has('pad-ok')) { const a = document.activeElement; if (a?.aendern) a.aendern(1); else if (a?.matches?.('button')) a.click(); else this.gehe('runter'); return; }
    if (neu.has('zurueck') || neu.has('pad-pause')) this.zurueck();
  }
}
