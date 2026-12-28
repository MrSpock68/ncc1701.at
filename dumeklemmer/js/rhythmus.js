// Tagesrhythmus: Wie viel ist wo los? Hängt an Uhrzeit, Wochentag, Feiertagen, Ferien, Wetter und Öffnungszeiten.
const klemme = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Kurven je Stunde, dazwischen wird gemittelt */
const kurve = (l, h) => { const i = Math.floor(h) % 24, t = h - Math.floor(h); return l[i] * (1 - t) + l[(i + 1) % 24] * t; };
const AUTO = { werktag: [.05, .03, .02, .03, .08, .3, .7, 1, .9, .6, .5, .5, .55, .55, .62, .82, 1, 1, .78, .52, .36, .26, .17, .09], samstag: [.12, .08, .05, .04, .04, .08, .15, .25, .45, .7, .9, .95, .88, .78, .72, .68, .66, .62, .58, .46, .36, .3, .25, .18], sonntag: [.15, .1, .06, .04, .03, .05, .08, .12, .2, .35, .5, .58, .58, .58, .64, .7, .7, .65, .56, .42, .32, .22, .14, .08] };
const WOHNEN = { werktag: [.02, .01, .01, .01, .02, .1, .4, .85, .6, .4, .4, .45, .55, .6, .6, .75, .95, 1, .55, .28, .17, .11, .07, .03], samstag: [.05, .03, .02, .01, .01, .03, .1, .3, .6, .85, 1, .95, .8, .75, .85, .9, .85, .75, .6, .4, .28, .2, .15, .1], sonntag: [.06, .04, .02, .01, .01, .02, .06, .18, .4, .6, .8, .8, .6, .7, .95, 1, .95, .75, .5, .32, .2, .13, .08, .04] };
/** im Grünen: Verlauf über den hellen Tag; die Dunkelheit nimmt schritt() zusätzlich weg */
const GRUEN = { werktag: [0, 0, 0, 0, .02, .1, .2, .28, .3, .32, .34, .32, .25, .27, .32, .38, .46, .55, .6, .5, .3, .12, .04, 0], frei: [0, 0, 0, 0, .02, .06, .12, .25, .42, .62, .85, .9, .7, .8, 1, 1, .95, .82, .65, .45, .28, .12, .04, 0] };

