# Wirtschaftskanal „Bühne aus Ölgemälden" – Konzept

Stand: 2026-12-03. Entscheidungen des Nutzers:

* **Format:** lange Videos (16:9, 8–15 Min.) als Hauptformat + daraus geschnittene Shorts (9:16).
* **Bilder:** Der Nutzer generiert sie selbst (z. B. Midjourney) nach unseren Prompt-Listen
  und lädt sie hoch. Wir stellen frei, bauen die Ebenen und animieren.
* **Stimme:** Wir liefern das Skript, der Nutzer schickt die MP3.
* **Pilotthema:** noch offen, Auswahl aus den 10 Vorschlägen unten.

## Bildsprache: Theaterbühne in Ebenen

| Ebene | Inhalt | Bewegung |
|---|---|---|
| 0 Prospekt | KI-Ölgemälde als Hintergrund (Meer, Hafen, Börsensaal …) | sehr langsam, leichtes „Atmen" |
| 1–3 Kulissen | freigestellte Ölgemälde-Objekte (Schiff, Wellen, Häuser) | Parallaxe: je näher, desto schneller |
| 4 Requisiten | Tusche-/Bleistiftskizzen, Zahlen, Diagramme auf Papier | werden gezeichnet, schweben ein |
| 5 Atmosphäre | Wolken, Nebel, Staub im Licht | Drift, Partikel |
| Finish | Leinwandstruktur, Vignette, warme Farbkorrektur, Filmkorn | über alles |

* Kamera = Gruppe im Renderer (`shortsfactory/render/engine.py`), die durch die Ebenen fährt.
* Szenenwechsel als **Bühnenumbau** (Kulissen fahren raus, Nebelvorhang zieht durch),
  keine harten Schnitte.
* Zwei Materialien bewusst getrennt: **Öl** = Welt/Geschichte, **Skizze** = Erklärung/Zahlen.

## Bild-Workflow (Nutzer generiert)

1. Wir liefern pro Szene eine Prompt-Liste: Prospekt + jedes Kulissen-Objekt einzeln.
2. Objekte werden auf einfarbigem, flachem Hintergrund generiert (leichter freizustellen).
3. Feste Stil-Zusätze in jedem Prompt (Ölfarbe, sichtbarer Pinselstrich, Leinwand,
   gleiche Lichtrichtung, gleiche Farbpalette), damit alles wie aus einer Hand wirkt.
4. Upload → Freistellen → Ebenen-Timeline → Rendern mit der MP3 des Nutzers.

## Themen (Liste des Nutzers, 2026-12-03)

Roter Faden des Kanals: **„Wie Reichtum wirklich funktioniert"** – Boden, Banken, Geldsystem,
Erbe. Die ersten 10 Vorschläge (Tulpenmanie usw.) fand der Nutzer zu langweilig und hat sie verworfen.

| # | Titel | Kern / Geschichte | Bühne (Bildidee) |
|---|---|---|---|
| 1 | Wie eine Familie halb New York kaufte | Johann Jakob Astor aus Walldorf: Pelzhandel → Ackerland nördlich der Stadt → Manhattan wächst darüber | Hafen 1800 in Öl, Segelschiff, Pelze, Stadtplan-Skizze, die sich mit Straßen füllt |
| 2 | Warum McDonald's eigentlich ein Immobilienimperium ist | Ray Kroc / Harry Sonneborn: Grundstücke kaufen, an Franchisenehmer vermieten | Amerikanische Landstraße 1950er, Grundstücksparzellen als Skizzen (kein Markenlogo im Bild) |
| 3 | Wie aus wertlosem Land Milliardenvermögen entstehen | Bodenwert entsteht durch die Stadt drumherum (Bahnlinien, Straßen) | Leere Wiese → Stadt wächst Ebene für Ebene |
| 4 | Warum Grund und Boden so wertvoll ist | Boden ist nicht vermehrbar; Lage, Rente, Ricardo | Landschaftsgemälde, Grenzsteine, Vermesser-Skizzen |
| 5 | Wem gehört eigentlich Deutschland? | Kirche, Adel, Staat, Konzerne, Fonds als Grundbesitzer | Deutschlandkarte als Ölgemälde, Besitzflächen als Skizzen |
| 6 | Wie der Adel sein Vermögen über Jahrhunderte bewahrte | Erstgeburtsrecht, Fideikommiss, Wald und Boden statt Geld | Schloss, Ahnengalerie, Stammbaum-Skizze |
| 7 | Warum die Banken niemals genug Geld haben | Teilreserve, Geldschöpfung durch Kredit | Tresorhalle, Geldscheine, die aus Kreditverträgen „wachsen" |
| 8 | Was passiert, wenn alle gleichzeitig ihr Geld abheben? | Bankrun: 1931, Northern Rock 2007, SVB 2023 | Menschenschlange vor einer Bank im Regen |
| 9 | Warum Inflation die Reichen reicher machen kann | Sachwerte und Schulden gewinnen, Erspartes verliert | Waage: Geldhaufen schrumpft, Haus wächst |
| 10 | Warum die reichsten Menschen kaum Bargeld besitzen | Vermögen = Anteile, Immobilien, Kredite gegen Vermögen | Leeres Portemonnaie vor Firmentürmen |
| 11 | Das schmutzige Geschäft mit dem Leerstand | Warum leere Gebäude sich trotzdem lohnen können | Leere Bürotürme in Nacht und Nebel |
| 12 | Wie man früher ohne Einkommensteuer lebte | Staat finanziert über Zölle, Verbrauchssteuern; Einführung (Preußen 1891, USA 1913) | Zollstation, Kaufleute, Steuerbescheid als Skizze |

Empfehlung für den Piloten: **1 (Astor / New York)** – Familiensaga mit deutschem Bezug,
das 19. Jahrhundert passt perfekt zum Ölgemälde-Stil, keine Markenrechte im Bild,
und die Pointe („Er kaufte Land, bevor die Stadt dort war") ist zugleich die Brücke zu
3, 4 und 5 (Reihe „Boden"). Alternative mit dem stärksten Klickpotenzial: **2 (McDonald's)**.
