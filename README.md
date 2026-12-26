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
| `public/data`, `public/img`, `src/data/index.json` | erzeugt von `tools/import.py` aus den Seiten der alten Website |
| `public/scene`, `public/place` | Räume und Möbel, mit einem Bildgenerator erstellt, zugeschnitten von `tools/scenes.py` und `tools/furniture.py`. Die Rahmen sind ausgeschnitten, die Werke liegen dahinter |

## Ein Bild durch einen besseren Scan ersetzen

1. Den Scan als `public/img/<name>.webp` ablegen (längere Seite etwa 2000 px) und eine kleine Fassung mit 400 px als `<name>.s.webp`.
2. In `public/data/<seite>.json` Breite `w` und Höhe `h` des Bildes anpassen. Ab 1000 px verschwindet der Hinweis „Vorschaubild“.

`tools/import.py` überschreibt beides. Nach dem ersten Austausch von Hand also nicht mehr neu importieren.

## Vor dem Start

- `noindex` in `index.html` entfernen und die Adresse in `og:image` anpassen
- Datenschutzhinweis zum endgültigen Hosting ergänzen
- Bildrechte klären: Die Abbildungen stammen von der alten Seite, die Rechte an den Figuren und Zeichnungen liegen bei den jeweiligen Inhabern

Die gemalten Bilder zeigen einen erfundenen Laden und einen erfundenen Ladenbesitzer.
