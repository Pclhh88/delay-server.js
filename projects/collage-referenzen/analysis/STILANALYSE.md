# Stilanalyse: Release „referenz-1" (Pclhh88/shorts-factory, Tag `Referenz`)

Drei Videos, alle vom Animationsstudio **Podenco** (Abspann bzw. Logo im Video).
Sie gehören **nicht** zum bisherigen Shorts-Stil (Bundeswehr-Kennzeichen / Burj Khalifa:
9:16, Sprecher, Bilder + Untertitel). Es ist ein eigener Stil: **Cut-out-Collage-Animation**.

| Datei | Inhalt | Format | Dauer | Ton |
|---|---|---|---|---|
| `los_borbones__una_familia_real.1080p.mp4` | Vorspann/Trailer einer spanischen Doku-Serie über die Königsfamilie | 1920×1080, 25 fps | 159,6 s | nur Musik (Pop/Rock, energisch), kein Sprecher erkennbar |
| `podenco_reel_2022.1080p.mp4` | Showreel des Studios, ~20 Projekte | 1920×1080, 24 fps | 52,3 s | nur Musik, harte Schnitte auf den Takt |
| `the_drummer.2160p.mp4` | Art Blakey, „Night in Tunisia" (Drum Solo, 1958), animiert | 2160×2160 (1:1), 24 fps | 31,1 s | Original-Schlagzeugsolo |

Die Videos selbst und ihre Musik sind fremdes Material: nur als Referenz verwenden, nichts daraus
in eigene Videos übernehmen. Kopierbar ist der **Stil**, nicht die Bilder.

## Messwerte

| | Borbones | Reel | Drummer |
|---|---|---|---|
| Bildwechsel (Szenenwert > 0,3) | 229 | 64 | 5 |
| Ø Einstellungslänge | **0,7 s** | **0,8 s** | 5,2 s (eine durchgehende Figur, Kamera schneidet kaum) |
| doppelte Frames (10–30 s) | **60 %** → animiert „auf Zweiern" (12,5 Bilder/s) | 22 % (gemischt) | 0 % (flüssig, 24 fps) |

Borbones-Schnitte liegen im festen Raster (0,92 / 1,80 / 2,72 s …, ≈ 0,9 s) → **Schnitte und
Bewegungsakzente sitzen auf dem Musiktakt**. Bei 12,4–13,0 s ein Stakkato (Bildwechsel alle 0,08 s =
jedes zweite Frame) als Effekt.

## Bildsprache (gemeinsame Regeln)

1. **Ausgeschnittene Fotos** (Personen, Hände, Köpfe, Objekte) mit sichtbarer Schnittkante,
   meist **schwarz-weiß bzw. Halbton/Raster** (Zeitungsdruck-Look), oft hoher Kontrast.
2. Dazu **flache Vollfarben**: Hintergründe und Formen in wenigen gesättigten Farben.
   * Borbones: Rot `#D5002F`-ähnlich, Gelb, Königsblau, Grün, Schwarz, Papierweiß
     (spanische Flaggen-/Pop-Palette).
   * Drummer: Himmelblau-Hintergrund, Trommeln Rot/Weiß, Becken Gelb, Anzug Schwarz.
   * Reel: je Projekt eigene Palette, aber immer 3–5 Farben + S/W-Foto.
3. **Papier-Haptik**: Papierkorn über allem, gerissene Kanten, Klebeband, Druckraster,
   Plakatwände, Zeitungsschnipsel.
4. **Handgezeichnete Elemente** darüber: Linien, Pfeile, Kreise, Kringel, Kritzelschrift,
   Zahlen in Kreisen, Sterne/Funkeln.
5. **Surreale Kombinationen**: Gesicht als schwarzes Loch, Ringschachtel im Kopf, Personen als
   Spielfiguren, Puzzle mit Krone, Fernglas-Blick. Das Bild erzählt die Pointe, ohne Text.
6. **Typografie**: wenige Wörter, groß. Kräftige Grotesk (Reel: „Welcome to the structured
   anarchy!!"), Serifen-Versalien mit handgezeichnetem Rahmen („FAMILIA"), 3D-Schatten-Schrift
   („THE DRUMMER"), Kapitel-Titel auf Vollfarbe. Namensschilder als Farbbalken neben Porträts.
7. Bildaufbau flach wie ein Bühnenbild (Ebenen hintereinander), selten echte Perspektive.

## Bewegung

* **Stop-Motion-Gefühl**: Bewegungen in Stufen (12 Bilder/s), leichtes Zittern der Ausschnitte.
* Teile **poppen** rein (ohne Einblendung, mit kurzem Überschwingen), **schieben** von außen
  herein, **klappen/drehen** (Ringschachtel öffnet sich), Hände greifen ins Bild.
* **Gelenk-Puppen** (Drummer): Figur aus Fototeilen (Kopf, Hände) + flachen Formen (Anzug),
  Arme als Segmente mit Drehpunkten, Bewegung exakt auf die Schläge.
* Übergänge: harter Schnitt auf Takt, Farbflächen-Wischer, Papier reißt auf (zerrissenes Herz),
  Zoom durch ein Objekt (Loch, Fenster) in die nächste Szene, Linie läuft weiter in die nächste Szene.
* Kamera: langsame Fahrt/Zoom über die Collage, Parallaxe zwischen Ebenen.

## Was davon im eigenen System nachbaubar ist

| Baustein | Machbar mit | Einschätzung |
|---|---|---|
| Vollfarb-Hintergründe, Formen, Linien, Schrift | vorhandener Renderer `shortsfactory/render` | sofort |
| Halbton/S-W-Look, Papierkorn, gerissene Kanten | Pillow/NumPy-Filter | gut |
| Ausschneiden von Personen/Objekten | Freisteller (z. B. `rembg`, Modell von GitHub) oder Fotos mit freiem Hintergrund | gut, Qualität prüfen |
| 12-fps-Stufen, Pop-in, Wischer, Ebenen-Parallaxe | Keyframes `render/keyframes.py` erweitern | gut |
| Schnitte auf den Takt | Beat-Erkennung auf der Musik (librosa) | gut |
| Gelenk-Puppen (Drummer-Niveau) | Rig aus Einzelteilen mit Drehpunkten | einfach möglich, nicht auf Podenco-Niveau |
| Ideen/Visual Gags pro Satz | Planung im Skript (Bildidee je Takt) | braucht Handarbeit/Abnahme |

**Bildquellen** (hier im Netz erreichbar, gemeinfrei/frei): Met Museum Open Access,
Library of Congress, Internet Archive. Alte S/W-Fotos passen ideal zu diesem Look.
**Musik**: lizenzfrei oder eigene, nichts aus den Referenzen.
