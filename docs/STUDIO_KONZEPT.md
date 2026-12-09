# Studio-Konzept: Art Direction & Creative Engine

Antwort auf **Master Briefing 01** (Redaktion) und **Master Briefing 02** (Art Direction,
Motion Design). Status: **Konzept zur Abstimmung – noch keine Implementierung.**
Arbeitstitel des Kanals: *The Strangeness of Being Human*. Format: 16:9, Videoessay.

---

## 1. Wie ich die Vision lese

Die zwei Briefings beschreiben im Kern **eine Arbeitsteilung zwischen Bild und Zeit**:

| | Bild (ChatGPT + Mensch) | Zeit (Claude Code) |
|---|---|---|
| Anspruch | maximal: absurd, surreal, unheimlich, spezifisch | minimal: kontrolliert, präzise, still |
| Wiederholung | nie dieselbe Komposition | immer dieselbe saubere Technik |
| Fehlerbild | AI-Slop, Statue vor rotem Kreis | PowerPoint, Effektgewitter |

Fünf Folgerungen, die das technische Konzept bestimmen:

1. **Das Kunstwerk ist die Szene, nicht der Container.** Die Engine darf keine
   Layout-Vorlagen erzwingen („Bild links, Text rechts"). Sie liefert Werkzeuge, mit denen
   ein fertiges Bild *inszeniert* wird: Ausschnitt, Dauer, Stillstand, Schnitt.
2. **Zurückhaltung muss in die Werkzeuge eingebaut sein, nicht in die Disziplin.** Was im
   Briefing unter „Unbedingt vermeiden" steht, bekommt im System **gar keinen Parameter**
   (keine Rotation, kein Bounce, kein Zufallsübergang). Was man nicht einstellen kann,
   rutscht auch nicht aus Versehen hinein.
3. **Stillstand ist ein Gestaltungsmittel erster Klasse.** „Hold" ist eine eigene,
   bewusst gesetzte Kameraanweisung – nicht das Fehlen einer Animation.
4. **Timing hängt an der Sprache.** Schnitte sitzen auf Wörtern, Pausen, Stille. Deshalb
   werden Szenen nicht in Sekunden, sondern an Wortmarken des Sprechertextes verankert.
5. **Fehlt ein Kunstwerk, entsteht eine Asset-Anforderung – kein Ersatzbild.** Die Engine
   rendert fehlende Assets als neutralen, beschrifteten Platzhalter („ASSET FEHLT:
   dinner_party_main"), nie als generische Notlösung.

### Wichtig: Abgrenzung zum bisherigen Shorts-System

Das bestehende Repo (`shortsfactory/`, `docs/STYLE_GUIDE.md`) rekonstruiert einen
schnellen Meme-Short: Punch-Zooms in 2–3 Frames, Pop-ins mit Überschwinger, Buzzer,
rote Flashes, ein Untertitel pro Wort in Bildmitte. **Das ist fast exakt die Liste
dessen, was Briefing 02 verbietet.** Diese Stilregeln dürfen nicht in das neue Studio
übernommen werden. Übernommen werden nur neutrale Werkzeuge (siehe Abschnitt 4).

---

## 2. Gestalterische DNA (Regeln statt Vorlagen)

Was alle Videos gemeinsam haben – damit sie zur selben „Publikation" gehören, ohne gleich
auszusehen:

* **Raster und Ränder:** ein festes 12-Spalten-Raster auf 1920×1080 mit großzügigem
  Satzspiegel. Typografie und grafische Marken rasten darauf ein; Kunstwerke dürfen es
  sprengen.
* **Typografisches System:** höchstens zwei Familien pro Video (eine Serife oder Grotesk
  für Aussagen, eine Monospace für wissenschaftliche Beschriftungen). Wenige feste
  Größenstufen. Keine Schatten, Konturen, Glows – die API bietet sie nicht an.
* **Beschriftungssprache:** wiederkehrende, trockene Editorial-Konventionen, z. B.
  `FIG. 3 — OBSERVATION`, Kapitelnummern `II / THE ORIGINAL THAT NEVER EXISTED`. Das ist
  das „Logo" des Kanals, nicht ein Bildmotiv.
* **Farbmodi:** die sechs Paletten aus Briefing 02 als benannte Modi
  (`editorial`, `absurd`, `dreamlike`, `dark`, `classical`, `experimental`). Ein Video
  wählt pro Kapitel einen Modus oder keinen (Ölgemälde, Schwarzweiß). Modi färben nur
  Typografie, Flächen und Marken – **nie die Kunstwerke**, außer es ist gewollt.
* **Bewegungsvokabular:** wenige, ruhige Kurven (siehe 3.3). Alles, was sich bewegt,
  bewegt sich langsam oder gar nicht.
* **Ton:** Stimme trocken, Musik leise, Stille als Kapitelzeichen.

Die 16 Stilrichtungen (A–P) sind **Etiketten im Storyboard**, keine Code-Module. Sie
helfen bei der Planung und bei der Kontrolle der Abwechslung („drei Mal hintereinander
Neo-Classical Minimalism?"), aber es gibt keine `<SurrealCollage>`-Komponente, die eine
Collage „macht". Collagen macht der Mensch/ChatGPT; die Engine stapelt und bewegt Ebenen.

---

## 3. Technisches Konzept: Creative Engine

### 3.1 Grundlage

**Remotion + React + TypeScript**, wie im Briefing gewünscht. Gründe, warum das hier
passt (und nicht der bestehende Python-Renderer):

* React-Komponenten sind genau die „kombinierbaren, konfigurierbaren Bausteine".
* Remotion Studio liefert **Vorschau einzelner Szenen** und Scrubbing im Browser.
* Frame-basiertes Rendering = reproduzierbar und framegenau zu Audio.
* Typografie mit echtem Web-Satz (Kerning, OpenType-Features, variable Fonts) – deutlich
  besser als der Pillow-Text im Python-Renderer.

Lizenzhinweis: Remotion ist für Einzelpersonen und sehr kleine Firmen kostenlos, darüber
ist eine Firmenlizenz nötig. **Vor Projektstart die aktuellen Bedingungen prüfen.**

### 3.2 Drei Ebenen statt einer Template-Sammlung

```
Primitive        <Artwork> <Layer> <Camera> <Type> <Mark> <Mask> <Plate>     (klein, stabil)
   ↓
Szenen-Bausteine StillArtwork, FramingMove, Parallax, Collage, Cutout,       (die 15 aus
                 TypeComposition, Engraving/Diagram, Archive, Quote,          Briefing 02,
                 ChapterCard, SplitScreen, Closing                            konfigurierbar)
   ↓
Video            storyboard.ts: Liste von Szenen + Übergänge + Wortanker      (pro Video neu)
```

Szenen-Bausteine sind nur dünne Kombinationen der Primitive. Wenn eine Bildidee in
keinen Baustein passt, schreibt man für dieses Video eine eigene Szene aus Primitiven –
das ist ausdrücklich vorgesehen, nicht ein Workaround.

### 3.3 Kamera: Bildausschnitte statt Zoom-Prozente

Kamerafahrten werden als **Abfolge von Bildausschnitten im Koordinatensystem des
Kunstwerks** beschrieben, nicht als „Zoom 120 %":

```ts
camera: [
  { at: 'start',             frame: { x: 0.50, y: 0.50, w: 1.00 } },      // ganzes Bild
  { at: 'word:normal',       frame: { x: 0.71, y: 0.38, w: 0.42 }, curve: 'drift' }, // zur Person, die in die Kamera schaut
  { at: 'hold' },
]
```

* Unabhängig von Auflösung und Seitenverhältnis des Assets (Hoch-, Quer-, Panoramabild).
* Die Engine prüft, dass ein Ausschnitt nie über den Bildrand hinausgeht und nie stärker
  vergrößert, als die Asset-Auflösung hergibt (kein Matsch bei 4K-Export).
* **Kurven:** `cut` (sofort), `drift` (sehr langsam, linear mit weichem Anfang/Ende),
  `settle` (ease-out für Reveals), `hold` (Stillstand). Mehr nicht. Kein Bounce,
  kein Überschwinger, keine Rotation – diese Parameter existieren nicht.
* **Bewegungsbudget:** maximale Ausschnittsänderung pro Sekunde (Richtwert ≤ 8 % der
  Bildbreite/s). Überschreitungen meldet der Prüfschritt (3.7), statt still zu rendern.

### 3.4 Ebenen, Parallax, Masken

* `<Layer>` = ein Asset mit Tiefe `z`. Parallax ergibt sich automatisch aus der
  Kamerabewegung und `z` – kontrolliert, nicht pro Ebene von Hand animiert.
* Einzelne freigestellte Elemente dürfen eine eigene, kleine Bewegung haben (z. B. ein
  Kopf dreht sich nicht, aber verschiebt sich um 1 %). Standard: unbewegt.
* `<Mask>`: präzise Reveals (Linie zeichnet sich, Fläche wischt auf, Kreis öffnet sich)
  als Vektor-Masken mit denselben vier Kurven.
* `<Mark>`: Linien, Kreise, Raster, Verbindungslinien, Beschriftungspfeile – als SVG,
  damit sie bei jeder Auflösung scharf bleiben und sich „zeichnen" lassen.

### 3.5 Übergänge und Schnitt

Übergänge sind eine **Eigenschaft der Szenengrenze**, nicht der Szene:

| Typ | Einsatz | Parameter |
|---|---|---|
| `cut` | Standard (~50 % oder mehr) | Wortanker |
| `matchCut` | gleiche Form/Position in beiden Bildern | Ankerpunkt in Bild A und B → die Engine richtet B so aus, dass die Formen exakt übereinander liegen |
| `dissolve` | selten, dramaturgisch | Dauer (Standard 12–20 Frames) |
| `toBlack` / `fromBlack` | Kapitelwechsel, Schluss | Dauer, Länge der Stille |
| `continuous` | eine Kamerafahrt verbindet zwei Bildwelten | gemeinsames Großbild |

Spezialübergänge (Paper Reveal, Infinite Zoom, Metamorphose) werden **pro Video als
eigene Szene** gebaut, wenn das Storyboard sie inhaltlich begründet – nicht als
Auswahlmenü. Es gibt keine Zufallsauswahl von Effekten.

### 3.6 Audio und Synchronisation

* Sprechertext → **Forced Alignment** (Wort-Zeitstempel). Dafür kann die vorhandene
  ASR-Kette (`shortsfactory/analysis/transcribe.py`, sherpa-onnx) wiederverwendet
  werden. Ergebnis: `voice.words.json`.
* Storyboard-Anker: `word:original`, `word:original+0.4s`, `pause:3` (dritte Sprechpause
  über 400 ms), `silence` (bewusste Stille nach dem Satz). Wird der Text neu
  eingesprochen, wandern alle Schnitte automatisch mit.
* Audiospuren: Stimme, Musik, Atmo, einzelne Geräusche. Musik-Ducking unter der Stimme;
  „Stille" ist eine explizite Anweisung, die auch Musik und Atmo ausblendet.
* Keine automatischen Soundeffekte an Szenenwechseln.

### 3.7 Qualitätskontrolle als Werkzeug („Restraint-Check")

`npm run check <video>` erzeugt einen Bericht, der Abschnitt 19 des Briefings
technisch unterstützt (die künstlerischen Fragen bleiben menschliche Urteile):

* Anteil der Übergangstypen (warnt, wenn Dissolves dominieren).
* Mindeststandzeit pro Kunstwerk (Richtwert ≥ 2,5 s, bevor sich etwas ändert).
* Bewegungsbudget je Szene, Anteil der Zeit mit völligem Stillstand.
* Abfolge der Stilrichtungs-Etiketten (warnt bei Wiederholungen, z. B. 3× gleiche Richtung).
* Anzahl Schriftfamilien pro Szene, Mindestgröße/Kontrast der Typografie.
* Asset-Prüfung: Auflösung reicht für den engsten Ausschnitt? Freistellung vorhanden,
  wo die Szene sie braucht? **Rechtestatus dokumentiert?**
* **Kontaktabzug:** ein Bild aus jeder Szene als Raster – um zu prüfen, ob „einzelne
  Frames auch als Editorial-Seite funktionieren".

### 3.8 Rendering

* Ausgabe 1920×1080 (Vorschau) und 3840×2160 (Upload), 24 fps (filmischer als 30, passt
  zur Anmutung) – zur Abstimmung.
* Szenen einzeln renderbar; deterministisch (gleiche Eingaben → gleiche Frames).
* Analoge Texturen (Korn, leichte Vignette) als **optionale, pro Szene abschaltbare**
  Ebene, nicht global eingebrannt.

---

## 4. Was aus dem bestehenden Repo weiterverwendet wird

| Vorhanden | Nutzen für das Studio |
|---|---|
| `analysis/transcribe.py` (sherpa-onnx ASR) | Wort-Zeitstempel für Wortanker |
| `analysis/compare.py` | Render-Vergleiche, Schnitterkennung für die Kontrolle |
| `assets/manifest.json`-Konzept (Herkunft + Lizenz, `--publish` verweigert ungeklärte Assets) | wird übernommen und erweitert |
| `render/`, `STYLE_GUIDE.md`, `audio/sfx.py` | **nicht** – anderer Stil, anderes Format |

Vorschlag zur Ordnerstruktur (neben dem Shorts-System, nicht darin):

```
studio/                      Remotion-Projekt (TypeScript)
  src/primitives/            Artwork, Layer, Camera, Type, Mark, Mask, Plate
  src/scenes/                die konfigurierbaren Szenen-Bausteine
  src/design/                Raster, Paletten, Typo-Stufen, Kurven
  src/check/                 Restraint-Check, Kontaktabzug
films/<slug>/
  script.md                  Sprechertext (Fakten / Interpretation / Fiktion markiert)
  storyboard.ts              Szenen, Anker, Übergänge
  assets/                    Bilder + rights.json (Quelle, Lizenz, Freigabe pro Datei)
  audio/                     voice.wav, voice.words.json, Musik, Atmo
  requests/                  offene Asset-Anforderungen an ChatGPT
```

---

## 5. Übergabe ChatGPT → Claude: Asset-Anforderungen

Damit Claude nie „generisch ersetzt", gibt es ein festes Format in beide Richtungen.

**Asset-Anforderung (Claude → ChatGPT), Beispiel:**

```yaml
id: dinner_party_main
szene: S4
zweck: Hauptbild – die „normale" Dinnergesellschaft, Kapitel 1
format: Querformat, mind. 6000 px breit (Kamera fährt auf 40 % Bildbreite heran)
inhalt: >
  Sechs Gäste an einem perfekt gedeckten Tisch, warmes Licht, Ölgemälde-Anmutung
  um 1955. Alle halten die Gabel exakt gleich, identische Körperhaltung, höfliches
  Lächeln. Niemand sieht jemanden an. Die Person rechts (zweite von rechts) blickt
  direkt in die Kamera.
ebenen: >
  (a) vollständiges Bild; (b) optional dieselbe Person rechts als freigestellte Ebene
  mit Alpha, passgenau, für minimale Parallaxe
kamera_hinweis: Startet als Totale, endet auf dem Gesicht der Person rechts
nicht: keine Horror-Beleuchtung, keine dramatischen Schatten, keine verzerrten Gesichter
rechte: eigene Generierung – Prompt + Datum in rights.json dokumentieren
```

**Asset-Lieferung (ChatGPT/Mensch → Claude):** Datei + Eintrag in `rights.json`
(Quelle, Lizenz/Generierung, Urheber, Datum, Einschränkungen). Ohne Eintrag kein
Veröffentlichungs-Render. Filmausschnitte (z. B. *The Twilight Zone*) werden standardmäßig
als `ungeklärt` geführt, bis Rechte oder eine konkrete Ausnahme (Zitat mit Analyse)
geprüft sind.

---

## 6. Prototyp-Vorschlag: „Everyone Is Pretending to Be Normal" – Einstieg (~45 s)

Basis: der „Mögliche Einstieg" aus Briefing 01, als englischer Entwurf (internationaler
Kanal). Getestet werden: sechs Stilrichtungen, vier Bildmedien, drei Übergangstypen,
ein Stillstand, eine Stille.

| # | Zeit | Sprechertext (Entwurf) | Bildidee | Stil | Bewegung | Übergang |
|---|---|---|---|---|---|---|
| S1 | 0:00–0:07 | *Imagine a room with a hundred people. Every one of them feels somehow… different.* | SW-Fotografie, Draufsicht: ein heller, riesiger Ballsaal, 100 Menschen in Reihen, alle gleich gekleidet. Eine Figur steht minimal schräg. | J Radical Minimalism + P Uncanny | sehr langsamer Drift von Totale zur schrägen Figur | Cut auf *different* |
| S2 | 0:07–0:14 | *So they watch each other. How the others talk. Laugh. React.* | Kupferstich-Diagramm: Profile von Köpfen, von deren Augen feine Sichtlinien zu den anderen laufen. Beschriftung `FIG. 1 — OBSERVATION`. | D Modern Vintage Engraving / K Anatomical Lab | drei Sichtlinien zeichnen sich auf *talk / laugh / react*, sonst still | Cut |
| S3 | 0:14–0:19 | *And everyone adjusts.* | Renaissance-Gruppenbild, in dem jede Figur verstohlen zur Nachbarfigur schielt, um deren Handhaltung zu kopieren. Trockener Humor. | F Anachronism (leise) / E Humor | langsamer seitlicher Schwenk über die Reihe | Cut |
| S4 | 0:19–0:27 | *After a while, everyone behaves perfectly… normally.* | Die Dinnergesellschaft (Asset-Anforderung oben). | P Psychological Uncanny | **3 s völliger Stillstand**, dann Drift auf die Person, die in die Kamera blickt | harter Cut in Stille |
| S5 | 0:27–0:31 | *(0,8 s Stille)* *The strange part?* | Fast leere Papierfläche (`editorial`), eine kleine Zeile Serife: *The strange part?* | N Typography / J | keine | Cut |
| S6 | 0:31–0:37 | *There may not be a single person in that room who feels the way they act.* | Historisches Foto einer Menschenmenge; bei genauem Hinsehen tragen mehrere Menschen dasselbe Gesicht. | P Uncanny / G | Ausschnittwechsel von Gesicht zu Gesicht (zwei harte Bildausschnitt-Schnitte), feine Ink-Linie verbindet die Doppelgänger | Dissolve (einziger im Prototyp) |
| S7 | 0:37–0:43 | *A hundred people imitating something none of them is. And each one thinks the others are the original.* | Unendlicher Korridor aus Marmorbüsten, jede zur nächsten gewandt, als würde sie abschauen; am Ende des Korridors: ein leerer Sockel. | M Impossible Architecture / A | langsamer Dolly mit 3-Ebenen-Parallaxe in den Korridor | toBlack |
| S8 | 0:43–0:48 | *Welcome to society.* | Schwarz → kleine Titelzeile *Everyone Is Pretending to Be Normal*, darunter `I / THE PERFORMANCE`. Dann Schwarz, 1,5 s Stille. | C/N Editorial | keine | – |

Bilanz: 5 Cuts, 1 Dissolve, 1 Schwarzblende; zwei Szenen ganz ohne Bewegung; der leere
Sockel in S7 setzt die These („niemand besitzt das Original") als Bild, ohne sie
auszusprechen.

**Benötigt für den Prototyp:** 6 Kunstwerke (S1, S2-Grundstich, S3, S4, S6, S7 in drei
Ebenen) + Sprecheraufnahme. Alles Weitere (Typografie, Linien, Flächen) erzeugt die
Engine selbst.

---

## 7. Vorgehen

1. **Abstimmung dieses Konzepts** (Abschnitt 8).
2. **Technischer Minimal-Kern** (nur, was der Prototyp braucht): Primitive, Kamera mit
   Bildausschnitten, Cut/Dissolve/toBlack, Wortanker, Typo mit 2 Familien,
   Platzhalter für fehlende Assets, Kontaktabzug.
3. **Animatic:** Prototyp mit Platzhaltern + vorläufiger Stimme (oder Lese-Timing),
   damit Rhythmus und Schnitte vor der Bildproduktion beurteilt werden können.
4. Kunstwerke einsetzen, Feinschnitt, Ton.
5. Erst wenn die Richtung überzeugt: Bausteine verallgemeinern, Restraint-Check
   vervollständigen, Workflow für weitere Themen.

---

## 8. Offene Entscheidungen (bitte beantworten)

1. **Verhältnis zum Shorts-Projekt:** Ist das Bundeswehr-/Shorts-System damit pausiert,
   oder laufen beide Linien parallel? (Konzept geht von *parallel, getrennt* aus.)
2. **Sprache der Videos:** Englisch (international) – oder Deutsch zuerst?
3. **Stimme:** eigene Aufnahme, Sprecher:in oder TTS? Für das Animatic genügt ein
   Lese-Timing ohne Stimme.
4. **Bildrate:** 24 fps (filmisch) oder 30 fps?
5. **Schriften:** Vorschlag für Designexperimente mit freien Lizenzen (SIL OFL, vor
   Einsatz prüfen): *Instrument Serif* oder *Fraunces* (Aussagen), *Inter Tight* oder
   *Archivo* (Grotesk/Condensed), *IBM Plex Mono* (Beschriftungen). Oder gibt es
   gekaufte Schriften?
6. **Remotion-Lizenz:** Ist das Projekt privat/Einzelperson (kostenlos) oder eine Firma?
7. **Prototyp-Storyboard:** Passt die Szenenfolge in Abschnitt 6 als Grundlage für die
   Bildproduktion mit ChatGPT, oder soll zuerst das Skript weiter ausgearbeitet werden?
