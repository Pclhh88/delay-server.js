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

## Themen für Video 1 „Behind the Systems" (2026-12-03)

Prinzip: historische Wurzel (klassische Kunst) + heutige Betroffenheit (Titel). Fakten vor Skript prüfen.

| # | Titel | Historischer Anker | Heute |
|---|---|---|---|
| 1 | Du besitzt nichts – wie der Feudalismus als Abo zurückkommt | Lehnswesen, Zehnt, Pacht | Abos für Software, Autos, Heizung, Musik |
| 2 | Vier Konzerne entscheiden, was dein Essen kostet | Kornwucher, Brotunruhen | Edeka, Rewe, Schwarz, Aldi (~85 % Marktanteil lt. Kartellamt 2014) |
| 3 | Die Zollburgen der Autobahn | Rheinzölle (z. B. Burg Pfalzgrafenstein) | Tank & Rast |
| 4 | Dein Kontostand ist nur ein Versprechen | Londoner Goldschmiede, Bankscheine 17. Jh. | Geldschöpfung, Bankrun SVB 2023 |
| 5 | Jetzt kaufen, später zahlen – der Trick der Nähmaschine | Singer-Ratenkauf 1850er | Klarna, PayPal Später Zahlen |
| 6 | Payback ist kein Geschenk | Rabattmarken um 1900, Rabattgesetz bis 2001 | Kundendaten als Ware |
| 7 | Warum dein Geld schrumpft – und wer zuerst profitiert | Römische Münzverschlechterung (Denar) | Inflation, Cantillon-Effekt |
| 8 | Dein Handy ist ein Spielautomat | Glücksspiel, Skinner-Box | Aufmerksamkeitsökonomie, Apps |
| 9 | Warum Versicherungen fast immer gewinnen | Lloyd's Kaffeehaus 1688 | Prämien, Kleingedrucktes |
| 10 | Wenn Firmen mächtiger werden als Staaten | Ostindien-Kompanie | Tech-Konzerne |

Empfehlung: 1 (kanalprägend, betrifft alle, international übertragbar), dann 2 und 3.

## Stilrichtung NEU: „Übermalte Klassik" (Nutzer-Vorschlag, in Prüfung)

