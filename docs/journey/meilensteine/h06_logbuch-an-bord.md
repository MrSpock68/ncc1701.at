# Meilenstein 6 – Logbuch an Bord

**Tag:** `h06` · **Commits:** `993b3f6`, `2a0b99e`, `b2f623c` und die Themenseiten · **12.12.2026**

## Ziel
Das Spiel Saturn hat eine ausführliche Entstehungsgeschichte mit Timeline, Meilensteinberichten und
Git-Tags. So etwas sollte die Homepage auch bekommen.

## Die Frage vorab: öffentlich oder privat?
Anders als das Spiel liegt die Homepage in einem **öffentlichen** Repo, und GitHub Pages hätte Markdown
sogar als Webseite unter ncc1701.at ausgeliefert. Zur Wahl standen ein sachliches, öffentliches Making-of
und ein privates Logbuch mit allen persönlichen Details. Die Entscheidung fiel auf **öffentlich und
sachlich**: keine Namen, nichts Privates, keine Server-Interna.

## Was entstanden ist
- `_config.yml` schließt `docs/` und `README.md` von der Website aus – geprüft: `/docs/journey/timeline`
  liefert eine 404, auf GitHub ist alles lesbar.
- **Tags `h01` bis `h05`** auf die bisherigen Meilensteine, nachträglich gesetzt. Das `h` hält sie von den
  `m`-Tags des Spiels fern. Gepusht wurden sie einzeln benannt statt mit `--tags`.
- **Timeline** mit allen Homepage-Commits; die Builds des Spiels als Sammelzeile.
- **Ein Bericht pro Meilenstein** und vier **Themenseiten**: Entscheidungen, Probleme und Lösungen,
  Technik, Ideen und Ausblick.

## Nebenbei: der Saturn-Knopf
„Play Saturn“ passte nicht recht zum Ton der Seite. Jetzt wechseln sich vier Funksprüche ab:
„Saturn, bin unterwegs!“, „Auf zum Saturn!“, „Kurs: Saturn“ und „Einsteigen – Saturn wartet“. Der Knopf
behält dabei seine Breite, und bei „Bewegung reduzieren“ bleibt ein Text stehen.

## So geht es weiter
Jeder neue Homepage-Meilenstein bringt im Zip seinen Bericht und die Zeile für die Timeline mit; danach
kommt ein Tag `hNN`.
