# Übergabe für neue Sitzungen

Sprache mit dem Nutzer: Deutsch.

## Ziel
Wiederverwendbares Produktionssystem für YouTube Shorts im Stil von
`references/Bundeswehr-Kennzeichen.mp4` (nicht nur ein einzelnes Video).
Phasen: 1 Analyse → 2 Rekonstruktion → 3 Abgleich → 4 Template → 5 „Neues Video über: …".

## Stand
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
* Motion-Design-Referenzen „Gossip“ + „Los Borbones“ (Release `referenz-1` in
  `Pclhh88/shorts-factory`) analysiert: `projects/motion-referenzen/analysis/ANALYSE.md`
  (Papier-Collage, auf Zweiern, Übergangskatalog, Remotion-Abbildung). Noch nichts umgesetzt.
  Teil 2 „Podenco Reel“ + „The Drummer“: `ANALYSE_TEIL2.md` (gleiches Studio wie Gossip + Vox-Arbeiten;
  Abgleich aller vier = feste Stilregeln, Abschnitt C).
* Erstes Kanalvideo „Wie Diamanten wertvoll gemacht wurden“ (16:9, 8–9 min, Deutsch, „du“): finale
  Skriptfassung `projects/diamanten/skript/SKRIPT_final.md` (Erzählung ohne Namen/Jahreszahlen, Szenenregie
  direkt nach „Los Borbones": Gestaltungsbibel, Farbcodes, Übergangsbudget); Belege + Bildrechte in
  `FAKTEN_UND_QUELLEN.md`; `SKRIPT_v1.md`/`SKRIPT_v2.md` = Vorfassungen. Noch keine Animation/Assets.
  Testszene 2.1–2.3 (Mine → Land → Zaun → Stille, 39 s) gebaut: `projects/diamanten/remotion/`
  (Assets: `tools/build_assets.py` aus Rohbildern `~/diamanten_raw`; Quellen `public/img/QUELLEN.md`;
  Stimme/Musik = Platzhalter via `tools/tts_placeholder.py` + `tools/build_audio.py`). Rendern:
  `npx remotion render src/index.ts Testszene out/testszene.mp4 --browser-executable=/opt/pw-browsers/chromium_headless_shell`
  (volles Chromium und Google-Fonts-CDN gehen im Render-Browser nicht → Fonts lokal). Wartet auf Abnahme.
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