Altered/Defaced Classical Art + Minimalismus: Gemälde alter Meister (gemeinfrei oder
KI im Stil), übermalt mit Spraydose, Marker, Preisschildern; dazu sehr reduzierte Flächen
und Typografie. Pilotthema bleibt Tank & Rast (Autobahn-Monopol).
* Passt inhaltlich: Gemälde = Macht/Reichtum, Übermalen = Entlarven („wer verdient daran").
* Regeln (Vorschlag): Gemälde + max. 1 Signalfarbe + Schwarz/Weiß; viel leere Fläche; ein
  Gedanke pro Bild; Übermalung animiert Strich für Strich; ausgeschnittene Figuren bewegen sich.
* Bildquellen: gemeinfreie Gemälde (Museen mit Open Access: Rijksmuseum, Met, NGA, AIC –
  in dieser Umgebung gesperrt, Nutzer lädt herunter) oder KI im Altmeister-Stil.
* Miniatur-Testszene (`projects/autobahn-test/PROMPTS.md`) damit vorerst zurückgestellt.

## Stilrichtung (Stand 2026-12-03, in Klärung)

Favorit des Nutzers: **Miniaturwelt / Diorama** (Referenz: KI-Diorama einer 1950er-Vorstadt,
goldenes Seitenlicht, Tilt-Shift, Modellautos). Vorschläge dazu:
* Blick ~45° von oben, tiefe goldene Sonne von links, Tilt-Shift, Modellbau-Materialien.
* Animation zwingend: Bilder in Teilen generieren (leere Grundszene + Einzelobjekte in gleicher
  Perspektive/Licht), Stop-Motion-Optik für Figuren, flüssige Kamera, wandernde Schärfe.
* Wirtschaft *in* der Modellwelt erklären: Preisfähnchen, rote Grundstücksschnüre,
  „Hand des Kapitals", Diagramme als Klötze/Münzstapel, gemalter Diorama-Hintergrund.
* Innenräume als aufgeschnittenes Puppenhaus (Cutaway).
* Idee: eine feste fiktive Modellstadt, die über alle Videos wiederkehrt (wiederverwendbare Assets).
* Marken (McDonald's, IKEA): Name im Titel ok, keine Logos/Markenoptik im Bild.

## Themen Runde 5: Wirtschaftsimperien (Nutzer: McDonald's ist ausgelutscht)

Prinzip: **überraschender Inhalt, persönliche Verpackung** im Titel. Fakten vor dem Skript prüfen.

| Titel | Imperium / Wendung | Miniatur |
|---|---|---|
| Warum der Kaffee an der Autobahn so teuer ist | Tank & Rast betreibt fast alle Autobahnraststätten, Sanifair | Autobahn, Raststätte, Bon-Spur |
| Der reichste Deutsche, den du nicht kennst – aber jede Woche bezahlst | Schwarz-Gruppe: Lidl, Kaufland, Müll (PreZero), Cloud | Konzernbaum wächst aus dem Supermarkt |
| Die Familie, die an deinem Müll Milliarden verdient | Rethmann: Remondis, Rhenus, Saria | Mülltonne öffnet sich als Imperium |
| Warum Konzertkarten so teuer sind | CTS Eventim: Tickets + Veranstalter + Hallen | Konzerthalle, jede Station kassiert |
| Wer an deinem Pfand verdient | Pfandschlupf, Discounter mit eigener Flaschenproduktion | Flaschenkreislauf mit Leck |
| Die Kaffeefirma, der auch deine Nivea gehört | Tchibo-Familie hält Mehrheit an Beiersdorf | Kaffeebohne wird zur Cremedose |
| Warum deine Brille so teuer ist | EssilorLuxottica (in Englisch schon oft behandelt) | Brillenladen-Fassaden, ein Besitzer |
| Dein Vermieter ist ein Börsenkonzern | Vonovia, größter Vermieter Deutschlands | Häuserblock an Börsenfäden |
| Wie man mit Schrauben Milliarden macht | Würth, Künzelsau | Schraube wird zum Firmenturm |
| Warum du vielleicht Pacht an die Kirche zahlst | Kirche als Grundbesitzer, Erbbaurecht | Haus angehoben, Boden gehört der Kirche |

## Themen-Kriterium (Nutzer, 2026-12-03)

Jedes Video muss einen von zwei Gedanken auslösen:
**„Das betrifft mich"** oder **„Darüber habe ich nie nachgedacht – will ich wissen"**.
Schwerpunkt Immobilien (gut als Miniatur darstellbar), sonst Wirtschaft mit guter Monetarisierung.

| Titel | Auslöser | Miniatur-Idee |
|---|---|---|
| **Wohin deine Miete wirklich fließt** (Pilot-Empfehlung) | betrifft mich + nie nachgedacht | Eine Münze verlässt die Wohnung und reist durch die Modellstadt: Vermieter, Bank, Grundsteuer, Fonds, Anleger |
| Warum sich Normalverdiener kein Haus mehr leisten können | betrifft mich | Gleiches Haus 1980 vs. heute, Gehaltsstapel vs. Preisstapel |
| Kaufen oder mieten? Die Rechnung, die dir keiner zeigt | betrifft mich | Zwei Nachbarhäuser, zwei Leben im Zeitraffer |
| Warum Neubauten so teuer sind | betrifft mich | Baustelle, jeder Kostenblock als Klotz, der aufs Haus gestapelt wird |
| Was die Bank an deinem Kredit wirklich verdient | betrifft mich | Haus, an dem eine Schnur zur Bank führt, Zinsmünzen rollen |
| Wem gehört die Wohnung, in der du lebst? | betrifft mich + nie nachgedacht | Mietshausblock, Eigentümerfähnchen: Privat, Konzern, Fonds, Kirche |
| Wem gehört der Boden unter deinem Haus? (Erbbaurecht) | nie nachgedacht | Haus wird angehoben, darunter gehört der Boden jemand anderem |
| Warum McDonald's ein Immobilienimperium ist | nie nachgedacht | 1950er-Landstraße, Grundstück abgesteckt |
| Warum Innenstädte leer stehen, obwohl die Mieten hoch bleiben | nie nachgedacht | Einkaufsstraße, Lichter gehen aus, Preisschilder bleiben |
| Wie ein Flughafen Geld verdient | nie nachgedacht | Modellflughafen |
| Warum Tankstellen kaum am Benzin verdienen | nie nachgedacht | Tankstelle im Cutaway, Geld fließt in den Shop |
| Wie eine Immobilienblase platzt | beides | Preisfähnchen steigen, Häuser kippen wie Dominosteine |

## Themen Runde 3 (Nutzer, für Miniaturstil)

| Thema | Eignung Miniatur | Kernidee fürs Bild |
|---|---|---|
| Wie ein Flughafen Geld verdient | sehr hoch | Rollfeld, Flugzeuge, Parkhaus, Shops – Geldströme als Münzspuren |
| Warum Dubai so viele Wolkenkratzer baut | sehr hoch | Wüste wächst im Zeitraffer zur Skyline |
| Wie eine Immobilienblase platzt | sehr hoch | Vorstadt, Preisfähnchen steigen, Häuser kippen wie Dominosteine |
| Warum McDonald's ein Immobilienimperium ist | sehr hoch | 1950er-Landstraße, abgestecktes Grundstück, Restaurant wächst |
| Warum manche Städte aussterben | hoch | Stadt im Zeitraffer: Fabrik schließt, Lichter gehen aus, Natur wächst |
| Warum Supermärkte keine Fenster haben | hoch | Supermarkt als aufgeschnittenes Puppenhaus, Laufwege der Kunden |
| Warum IKEA so günstig verkaufen kann | hoch | Lager, flache Pakete, Lkw, Möbelhaus-Cutaway |
| Warum Deutschland so viele Mieter hat | mittel | zwei Modellstädte im Vergleich (DE vs. andere Länder) |
| Wie Banken Geld erschaffen | mittel (abstrakt) | Modellstadt-Bank, Kredit wird zu Haus, Münzen „entstehen" |
| Warum Versicherungen so profitabel sind | mittel (abstrakt) | viele kleine Münzen fließen in einen Topf, seltene Unfälle |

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
