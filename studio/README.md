# Studio – minimale filmische Inszenierung (Remotion, 16:9, 24 fps)

Kleinster technischer Kern für den Testfilm. Kein Template-System: jeder Film ist ein
Storyboard aus Szenen, die ein fertiges Bild **inszenieren** (Ausschnitt, Dauer, Stillstand,
Schnitt). Konzept und Begründungen: [`../docs/STUDIO_KONZEPT.md`](../docs/STUDIO_KONZEPT.md).

## Einrichtung

```bash
cd studio && npm install
```

## Arbeitsablauf

```bash
npm run studio                                  # Vorschau im Browser, Film + jede Szene einzeln
npm run check   -- everyone-is-pretending       # Restraint-Check: Bewegung, Übergänge, Auflösung, Rechte
npm run pauses  -- everyone-is-pretending       # Sprechpausen der voice.mp3 → Schnittzeiten
npm run contact -- everyone-is-pretending       # Kontaktabzug: ein Standbild pro Szene
npm run render  -- everyone-is-pretending [--scene s4] [--4k] [--publish]
```

Ausgaben landen in `films/<slug>/output/` (nicht im Git). `--publish` verweigert, solange ein
benutztes Bild fehlt oder sein Rechtestatus in `rights.json` ungeklärt ist.

## Ein Film

```
films/<slug>/
  storyboard.ts   Szenen, Kamera, Text, Übergänge, Tonspuren  ← hier wird inszeniert
  SKRIPT.md       Sprechertext zum Einsprechen
  BILDER.md       Bild-Anforderungen (Funktion, Format, Kameraabsicht)
  rights.json     Quelle + Nutzungsrecht je Datei
  assets/         Bilder      audio/  voice.mp3, musik.mp3, raumton.mp3
```

Neuer Film: Ordner anlegen und in `src/Root.tsx` eintragen.

## Was eine Szene kann

| `kind` | Zweck |
|---|---|
| `artwork` | ein Bild + optionale passgenaue Ebenen (`layers`, Parallaxe über `depth`), Kamera, Linien/Kreise (`marks`), Text |
| `type` | Fläche + Typografie |
| `black` | Schwarz (über Stimme oder in Stille) |

* **Zeit:** `until` = Szenenende in Sekunden der Sprecheraufnahme. Alles in der Szene
  (Kamera, Text, Linien) zählt relativ zum Szenenbeginn.
* **Kamera:** Schlüssel `{ t, frame: { x, y, w }, curve }`. `x/y` = Bildmitte als Anteil des Bildes,
  `w` = sichtbare Breite als Anteil. Kurven: `cut`, `drift` (ruhig), `settle` (weich ankommend).
  Stillstand = zwei Schlüssel mit gleichem Ausschnitt. Der Ausschnitt bleibt automatisch im Bild.
* **Übergänge:** `in: { type: 'cut' | 'dissolve' | 'fromBlack' }`, `fadeToBlack: Sekunden`.
* **Text:** Rollen `serif`, `serifItalic` (Instrument Serif), `sans`, `sansMedium` (Inter Tight),
  `mono` (IBM Plex Mono). Raster-Helfer `col(n)` (12 Spalten) und `margin` aus `design.ts`.
* **Fehlt ein Bild,** zeigt die Szene ein bewegtes Raster mit Beschriftung „ASSET FEHLT“ –
  Kamera und Timing sind trotzdem beurteilbar.
* **Korn/Vignette:** `grain`, `vignette` am Film; pro Szene `grain: 0.04` oder `false`.

Bewusst **nicht** vorhanden: Rotation, Federn/Überschwingen, Zufallsübergänge, Schatten,
Konturen, Glows, Partikel.

## Lizenz

Remotion ist nur für Einzelpersonen/kleine Teams kostenlos – Bedingungen werden vom
Projekt separat geklärt. Schriften: SIL OFL.
