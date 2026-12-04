# Behind the Systems – Designsystem (Arbeitsstand)

Grundlage: Briefing des Nutzers (mit ChatGPT erarbeitet, 2026-12-03) + Referenzbilder in
`references/stil-behind-the-systems/`. Leitsatz: **The artwork is the canvas. The animated paint is the commentary.**

## Stil
Minimalist Animated Appropriation Art: freigestellte klassische Kunst (Ölporträts, Büsten,
Kupferstiche, Schiffe, Karten, Münzen) auf viel weißem Raum, kommentiert durch animierte rote
Übermalung; Swiss/Editorial-Typografie. Keine generischen KI-Szenen, keine Stock-Optik.

## Farben
| Name | Hex | Rolle |
|---|---|---|
| Canvas White | #FAFAF8 | Hintergrund |
| Pure White | #FFFFFF | minimalistische Szenen |
| Signature Red | #C51B15 | Übermalung, Markierung, Aussage |
| Deep Black | #171717 | Typo, Kontrast, Drama |
| Warm Stone | #C7B79E | historische Texturen |
| Antique Gold | #B99A51 | dezente Akzente |
Verteilung grob: 70 % Weiß, 15 % Schwarz, 10 % Papier/Gemälde, 5 % Rot.

## Ebenen pro Szene
01 Canvas · 02 Graphic Shapes · 03 Hero Artwork · 04 Supporting Assets · 05 Animated Paint ·
06 Typography & Data · 07 Atmosphäre (Korn, Schatten). Alles einzeln animierbar.

## Szenentypen
A Hero Artwork · B Asymmetric Editorial · C Museum Gallery · D Contemporary Remix ·
E Historical Comparison · F Kinetic Typography · G System Diagram · H Artwork Deconstruction ·
I Dark Dramatic · J Continuous Canvas.

## Rot als Erzähler
Durchstreichen = Kritik/Widerspruch · Einkreisen = Fokus · Unterstreichen = Kernaussage ·
Schreiben = Zahlen/Fakten · Verbinden = Zusammenhänge · Übermalen = Enthüllung/Übergang.
Textur muss beim Zeichnen erhalten bleiben (Pinseltextur + animierte Maske), keine glatten Vektorlinien.
**Rot in KI-Bildern trocken, nie flüssig:** In generierten Bildern nur klare, matte Pinselstriche (Ring, Unterstrich, Pfeil, Hieb).
Keine Tropfen, Spritzer oder glänzende Läufer, sonst wirkt es wie Blut bzw. Tatort (Nutzer-Feedback 2026-12-03).
Das animierte Rot im Schnitt (inkl. Tropfen/Spritzer) ist davon nicht betroffen.

## Abwechslung (Nutzer-Feedback 2026-12-04, verbindlich)
Bisher sah fast jede Szene gleich aus: Ölfigur rechts/links + roter Augenbalken + rote Pinsel-Leinwand mit Video + Handschrift.
Referenzen dazu: `references/stil-behind-the-systems/abwechslung_01–16.png`.
Jede Szene wählt aus jeder Spalte einen Baustein. **Zwei aufeinanderfolgende Szenen dürfen höchstens einen Baustein teilen.**

| Material der Figur | Rot-Element | Komposition | Video-Einbindung |
|---|---|---|---|
| Ölgemälde | Pinselstrich / Augenbalken | Figur + Fenster daneben | Pinsel-Leinwand |
| Marmorbüste (grau, S/W) | flache rote Kreisscheibe hinter der Figur | Maßstabsspiel (riesiger Kopf, winzige Figuren) | Kreisscheibe als Fenster |
| Kupferstich / Schraffur | Vollfläche Rot (Hintergrund) | Fragment/Schnitt (Gesicht aufgeschnitten, Kopf als Bildschirm) | Kopf/Objekt als Bildschirm |
| S/W-Foto-Ausschnitt | Neon-/Linienzug (glühende Linie) | Typo-Bühne (riesige Zahl/Wort als Bild) | Rechteck auf Rotfläche |
| Drahtfigur / Strichzeichnung | Band, das Elemente verbindet | Vollformat Rot, weiße Figur | kein Video |
| | Raster, Schraffurfläche, Kreuze | Winzige Figur auf großer leerer Fläche | |

