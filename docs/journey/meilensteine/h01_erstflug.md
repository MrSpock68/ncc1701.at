# Meilenstein 1 – Erstflug

**Tag:** `h01` · **Commit:** `a92c25f` · **24.10.2026, 00:44**

## Ausgangslage
Die Domain ncc1701.at war gerade zu einem neuen Registrar umgezogen. Webspace gab es dort bewusst keinen,
und im Browser erschien nur eine graue „Diese Seite befindet sich im Aufbau“-Seite des Anbieters.
Der Wunsch: etwas Spaciges mit Star-Trek-Gefühl – „Unbekannte Welten“, bewegte Bilder –, aber ohne
lizenzierte Inhalte und ohne rechtliches Risiko.

## Vier Ideen, eine Wahl
1. **Warp-Sternenfeld** – Sterne fliegen auf den Betrachter zu, selbst gezeichnet per Canvas
2. **Dynamisches Logbuch** – Tipp-Effekt mit live berechneter Sternzeit
3. **Planet im Orbit** – ruhig rotierender, selbst erzeugter Planet
4. **Brückenkonsole** – Panels und Statusanzeigen im eigenen Sci-Fi-Stil

Nummer 4 schied sofort aus, Nummer 3 stand „auf der Kippe“. Gewählt wurde die Kombination aus 1 und 2.

## Was entstanden ist
- **Sternenfeld** auf einem `<canvas>`: 250 bis 900 Sterne je nach Bildschirmgröße, leicht farbig getönt,
  mit Schweif. Ein Klick, Tipp oder die Leertaste löst einen kurzen **Warp-Sprung** aus.
- **Logbuch** in Monospace-Schrift mit blinkendem Cursor. Die **Sternzeit** ist eine eigene Formel
  (Jahre seit 1946 × 1000 plus Anteil des laufenden Jahres) und wird bei jedem Aufruf neu berechnet.
- **Drei eigene Sprüche** statt des bekannten Intro-Zitats, im Wechsel alle gut fünf Sekunden:
  - „Mutig dorthin, wo noch keine Homepage war.“
  - „Unbekannte Welten – diese hier inklusive.“
  - „Wir erforschen noch. Bitte halten Sie sich bereit.“
- **Eine einzige HTML-Datei**, ohne externe Schriften, Skripte oder Bilder – auch, um beim Datenschutz
  gar nicht erst Fragen aufkommen zu lassen.
- Rücksicht auf die Systemeinstellung **„Bewegung reduzieren“**: dann ruhig und ohne Animation.

## Hosting
Da beim Registrar kein Webspace gebucht ist, fiel die Wahl auf **GitHub Pages**: kostenlos, automatisch
mit HTTPS, keine Wartung. Ablauf: leeres öffentliches Repo anlegen, klonen, Zip einspielen, committen,
pushen, in den Repo-Einstellungen Pages auf `main` / Wurzelordner stellen. Wenige Minuten später lief die
Seite unter der GitHub-Adresse – der erste Kontakt war hergestellt.

## Kleinigkeiten am Rande
- Die Warnungen „LF will be replaced by CRLF“ beim `git add` sind harmlos.
- Name und noreply-Adresse für die Commits wurden aus einem anderen eigenen Repo übernommen, damit keine
  private Mailadresse in der Historie landet.
