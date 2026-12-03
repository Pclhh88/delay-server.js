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

## 10 Themenvorschläge

| # | Thema | Aufhänger | Bühne (Bildidee) |
|---|---|---|---|
| 1 | **Tulpenmanie 1637** – die erste Spekulationsblase | Eine Zwiebel für den Preis eines Grachtenhauses | Holländisches Stillleben, Tulpen als Kulisse, Preiszettel als Skizzen |
| 2 | **Wie die Container die Welt veränderten** | Eine Blechkiste machte Globalisierung möglich | Meer in Öl, Schiff, Wellen, Wolken – Ihre Beispiel-Bühne |
| 3 | **Börsencrash 1929** | Vom Rausch der Zwanziger in die Weltwirtschaftskrise | Wall Street im Regen, fallende Kursskizzen, Menschenmengen |
| 4 | **Hyperinflation 1923** | Brot für 200 Milliarden Mark | Berliner Straße, Schubkarren voller Geldscheine, Banknoten als Ebenen |
| 5 | **Die Südseeblase 1720** – als Isaac Newton sein Vermögen verlor | Selbst ein Genie wurde von der Gier erwischt | Londoner Kaffeehaus, Segelschiffe, Aktienzertifikate |
| 6 | **Die Ostindien-Kompanie** – mächtiger als Staaten | Die erste Aktiengesellschaft hatte eine eigene Armee | Segelflotten, Gewürze, Landkarten-Skizzen |
| 7 | **Die Fugger** – der reichste Mensch der Geschichte | Ein Augsburger Kaufmann finanzierte Kaiser | Renaissance-Kontor, Goldmünzen, Kaiserkrone |
| 8 | **Warum Gold wertvoll ist** | Ein Metall, das man kaum nutzen kann, ist seit 5000 Jahren Geld | Pharaonen, Goldrausch, Tresor – Zeitreise in Ebenen |
| 9 | **Die Finanzkrise 2008** | Wie Hauskredite in Amerika die Welt fast zum Absturz brachten | Vorstadthäuser als Kartenhaus, Bankentürme, Sturm |
| 10 | **Die Erfindung des Papiergelds** | Warum wir bedrucktem Papier vertrauen | Chinesischer Kaiserhof, Druckstöcke, Marco Polo |

Empfehlung für den Piloten: **1 (Tulpenmanie)** – die holländische Malerei des
17. Jahrhunderts *ist* der Ölgemälde-Stil, die Geschichte ist kurz und spannend erzählbar,
und das Thema („Blasen") passt zu aktuellen Börsenthemen. Alternativ **2**, weil die Bühne
(Meer/Schiff/Wellen/Wolken) die Ebenen-Idee am klarsten zeigt.
