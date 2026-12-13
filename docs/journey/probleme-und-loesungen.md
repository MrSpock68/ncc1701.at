# Probleme und Lösungen

## Zu schnell gelöscht (24.10.)
**Problem:** Die alten A-Einträge der Parkseite waren gelöscht, bevor die neuen standen.
**Lösung:** Kein Drama – sie sollten ohnehin weg. Die neuen A- und AAAA-Einträge wurden einfach komplett
neu angelegt. Zwischendurch zeigte die Domain kurz ins Leere; die Mail war nie betroffen.

## Löschen nicht gespeichert, Punkt vergessen (24.10.)
**Problem:** Auf dem Screenshot vor dem Speichern standen die alten Einträge doch noch da, und beim neuen
`www`-CNAME fehlte der Punkt am Ende (`mrspock68.github.io` statt `mrspock68.github.io.`).
**Lösung:** Alte Einträge noch einmal löschen, Punkt ergänzen, dann speichern. Ohne Punkt hängt manche
DNS-Verwaltung die eigene Domain an – aus dem Ziel würde `mrspock68.github.io.ncc1701.at`.
**Lehre:** Vor dem Speichern einen Screenshot der ganzen Liste anschauen.

## Alte Antworten aus dem Cache (24.10.)
**Problem:** Der heimische DNS-Server kann alte Antworten noch eine Weile zwischenspeichern.
**Lösung:** Beim Prüfen gezielt einen öffentlichen Resolver fragen:
`Resolve-DnsName ncc1701.at -Type A -Server 1.1.1.1`. Im Zweifel am Handy über das Mobilnetz testen.

## „LF will be replaced by CRLF“
**Problem:** Git warnt beim `git add` unter Windows.
**Lösung:** Keine nötig. Git kündigt nur an, wie es Zeilenenden behandelt. Browser kommen mit beidem klar.

## Zähler bleibt leer (27.11.)
**Problem:** Nach dem Einbau zeigte das Panel keinen Besucherzähler, obwohl GoatCounter den Aufruf schon
gezählt hatte.
**Lösung:** In den GoatCounter-Einstellungen **„Allow adding visitor counts on your website“**
einschalten. Ohne diese Freigabe verweigert der Dienst die Abfrage, und die Seite blendet die Zeile
absichtlich aus.

## Freigabe an der falschen Stelle (27.11.)
**Problem:** Im heimischen DNS-Werbeblocker landeten `gc.zgo.at` und `goatcounter.com` zuerst unter
„Listen“. Dort werden aber Adressen von Blocklisten-Dateien erwartet – das graue Fragezeichen in der
Statusspalte zeigte, dass damit nichts anzufangen war.
**Lösung:** Die beiden Einträge dort löschen und unter „Domains“ neu anlegen: `gc.zgo.at` als exakte
Freigabe, `goatcounter.com` als Wildcard (wird zu einem Regex für alle Subdomains).

## Spiel per Doppelklick startet nicht
**Problem:** Die exportierte `index.html` des Spiels lässt sich nicht einfach aus dem Explorer öffnen.
**Lösung:** Browser blockieren WebAssembly von der Festplatte. Das Spiel braucht einen Webserver – zum
Testen Godots eigenen, ansonsten GitHub Pages.

## Ein Knopf, der nicht zappeln soll (12.12.)
**Problem:** Wechselnde Texte unterschiedlicher Länge lassen einen Knopf ständig breiter und schmaler
werden.
**Lösung:** Alle Texte liegen übereinander in derselben Rasterzelle; die Breite richtet sich nach dem
längsten, sichtbar ist immer nur einer.
