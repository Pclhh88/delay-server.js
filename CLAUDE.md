# Übergabe für neue Sitzungen

Sprache mit dem Nutzer: Deutsch.

## Ziel
Wiederverwendbares Produktionssystem für YouTube Shorts im Stil von
`references/Bundeswehr-Kennzeichen.mp4` (nicht nur ein einzelnes Video).
Phasen: 1 Analyse → 2 Rekonstruktion → 3 Abgleich → 4 Template → 5 „Neues Video über: …".

## PRIORITÄT: Kunst-Videoessay-Studio (16:9, Deutsch, 24 fps)
* Briefings 01/02 → Konzept `docs/STUDIO_KONZEPT.md`. Entscheidungen des Nutzers (Dez. 2026):
  Shorts-Projekt getrennt, Studio hat Vorrang · Sprache Deutsch · Stimme liefert der Nutzer als
  MP3 (keine TTS), Schnitt richtet sich nach ihr · 24 fps · Schriften für Experimente: Instrument
  Serif, Inter Tight, IBM Plex Mono · Remotion-Lizenz klärt der Nutzer.
* Bildrichtung: Eerie Found Photography, Uncanny Normality, Social Awkwardness, Deadpan
  Surrealism, Fotomontage, absurde Wissenschaftsillustration. ChatGPT recherchiert/wählt/generiert
  Bilder, Nutzer liefert sie; Claude inszeniert (Schnitt, Timing, Kamera, Typo, Ton, Rendering).
  Fehlt ein Bild → Anforderung formulieren, kein Ersatzbild.
* Technik: `studio/` (Remotion, siehe `studio/README.md`), Filme in `films/<slug>/`.
  Testfilm: `films/everyone-is-pretending/` (SKRIPT.md, BILDER.md, storyboard.ts, rights.json).
  **Zielformat: ganzes Video 8–9 Minuten** (kein Kurz-Prototyp mehr – Nutzer will direkt das
  fertige Video sehen). SKRIPT.md = volles Skript (5 Kapitel + Prolog/Schluss, Quellen zu prüfen),
  BILDER.md = Briefing: feste Schlüsselbilder (key_*) + offene Sequenzen (Found Photography zuerst, Fundstücke dürfen Motive ersetzen; Bilder müssen den Text nicht wörtlich zeigen). storyboard.ts deckt bisher nur den Prolog ab → nach Lieferung von
  voice.mp3 + Bildern auf das ganze Video ausbauen (Zeiten aus `npm run pauses`).
* Kein Template-Ausbau, keine Automatisierung über das hinaus, was dieses Video braucht.
* Die Shorts-Stilregeln (`docs/STYLE_GUIDE.md`) gelten **nicht** für das Studio.

## Stand Shorts-System
* Phasen 1–3 **komplett erledigt** (ganzes Video, 0–50,5 s), siehe
  `projects/bundeswehr-kennzeichen/README.md`. Nicht neu nachbauen.
* Messungen/Assets: `reconstruction/build_proxies.py` (0–20 s), `build_part2.py` (20–40 s),
  `build_part3.py` (40–50,5 s); Timeline: `build_timeline.py` + `timeline_part2.py` +
  `timeline_part3.py` → `timeline.json`.
* Sprechertext + Tonfall/Bauplan für neue Skripte:
  `projects/bundeswehr-kennzeichen/analysis/SPRECHERTEXT.md`.
* Referenz 2 `references/Burj-Khalifa.mp4` ausgewertet (nicht nachgebaut):
  `projects/burj-khalifa/analysis/` (Sprechertext, Untertitel). Vergleich beider Videos =
  feste Stilregeln: Abschnitt „Abgleich mit Referenz 2" in `docs/STYLE_GUIDE.md`.
* Code: `shortsfactory/` (Renderer, Audio, Analyse-Tools). Doku: `docs/ARCHITECTURE.md`,
  Stilregeln: `docs/STYLE_GUIDE.md`.
* 17 Bild-Assets + Stimme sind Referenz-Platzhalter (aus dem Original geschnitten),
  nicht veröffentlichen – siehe `projects/bundeswehr-kennzeichen/assets/manifest.json`.

## Offene Entscheidungen (beim Nutzer nachfragen)
* Nächster Schritt: Template herauslösen (Phase 4) und Themen-Workflow (Phase 5).
* Stimme für neue Themen: eigene Aufnahme des Nutzers oder TTS-Dienst (hier keiner eingerichtet).
* Bildquellen: freie Fotos / eigene Grafiken; bekannte Memes (Drake, Minecraft) rechtlich heikel.

## Nicht im Git (bei Bedarf neu erzeugen)
* Referenzframes: `ffmpeg -i references/Bundeswehr-Kennzeichen.mp4 -map 0:v:0 projects/bundeswehr-kennzeichen/analysis/frames/f%04d.png`
* Analyse-Modelle (ASR, Stimmtrennung): `tools/setup_models.sh` (+ `pip install sherpa-onnx opencv-python-headless`)
* Netz: HuggingFace und Wikimedia waren in der Umgebung gesperrt; GitHub, PyPI und npm gehen.
