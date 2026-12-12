# Meilenstein 3 – Vier Sektoren

**Tag:** `h03` · **Commit:** `eff1f7e` · **27.10.2026, 22:59**

## Ziel
Die Seite sollte nicht „vergammeln“. Aus einer längeren Ideenliste (Live-Daten aus dem All, kleine
Spiele, Werkzeuge, Logbuch-Blog) kamen als erster Schritt **Themes und ein Ruhemodus** – mit der klaren
Vorgabe: Das Flair bleibt erhalten.

## Was entstanden ist
- **Vier Farbthemen**, umschaltbar über farbige Punkte unten oder die Tasten **1–4**:
  - **Nebula-Sektor** – das ursprüngliche Lila-Blau
  - **Eisnebel** – kühles Eisblau
  - **Roter Riese** – Rot, Orange, Gold
  - **Polarlicht** – Grün und Violett
- Mit dem Theme wechseln nicht nur Panel und Nebel, sondern auch die **Farben der Sterne**. Ein kurzer
  Warp-Ruck und die Meldung „Kurs gesetzt: …“ begleiten den Wechsel.
- Der Browser **merkt sich** das gewählte Theme (lokaler Speicher, abgesichert für den Fall, dass er
  nicht verfügbar ist).
- **Ruhemodus** per Knopf oder Taste **R**: Das Panel blendet aus, die Seite geht in den Vollbildmodus,
  die Sterne gleiten langsam und funkeln, drei Nebelschichten treiben über Minuten hinweg, der Mauszeiger
  verschwindet. **Esc** oder ein Klick holt zurück.

## Umsetzung
- Alle Farben als CSS-Variablen, je Theme ein Satz unter `[data-theme="…"]`.
- Nebel als drei weiche `radial-gradient`-Schichten, im Ruhemodus mit langsamen CSS-Animationen und etwas
  mehr Helligkeit.
- Getestet mit einem Headless-Browser: alle vier Themes, Ruhemodus und Handyansicht, ohne Fehler in der
  Konsole.

## Sicherheitsnetz
Für den Fall, dass es nicht gefällt, stand `git revert HEAD` bereit. Gebraucht wurde es nicht:
„Das bleibt auf jeden Fall.“
