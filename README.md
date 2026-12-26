# J.L. Comic Art

Neuer Auftritt für [www.jlcomicart.de](https://www.jlcomicart.de) als Point-and-Click-Adventure: ein kleiner englischer Comicladen, den man betritt, mit Regalen, Ladenbesitzer, Galerie der Originalzeichnungen und Barks-Kabinett.

Vorschau: https://jumplink.github.io/jlcomicart/

## Entwickeln

```sh
npm install
npm run dev                  # Entwicklungsserver
npm run build && npm test    # Rundgang in Chrome, Desktop und Handy, Bilder in shots/
```

Jeder Push auf `main` veröffentlicht die Seite über GitHub Actions.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/scenes.ts` | Räume, anklickbare Stellen (in Prozent des Bildes) und die Bilder in den Rahmen |
| `src/talk.ts` | Gespräche mit dem Ladenbesitzer, deutsch und englisch |
| `src/catalog.ts` | Regale, Blätter, Suche, Merkliste |
| `src/walk.ts` | die Wand, an der man von Bild zu Bild geht |
| `src/label.ts` | Messingschild am Rahmen und die Karte mit den Angaben |
| `src/alive.ts` | was sich in den Räumen bewegt: Feuer, Lampen, Katze, Rauch, die Uhr (Stellen in Prozent des Bildes) |
| `src/places.ts` | worauf eine Seite gezeigt wird (Regal, Bücherschrank, Vitrine, Rahmen, Staffelei, Kaminsims, Tisch, Schreibtisch, Schublade, Tresen) und welcher Rahmen zu welchem Werk gehört |
| `src/viewer.ts` | Lupe mit Pinch-Zoom |
| `src/i18n.ts` | Sprachwahl und die Texte der Oberfläche |
| `content` | die Texte der alten Website, noch Deutsch und Englisch gemischt, erzeugt von `tools/import.py` |
| `tools/i18n` | was davon deutsch und was englisch ist, mit den Übersetzungen; `titles.json` für die Seitentitel |
| `public/data/de`, `public/data/en`, `src/data/index.json` | erzeugt von `tools/languages.py`, nicht von Hand ändern |
| `public/img` | Bilder der alten Website, erzeugt von `tools/import.py` |
| `public/scene`, `public/place` | Räume und Möbel, mit einem Bildgenerator erstellt, zugeschnitten von `tools/scenes.py` und `tools/furniture.py`. Die Rahmen sind ausgeschnitten, die Werke liegen dahinter |

## Sprachen

Die Seite spricht Deutsch und Englisch. Maßgeblich ist die eigene Wahl über DE/EN, sonst die Sprache des Browsers, sonst Englisch.

Einen Text ändern:

1. Den Text in `content/<seite>.json` ändern oder die Übersetzung in `tools/i18n/*.json`. Das Format steht am Anfang von `tools/languages.py`. Ein geänderter Text in `content` bekommt einen neuen Schlüssel und braucht seine Übersetzung neu.
2. `python3 tools/languages.py check` meldet, was fehlt oder in der falschen Sprache steht.
3. `python3 tools/languages.py build` schreibt beide Fassungen.

Bei den Rechtstexten gilt die deutsche Fassung, die englische ist eine Übersetzung zur Information.

## Ein Bild durch einen besseren Scan ersetzen

1. Den Scan als `public/img/<name>.webp` ablegen (längere Seite etwa 2000 px) und eine kleine Fassung mit 400 px als `<name>.s.webp`.
2. In `content/<seite>.json` Breite `w` und Höhe `h` des Bildes anpassen und `python3 tools/languages.py build` ausführen. Ab 1000 px verschwindet der Hinweis „Vorschaubild“.

`tools/import.py` überschreibt beides. Nach dem ersten Austausch von Hand also nicht mehr neu importieren.

## Vor dem Start

- `noindex` in `index.html` entfernen und die Adresse in `og:image` anpassen
- Datenschutzhinweis zum endgültigen Hosting ergänzen
- Die maschinell übersetzten Texte gegenlesen, vor allem die englischen Rechtstexte
- Bildrechte klären: Die Abbildungen stammen von der alten Seite, die Rechte an den Figuren und Zeichnungen liegen bei den jeweiligen Inhabern

Die gemalten Bilder zeigen einen erfundenen Laden und einen erfundenen Ladenbesitzer.
