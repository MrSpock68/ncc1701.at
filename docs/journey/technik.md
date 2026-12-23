# Technik im Überblick

## Aufbau
- **Eine Seite, eine Datei:** `index.html` enthält HTML, CSS und JavaScript. Keine Build-Werkzeuge, keine
  Abhängigkeiten.
- **Sternenfeld:** `<canvas>`, 250 bis 900 Sterne je nach Fläche (höchstens doppelte Pixeldichte). Jeder
  Stern hat x, y und eine Tiefe z; gezeichnet wird eine Linie von der vorigen zur aktuellen Projektion.
  Das ergibt die Schweife. Die Geschwindigkeit gleitet weich zwischen Grundtempo, Ruhemodus (langsamer)
  und Warp (schnell).
- **Logbuch:** Zeilen werden Zeichen für Zeichen mit leicht zufälligem Takt getippt. Danach wechseln die
  Sprüche alle 5,2 Sekunden mit Überblendung.
- **Sternzeit:** `(Jahr − 1946) × 1000 + Anteil des Jahres × 1000`, eine Nachkommastelle. Eigene Formel.
- **Barrierearm:** Bei `prefers-reduced-motion` keine Animationen; das Logbuch steht sofort da.
  Ohne JavaScript zeigt ein `<noscript>`-Block den Text.

## Themes
- Farben als CSS-Variablen, ein Satz je `[data-theme="nebula|eis|riese|polar"]`.
- Jedes Theme hat außerdem eine eigene Sternpalette im JavaScript.
- Die Wahl landet im `localStorage` (Zugriff in `try/catch`, weil er in manchen Browsermodi scheitert).
- Tastatur: **1–4** Theme, **R** Ruhemodus, **Leertaste/Enter** Warp, **Esc** zurück.

## Ruhemodus
Panel und Leiste blenden aus, Vollbild per Fullscreen-API, drei Nebelschichten bekommen lange
CSS-Animationen (70, 90 und 110 Sekunden, hin und zurück), die Sterne werden langsam und funkeln leicht.
Der Mauszeiger verschwindet und kommt bei Bewegung kurz wieder.

## Saturn-Knopf
Link auf `/saturn/`. Vier Texte liegen übereinander in einer Grid-Zelle; alle 3,8 Sekunden wird einer
eingeblendet, der Start ist zufällig. Für Screenreader heißt der Knopf immer „Saturn spielen“.

## Heimweh-Knopf
Link auf `/saturn/?start=zuhause`, gleiche Technik wie der Saturn-Knopf, die Texte wechseln um 1,9 Sekunden versetzt.
Das Spiel meldet solche Starts als eigenes Ereignis `heimweh-start`; „Missionen geflogen“ zählt sie nicht mit.

## Zähler
- **GoatCounter**, Konto `ncc1701at`, ohne Cookies. Das Skript zählt jeden Seitenaufruf.
- Angezeigt werden zwei öffentliche Zählerstände:
  - `/counter/%2F.json` → „Kontakte seit Erstflug“
  - `/counter/saturn-start.json` → „Missionen geflogen“ (das Spiel meldet bei jedem Start ein Ereignis)
- Liefert der Dienst nichts (keine Daten, Werbeblocker), bleiben die Zeilen unsichtbar.
- Einstellungen: Zählerfreigabe an, Dashboard nur für den Inhaber, keine Einzelaufrufe, keine Sprache.

## DNS
| Name | Typ | Ziel |
|---|---|---|
| ncc1701.at | 4 × A | `185.199.108.153` … `185.199.111.153` |
| ncc1701.at | 4 × AAAA | `2606:50c0:8000::153` … `2606:50c0:8003::153` |
| www | CNAME | `mrspock68.github.io.` |
| `_github-pages-challenge-…` | TXT | Verifizierungscode von GitHub (bleibt stehen) |

Dazu kommen die Einträge für die Mail (MX, SPF, DKIM) und Subdomains für andere Dienste, zum Beispiel die
Schnittstelle der Online-Bestenliste des Spiels.

## GitHub Pages
- Quelle: Branch `main`, Wurzelordner. `CNAME` legt GitHub selbst an.
- **Enforce HTTPS** ist an; `http://` und `www.` landen automatisch auf `https://ncc1701.at`.
- Pages baut mit Jekyll. Dateien ohne Front Matter, wie `index.html`, werden unverändert ausgeliefert.
  `_config.yml` schließt `docs/` und `README.md` aus.

## Veröffentlichen
Zip aus dem Downloads-Ordner mit `Expand-Archive` ins Repo, `git status` prüfen, committen, pushen. Nach
ein bis zwei Minuten ist die Seite neu gebaut (Reiter **Actions** zeigt den Lauf). Zum Testen Strg+F5.
Der Spiel-Build kommt über ein eigenes Skript des Spiele-Projekts.

## Testen
Vor jeder Auslieferung lädt Claude die Seite in einem Headless-Chromium: Desktop und Handygröße,
Bildschirmfotos, Fehler in der Konsole. Die Zähler werden dabei mit Testantworten nachgestellt.
