# Meilenstein 4 – Saturn an Bord

**Tag:** `h04` · **Commits:** `1434b8e`, `5577dfe` · **26.11.2026, 00:47–00:51**

## Was passiert ist
In einem eigenen Projekt entstand **Saturn**, ein Retro-Weltraumspiel in Godot 4 – eine Hommage an alte
Arcade-Automaten. Sein Web-Export (HTML, JavaScript, WebAssembly und Spieldaten) liegt seitdem im Ordner
`saturn/` dieses Repos und ist unter <https://ncc1701.at/saturn/> spielbar – am PC wie auf dem Handy.

Damit hatte ncc1701.at zum ersten Mal echten Inhalt.

## Warum das auf GitHub Pages klappt
- Godot exportiert fürs Web reine **statische Dateien** – genau das, was Pages ausliefert.
- Der Export läuft **ohne Thread-Unterstützung**. Mit Threads bräuchte die Seite besondere
  Server-Header, die GitHub Pages nicht setzen kann.
- Der Renderer „Kompatibilität“ sorgt dafür, dass das Spiel auch in schwächeren Browsern läuft.

## Arbeitsteilung der Repos
- Der **Quellcode** des Spiels liegt in einem eigenen, privaten Repo mit eigener Entstehungsgeschichte.
- Hier landet nur der **fertige Build**. Ein Veröffentlichungsskript des Spiels kopiert ihn nach
  `saturn/`, committet mit dem Präfix „Saturn: …“ und pusht. Deshalb tauchen diese Commits in der
  [Timeline](../timeline.md) nur gesammelt auf.
