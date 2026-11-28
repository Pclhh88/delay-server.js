# Letzte Bastion

3D-Belagerungsspiel für den Browser (PC und Handy). Tagsüber baust du deine Festung
Block für Block, nachts greifen Fußsoldaten, Armbrustschützen, Rammböcke und Katapulte an.

## Starten

Das Spiel braucht keinen Build-Schritt, nur einen lokalen Webserver (ES-Module laden nicht über `file://`):

```bash
cd bastion
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

## Spielregeln (Kurzfassung)

* **Statik:** Ein Block hält, wenn darunter ein haltender Block steht oder er seitlich höchstens
  2 Felder (Stein) bzw. 1 Feld (Holz) von so einer Stütze entfernt ist. Blöcke neben dem Bergfried
  gelten als gestützt. Fällt eine Stütze weg, stürzen die Blöcke darüber ein und beschädigen,
  worauf sie fallen.
* **Höhe ist Reichweite:** Schützen und Ballisten schießen von höheren Mauern weiter.
* **Wegfindung:** Angreifer folgen einem Flussfeld zum Bergfried. Mauern sind für sie passierbar,
  aber teuer (je nach Haltbarkeit), also greifen sie die schwächste Stelle an. Unter Brücken und
  Torbögen laufen sie hindurch.
* **Katapulte** beschießen Mauern aus großer Entfernung. Gegenmittel: Ballisten auf hohen Mauern
  oder der Pfeilhagel. Zieht sich eine Nacht hin, rücken sie näher heran.

## Code-Aufbau (`src/`)

| Datei | Inhalt |
|---|---|
| `config.js` | Konstanten und Balancing (Kosten, Lebenspunkte, Wellen) |
| `world.js` | Voxel-Raster, Statik-Berechnung, Flussfeld (Dijkstra), Strahl-Abfrage (DDA) |
| `scene.js` | Renderer, Licht, Gelände, Tag/Nacht, Block-Instanzen, Bau-Vorschau |
| `models.js` | Low-Poly-Modelle aus Grundkörpern |
| `textures.js` | Prozedurale Canvas-Texturen |
| `entities.js` | Angreifer, Verteidiger, Geschosse, Trümmer, Partikel |
| `camera.js` | Kamera, Maus/Tastatur/Touch-Gesten |
| `game.js` | Spielablauf, Werkzeuge, Wellen, Effekte |
| `ui.js` | HUD und Menüs |
| `audio.js` | Synthetische Soundeffekte (WebAudio) |

Three.js r160 liegt unter `vendor/` (MIT-Lizenz, siehe `vendor/THREE-LICENSE`).

## Ideen für die nächsten Etappen

* Feuer (Brandgeschosse, Holz brennt), Tore, Treppen, Öl-Pechnasen
* Weitere Gegner (Belagerungsturm, Sappeure, Leitern) und Bossnächte
* Verteidiger-Upgrades und Forschung zwischen den Nächten
* Mehrere Karten mit Gelände (Flüsse, Hügel), Speichern/Laden
