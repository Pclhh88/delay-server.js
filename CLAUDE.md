# Übergabe für neue Sitzungen

Sprache mit dem Nutzer: Deutsch.

## Ziel (neu, ersetzt alles Frühere)
Videos im **Cut-out-Collage-Animationsstil** der Referenzen aus dem Release „referenz-1"
(Repo Pclhh88/shorts-factory, Tag `Referenz`, drei Podenco-Videos) – zu eigenen Themen.
Stilanalyse: `projects/collage-referenzen/analysis/STILANALYSE.md`.
Videos laden: `gh api -H "Accept: application/octet-stream" repos/Pclhh88/shorts-factory/releases/assets/<id> > datei.mp4`
(IDs: `gh api repos/Pclhh88/shorts-factory/releases`). Nicht ins Git legen.

## Altes Projekt – nicht beachten
Bundeswehr-Kennzeichen / Burj Khalifa (`projects/bundeswehr-kennzeichen`, `projects/burj-khalifa`,
`references/`, `docs/STYLE_GUIDE.md`) gehören zum früheren Stil und spielen für das neue Ziel
keine Rolle. Höchstens der Code in `shortsfactory/render` (Keyframe-Renderer) kann als
technische Basis wiederverwendet werden.

## Offene Entscheidungen (beim Nutzer nachfragen)
* Format (9:16 / 16:9 / 1:1) und Länge.
* Nur Musik (wie die Referenzen) oder mit Sprecher.
* Testvideo (~10 s) zu einem Thema, um den Look zu prüfen.

## Hinweise
* Bildquellen: gemeinfreie Fotos (Met Museum, Library of Congress, Internet Archive sind
  erreichbar); Musik lizenzfrei. Nichts aus den Referenzvideos übernehmen.
* Netz: HuggingFace und Wikimedia-Hauptseiten waren gesperrt; GitHub, PyPI und npm gehen.
