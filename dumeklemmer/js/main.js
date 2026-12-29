import * as THREE from 'three';
import { Welt } from './welt.js';
import { Spieler, ART } from './spieler.js';
import { Eingabe } from './eingabe.js';
import { Karte } from './karte.js';
import { Ton } from './ton.js';
import { Menue } from './menue.js';
import { Startwahl } from './start.js';
import { Finger } from './finger.js';
import { ampelZeit } from './stoffe.js';
import { Navi } from './autobahn.js';
import { LICHT, Lichtkarte, Tageszeit, lampenStoff, sonnenzeiten, mondstand, mondname } from './licht.js';
import { Gras, Heckenlaub, SORTEN } from './gras.js';
import { laubstand } from './natur.js';
import { HECKENSTOFF } from './stoffe.js';
import { TIERE, Tiere } from './tiere.js';
import { Autobahnlage } from './stau.js';
import { Verkehr } from './verkehr.js';
import { Wald, jahrestag } from './wald.js';
import { LAGEN, Niederschlag, ausDaten, holen } from './wetter.js';
import { RUECKLICHT, SCHEINWERFER } from './figuren.js';
import { Flieger, lage, ort } from './flieger.js';

const $ = (i) => document.getElementById(i), balken = (v) => { $('balken').style.width = v * 100 + '%'; };
async function los() {
  const flaeche = $('bild'), r = new THREE.WebGLRenderer({ canvas: flaeche, antialias: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
  const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(62, 1, .3, 5000); szene.fog = new THREE.Fog('#c3d3dc', 350, 1500);
  const umgebung = new THREE.HemisphereLight('#cfe3f5', '#9a9a7c', 2.1); szene.add(umgebung); const sonne = new THREE.DirectionalLight('#fff0d2', 2.5); sonne.castShadow = true; Object.assign(sonne.shadow.camera, { near: 1, far: 420 }); sonne.shadow.bias = -.0006; sonne.shadow.normalBias = .06; szene.add(sonne, sonne.target);
  const uhr = new Tageszeit({ szene, sonne, umgebung, renderer: r }), lichtkarte = new Lichtkarte(r), schauer = new Niederschlag(szene), flieger = new Flieger(szene, kamera, $('flugzeug')), himmel = uhr.himmel, SONNE = uhr.richtung;
  const groesse = () => { r.setSize(innerWidth, innerHeight, false); kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); }; addEventListener('resize', groesse); groesse();

  const welt = new Welt(szene), wald = welt.baeume = new Wald(szene, r), gras = new Gras(szene, welt); gras.hecken = new Heckenlaub(szene, welt, wald.tafel); await welt.laden(balken); const karte = new Karte(welt, $('karte'), $('mini')), sp = new Spieler(szene, welt, kamera), tiere = new Tiere(szene, welt, gras), verkehr = new Verkehr(szene, welt, ampelZeit), bahn = verkehr.bahn = new Autobahnlage(szene), ein = new Eingabe(flaeche), ton = new Ton(); let S = 85; const Q = { sparsam: [1, 0, 60, 16, 45], niedrig: [.8, 1024, 60, 22, 65], mittel: [1.25, 2048, 85, 28, 85], hoch: [2, 4096, 120, 36, 115], ultra: [2, 4096, 150, 60, 170] };
  const hin = (x, z, w, name, bahn) => { sp.setze(x, z, w, bahn); if (name) melde(name); }; let mt; function melde(t) { $('meldung').textContent = t; $('meldung').classList.add('an'); clearTimeout(mt); mt = setTimeout(() => $('meldung').classList.remove('an'), 2600); }
  const strasse = (x, z) => { const n = karte.klickziel(x, z, karte.zoom); reise(n.x, n.z, n.r, n.name); }, zurueck = () => { const n = karte.naechster(sp.p.x, sp.p.z, 3, false, sp.art === 'auto' ? 9 : 7); reise(n.x, n.z, Math.cos(n.r - sp.richtung) < 0 ? n.r + Math.PI : n.r, n.name); }; // zu Fuß und mit dem Rad nie auf die Autobahn
  // Weiter Sprung: erst die Umgebung laden, dann loslassen
  const NUR_AUTO = 'Auf die Autobahn geht es nur mit dem Auto'; let bahnMeldung = -1e9;
  let unterwegs = null; const reise = (x, z, w, name) => { if (!welt.inStadt(x, z)) return melde('Da endet die Karte'); const n = karte.naechster(x, z, 3), bahn = n.rang >= 8 && n.q < 3; if (n.q > 4 && sp.art === 'auto') { sp.wechsel('fuss', true); hinweis(); } /* auf Waldwegen ohne Auto */ if (bahn && sp.art !== 'auto') { sp.wechsel('auto', true); hinweis(); } if (welt.bereit(x, z, 620) === 1) return hin(x, z, w, name, bahn); unterwegs = { x, z, w, name, bahn }; $('reiseziel').textContent = name || 'Ratingen'; document.body.classList.add('reist'); };
  let basis = 1, teil = 1; const mess = { n: 0, t: 0, vor: 0, sperre: 0 };
  // Ruckelt es, sinkt die Auflösung stufenweise; bringt das nichts, geht sie wieder hoch
  const anpassen = (dt, n) => {
    if (!menue.o.anpassen || menue.offen || karte.offen || unterwegs || dt > .5) { mess.n = mess.t = mess.vor = 0; if (!menue.o.anpassen && teil < 1) { teil = 1; r.setPixelRatio(basis); } return; }
    mess.n++; mess.t += dt; if (mess.t < 1.5) return; const f = mess.n / mess.t, alt = teil; mess.n = mess.t = 0;
    if (mess.vor && f < mess.vor * 1.05) { teil = Math.min(1, teil / .82); mess.sperre = n + 45000; mess.vor = 0; } else if (f < 32 && teil > .5 && n > mess.sperre) { mess.vor = f; teil = Math.max(.5, teil * .82); } else { mess.vor = 0; if (f > 52 && teil < 1 && n > mess.sperre) { teil = Math.min(1, teil * 1.12); mess.sperre = n + 12000; } }
    if (teil !== alt) r.setPixelRatio(basis * teil);
  };
  // Wetter: auf Wunsch wie draußen, alle 20 Minuten neu gefragt
  let messung = null, frage = 0; const wetterStellen = (sofort) => { const w = menue.o.wetter; if (w !== 'draussen') return uhr.wetterwechsel(LAGEN[w] ?? LAGEN.klar, sofort); if (messung) uhr.wetterwechsel(messung.lage, sofort); else if (sofort) uhr.wetterwechsel(LAGEN.klar, true); if (menue?.lief) nachfragen(); }; // erst wenn gespielt wird, geht eine Anfrage hinaus
  const nachfragen = async () => { frage = performance.now(); const m = await holen(), erst = !messung; if (!m) return; messung = m; if (menue.o.wetter === 'draussen') uhr.wetterwechsel(m.lage, erst && !!unterwegs); wetterZeile(); };
  const wetterZeile = () => { const z = sonnenzeiten().map((t) => t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })), t = []; if (menue.o.wetter === 'draussen' && messung) t.push(`${messung.ort}: ${messung.grad === null || messung.grad === undefined ? '' : Math.round(messung.grad) + ' °C, '}${messung.lage.text}`); if (z.length === 2) t.push(`Sonne ${z[0]} bis ${z[1]} Uhr`); t.push(mondname(mondstand())); if (verkehr.worte) t.push(verkehr.worte); { const w = bahn.worte(); if (w) t.push(w); } $('wetter').textContent = t.join(' · '); };
  const anwenden = (o, k) => {
    if (!k || k === 'qualitaet') { const [px, sch, um, nah, mit] = Q[o.qualitaet] ?? Q.hoch; S = um; basis = px < 1 ? px : Math.min(devicePixelRatio, px); teil = 1; r.setPixelRatio(basis); groesse(); sonne.castShadow = sch > 0; sonne.shadow.mapSize.set(sch || 1024, sch || 1024); sonne.shadow.map?.dispose(); sonne.shadow.map = null; Object.assign(sonne.shadow.camera, { left: -S, right: S, top: S, bottom: -S }); sonne.shadow.camera.updateProjectionMatrix(); wald.nah = nah; wald.mitte = mit; wald.neu = true; verkehr.stufe(...({ sparsam: [6, 5, 150], niedrig: [10, 8, 200], mittel: [16, 14, 270], hoch: [24, 22, 340], ultra: [34, 32, 430] }[o.qualitaet] ?? [24, 22, 340])); gras.stufe(...({ sparsam: [0, 0], niedrig: [12, .5], mittel: [20, .75], hoch: [30, 1], ultra: [40, 1.1] }[o.qualitaet] ?? [30, 1])); }
    if (!k || k === 'jahreszeit') { const tag = jahrestag(o.jahreszeit); wald.jahr(tag); gras.jahr(tag); tiere.jahr(tag); uhr.jahr(tag); HECKENSTOFF.forEach((m, i) => { const l = laubstand(SORTEN[i], tag); m.color.copy(l.f1).lerp(l.f2, .6); }); }
    if (!k || k === 'tageszeit') uhr.waehle(o.tageszeit, !k); if (!k || k === 'wetter') wetterStellen(!k); welt.weite = uhr.weite = o.weite * 1000; uhr.setze(); sp.feld = o.feld; sp.hilfe = o.lenkhilfe; ton.stelle(o.laut / 100); ein.empf = [o.maus / 100, o.stick / 100, o.umkehr ? -1 : 1]; $('plan').className = o.plan; $('bps').hidden = !o.bps; if (verkehr.an && !o.verkehr) { verkehr.leeren(); ton.verkehr(0); } verkehr.an = !!o.verkehr; verkehr.fuelle = o.dichte / 100; if (o.stau && !bahn.an) bahn.an = true; else if (!o.stau && bahn.an) { bahn.aus(); wetterZeile(); } if (tiere.an && !o.tiere) tiere.leeren(); tiere.an = !!o.tiere; if (flieger.an && !o.flieger) { flieger.leeren(); ton.flugzeug(0); } flieger.an = o.flieger;
  };
  const wahl = new Startwahl(welt.d, (x, z, w, n) => { menue.lief = true; anfangen(); reise(x, z, w, n); }, (x, z, k) => karte.klickziel(x, z, k));
  const chip = (() => { const g = r.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); return (n.match(/ANGLE \([^,]+, (.+?)(?: \(0x| Direct3D|, |\))/)?.[1] ?? n).slice(0, 60); })();
  ein.finger = new Finger(flaeche, ein); const mobil = matchMedia('(hover:none) and (pointer:coarse)').matches; // Vorgaben je nach Gerät, solange nichts eingestellt ist
  const vorgabe = mobil ? { qualitaet: 'sparsam', weite: .8, plan: 'klein' } : /Intel|Radeon\(TM\) Graphics|Vega/i.test(chip) ? { qualitaet: 'mittel', weite: 1 } : {};
  const menue = new Menue({ vorgabe, startwahl: () => wahl.zeichne(), weiter: () => (menue.lief ? anfangen() : menue.zeige('start')), karte: () => (menue.lief ? (anfangen(false), karteAuf()) : menue.zeige('start')), geaendert: anwenden }); menue.karte = chip; menue.baue(); anwenden(menue.o);
  { const t = welt.d.teile[Math.floor(Math.random() * welt.d.teile.length)]; hin(t[1], t[2], t[3]); } // Hintergrund fürs Menü: jedes Mal ein anderer Stadtteil
  sp.strasse = (x, z) => karte.naechster(x, z, 3, false, 7);
  karte.ziel = (x, z) => { karteZu(); strasse(x, z); };
  const karteZu = () => { karte.offen = false; document.body.classList.remove('kartenmodus'); }, strasseFern = () => { const q = karte.naechster(sp.p.x, sp.p.z, 3).q; return q > 60 ? q : 0; }, art = (a) => { const fern = a === 'auto' && sp.art !== 'auto' && strasseFern(); if (fern) return melde(`Hier kommt kein Auto hin 🌲 Die nächste Straße ist ${Math.round(fern / 10) * 10} m entfernt`); if (a !== 'auto' && welt.bahn(sp.p.x, sp.p.z, sp.p.y)) return melde('Hier bleibst du besser im Auto'); sp.wechsel(a); hinweis(); };
  const navi = new Navi(welt.d); let gezaehlt = false; const vollbild = () => { if (document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && !menue.offen && !unterwegs) { if (karte.offen) karteZu(); pause(); } ton.ruhe(document.hidden); });
  flaeche.addEventListener('webglcontextlost', () => { pause(); $('fehler').textContent = 'Das Gerät hat die Grafik beendet. Bitte die Seite neu laden.'; });
  const anfangen = (maus = true) => { ton.start(); menue.schliessen(); $('m-weiter').hidden = $('m-karte').hidden = false; $('m-weiter').textContent = 'Weiter'; $('m-start').textContent = 'Neuer Startort'; if (maus && !ein.modus) ein.fangen(flaeche); if (ein.modus === 'finger') vollbild(); if (!gezaehlt) { gezaehlt = true; if (menue.o.wetter === 'draussen') nachfragen(); dispatchEvent(new Event('spielstart')); } }, pause = () => { ein.finger.weg(); document.exitPointerLock?.(); menue.oeffnen($('strasse').textContent); };
  const karteAuf = () => { ein.finger.weg(); karte.oeffnen(sp); document.body.classList.add('kartenmodus'); document.exitPointerLock?.(); };
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !menue.offen && !karte.offen) pause(); }); // Esc gibt zuerst die Maus frei
  $('orte').append(...welt.d.orte.map(([n, x, z, w]) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { karteZu(); reise(x, z, w, n); b.blur(); }; return b; })); $('zuknopf').onclick = karteZu;
  for (const b of document.querySelectorAll('[data-art]')) b.onclick = () => { art(b.dataset.art); b.blur(); };
  $('hinweis').onclick = () => ein.neu.add('ein');
  let hinAlt = ''; function hinweis() {
    document.body.dataset.modus = sp.art;
    for (const b of document.querySelectorAll('[data-art]')) b.setAttribute('aria-pressed', b.dataset.art === sp.art);
    const n = sp.nah(), t = sp.art === 'fuss' ? sp.sitz ? { bank: 'Aufstehen', rutsche: '' }[sp.sitz.art] ?? 'Absteigen' : { rad: 'Aufsteigen', moped: 'Aufsteigen', auto: 'Einsteigen', bank: 'Hinsetzen', schaukel: 'Schaukeln', rutsche: 'Rutschen', wippe: 'Wippen' }[n] ?? '' : Math.abs(sp.tempo) < 4 ? (sp.art === 'auto' ? 'Aussteigen' : 'Absteigen') : ''; if (t !== hinAlt) { hinAlt = t; $('hinweis').hidden = !t; if (t) $('hinweistext').textContent = t; }
  }

  let fest = 0, festOrt = [0, 0], wo = 0, planTakt = false, bilder = 0, zeit = 0; function woBinIch() {
    const { x, z } = sp.p, n = karte.naechster(x, z, 0), s = karte.naechster(x, z, 0, true); sp.wegR = n.rang >= 3 ? n.r : undefined; sp.aufWeg = n.q < (n.rang >= 8 ? 8 : n.rang >= 5 ? 5.5 : 4.2); const nah = s.q < 22 ? s.name : ''; if ($('strasse').textContent !== (nah || 'Ratingen')) $('strasse').textContent = nah || 'Ratingen'; hinweis(); 
    let a = null, q = 26; for (const e of welt.offen.values()) for (const h of e.adr) { const l = Math.hypot(h[0] - x, h[1] - z); if (l < q) { q = l; a = h; } } $('haus').textContent = a ? (a[2] && a[2] !== nah ? a[2] + ' ' : 'Hausnummer ') + a[3] : '';
  }
  // Gesperrte Wege: im Auto freundlich darauf hinweisen und auf Wirtschaftswegen langsam fahren
  const SPRUCH = [, 'Anlieger frei. Bist du Anlieger? 😉', 'Nur für Land- und Forstwirtschaft. Wo ist dein Trecker? 🚜', 'Für Autos gesperrt. Mit dem Rad wärst du hier richtig 🚲', 'Privatweg. Hoffentlich guckt keiner 👀'], ENG = 'Ganz schön eng hier. Spiegel einklappen! 😅', gesagt = new Map(); let zugangVor = 0;
  const zugangKasten = (welt.d.zugang ?? []).map(([, , , , k]) => { const m = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < k.length; i += 2) { m[0] = Math.min(m[0], k[i]); m[1] = Math.min(m[1], k[i + 1]); m[2] = Math.max(m[2], k[i]); m[3] = Math.max(m[3], k[i + 1]); } return m; });
  const zugang = (x, z, y) => { // Weg mit Einschränkung unter den Rädern, sonst null
    let best = null, q = 9; (welt.d.zugang ?? []).forEach((w, n) => { const m = zugangKasten[n], r = w[3] / 2 + .6; if (x < m[0] - 4 || x > m[2] + 4 || z < m[1] - 4 || z > m[3] + 4) return; const k = w[4]; for (let i = 0; i < k.length - 2; i += 2) { const dx = k[i + 2] - k[i], dz = k[i + 3] - k[i + 1], t = Math.min(1, Math.max(0, ((x - k[i]) * dx + (z - k[i + 1]) * dz) / (dx * dx + dz * dz || 1))), a = Math.hypot(k[i] + dx * t - x, k[i + 1] + dz * t - z); if (a < r && a < q) { q = a; best = w; } } });
    if (!best) return null; const tief = y - welt.hoehe(x, z); return best[2] ? (tief > 1 || welt.grund(x, z) - y < 1 ? best : null) : Math.abs(tief) < 1.5 ? best : null;
  };
  const zugangTakt = () => {
    const w = sp.art === 'auto' && !menue.offen && !welt.bahn(sp.p.x, sp.p.z, sp.p.y) ? zugang(sp.p.x, sp.p.z, sp.p.y) : null; sp.schritttempo = w?.[1] ? 8.4 : 0; if (!w) { zugangVor = 0; return; }
    const was = w[2] && w[1] && w[3] < 3.3 ? 5 : w[0], jetzt = performance.now(); if (was && was !== zugangVor && jetzt - (gesagt.get(was) ?? -1e9) > 45000) { gesagt.set(was, jetzt); melde(was === 5 ? ENG : SPRUCH[was]); } zugangVor = was;
  };
  const naviTakt = () => navi.zeig(menue.o.navi && sp.art === 'auto' && !menue.offen && !!welt.bahn(sp.p.x, sp.p.z, sp.p.y), sp.p.x, sp.p.z, sp.richtung);
  // Tageszeit, Laternen und Scheinwerfer
  const abs_ = Math.abs; let rollton = 0, bahnTakt = 0, bahnStand = 0, senke = null, senkenZeit = 0; const licht = (dt, e) => {
    gras.schritt(sp.p.x, sp.p.z); if (LICHT.nebel.value.x > .001 && (senkenZeit -= dt) < 0) { senkenZeit = 1.5; let tief = 1e9; for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 40 + i * 15; tief = Math.min(tief, welt.hoehe(sp.p.x + Math.cos(a) * r, sp.p.z + Math.sin(a) * r)); } senke = senke === null ? tief : senke + (tief - senke) * .25; LICHT.nebel.value.y = senke + 1.5; } wald.schritt(dt, sp.p.x, sp.p.z, uhr.wetter.wind, (a, b) => welt.hoehe(a, b), SONNE); uhr.schritt(dt); lichtkarte.schritt(welt, sp.p); if (menue.lief && menue.o.wetter === 'draussen' && performance.now() - frage > 12e5 && !document.hidden) nachfragen();
    if ((dachZeit -= dt) < 0) { dachZeit = .25; dach = welt.grund(sp.p.x, sp.p.z) > sp.p.y + 2 || welt.tunneldecke(sp.p.x, sp.p.z, sp.p.y + .5) !== null; ton.regen(menue.offen ? 0 : uhr.wetter.r * (dach ? .25 : 1)); } tropfen.copy(szene.fog.color).multiplyScalar(1.25).addScalar(.06 + LICHT.nacht.value * .1); schauer.schritt(dt, uhr.wetter, kamera, tropfen, dach, r.domElement.height); const n = LICHT.nacht.value, a = sp.art === 'auto', S = Math.sin(sp.richtung), C = Math.cos(sp.richtung); lampenStoff.uniforms.hoehe.value = r.domElement.height;
    LICHT.scheinAn.value = n < .02 ? 0 : a ? 1.5 : sp.art === 'moped' ? .95 : sp.art === 'rad' ? .7 : 0; LICHT.scheinOrt.value.set(sp.p.x + S * (a ? 1.6 : .5), sp.p.y + (a ? .62 : .85), sp.p.z + C * (a ? 1.6 : .5)); const kipp = a ? -.075 : -.13; LICHT.scheinDir.value.set(S, kipp + Math.sin(-(sp.neig?.[0] ?? 0)), C).normalize();
    SCHEINWERFER.emissiveIntensity = 1 + n * 2.2; RUECKLICHT.emissiveIntensity = 1 + n * 1.6 + ((e?.bremse ?? 0) > .1 && a ? 3 : 0);
  };
  const fliegen = (dt) => { if (menue.lief && !document.hidden) flieger.schritt(dt, uhr.wetter, (a, b) => welt.sicht(a, b), r.domElement.height); const l = menue.offen ? 0 : flieger.laut * (dach ? .4 : 1); if (l !== flugton) ton.flugzeug(flugton = l); }; let flugton = 0;
  const weiter = (k, namen) => { const l = Object.keys(namen), t = l[(l.indexOf(menue.o[k]) + 1) % l.length]; menue.o[k] = t; menue.baue(); menue.merke(k); melde(namen[t]); }, naechsteZeit = () => weiter('tageszeit', { uhr: 'Wie draußen 🕗', morgen: 'Morgen 🌅', tag: 'Tag ☀️', abend: 'Abend 🌇', nacht: 'Nacht 🌙' }), naechstesWetter = () => weiter('wetter', { draussen: 'Wetter wie draußen' + (messung ? ': ' + messung.lage.text : ''), klar: 'Heiter ⛅', wolken: 'Bedeckt ☁️', niesel: 'Nieselregen 🌦️', regen: 'Regen 🌧️', nebel: 'Nebel 🌫️', schnee: 'Schnee ❄️', gewitter: 'Gewitter ⛈️' }), naechstesJahr = () => weiter('jahreszeit', { draussen: 'Jahreszeit wie draußen', winter: 'Winter ❄️', fruehling: 'Frühling 🌱', sommer: 'Sommer 🌳', herbst: 'Herbst 🍂' });
  sp.quietschen = (v) => { if (ton.c) { ton.ruf(.16, .012 + v * .014, [780, 1120, 900], { art: 'triangle' }); } }; sp.hindernis = (x, z) => verkehr.hindernis(x, z); verkehr.hupen = (d) => { if (!menue.offen) ton.hupe(.22 / (1 + (d / 12) ** 2), Math.random() < .4 ? .18 : .4, Math.random() < .5 ? [405, 510] : [345, 435]); }; verkehr.neueWorte = wetterZeile; ton.boden = (s) => { const { x, z } = s.p, weg = welt.wegeBei(x - 2, z - 2, x + 2, z + 2).some(([X, Z, dx, dz, b]) => { const t = Math.min(1, Math.max(0, ((x - X) * dx + (z - Z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(X + dx * t - x, Z + dz * t - z) < b; }); if (weg) return 'weg'; const k = welt.flaeche(x, z)[0]; return k === 4 ? 'laub' : k === 0 || k === 10 ? 'weg' : k === 8 ? 'kies' : 'gras'; }; let gruesse = 0; verkehr.gruss = () => { if (performance.now() - gruesse > 40000 && !menue.offen && sp.art === 'fuss') { gruesse = performance.now(); melde(['Tach! 👋', 'Moin! 👋', 'Tach auch! 😊', 'Schönen Tag noch! 👋'][Math.floor(Math.random() * 4)]); } }; tiere.laut = (art, d, was) => { if (!menue.offen) ton.tier(art, d * (dach ? 1.6 : 1), was); }; uhr.donner = (w) => { if (!menue.offen) ton.donner(w); }; let dachZeit = 0, dach = false; const tropfen = new THREE.Color();
  const bild = (dt) => {
    const e = ein.lies(), neu = e.neu;
    const still = () => { neu.clear(); for (const k of ['x', 'y', 'gas', 'bremse', 'bx', 'by', 'sx', 'sy', 'rad', 'hand']) e[k] = 0; };
    if (unterwegs) { const u = unterwegs, f = welt.bereit(u.x, u.z, 620); $('reisebalken').style.width = f * 100 + '%'; still(); neu.clear(); welt.schritt(u.x, u.z, 30); if (f === 1) { unterwegs = null; hin(u.x, u.z, u.w, u.name, u.bahn); document.body.classList.remove('reist'); } return; }
    if (menue.offen) { menue.steuern(neu); still(); if (!menue.lief) e.bx = -dt * .05; }
    else if (karte.offen) { karte.steuern(dt, e); if (neu.has('karte') || neu.has('zurueck')) karteZu(); still(); }
    else {
      if (neu.has('karte')) karteAuf(); if (neu.has('pause') || (neu.has('zurueck') && !ein.pad)) pause(); if (neu.has('steuerung')) { pause(); menue.zeige('steuerung'); }
      const A = Object.keys(ART), i = A.indexOf(sp.art); if (neu.has('ein')) { const g = sp.ein(); if (g === 'bahn') melde('Hier bleibst du besser im Auto'); else if (g && sp.sitz) melde(sp.sitz.art === 'bank' ? 'Ah, tut das gut 😌' : sp.sitz.art === 'rutsche' ? 'Und huiii! 🛝' : sp.sitz.art === 'wippe' ? 'Da will jemand mitwippen! Vor drücken stößt dich ab 😄' : ein.modus === 'finger' ? 'Stick vor und zurück gibt Schwung' : ein.pad ? 'Stick vor und zurück gibt Schwung, A springt ab' : 'W und S geben Schwung, Leertaste springt ab, C wechselt die Sicht'); else if (!g && sp.art !== 'fuss') melde(Math.abs(sp.tempo) > 4 ? 'Erst langsamer werden' : 'Hier ist kein Platz zum Aussteigen'); hinweis(); } const reihe = (s) => { const n = A[(i + s) % A.length]; art(n === 'auto' && strasseFern() ? A[(i + 2 * s) % A.length] : n); }; if (neu.has('wechsel')) reihe(1); if (neu.has('davor')) reihe(A.length - 1); for (const a of A) if (neu.has(a)) art(a);
      { // Gas, aber nichts bewegt sich: sagen, wie man herauskommt
        const will = Math.max(e.gas, e.bremse, Math.hypot(e.x, e.y)) > .4 && !e.hand; fest = will && Math.hypot(sp.p.x - festOrt[0], sp.p.z - festOrt[1]) < .6 ? fest + dt : 0; if (!fest) festOrt = [sp.p.x, sp.p.z];
        if (fest > 1.8) { fest = -6; melde('Festgefahren? ' + (ein.modus === 'finger' ? '„Zur Straße“' : ein.pad ? 'Steuerkreuz hoch' : 'Taste R') + ' hilft'); }
      }
      if (sp.grenze) { sp.grenze = false; melde('Hier endet Ratingen'); } if (neu.has('strasse')) zurueck();
      if (sp.amRand) { if (sp.amRand === 'tief') zurueck(); if (performance.now() - bahnMeldung > 4000) { bahnMeldung = performance.now(); melde(NUR_AUTO); } sp.amRand = null; } if (neu.has('hupe')) ton.signal(sp.art); if (neu.has('zeit')) naechsteZeit(); if (neu.has('wetter')) naechstesWetter(); if (neu.has('jahr')) naechstesJahr(); if (neu.has('ton')) melde(ton.schalter() ? 'Ton an' : 'Ton aus');
    }
    welt.schritt(sp.p.x, sp.p.z, menue.offen || karte.offen ? 12 : 4); if (!karte.offen && !(menue.offen && menue.lief)) sp.schritt(dt, e); ton.schritt(menue.offen ? 0 : dt, menue.offen ? { tempo: 0, art: 'fuss' } : sp, e); if ((wo -= dt) < 0) { wo = Math.abs(sp.tempo) > 12 ? .1 : .2; woBinIch(); naviTakt(); zugangTakt(); }
    const t = 2 * S / sonne.shadow.mapSize.x, m = (v) => Math.round(v / t / 8) * t * 8; sonne.target.position.set(m(sp.p.x), sp.p.y, m(sp.p.z)); sonne.position.copy(sonne.target.position).addScaledVector(SONNE, 200); himmel.position.copy(kamera.position); ampelZeit.value += dt;
    $('tempo').textContent = Math.round(Math.abs(sp.tempo) * 3.6); if (karte.offen) karte.zeichne(sp); else { licht(dt, e); fliegen(dt); if (menue.lief && (bahnTakt -= dt) < 0) { bahnTakt = 2; bahn.schritt(); if (bahnStand !== bahn.stand) { bahnStand = bahn.stand; wetterZeile(); } const m = verkehr.aufBahn(sp); if (m && !menue.offen && !bahn.gesagt.has(m.id)) { bahn.gesagt.add(m.id); melde((m.art === 'stau' ? '🚗 ' : '🚧 ') + bahn.satz(m)); } } verkehr.schritt(menue.offen && menue.lief ? 0 : dt, sp, { kamera, nacht: LICHT.nacht.value, regen: uhr.wetter.r, tag: tiere.tag, art: menue.o.tageszeit, wetter: uhr.wetter, grad: menue.o.wetter === 'draussen' && menue.o.jahreszeit === 'draussen' ? messung?.grad ?? null : null }); { const l = menue.offen ? 0 : verkehr.laut * (dach ? .5 : 1); if (abs_(l - rollton) > .01 || (!l && rollton)) ton.verkehr(rollton = l); } if (menue.lief && !menue.offen) { tiere.schritt(dt, sp, LICHT.nacht.value, kamera); ton.singt = LICHT.nacht.value > .5 ? 0 : [.35, .5, 1.6, 2, 2, 1.4, .8, .5, .5, .45, .35, .3][Math.min(11, tiere.tag / 30.6 | 0)]; } r.render(szene, kamera); if (menue.o.plan !== 'aus' && (planTakt = !planTakt)) karte.mini(sp, menue.o.drehen); }
    if (!$('bps').hidden && (bilder++, zeit += dt) > .5) { $('bps').textContent = Math.round(bilder / zeit) + ' Bilder/s'; bilder = zeit = 0; }
  };
  for (let i = 0; i < 6000 && welt.bereit(sp.p.x, sp.p.z, 620) < 1; i++) { welt.schritt(sp.p.x, sp.p.z); balken(.8 + .2 * welt.bereit(sp.p.x, sp.p.z, 620)); await new Promise((q) => setTimeout(q, 4)); }
  let alt = performance.now(); r.setAnimationLoop((n) => { const dt = Math.min(.05, Math.max(.001, (n - alt) / 1000)); anpassen((n - alt) / 1000, n); alt = n; bild(dt); });
  document.body.classList.add('bereit'); for (const b of $('liste').children) b.disabled = false; $('m-weiter').hidden = true; $('m-karte').hidden = true; menue.zeige('start'); hin(sp.p.x, sp.p.z, sp.richtung); wetterZeile(); window.spiel = { verkehr, bahn, THREE_: THREE, tiere, TIERE, gras, wald, flieger, lage, ort, ausDaten, LAGEN, sonnenzeiten, mondstand, mondname, schauer, uhr, lichtkarte, LICHT, zugang, navi, wahl, reise, menue, pause, loop: bild, welt, sp, karte, r, ein, art, hin, kamera, szene, anfangen };
}
los().catch((e) => { console.error(e); $('m-weiter').textContent = 'Geht leider nicht'; $('fehler').textContent = location.protocol === 'file:' ? 'Bitte über einen Webserver öffnen, nicht als Datei. Unter Windows startet „starten.ps1“ einen.' : 'Die Welt ließ sich nicht laden: ' + e.message; });
