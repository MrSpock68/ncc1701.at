# Entscheidungen und ihre Gründe

## GitHub Pages statt Webspace (24.10.)
Beim Registrar gibt es bewusst keinen Webspace mehr, und es soll auch keiner dazukommen. GitHub Pages ist
kostenlos, liefert automatisch HTTPS, braucht keine Wartung und passt zur Arbeitsweise mit Git. Einzige
Bedingung: Das Repo muss öffentlich sein – was für eine öffentliche Website ohnehin egal ist.

## Eigenes statt Lizenzmaterial (24.10.)
Star-Trek-Gefühl ja, aber keine Bilder, Logos, Schriften, Töne oder Originalzitate aus den Serien. Das
Sternenfeld ist selbst gezeichnet, die Sternzeit eine eigene Formel, die Sprüche sind eigene Varianten mit
Augenzwinkern. Eine Brückenkonsole im Originalstil wurde gar nicht erst gebaut.

## Eine Datei, nichts Externes (24.10.)
Keine Webfonts, keine Bibliotheken, keine Bilder von fremden Servern. Das hält die Seite schnell und
erspart Datenschutzfragen. Ausnahme seit dem 27.11.: das Zählskript von GoatCounter.

## Bewegung ja, aber abschaltbar
Wer im System „Bewegung reduzieren“ eingestellt hat, bekommt eine ruhige Seite: kein Tippen, kein Warp,
kein Textwechsel auf dem Knopf.

## Domain verifizieren, bevor sie eingetragen wird (24.10.)
GitHub empfiehlt es, und es kostet nur einen TXT-Eintrag. Er schützt davor, dass jemand anderes die Domain
für ein eigenes Pages-Repo übernimmt, und bleibt deshalb dauerhaft stehen.

## Klein anfangen, wachsen lassen (27.10.)
Aus einer langen Ideenliste immer nur ein Stück auf einmal: erst Themes und Ruhemodus, dann das Spiel,
dann die Zähler. Die Seite soll nicht vergammeln, aber auch nicht zur Baustelle werden.

## Spielstände im Browser, kein Konto (27.11.)
Das Spiel speichert seinen Stand im Browser des Spielers. Keine Anmeldung, keine E-Mail, nichts auf dem
Server.

## GoatCounter statt eigenem Server – vorerst (27.11.)
Für zwei Zahlen lohnt kein eigener Server mit Updates, Absicherung und Backups. GoatCounter ist kostenlos
für private Seiten, ohne Cookies und ohne Banner. Ein eigener Server kam später trotzdem – aber erst für
die Online-Bestenliste des Spiels, wo er wirklich gebraucht wird.

## Eine Kontaktadresse an der eigenen Domain (27.11.)
`webmaster@` statt einer Adresse beim Mailanbieter: Sie überlebt einen Anbieterwechsel, verrät nicht, wo
das Postfach liegt, und lässt sich bei zu viel Spam einfach austauschen.

## Making-of öffentlich, aber sachlich (12.12.)
Das Repo ist öffentlich, also auch diese Geschichte. Sie erzählt nur, wie die Seite entstanden ist –
keine Namen, nichts Privates, keine Interna der Server. `_config.yml` hält `docs/` von der Website fern;
lesbar ist es nur auf GitHub.
