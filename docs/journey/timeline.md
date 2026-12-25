# Timeline

Zeiten Ortszeit (MEZ/MESZ), Commit-Zeiten aus `git log`. Die Tags `h01` bis `h06` zeigen jeweils auf den
letzten Commit eines Homepage-Meilensteins – mit `git checkout h03` lässt sich jeder Stand wieder anschauen.

## Übersicht der Homepage-Commits

| Datum, Zeit | Commit | Tag | Inhalt |
|---|---|---|---|
| 24.10.2026 00:44 | `a92c25f` | `h01` | [Meilenstein 1](meilensteine/h01_erstflug.md) – **Erstflug**: Warp-Sternenfeld, Logbuch, drei Sprüche |
| 24.10.2026 01:15 | `16270dd` | `h02` | [Meilenstein 2](meilensteine/h02_eigene-domain.md) – **Eigene Domain**: `CNAME` von GitHub, DNS umgestellt, HTTPS |
| 27.10.2026 22:59 | `eff1f7e` | `h03` | [Meilenstein 3](meilensteine/h03_vier-sektoren.md) – **Vier Sektoren**: Themes und Ruhemodus |
| 26.11.2026 00:47 | `1434b8e` | | Saturn: erster Web-Build |
| 26.11.2026 00:51 | `5577dfe` | `h04` | [Meilenstein 4](meilensteine/h04_saturn-an-bord.md) – **Saturn an Bord**: Spiel läuft unter `/saturn/` |
| 27.11.2026 00:27 | `7aa239f` | `h05` | [Meilenstein 5](meilensteine/h05_erste-kontakte.md) – **Erste Kontakte**: Play-Knopf, GoatCounter, Datenschutz |
| 12.12.2026 00:24 | `993b3f6` | | Making-of: Gerüst, Timeline, `_config.yml` |
| 12.12.2026 01:15 | `2a0b99e` | | Making-of: Meilensteinberichte h01–h05 |
| 12.12.2026 16:33 | `b2f623c` | | Saturn-Knopf mit wechselnden Texten |
| 13.12.2026 13:43 | `7547e3f` | `h06` | [Meilenstein 6](meilensteine/h06_logbuch-an-bord.md) – **Logbuch an Bord**: Themenseiten des Making-of |

## Saturn-Builds

Ab dem 27.11. kommen laufend Commits „Saturn: …“ dazu. Sie stammen vom Veröffentlichungsskript des
Spiels und kopieren nur den fertigen Web-Build nach `saturn/`. Ihre Geschichte erzählt das Spiele-Repo;
hier werden sie nicht einzeln aufgeführt.

| Zeitraum | Commits | Inhalt |
|---|---|---|
| 27.11. – 12.12.2026 | `a12b5d7` … `50f0f16` | Saturn-Meilensteine 4 bis 18: Levelfolge, Menü, Codes, Gyruss, Saturnringe, Titan, Sound, Online-Bestenliste, Landung, Level 6 |

## Die Abende im Einzelnen

### Freitag, 23. auf Samstag, 24. Oktober – Erstflug und eigene Domain
Nach dem Umzug der Domain zu einem neuen Registrar zeigte ncc1701.at nur noch eine graue
„Im Aufbau“-Seite. Gewünscht: etwas Spaciges mit Star-Trek-Gefühl, aber ohne Lizenzmaterial. Aus vier
Ideen fiel die Wahl auf eine Kombination aus Warp-Sternenfeld und tippendem Logbuch mit live berechneter
Sternzeit, dazu drei eigene Sprüche wie „Mutig dorthin, wo noch keine Homepage war.“ Kurz vor 1 Uhr lief
die Seite unter der GitHub-Adresse. Danach Domain bei GitHub verifiziert, DNS umgestellt, Zertifikat
abgewartet – um 01:32 Uhr war das Häkchen bei „Enforce HTTPS“ gesetzt.

### Dienstag, 27. Oktober – vier Sektoren
Farbthemen Nebula, Eisnebel, Roter Riese und Polarlicht samt passender Sternfarben, dazu ein Ruhemodus
als Bildschirmschoner im Browser. Gefiel auf Anhieb – „Kein git revert nötig.“

### Mittwoch, 25. auf Donnerstag, 26. November – Saturn an Bord
In einem eigenen Projekt entstand ein Retro-Weltraumspiel in Godot. Sein Web-Export landete im Ordner
`saturn/` – ncc1701.at hat damit zum ersten Mal echten Inhalt.

### Freitag, 27. November – erste Kontakte
Ein leuchtender „Play Saturn“-Knopf, ein Besucherzähler „Kontakte seit Erstflug“, eine Anzeige der
geflogenen Missionen und eine Datenschutzseite. Das Logbuch meldet seitdem „erste Lebenszeichen nahe
Saturn“. Kurz vor 1 Uhr standen die ersten zwei Kontakte im Panel.

### Samstag, 12. Dezember – Logbuch an Bord
Nach dem Vorbild der Entstehungsgeschichte des Spiels bekommt auch die Homepage ihr Making-of: Timeline,
Tags `h01` bis `h06`, ein Bericht pro Meilenstein und Themenseiten – öffentlich, aber bewusst sachlich.
Nachmittags tauscht der Saturn-Knopf sein „Play Saturn“ gegen wechselnde Funksprüche wie
„Saturn, bin unterwegs!“ und „Kurs: Saturn“.

### Mittwoch, 23. Dezember – Heimweh
Ein zweiter Knopf führt ohne Weltraumschlacht direkt ins Katzenlevel des Spiels: „Ich hab Heimweh!“

### Freitag, 25. Dezember – Landgang
Ein dritter Knopf führt nach Ratingen: „Dumeklemmer“ ist eine begehbare 3D-Stadt für PC, Tablet und Handy, noch in Entwicklung.
Bericht: [Meilenstein 8](meilensteine/h08_landgang.md).
