# Uhrwerk – Prototyp

Physik-Tüftelspiel für Handy und Browser: Bauteile platzieren, Maschine starten,
Kugeln in die richtigen Körbe bringen. Weniger Teile = mehr Sterne.

* `index.html` – Seite, Oberfläche, Stil
* `core.js` – Spiellogik: Level, Bauteile, Physik (planck.js), Regeln. Läuft auch in Node.
* `main.js` – Darstellung (Canvas), Touch-/Maussteuerung, erzeugter Sound
* `tools/` – Entwickler-Werkzeuge: Level automatisch auf Lösbarkeit prüfen

Bauteile: Rampe, Feder, Zahnrad (Schaufelrad), Förderband, Weiche.

Level-Tests (planck lokal installieren: `npm install planck@1.0.0`):

```
node tools/search.js <levelIndex> <anzahlTeile> <versuche>   # Zufallssuche
node tools/tune.js <levelIndex> <versuche>                   # gezielte Suche
node tools/trace.js <levelIndex> '<teile-json>'              # einzelnen Lauf verfolgen
```

Für die App-Version (Android/iOS) später mit Capacitor verpacken und planck.js lokal einbinden.
