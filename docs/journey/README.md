# ncc1701.at – das Making-of

Dieses Verzeichnis erzählt, wie aus einer leeren „Diese Seite befindet sich im Aufbau“-Seite die
Startseite von **ncc1701.at** wurde: mit Warp-Sternenfeld, Logbuch, Farbthemen und einem eigenen
Weltraumspiel an Bord. Gebaut hat sie der Domaininhaber gemeinsam mit Claude (Anthropic) in einem
langen, gemütlichen Chat – meistens spätabends, in kleinen Schritten.

> „Hast Du eine Idee, wie ich das etwas spaciger gestalten könnte? Also irgendwas mit Star Trek
> Bezug? Natürlich ohne lizenzierte Inhalte.“ – der Wunsch am Anfang

## Die Stationen

| # | Meilenstein | Worum es ging |
|---|---|---|
| h01 | [Erstflug](meilensteine/h01_erstflug.md) | Idee, Warp-Sternenfeld, Logbuch mit Sternzeit, erste Version auf GitHub Pages |
| h02 | [Eigene Domain](meilensteine/h02_eigene-domain.md) | DNS-Umzug weg von der Parkseite, Domain-Verifizierung, HTTPS |
| h03 | [Vier Sektoren](meilensteine/h03_vier-sektoren.md) | Farbthemen und Ruhemodus |
| h04 | [Saturn an Bord](meilensteine/h04_saturn-an-bord.md) | Das selbst entwickelte Spiel läuft unter `/saturn/` |
| h05 | [Erste Kontakte](meilensteine/h05_erste-kontakte.md) | Play-Knopf, Besucherzähler, Datenschutzseite |

## Inhalt dieses Verzeichnisses

| Datei | Inhalt |
|---|---|
| [timeline.md](timeline.md) | Chronologie mit allen Commits und Tags |
| [meilensteine/](meilensteine/) | Ein Bericht pro Meilenstein |
| entscheidungen.md | Die wichtigsten Weichenstellungen und warum *(folgt)* |
| probleme-und-loesungen.md | Pannen und wie sie gelöst wurden *(folgt)* |
| technik.md | Aufbau, DNS, Zähler, Veröffentlichung *(folgt)* |
| ideen-und-ausblick.md | Was noch kommen könnte *(folgt)* |

## Bewusst draußen gelassen

Das Repo ist öffentlich, deshalb steht hier nur die Geschichte der Seite: keine Namen, keine privaten
Details, keine Interna der Server dahinter. Die Datei `_config.yml` sorgt dafür, dass dieses Verzeichnis
nur auf GitHub zu lesen ist und nicht unter ncc1701.at ausgeliefert wird.

## So wird das Making-of weitergeführt

Zu jedem neuen Homepage-Meilenstein kommt ein Bericht unter `meilensteine/`, eine Zeile in
`timeline.md` und ein Tag `hNN`. Das alles steckt im normalen Zip des Meilensteins.
