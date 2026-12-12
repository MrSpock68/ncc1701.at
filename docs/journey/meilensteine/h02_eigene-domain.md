# Meilenstein 2 – Eigene Domain

**Tag:** `h02` · **Commit:** `16270dd` · **24.10.2026, 01:15** (HTTPS aktiv um 01:32)

## Ziel
Die Seite sollte nicht unter der GitHub-Adresse, sondern direkt unter **ncc1701.at** erreichbar sein,
mit HTTPS – und ohne dass die E-Mail-Einträge der Domain dabei Schaden nehmen.

## Die Schritte
1. **Domain bei GitHub verifizieren** – in den Kontoeinstellungen unter Pages. GitHub gibt einen
   TXT-Eintrag `_github-pages-challenge-…` vor; der wurde beim Registrar angelegt und blieb dauerhaft
   stehen. Das schützt davor, dass jemand anderes die Domain für ein eigenes Pages-Repo kapert.
   GitHub empfiehlt ausdrücklich, das **vor** dem Eintragen im Repo zu erledigen.
2. **Custom domain im Repo eintragen** – dabei legt GitHub selbst die Datei `CNAME` an. Das ist der
   Commit dieses Meilensteins; lokal genügt danach ein `git pull`.
3. **DNS umstellen** beim Registrar:
   - die beiden A-Einträge der Parkseite (Domain und `www`) entfernen
   - vier A-Einträge `185.199.108.153` bis `185.199.111.153` und vier AAAA-Einträge
     `2606:50c0:8000::153` bis `2606:50c0:8003::153` für die Domain selbst
   - `www` als CNAME auf `mrspock68.github.io.`
   - MX-, SPF- und DKIM-Einträge der Mail **nicht anfassen**
4. **Prüfen** mit `Resolve-DnsName … -Server 1.1.1.1` – bewusst an einem öffentlichen Resolver vorbei
   am heimischen DNS-Cache.
5. **Enforce HTTPS** einschalten, sobald GitHub das Zertifikat ausgestellt hat. Das ging erstaunlich
   schnell: wenige Minuten statt der angekündigten bis zu 24 Stunden.

## Was dabei schiefging (und warum es egal war)
- Die alten A-Einträge wurden schneller gelöscht als geplant („Oh ich war wohl zu voreilig“). Kein
  Problem – sie sollten ohnehin weg, die neuen wurden einfach komplett neu angelegt.
- Beim ersten Versuch war das Löschen nicht mitgespeichert, und beim `www`-CNAME fehlte der **Punkt am
  Ende**. Ohne ihn hätte der Registrar womöglich `mrspock68.github.io.ncc1701.at` daraus gemacht.
  Ein Blick auf den Screenshot vor dem Speichern hat beides abgefangen.

Details stehen auch in [probleme-und-loesungen.md](../probleme-und-loesungen.md) *(folgt)*.
