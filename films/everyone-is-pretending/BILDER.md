# Bild-Anforderungen für den Testfilm (an ChatGPT / Bildrecherche)

Beschrieben ist, **was ein Bild im Film leisten muss** – Funktion, Format, Kameraabsicht.
Die konkrete Auswahl (gefunden, gemeinfrei, montiert oder generiert) liegt bei euch.
Ein außergewöhnliches Fundstück darf die Szene verändern: dann passe ich Storyboard und
Schnitt an das Bild an, nicht umgekehrt.

Richtung: *Uncanny Normality* – etwas sieht vollkommen normal aus und fühlt sich trotzdem
falsch an. Keine Horror-Ästhetik, keine reine Nostalgie.

## Technische Anforderungen (für alle)

* **Auflösung:** so groß wie möglich. Faustregel: Bildbreite ≥ 3840 px ÷ engster Ausschnitt.
  Fährt die Kamera z. B. auf 40 % der Bildbreite heran → mindestens 9600 px für 4K bzw.
  4800 px für 1080p. Kleinere Fundstücke sind möglich, dann bleibt die Kamera weiter weg.
* **Format:** JPG (Fotos) oder PNG (mit Alpha für freigestellte Ebenen). Jedes Seitenverhältnis.
* **Unbearbeitet lassen:** keine Rahmen, Wasserzeichen, eingebrannten Texte, Vignetten.
  Korn und Vignette setze ich im Film einheitlich.
* **Dateiname:** wie unten angegeben, in `films/everyone-is-pretending/assets/`.
* **Rechte:** zu jeder Datei ein Eintrag in `rights.json` (Quelle/URL, Urheber, Lizenz oder
  „generiert mit … am …", Status). Wichtig: Fotos aus Sammlungen wie *The Anonymous Project*,
  *Flashbak* oder „Cursed Images"-Accounts sind **nicht automatisch frei** – sie dienen als
  Stilreferenz; für die Nutzung braucht es Lizenz, Gemeinfreiheit oder eigene Erzeugung.

## Die Bilder

| Datei | Szene | Funktion im Film | Kamera / Anforderungen |
|---|---|---|---|
| `raum.jpg` | S1 · 0:00–0:09 | *„Stell dir einen Raum vor. Hundert Menschen."* – Ein authentisch wirkendes Gruppenbild in einem Innenraum (Saal, Firmenfeier, Tanzschule, Wartesaal, Versammlung, 1940er–70er). Alle posieren ordentlich. **Ein Detail stimmt nicht** (eine Person minimal anders gedreht, alle mit demselben Ausdruck …). | Start Totale, langsame Fahrt auf das „falsche" Detail. Querformat, hohe Auflösung. Gern Schwarzweiß. |
| `beobachtung.png` | S2 · 0:09–0:16 | *„Also beobachten sie einander."* – Absurde wissenschaftliche Illustration: z. B. Kupferstich-Tafel mit Köpfen im Profil / Physiognomie-Tafel, als wäre Beobachtung ein Laborgegenstand. | Wenig Kamera. Ich zeichne darüber feine Blicklinien zwischen den Köpfen und eine Abbildungsbeschriftung in Monospace – **etwas freie Fläche** lassen. Gemeinfreie Stiche (18./19. Jh.) ideal. |
| `anpassung.jpg` | S3 · 0:16–0:21 | *„Und jeder passt sich an. Nur ein kleines bisschen."* – Social Awkwardness, trockener Humor: Gruppe, in der alle dieselbe Geste kopieren (Glas gleich halten, gleiche Kopfneigung), oder ein klassisches Gemälde, in dem alle Figuren verstohlen zur Nachbarfigur schielen. | Seitlicher Schwenk → **breites Format** (Panorama, mind. 2:1) ideal. Kodachrome-Farben willkommen (Farbwechsel nach S1/S2). |
| `dinner.jpg` | S4 · 0:21–0:29 | *„… vollkommen normal."* – Die Dinnergesellschaft: warm, höflich, gedeckter Tisch, alle lächeln gleich, halten das Besteck gleich. **Eine Person blickt direkt in die Kamera.** | 3 s völliger Stillstand, dann sehr langsame Fahrt auf diese Person (bis ca. 60 % Bildbreite) → hohe Auflösung. Optional: dieselbe Person als passgenaue freigestellte Ebene `dinner_person.png` (Alpha, gleiche Pixelmaße) für minimale Tiefe – dann im Grundbild `dinner.jpg` diese Person wegretuschieren (sonst Doppelkante bei der Parallaxe). |
| `menge.jpg` | S6 · 0:33–0:40 | *„… kein einziger Mensch, der sich so fühlt, wie er sich verhält."* – Historisches Foto einer Menschenmenge (Publikum, Straße, Stadion). Bei genauem Hinsehen: **mehrere Menschen tragen dasselbe Gesicht** (Fotomontage). | Kamera springt in harten Ausschnitten von Doppelgänger zu Doppelgänger, eine feine Linie verbindet sie. Sehr hohe Auflösung (Ausschnitte von ca. 30 % Bildbreite → ≥ 6400 px; bei kleineren Bildern werden die Ausschnitte weiter). Bitte die Positionen der Doppelgänger notieren. |
| `korridor.jpg` | S7 · 0:40–0:48 | *„Hundert Menschen imitieren etwas, das keiner von ihnen ist … das Original."* – Endlose Wiederholung: Korridor/Galerie mit identischen Büsten oder Figuren, jede zur nächsten gewandt, als würde sie abschauen. **Am Ende: ein leerer Sockel.** | Langsame Fahrt in die Tiefe. Optional für Parallaxe: Vordergrund-Ebene `korridor_vorn.png` (Alpha, gleiche Pixelmaße; im Grundbild dahinter ergänzt). |

Typografie (S2-Beschriftung, S5 „Das Merkwürdige daran?", Titelkarte S9), Schwarzflächen
und Linien erzeuge ich selbst – dafür sind keine Bilder nötig.

## Ton (optional, später)

* `audio/musik.mp3` – sehr zurückhaltend, eher Textur als Melodie; wird unter der Stimme
  leise geführt und an zwei Stellen (S5, Schluss) bewusst ausgesetzt.
* `audio/raumton.mp3` – leiser Raum-/Analogton (Projektor, Saal), läuft durch.
