# Meilenstein 5 – Erste Kontakte

**Tag:** `h05` · **Commit:** `7aa239f` · **27.11.2026, 00:27**

## Ziel
Vier Wünsche auf einmal: ein Link zum Spiel auf der Startseite, ein Besucherzähler, ein Zähler für
gespielte Runden – und ein Weg, Spielstände zu speichern. Dazu die Frage, ob dafür ein eigener Server
nötig ist.

## Die Abwägung: Server oder nicht?
- **Spielstände** brauchen keinen Server: Godot speichert `user://` im Web automatisch im Browser
  (IndexedDB). Das gehört ins Spiel selbst und wurde dort umgesetzt.
- **Zähler** brauchen einen Dienst, der mitzählt. Ein eigener Server hätte Updates, Absicherung und
  Backups bedeutet. Für reine Zahlen fiel die Wahl auf **GoatCounter**: kostenlos für private Seiten,
  ohne Cookies, ohne Banner, speichert keine IP-Adressen.
- Ein eigener Server kam später trotzdem – für die **Online-Bestenliste** des Spiels, wo er wirklich
  gebraucht wird.

## Was entstanden ist
- **„Play Saturn“-Knopf** unter den Sprüchen, als leuchtende Pille in der jeweiligen Theme-Farbe mit
  kleinem Saturn-Symbol.
- **„Kontakte seit Erstflug: …“** – Seitenaufrufe der Startseite, abgefragt über GoatCounters
  öffentlichen Zählerendpunkt.
- **„… Missionen geflogen“** – das Ereignis `saturn-start`, das das Spiel bei jedem Start meldet.
- Beide Zähler **bleiben unsichtbar**, solange es keine Daten gibt oder ein Werbeblocker GoatCounter
  sperrt. Die Seite funktioniert dann ganz normal.
- **Datenschutzseite** `datenschutz.html` im gleichen Look: Hosting, Zähler, im Browser gespeicherte
  Daten, Rechte. Kontakt über eine eigene Adresse an der Domain, ohne Namen und Anschrift.
- Das Logbuch meldet seitdem: „Sensoren melden: erste Lebenszeichen nahe Saturn. Das Außenteam ist
  gelandet. Weitere Erkundung folgt.“

## Was noch zu tun war
- In GoatCounter die Option **„Allow adding visitor counts on your website“** einschalten – ohne sie
  verweigert der Dienst die Abfrage, und die Zeile bleibt leer. Zuerst überlesen, dann schnell gefunden.
- Den heimischen **DNS-Werbeblocker** für `gc.zgo.at` und `goatcounter.com` freigeben – und zwar als
  **Domains**, nicht als Listen-Adressen.

Kurz vor 1 Uhr standen die ersten **zwei Kontakte** im Panel.