Weitere Regeln:
* Roter Augenbalken nur bei ca. jeder dritten Figur, nicht als Standard.
* Rote Vollflächen sind erlaubt (Kapitelwechsel, „heute"-Momente), auch Weiß auf Rot.
* Typo-Bühnen-Szenen dürfen große Satzschrift statt Handschrift verwenden – dann aber die ganze Szene, nicht gemischt.
* Bewegung variieren: Pendeln, Aufklappen, Herausschneiden, Wachsen/Schrumpfen, Linien, die sich ziehen – nicht immer nur Pinsel-Wischen.

## Typografie
Bodoni Moda (Editorial: Jahreszahlen, Kapitel) · Inter (Information) · Pinsel-/Marker-Handschrift,
Strich für Strich gezeichnet.
**Einblendungen im Video einheitlich in roter Pinsel-Handschrift** (Caveat Brush, Pinseltextur), keine Mischung mit schwarzer Bodoni (Nutzer-Feedback 2026-12-03). Bodoni/Inter bleiben für Titelkarten/Thumbnails.

**Weniger Text, dafür selbsterklärend** (Nutzer-Feedback 2026-12-04): höchstens 1–2 Notizen pro Szene. Jede Notiz nennt, *worauf* sich die Zahl bezieht („+20 % Leistung“, „Sitzheizung: 17 € / Monat“), statt nur die Zahl. Keine Metadaten wie Land oder Jahr („Mercedes · USA“, „BMW · 2022“) – das sagt die Stimme, das Bild zeigt die Marke. Pfeil *oder* Kreis, nicht beides auf dasselbe Ziel.

## Übergänge
Paint Wipe · Match Cut · Gallery Zoom · Paper Cut · Continuous Canvas · Ink Reveal · Object Split ·
Typography Transition (Zahl als Maske).

## Assets
Modular, freigestellt (PNG/WebP transparent oder auf reinem Weiß). Nie ganze Szenen generieren,
nie Text/Zahlen/Markierungen ins Bild brennen. Bevorzugt gemeinfreie Originale; KI ergänzt.
Master-Prompt-Basis (Englisch):
`High-end contemporary appropriation art, authentic classical oil painting aesthetic, isolated artwork cutout, visible traditional brushwork, subtle canvas texture, museum-quality, strong silhouette, restrained antique colors, clean plain white background, generous negative space, no typography, no text, no scenery behind the subject.`

## Materialkontrast (Ergänzung des Nutzers, verbindlich)
Nicht alles im Ölgemälde-Look. Der Kontrast der Materialien erzeugt die Appropriation-Art-Ästhetik:
| Motiv | Material |
|---|---|
| Historische Figuren | echte Altmeister-Ölmalerei |
| Historische Architektur | klassische Gemälde, Kupferstiche, Archivillustrationen |
| Moderne Gegenstände | saubere, zeitgenössische Produktfotografie, freigestellt – **nie auf alt getrimmt** |
| Skulpturen | echter Marmor/Stein |
| Grafische Elemente | flache, kräftige geometrische Formen |
| Übermalung | expressive rote Acrylstriche |
| Typografie | Editorial-Design |
| Daten | Swiss Design |
Jede Szene = zeitgenössische Kunstcollage, kein animiertes historisches Gemälde. Kontrast,
Hierarchie, Weißraum und bewusste Komposition gehen vor Einheitlichkeit. Rot, Zahlen, Pfeile,
Notizen und Geometrie entstehen programmatisch.

Prompt-Basis moderne Objekte:
`Clean contemporary studio product photography, single isolated object, photorealistic, soft even studio light, subtle natural shadow, sharp focus, neutral colors, transparent background (or plain pure white background), no logo, no text.`

## Anmerkungen (Claude)
* Kupferstiche/Radierungen auf weißem Papier sind die idealen Freisteller (sauber trennbar,
  einheitlich) – sie sollten neben Ölporträts die Hauptquelle sein.
* Übernutzte Motive meiden (David, Marc-Aurel-Büste, Denker, Mona Lisa): der „roter Balken über
  den Augen"-Look ist auf Postern verbreitet; Eigenständigkeit kommt aus Bewegung, Wirtschaftsinhalt
  und eher unbekannten Werken.
* Augen-Durchstreichen nur bei historischen Personen/anonymen Figuren, nie bei lebenden Personen.
* Technik: Umstieg auf Remotion (React/SVG) für Typografie, SVG-Pfade und Masken geplant;
  der bestehende Python-Renderer bleibt für Analyse/Altprojekt.
