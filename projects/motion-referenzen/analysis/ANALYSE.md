# Motion-Design-Referenzen: „Gossip" & „Los Borbones" – visuelle und technische Analyse

Quelle: Release `referenz-1` (Tag `Referenz`) in `Pclhh88/shorts-factory`.
Reine Analyse – am bestehenden Video (`projects/bundeswehr-kennzeichen`) wurde nichts verändert.

| | Gossip – Main Title | Los Borbones – Una Familia Real |
|---|---|---|
| Datei | `gossip____main_title.2160p.mp4` | `los_borbones__una_familia_real.1080p.mp4` |
| Format | 3840×2160, **23,976 fps**, 59,6 s | 1920×1080, **25 fps**, 159,6 s |
| Gattung | Vorspann einer Doku-Serie (Credits über Collage) | Vorspann/Trailer einer Doku-Serie (erzählerische Collage) |
| Bildformat | 16:9 quer | 16:9 quer |

Beide sind **Querformat** – für Shorts (9:16) muss jede Technik übersetzt werden (Abschnitt 11).

Messwerte (maschinenlesbar): `gossip_metrics.json`, `borbones_metrics.json`
(erzeugt mit `tools/motion_metrics.py`, `tools/twos_check.py`). Neu erzeugen: siehe Abschnitt 13.

---

## 1. Gemeinsamer Kern in einem Satz

Beide Videos sind **digitale Papier-Collagen, die sich wie Stop-Motion verhalten**: ausgeschnittene
Halbton-Fotos, Zeitungsschnipsel und Flächen in maximal 3–5 Farben liegen auf einer sichtbaren
Papierunterlage; Bewegung entsteht durch Schieben, Reißen, Falten, Aufklappen und Austauschen von
Papierteilen – **nicht** durch Kamerafahrten oder weiche Blenden. Alles läuft „auf Zweiern"
(12 Bilder/s Animation in 24/25-fps-Video).

---

## 2. Bildkomposition

### Gossip
* **Ein dominantes Gesichtsmotiv pro Szene**, meist mittig oder im goldenen Schnitt rechts,
  groß angeschnitten (Brust/Kopf). Kopf füllt 40–60 % der Bildhöhe.