// ---- Kalender für Nordrhein-Westfalen
/** Schulferien laut Ferienordnung NRW bis 2029/30, erster und letzter Tag */
const FERIEN = [['Weihnachtsferien', '2026-12-23', '2027-01-06'], ['Osterferien', '2027-03-22', '2027-04-03'], ['Sommerferien', '2027-07-19', '2027-08-31'], ['Herbstferien', '2027-10-23', '2027-11-06'], ['Weihnachtsferien', '2027-12-24', '2028-01-08'], ['Osterferien', '2028-04-10', '2028-04-22'], ['Sommerferien', '2028-07-10', '2028-08-22'], ['Herbstferien', '2028-10-23', '2028-11-04'], ['Weihnachtsferien', '2028-12-21', '2029-01-05'], ['Osterferien', '2029-03-26', '2029-04-07'], ['Sommerferien', '2029-07-02', '2029-08-14'], ['Herbstferien', '2029-10-15', '2029-10-27'], ['Weihnachtsferien', '2029-12-20', '2030-01-04'], ['Osterferien', '2030-04-15', '2030-04-27'], ['Sommerferien', '2030-06-24', '2030-08-06']];
const text = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export function ostern(j) { const a = j % 19, b = j / 100 | 0, c = j % 100, d = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, e = (32 + 2 * (b % 4) + 2 * (c >> 2) - d - (c % 4)) % 7, f = d + e - 7 * ((a + 11 * d + 22 * e) / 451 | 0) + 114; return new Date(j, (f / 31 | 0) - 1, f % 31 + 1); }
export function feiertag(d) { const o = ostern(d.getFullYear()), t = text(d), fest = { '01-01': 'Neujahr', '05-01': 'Tag der Arbeit', '10-03': 'Tag der Deutschen Einheit', '11-01': 'Allerheiligen', '12-25': 'Erster Weihnachtstag', '12-26': 'Zweiter Weihnachtstag' }[t.slice(5)]; if (fest) return fest; for (const [n, name] of [[-2, 'Karfreitag'], [1, 'Ostermontag'], [39, 'Christi Himmelfahrt'], [50, 'Pfingstmontag'], [60, 'Fronleichnam']]) if (text(plus(o, n)) === t) return name; return null; }
export const ferien = (d) => FERIEN.find(([, a, b]) => text(d) >= a && text(d) <= b)?.[0] ?? null;
/** Reisewelle: Wochenende am Anfang oder Ende der Ferien, Freitag davor inbegriffen */
const reisetag = (d) => { const w = d.getDay(); return [5, 6, 0].includes(w) && FERIEN.some(([, a, b]) => [a, b].some((s) => { const [j, m, t] = s.split('-').map(Number); return Math.abs(Math.round((new Date(j, m - 1, t) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5)) <= 3; })); };

/** Lage zu einem Zeitpunkt. wetter = { w Wolken 0..1, r Regen 0..1 }, grad = Temperatur oder null, tag = Tag im Jahr, dunkel 0..1 */
export function lage(d, { wetter = { w: .3, r: 0 }, grad = null, tag = 200, dunkel = 0 } = {}) {
  const h = d.getHours() + d.getMinutes() / 60, wt = d.getDay(), fest = feiertag(d), frei = ferien(d), sonntag = wt === 0 || !!fest, samstag = !sonntag && wt === 6, art = sonntag ? 'sonntag' : samstag ? 'samstag' : 'werktag', md = text(d).slice(5), zwischen = art === 'werktag' && (md >= '12-24' || md === '01-02');
  const t = grad ?? 10.5 - 8.5 * Math.cos((tag - 20) / 365 * 2 * Math.PI), warm = t < 0 ? .4 : t < 14 ? .4 + t / 14 * .5 : t < 27 ? 1 : .7, nass = klemme(wetter.r * 2.5), schoen = warm * (1 - .35 * klemme(wetter.w)) * (1 - .85 * nass), sommer = klemme((t - 8) / 12);
  const urlaub = frei || zwischen ? 1 : 0, morgens = h >= 5.5 && h < 9.5, buero = art === 'werktag' ? (zwischen ? .55 : frei ? .85 : 1) : art === 'samstag' ? .15 : .06;
  let auto = kurve(AUTO[art], h); if (art === 'werktag' && urlaub) auto *= morgens ? (zwischen ? .5 : .75) : .9; let bahn = kurve(AUTO[art], h) * .85 + .1; if (art === 'werktag' && wt === 5 && h > 13 && h < 20) bahn *= 1.15; const reise = reisetag(d) && h > 8 && h < 20; if (reise) bahn = Math.max(bahn, .85) * 1.2;
  const gruenW = kurve(GRUEN.werktag, h) * (urlaub ? 1.35 : 1) * (h > 16.5 ? .55 + .75 * sommer : 1), gruen = (art === 'werktag' ? gruenW : kurve(GRUEN.frei, h)) * schoen * (1 - .94 * klemme(dunkel * 1.6)), strasse = 1 - .5 * nass, wochenendabend = (wt === 5 || wt === 6) && h >= 17 || (wt === 6 || wt === 0) && h < 3;
  const laden = art === 'samstag' ? 1.1 : art === 'sonntag' ? .5 : h < 10 ? .3 : h < 15.5 ? (urlaub ? .55 : .34) : .8;
  return {
    h, art, fest, ferien: frei, zwischen, reise, schoen, nass, minute: Math.floor(h * 60), wochentag: sonntag && fest ? 7 : (wt + 6) % 7, abend: h > 17 || h < 3,
    /** Leute je Kilometer Weg nach Umfeld: Wohnen, Innenstadt, Grün, Gewerbe */
    leute: [2 * kurve(WOHNEN[art], h) * strasse * (1 - .4 * dunkel), 3.2 * kurve(WOHNEN[art], h) * strasse, 7.5 * gruen, 1.4 * buero * kurve(WOHNEN.werktag, h) * strasse],
    /** Autos je Kilometer: Wohnstraße, Innenstadt, Land, Gewerbe, Hauptstraße, Autobahn */
    autos: [.55 * auto, 2.2 * auto, .55 * auto, 1.6 * auto * (.25 + .75 * buero), 6.5 * auto, 12 * bahn],
    laden: laden * strasse, lokal: (wochenendabend ? 2.4 : h >= 17 || h < 3 ? .8 : .4) * (.75 + .25 * strasse) * (.8 + .3 * sommer), rad: klemme((.12 + .22 * warm * warm) * (1 - .75 * nass), .03, .4), radGruen: klemme((.12 + .36 * warm * warm) * (1 - .8 * nass), .03, .5),
    /** Anteil der besetzten Parkplätze: Anwohner, Läden, Arbeit, Ausflug */
    parken: [art === 'werktag' ? (h > 7.5 && h < 16.5 ? (urlaub ? .76 : .62) : h > 16.5 && h < 19 ? .82 : .97) : h > 10 && h < 18 ? .8 : .95, art === 'sonntag' ? .3 : h < 7 || h > 21 ? .22 : h > 19 ? .4 : art === 'samstag' ? (h > 9 && h < 16 ? 1 : .55) : h > 9.5 && h < 18.5 ? .82 : .5, h > 7 && h < 17 ? .1 + .85 * buero : .12, klemme(.1 + gruen * 1.1)],
  };
}
/** Hat ein Laden oder Lokal gerade offen? zeiten = acht Tage je [von, bis, …] in Minuten, bis kann nach Mitternacht liegen */
export function offen(zeiten, tag, minute) { for (const [t, m] of [[tag, minute], [(tag === 7 ? 6 : tag + 6) % 7, minute + 1440]]) { const z = zeiten[t] ?? []; for (let i = 0; i < z.length; i += 2) if (m >= z[i] && m < z[i + 1]) return true; } return false; }
/** Kurz in Worten fürs Menü */
export function inWorten(d, l) { const tag = d.toLocaleDateString('de-DE', { weekday: 'long' }), extra = l.fest ?? (l.zwischen && l.ferien ? 'zwischen den Jahren' : l.ferien), a = l.autos[4] / 6.5, los = a > .8 ? 'Berufsverkehr' : a > .5 ? 'reger Verkehr' : a > .22 ? 'wenig Verkehr' : 'kaum Verkehr'; return [extra ? `${tag}, ${extra}` : tag, l.reise ? 'Reiseverkehr' : l.art !== 'werktag' && a > .8 ? 'viel Verkehr' : los].join(' · '); }
