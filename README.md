# ncc1701.at

Startseite der Domain ncc1701.at – „Unbekannte Welten“. Gehostet über GitHub Pages.

- Wie die Seite entstanden ist: [docs/journey/](docs/journey/README.md)

## Was hier liegt

- `index.html`: Warp-Sternenfeld, Logbuch mit Sternzeit, wechselnde Sprüche
- Vier Themes: Nebula, Eisnebel, Roter Riese, Polarlicht (Punkte unten oder Tasten 1-4, wird im Browser gemerkt)
- Ruhemodus: Panel aus, Vollbild, langsam treibende Nebel (Button oder Taste R, Esc/Klick beendet)
- Klick / Leertaste: Warp-Sprung
- Play-Saturn-Knopf -> `/saturn/` (Godot-Web-Build, Quellcode in einem eigenen Repo)
- Heimweh-Knopf -> `/saturn/?start=zuhause` (direkt ins Katzenlevel)
- Dumeklemmer-Knopf -> `/dumeklemmer/` (Ratingen in 3D, Three.js; Quellcode in einem eigenen Repo, der Ordner wird von dort erzeugt)
- Zähler über GoatCounter (Konto `ncc1701at`, ohne Cookies): Seitenaufrufe `/`, Ereignisse `saturn-start` und `dumeklemmer-start`
- `neuigkeiten.html`: Neuigkeiten zu Dumeklemmer und Saturn, für Besucher geschrieben. Bei jeder größeren Veröffentlichung oben ergänzen
- `datenschutz.html`: Datenschutzhinweise
- `CNAME`: eigene Domain für GitHub Pages (von GitHub angelegt, nicht löschen)
- `_config.yml`: hält `docs/` und diese README von der Website fern
- Keine externen Fonts oder Bilder; einziges externes Skript ist GoatCounter

## Arbeitsweise

Gearbeitet wird lokal in `C:\Projekte\ncc1701.at`. Änderungen kommen als Zip, werden mit `Expand-Archive`
aus dem Downloads-Ordner eingespielt und mit `git push` veröffentlicht. Nach ein bis zwei Minuten hat
GitHub Pages die Seite neu gebaut.

**Alte Stände anschauen:** Jeder Homepage-Meilenstein hat einen Tag `h01`, `h02` … Was in welchem steckt,
steht in der [Timeline](docs/journey/timeline.md).

```powershell
git --no-pager tag                 # alle Meilensteine auflisten
git checkout h03                   # Stand von Meilenstein 3 anschauen
git checkout main                  # zurück zum aktuellen Stand
```