* **Credits als Etikett** (roter Streifen + weißes Namensschild, „EXECUTIVE PRODUCERS")
  sitzen immer im rechten unteren Drittel, ausgerichtet an einer Kante der Collage – sie sind Teil
  des Papiers, keine Overlay-Ebene.
* **Schlagzeilen-Typo** (Zeitungs-Headline, condensed bold, schräg kursiv) ragt angeschnitten
  aus dem Bild („…agan / …sident", „LADIES' MAN / HELD IN SLAYIN") – das Anschneiden suggeriert
  „Ausriss aus einer echten Zeitung".
* **Gesichtseingriffe** als Erzählmittel: Augenbalken aus ausgeschnittenen Wörtern
  („Rupert Murdoch / New Publisher / Of The Post", 3,0 s), Adlerkopf über Reagans Gesicht (15,8 s),
  gezeichnete Tränen (24,5 s), weggeschnittenes Gesicht mit Wort „Worried" (26,5 s),
  Schlagzeilenstreifen über Monicas Augen (36,8 s).
* Starke **Vertikal-Gliederung**: Risskanten, Zeitungsspalten und Papierstreifen teilen das
  Bild senkrecht in 2–4 Felder (5–8 s, 14–16 s, 48–50 s).

### Los Borbones
* **Zentrierte Hauptfigur auf Vollfarbfläche** (rot/blau/gelb/grün) – Plakat-Logik,
  viel Leerraum (oft 50–70 % reine Farbfläche).
* **Bühnen-/Dioramenkomposition**: flache Ebenen wie im Papiertheater – Boden (Farbfläche,
  Schachbrett, Teppich), Figur, Requisite, Hintergrundfläche (Schach 8–10 s, Schreibtisch 3,5 s,
  Wohnzimmer 1:56).
* **Symmetrie und Spiegelung** für Dualität: zwei gesichtslose Köpfe einander gegenüber
  (19,5 s), zwei halbe Gesichter auseinandergezogen (52,5 s), zwei Hände reichen sich ein
  Objekt (16–17 s, 1:41).
* **Typo als Bildobjekt**: Kapiteltitel („DINERO", „MUJERES", „FAMILIA", „TRAICIÓN") bildfüllend,
  oft riesig angeschnitten – das Wort *ist* die Szene.
* **Infografik-Elemente** im Collage-Stil: Zeitachse 1975–2021 mit Kronen-Regler (57,5 s),
  Landkarten-Wege, nummerierte Personen-Netze mit roten Fäden (1:43–1:48).

---

## 3. Animationstechniken

### Gemessen: „Auf Zweiern" (Stop-Motion-Takt)
In Bewegungsphasen wechseln sich identische und neue Bilder ab:
**Alternationsrate 0,68 (Gossip) bzw. 0,64 (Borbones)** – d. h. die Animation läuft mit
12 bzw. 12,5 Zeichnungen/s. Direkt sichtbar im Frame-Streifen (z. B. Gossip 1,96 s: Bild
0,260 = 0,302, 0,344 = 0,385 …). Das ist der wichtigste einzelne Grund, warum es „handgemacht"
statt „After-Effects-glatt" wirkt.

* **Gossip** legt zusätzlich ein **Filmkorn/Papierflimmern auf Einern** darüber: selbst in
  „stillen" Frames ist die mittlere Bilddifferenz ≈ 0,5 Graustufen (Borbones: 0,02).
  → Das Bild ist nie tot, auch wenn nichts animiert.
* **Borbones** ist digital-sauber; die Lebendigkeit kommt aus „Boiling" der Typo
  (Logo-Sequenzen wechseln Schrift/Farbe alle 1–3 Frames, 0–3,6 s und 2:13–2:30).

### Katalog der Bewegungsarten
| Technik | Beispiel | Beschreibung |
|---|---|---|
| Papier schiebt herein (Slide + leichte Drehung) | Gossip 1,96–2,7 s | Blatt mit ~8° Schräglage gleitet in 0,4 s ins Bild, rastet gerade ein; Foto darunter folgt versetzt |
| Wort-für-Wort-Collage | Gossip 3,0–3,8 s | Ausgeschnittene Wörter erscheinen einzeln, je 2 Frames, ohne Fade |
| Streifen-Shredder | Gossip 14,2–15,8 s | Neues Bild entsteht aus senkrechten Papierstreifen, die einzeln (auf Zweiern) auftauchen |
| Objektersatz im Gesicht | Gossip 15,8 s; Borbones 19,5 s | Teil des Gesichts wird durch Fremdobjekt (Adlerkopf, Ringschachtel) ersetzt |
| Rotierender Drahtglobus aus Zeitungsfetzen | Gossip 18,7–22 s | Einziges „3D"-Objekt, langsame Y-Rotation |
| Hände aus dem Off | Borbones 9 s, 16 s, 1:13, 1:50 | Schwarzweiß-Fotohände setzen Figuren, reichen Objekte, puzzeln |
| Gliederpuppen-Animation (Cut-out) | Borbones 1:59–2:04 | Figur aus Foto-Kopf + gezeichneten Strichgliedern tanzt/hebt Objekte |
| Ersetzungsanimation | Borbones 5 s (Schreibmaschine tippt Porträt) | Bild baut sich zeilenweise auf |
| Linien zeichnen sich (Stroke-Reveal) | Borbones 11 s, 1:06, 1:43 | Gelbe/rote Linie verbindet Orte/Personen; Kopf „läuft" an der Linie |
| Aufklappen/Tür | Borbones 1:21 | Tür im Gesicht öffnet sich, Kamera fliegt hindurch (Szenenwechsel) |
| Lupen-/Kreismaske | Borbones 48,5–50,5 s | Kreisförmiger Ausschnitt zeigt Innenleben (Schiffsladung) |
| Daumenkino-Logo | Borbones 0–3,6 s, 2:13 ff. | Titel in 6–8 Handschrift-/Schriftvarianten, harte Farbwechsel |
| Glitch-Zerfall | Gossip 52,3–54,5 s | Collage zerfällt in Rechteck-Fragmente, die schrumpfen und verschwinden |
| Typo-Overshoot | Gossip 35 s „WOODY" in Brillengläsern | Wort zoomt mit leichtem Nachfedern in Maske |

**Easing:** Fast ausschließlich *ease-out* (schneller Start, weiches Ankommen ≈ 3–5 Zeichnungen
Auslauf), kaum Federn/Overshoot. Ankunft = sofortiger Halt (keine Mikro-Nachbewegung) →
erzeugt das „Einrasten".

---

## 4. Kreative Bildübergänge

Die Szenenerkennung findet in **Gossip nur 15 harte Schnitte bei ~23 Szenen** – die meisten
Wechsel passieren **im Bild, mit Papier**. Typen:

| # | Übergang | Beleg | Dauer | Mechanik |
|---|---|---|---|---|
| T1 | **Riss-Wipe** (torn edge) | Gossip 5,0 s; Borbones 23,0 s | 0,3–0,6 s | Senkrechte Papierbahn mit gezackter Risskante schiebt sich über das alte Bild; neue Szene liegt *auf* der Bahn bzw. dahinter |
| T2 | **Farbflächen-Wipe** | Gossip 8,2 s (rote Karte), 24,0 s | 0,25–0,4 s | Rote Papierkarte wischt diagonal durchs Bild, legt neue Szene frei |
| T3 | **Seitenblättern / Page-Curl** | Gossip 10,2 s | 0,6 s | Blatt biegt sich auf (Schattenkante), darunter liegt die neue Seite |
| T4 | **Streifen-Shredder** | Gossip 14,2 s | 1,5 s | s. o. – Übergang und Animation zugleich |
| T5 | **Match-Cut über Form** | Gossip 34,4 s Brille → Gläser → Rot | 2 s | Zoom *in* die Brille, das Rot im Glas wird zur Fläche der nächsten Szene |
| T6 | **Typo-Wipe** | Borbones 39,6 s „TRAICIÓN" | 1,3 s | Riesige Buchstaben fahren von rechts ein, decken alles ab, Wort schrumpft zur Headline, Foto schiebt von unten nach |
| T7 | **Split-Reveal** | Borbones 52,5 s | 0,5 s | Gesicht wird senkrecht aufgerissen, die zwei Hälften gleiten auseinander, dazwischen neue Fläche (Geldscheine) |
| T8 | **Durch-Objekt-Fliegen** | Borbones 1:21 Tür | 1,5 s | Push-in in eine sich öffnende Tür, Schwarz → nächste Szene |
| T9 | **Hand-Wechsel** | Borbones 16 s | 1 s | Eine Hand nimmt ein Element, andere Hand bringt das nächste |
| T10 | **Farbsprung-Hartschnitt** | Borbones 33–37 s | 0,5 s je | Hintergrundfarbe wechselt im Takt, Objekt bleibt (Kapitelüberblick) |
| T11 | **Glitch-Auflösung** | Gossip 52,3 s | 2,2 s | Kachel-Desintegration ins Leere |

Merkregel aus beiden: **Ein Übergang ist ein physisches Ereignis im Papierraum** (etwas wird
gerissen, geschoben, umgeblättert, gegriffen) – nie eine Überblendung. Kein einziger Crossfade
in beiden Videos.

---

## 5. Kameraführung

* **Gossip:** Eine kaum merkliche, **permanente Drift** (langsamer Push-in/Schwenk
  ~1–3 %/s) über fast jeder Szene – deshalb gibt es kaum echte Stillstandsphasen (nur 7 Phasen
  ≥ 0,3 s). Ausnahmen mit echter „Kamerabewegung": Zoom durch die Brille (34,4 s; ~8× in 1,5 s,
  ease-in), Zoom-out auf die Glitch-Kachel (52,8 s).
* **Borbones:** Kamera meist **fest** (Plakat-/Bühnenperspektive). Bewegung nur als
  Ereignis: Push durch die Tür (1:21), Fahrt entlang einer Zeitachse (1:17–1:20, seitlicher
  Truck), Kamera „fällt" auf eine Draufsicht (Puzzle 1:13, Spielbrett 1:50). Eine Binokular-Maske
  (1:54) simuliert subjektive Kamera.
* Beide: **Die Kamera ist 2D** – Parallaxe entsteht durch Ebenen, die sich unterschiedlich weit
  verschieben, nicht durch echte 3D-Kamera. Tiefe wird durch **harte Schlagschatten** unter
  Papierteilen (Offset 4–10 px, weich ~6 px, 30–50 % Deckkraft) erzeugt.

---

## 6. Farbgestaltung

Gemessene dominante Farben (k-Means über das ganze Video, Anteil in Klammern) und Flächen-Samples:

**Gossip – „Boulevard-Schwarzweiß + Signalrot"**
* Anthrazit-Grund `#232C2A`–`#3A4144` (≈ 38 %), Papier-Grau `#D9D6D9` / `#C5C1C0` (≈ 28 %),
  Mittelgrau `#848287`, **Signalrot `#CD383B`** (nur ≈ 7,5 % Fläche!).
* Mittlere Sättigung **0,17** – fast monochrom. Fotos sind Schwarzweiß-Halbton; Farbfotos
  (Trump-Gruppe, Kim & Kanye, Cindy Adams) tauchen erst im letzten Drittel auf und markieren
  „Gegenwart".
* Akzent-Disziplin: Rot nur für Credits-Balken, Unterstreichungen, Wipe-Karten, Titel.

**Borbones – „Pop-Art-Primärfarben, spanisch"**
* Rot `#E40032`, Royalblau `#004E97`, Gelb `#E5AF00`, Grün `#068C34`, Schwarz `#141112`,
  Papier-Weiß `#E6E4E1`.
* Mittlere Sättigung **0,50** (3× Gossip). Jede Szene hat **eine** Vollfarbfläche als Grund;
  Fotos sind Schwarzweiß, werden aber partiell eingefärbt (gelbe Haare, rote Lippen, blaue Ärmel).
* Farbwechsel als Rhythmusgeber: Kapitel- und Logo-Sequenzen wechseln die Grundfarbe im
  Halbsekundentakt.

**Gemeinsame Regel:** Fotos entsättigt/Halbton, Farbe kommt ausschließlich aus flachen
Papierflächen und wenigen Akzenten. Das hält die Collage aus heterogenem Bildmaterial zusammen.

---

## 7. Räumliche Anordnung (Ebenenstapel)

Typischer Stapel (hinten → vorne), in beiden Videos fast identisch:

1. **Untergrund**: Papier-/Kartontextur (Gossip: zerknittertes Grau/Anthrazit; Borbones: Vollfarbe mit feiner Körnung)
2. **Große Farbfläche oder Zeitungsseite** (oft angeschnitten, schräg)
3. **Hauptfoto** – freigestellt *mit weißem/ungleichmäßigem Schnittrand* oder als Rechteck mit Riss-Kante
4. **Eingriffe** ins Foto (Balken, Objekt, Tränen, Maske)
5. **Typo-Schnipsel** (Headline, Wörter)
6. **Label/Credit/Annotation** (Streifen, Nummern, rote Fäden, Pfeile)
7. **Overlay**: Korn, Staub, Papierfasern, Vignette

Jede Ebene hat einen kleinen **Schlagschatten** und eine minimale **Schräglage (±1–4°)** –
nichts sitzt pixelgenau gerade. Schräglage wird beim Ankommen meist *nicht* korrigiert.

---

## 8. Fotocollagen – Machart

* **Freistellung mit Schnittkante**: weißer Papierrand 3–8 px, leicht ungleichmäßig
  (Schere), bei Riss-Teilen faserig/gezackt mit hellem Innenrand.
* **Halbton/Posterize**: Fotos kontrastreich, Schwarzpunkt hart, sichtbares Raster bei
  Vergrößerung (Gossip 46 s, Borbones Gesichter).
* **Kombinatorik**: Kopf einer Person + Körper aus Zeichnung (Borbones 2:00);
  Collage-Gesichter aus Streifen verschiedener Fotos (Gossip 45 s Britney, 47 s Wahl-Kopf aus
  Längsstreifen).
* **Raster-Collage** (Gossip 32 s): 6 Gesichtsausschnitte in loser Matrix, je mit eigener
  Kante – „Steckbrief-Wand".
* **Zeitungsmaterial als Füllstoff**: Spaltentext, Datumszeilen, Bildunterschriften bewusst
  unlesbar klein → Textur, nicht Information.
* **Handgezeichnete Zusätze** (Borbones): Scribbles, Pfeile, Kreise, Kritzeleien in Rot/Weiß
  über Fotos – „Ermittler-Notizen".

---

## 9. Schnittrhythmus

| | Gossip | Borbones |
|---|---|---|
| Szenen (inhaltlich) | ≈ 23 in 55 s → **Ø 2,4 s** | ≈ 65 im Hauptteil 3,6–128 s → **Ø 1,9 s** |
| Harte Schnitte (Histogramm-Detektor) | 15 | 134 (davon viele Farb-/Logo-Wechsel) |
| Kürzeste Einheit | 2 Frames (Wort-Einblendung) | 1–2 Frames (Logo-Boiling) |
| Struktur | Credits-Takt: ein Name ≈ eine Szene, 3–5 s | Kapitel-Takt: Thema → 3–6 Kurzszenen → Kapitelkarte |

**Bewegungsenergie pro Sekunde** (Gossip, Ausschnitt): 0,7 · 2,5 · **10,4** · 1,2 · 4,3 · 7,9 · 4,2 · 0,8 · **14,4** · 1,9 …
→ deutlicher **Puls**: jede 2.–3. Sekunde ein Energieschlag (Übergang), dazwischen Ruhe.
Borbones pulsiert schneller und unregelmäßiger, mit Spitzen bis 30 (Schiff/Geld-Sequenz 51 s).

Nachmessung (`tools/beat_sync.py`, Schnitt ± 2 Frames an einem Audio-Onset): **Borbones 67 %** gegenüber 36 % bei Zufallszeitpunkten – klar auf die Musik geschnitten. **Gossip 33 %** gegenüber 42 % – die wenigen harten Schnitte liegen *nicht* auf Onsets; dort tragen die Übergänge im Bild den Rhythmus. Bewegungseinsätze liegen in beiden 1–3 Frames vor dem Ton (siehe `ANALYSE_TEIL2.md`, Abschnitt C).

Schnitte/Übergänge liegen auf **Musik-Akzenten** (beide mit Score; Übergänge auf
Takt-Einsen bzw. Snare). Kapitelkarten („DINERO / MUJERES / FAMILIA", 35–37,5 s) als
Stakkato im Halbsekundentakt = rhythmische Zäsur.

---

## 10. Zusammenspiel von Bewegung und Stillstand

Gemessen (Bilddifferenz < 1,5 Graustufen = „still"):

| | Anteil still | Ø Stillphase | Ø Bewegungsstoß |
|---|---|---|---|
| Gossip | 60 % | 0,84 s (nur 7 Phasen ≥ 0,3 s, wegen Drift) | **0,13 s** |
| Borbones | 63 % | 0,62 s (55 Phasen; längste 2,4 s) | **0,25 s** |

Prinzip „**Bewegen – Einrasten – Lesen lassen**":
1. Kurzer, energischer Bewegungsstoß (0,13–0,4 s, ease-out, auf Zweiern).
2. Harter Halt – Element sitzt.
3. Lesepause 0,6–1,5 s, in der höchstens *ein* kleines Detail lebt (Kopf dreht, Wort blinkt,
   Korn flimmert, Drift).
4. Nächster Stoß – oft schon der Übergang.

Stillstand ist hier kein Leerlauf, sondern **Bühne für die Pointe**: Die visuelle Pointe
(Adlerkopf, „Worried", gesichtslose Köpfe) wird immer in einer Ruhephase gezeigt.

---

## 11. Übersetzung ins Hochformat (9:16) für unsere Shorts

| Referenz (16:9) | Shorts (9:16) |
|---|---|
| Vertikale Riss-Wipes (Bahn läuft horizontal) | Riss-Bahn **horizontal**, läuft von unten nach oben (Daumenwisch-Richtung) |
| Seitliche Gegenüberstellung (2 Köpfe) | **Übereinander** (oben/unten) oder diagonal |
| Credits-Etikett rechts unten | Etikett/Stichwort im **oberen Drittel**; unteres Drittel bleibt frei für Untertitel + YouTube-UI |
| Bildfüllende Kapitelwörter | Wort **gestapelt** (2–3 Zeilen) oder senkrecht laufend |
| Zeitachse links→rechts | Zeitachse **oben→unten** (Scroll-Logik) |
| Fotokopf 40–60 % Bildhöhe | Kopf 30–40 % Höhe, Rest für Kontext-Schnipsel |

Sichere Zonen (YouTube Shorts): oben ~12 %, unten ~20 % für UI; Untertitel liegen bei uns
bereits zentral – Collage-Labels nicht in dieselbe Zone legen.

---

## 12. Umsetzung mit Remotion und einer Vox-Style-Bibliothek

### 12.1 Ausgangslage
* Unser bestehender Renderer (`shortsfactory/render/engine.py`, Python, Timeline-JSON) kann
  Layer, Gruppen-Kameras, Keyframes, Blend-Modes, Reveal-Maps. **Remotion ist im Projekt noch
  nicht eingesetzt**, ebenso keine „Vox-Style"-Bibliothek.
* Remotion aktuell: **4.0.549** (npm). Node 22 ist in der Umgebung vorhanden, Chromium für das
  Rendering ebenfalls.
* „Vox-Style-Video-Bibliothek" ist nicht eindeutig. Auf GitHub gibt es mehrere Kandidaten,
  z. B. `SousekiL/vox-style-video` („paper-collage motion graphics in Remotion: a measured style
  system, primitive library…"), `ilomon10/vox-style-animation` (Remotion-Kit + Style-Guide),
  `sfsajid91/vox-motion-graphics`, `cyberlesterr/paper-collage-video`. Keine davon ist auf npm.
  → **Offene Frage an dich: welche ist gemeint?** (Inhalte wurden noch nicht übernommen/geprüft.)
* Lizenz-Hinweis: Remotion ist für Einzelpersonen und Firmen bis 3 Mitarbeitende kostenlos,
  darüber ist eine Company License nötig.

### 12.2 Abbildung der Techniken auf Remotion-Bausteine

| Effekt aus der Analyse | Remotion-Umsetzung |
|---|---|
| **Auf Zweiern** | Zentraler Hook: `const f = Math.floor(useCurrentFrame()/2)*2;` – alle `interpolate()`/`spring()` nutzen `f`, nur das Korn-Overlay nutzt den echten Frame. Bei 30 fps Output → „auf Dreiern" (10 Zeichn./s) oder 24 fps Komposition wählen |
| Ease-out-Einrasten | `interpolate(f,[a,b],[0,1],{easing: Easing.out(Easing.cubic), extrapolateRight:'clamp'})`; `spring({damping: 200})` (überdämpft = kein Nachfedern) |
| Papierkanten / Riss | SVG-Pfad als `clipPath` mit gezackter Polylinie, deterministisch aus `random(seed)` (`remotion`); heller Innenrand = zweiter, leicht versetzter Pfad in Papierweiß; `@remotion/paths` für Pfad-Interpolation |
| Schnittrand um Fotos | Freigestelltes PNG + CSS `filter: drop-shadow(0 0 0 #fff)`-Stapel oder SVG `feMorphology dilate` → weißer Rand; plus Schlagschatten `drop-shadow(6px 8px 6px rgba(0,0,0,.4))` |
| Halbton/Posterize | SVG-Filter (`feColorMatrix` Graustufen + `feComponentTransfer` discrete) oder vorab per ffmpeg/Pillow erzeugtes Halbton-Asset (schneller beim Rendern) |
| Papierkorn, Staub, Flimmern | Vollbild-Overlay-Videos/PNG-Sequenz mit `mix-blend-mode: multiply/screen`, Frame per echtem `frame` wechseln; oder `@remotion/noise` (`noise2D`) für Drift |
| Riss-Wipe, Farbflächen-Wipe, Page-Curl, Split-Reveal | `@remotion/transitions` → `<TransitionSeries>` mit **eigenen Presentations** (`TransitionPresentation`): `tornPaperWipe`, `cardWipe`, `splitReveal`, `typeWipe`; Timing `linearTiming`/`springTiming` |
| Streifen-Shredder | N `<div>` mit `clip-path: inset()` je Streifen, Erscheinen per `random(seed+i)`-Reihenfolge, auf Zweiern |
| Match-Cut Zoom-durch-Objekt | Äußere `<AbsoluteFill style={{transform: scale(...)}}>` (Kamera-Gruppe), Transform-Origin auf das Loch (Brillenglas/Tür); nächste Szene in der Maske des Lochs |
| Drift-Kamera | Kamera-Wrapper mit `scale = 1 + 0.02*progress` und leichter `translate` über die ganze Sequenz (nicht gequantelt → bleibt weich, wie Gossip) |
| Stroke-Reveal-Linien | SVG `<path>` + `evolvePath()` aus `@remotion/paths` (strokeDasharray) |
| Daumenkino-Typo | Array aus 6–8 Schrift-/Farbvarianten, Index = `Math.floor(frame/2) % n` |
| Glitch-Zerfall | Kachel-Raster mit `random()`-Offsets, Kacheln schrumpfen/verschwinden gestaffelt |
| Hände aus dem Off | Freigestellte Hand-PNGs auf eigener Ebene, Bewegung als Slide + kleine Rotation, auf Zweiern |
| Bewegung–Stillstand-Takt | Szenen-Komponente mit festen Phasen `in (0,2–0,4 s) → hold → out`; Holds aus Sprecher-Timing ableiten |
| Audio-Sync | `<Audio>` + Beat-/Wort-Zeiten (haben wir bereits als `captions.json` und SFX-Timeline) als Props |

### 12.3 Vorgeschlagene Architektur (noch nicht umgesetzt)
* Neues Paket `remotion/` im Repo; **dasselbe Timeline-JSON** (oder ein Szenen-JSON auf höherer
  Ebene) als `inputProps` → Remotion rendert; unser Python-Teil bleibt für Analyse, Audio und
  Assets zuständig.
* Primitive-Bibliothek: `<PaperCutout>`, `<TornEdge>`, `<PaperSheet>`, `<HalftonePhoto>`,
  `<Label>`, `<Headline>`, `<Grain>`, `<CameraDrift>`, Transitions `tornWipe`, `cardWipe`,
  `pageCurl`, `shredder`, `splitReveal`, `typeWipe`, `zoomThrough`, `glitchOut`.
* Stil-Tokens aus diesem Dokument (`palette`, `shadow`, `tilt`, `stepFrames=2`,
  `easing`, `holdMin/Max`) in einer Datei – zwei Presets: **„Boulevard"** (Gossip) und
  **„Pop-Plakat"** (Borbones).

### 12.4 Was mit Remotion schwierig bleibt
* **Echter Page-Curl** (gebogenes Papier mit Schattierung): CSS kann nur flach falten; glaubhaft
  nur per WebGL (`@remotion/three`) oder vorgerenderter Sequenz. Pragmatisch: diagonal
  „aufgeklappt" mit Schatten-Gradient – liest sich bei 12 Zeichnungen/s fast genauso.
* **Freistellen** von Fotos ist Asset-Vorarbeit (nicht Remotion) – Pipeline nötig
  (Segmentierungsmodell oder manuell).
* **Renderzeit**: SVG-Filter auf 1080×1920 sind teuer; Halbton/Kanten besser vorab ins Asset backen.
* Die eigentliche Qualität kommt aus **Art Direction** (Bildidee pro Satz: „was ersetzt das
  Gesicht?"), nicht aus der Technik – das braucht im Themen-Workflow (Phase 5) einen eigenen
  Schritt „visuelle Metapher pro Satz".

---

## 13. Reproduzieren

```bash
# Assets laden (nicht im Git, urheberrechtlich geschützt)
gh api -H "Accept: application/octet-stream" repos/Pclhh88/shorts-factory/releases/assets/862282989 > gossip.mp4
gh api -H "Accept: application/octet-stream" repos/Pclhh88/shorts-factory/releases/assets/862314386 > borbones.mp4
# Kontaktbögen mit Zeitstempel
ffmpeg -i gossip.mp4 -vf "fps=4,scale=320:-1,drawtext=text='%{pts\:hms}':x=4:y=4:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=6x5" g_%02d.jpg
ffmpeg -i borbones.mp4 -vf "fps=2,scale=320:-1,drawtext=text='%{pts\:hms}':x=4:y=4:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=6x5" b_%02d.jpg
# Übergänge Frame für Frame (Beispiel Riss-Wipe Gossip)
ffmpeg -ss 4.8 -t 1.0 -i gossip.mp4 -vf "scale=320:-1,tile=6x4" -frames:v 1 g_tear.jpg
# Messwerte
python3 -I tools/motion_metrics.py gossip.mp4 23.976 1.5 > gossip_metrics.json
python3 -I tools/twos_check.py gossip.mp4
```
