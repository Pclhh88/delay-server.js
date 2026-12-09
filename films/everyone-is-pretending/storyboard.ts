/**
 * Testfilm „Alle tun nur so, als wären sie normal" (~57 s, 16:9, 24 fps).
 *
 * ZEITEN SIND SCHÄTZUNGEN, bis audio/voice.mp3 da ist. Dann:
 *   npm run pauses -- everyone-is-pretending   → listet Sprechpausen mit Zeitstempeln
 * und die `until`-Werte auf die Pausen legen (Schnitt = Ende eines Satzes / Beginn einer Pause).
 *
 * Bildausschnitte (camera.frame) beziehen sich auf das jeweilige Bild: x/y = Mitte als Anteil,
 * w = sichtbare Breite als Anteil. Sie sind Platzhalterwerte, bis die echten Bilder da sind.
 */
import type { Film } from '../../studio/src/engine/types';
import { PALETTES, col, margin } from '../../studio/src/engine/design';

const ed = PALETTES.editorial;

export const film: Film = {
  slug: 'everyone-is-pretending',
  title: 'Alle tun nur so, als wären sie normal',
  fps: 24,
  width: 1920,
  height: 1080,
  grain: 0.07,
  vignette: 0.18,

  assets: {
    raum: { file: 'assets/raum.jpg', brief: 'S1 · Gruppenbild in einem Innenraum, alle posieren ordentlich – ein Detail stimmt nicht.' },
    beobachtung: { file: 'assets/beobachtung.png', brief: 'S2 · Absurde wissenschaftliche Illustration: Köpfe im Profil, Kupferstich, freie Fläche für Blicklinien.' },
    anpassung: { file: 'assets/anpassung.jpg', brief: 'S3 · Breites Bild: alle kopieren dieselbe Geste (Kodachrome oder Gemälde).' },
    dinner: { file: 'assets/dinner.jpg', brief: 'S4 · Dinnergesellschaft, alle lächeln gleich – eine Person blickt in die Kamera.' },
    dinner_person: { file: 'assets/dinner_person.png', brief: 'S4 · optional: die Person, die in die Kamera blickt, freigestellt, passgenau.' },
    menge: { file: 'assets/menge.jpg', brief: 'S6 · Menschenmenge, mehrere Menschen tragen dasselbe Gesicht (Montage).' },
    korridor: { file: 'assets/korridor.jpg', brief: 'S7 · Endloser Korridor identischer Büsten, jede schaut zur nächsten – am Ende ein leerer Sockel.' },
    korridor_vorn: { file: 'assets/korridor_vorn.png', brief: 'S7 · optional: Vordergrund des Korridors, freigestellt, passgenau.' },
  },

  scenes: [
    {
      id: 's1', until: 9.0, kind: 'artwork', asset: 'raum', in: { type: 'fromBlack', dur: 1.0 },
      label: 'Eerie Found Photography / Uncanny Normality',
      note: 'Totale, dann ruhige Fahrt auf das Detail, das nicht stimmt. Schnitt auf „… als die anderen."',
      camera: [
        { t: 0, frame: { x: 0.5, y: 0.5, w: 1 } },
        { t: 2.5, frame: { x: 0.5, y: 0.5, w: 1 } },
        { t: 9.0, frame: { x: 0.64, y: 0.46, w: 0.62 }, curve: 'drift' },
      ],
    },
    {
      id: 's2', until: 16.0, kind: 'artwork', asset: 'beobachtung', matte: ed.paper,
      label: 'Absurde wissenschaftliche Illustration',
      note: 'Fast still. Drei Blicklinien zeichnen sich auf „sprechen / lachen / aufregt".',
      camera: [
        { t: 0, frame: { x: 0.5, y: 0.5, w: 1 } },
        { t: 7, frame: { x: 0.5, y: 0.5, w: 0.94 }, curve: 'drift' },
      ],
      marks: [
        { kind: 'line', points: [[0.30, 0.42], [0.56, 0.40]], t: 2.3, dur: 0.9, width: 1.5 },
        { kind: 'line', points: [[0.56, 0.44], [0.70, 0.62]], t: 3.6, dur: 0.9, width: 1.5 },
        { kind: 'line', points: [[0.68, 0.58], [0.32, 0.47]], t: 4.9, dur: 1.1, width: 1.5 },
      ],
      text: [
        { text: 'Abb. 1 — Gegenseitige Beobachtung', font: 'mono', size: 22, x: col(0), y: 1 - margin.y,
          anchor: 'bottom', uppercase: true, tracking: 0.08, t: 0.6, appear: 'fade' },
      ],
    },
    {
      id: 's3', until: 21.0, kind: 'artwork', asset: 'anpassung',
      label: 'Social Awkwardness / Deadpan',
      note: 'Langsamer seitlicher Schwenk über die Reihe. Harter Schnitt auf das Dinner.',
      camera: [
        { t: 0, frame: { x: 0.40, y: 0.5, w: 0.55 } },
        { t: 5, frame: { x: 0.60, y: 0.5, w: 0.55 }, curve: 'drift' },
      ],
    },
    {
      id: 's4', until: 29.0, kind: 'artwork', asset: 'dinner',
      layers: [{ asset: 'dinner_person', depth: 0.12 }],
      label: 'Uncanny Normality',
      note: '3 s völliger Stillstand. Dann sehr langsame Fahrt auf die Person, die in die Kamera blickt. Harter Schnitt in Stille.',
      camera: [
        { t: 0, frame: { x: 0.5, y: 0.5, w: 1 } },
        { t: 3.0, frame: { x: 0.5, y: 0.5, w: 1 } },
        { t: 8.0, frame: { x: 0.70, y: 0.42, w: 0.62 }, curve: 'drift' },
      ],
    },
    {
      id: 's5', until: 33.0, kind: 'type', background: ed.paper, grain: 0.04,
      label: 'Radical Minimalism / Typografie',
      note: '0,8 s leeres Papier und Stille, dann eine kleine Zeile.',
      text: [
        { text: 'Das Merkwürdige daran?', font: 'serifItalic', size: 64, x: col(3), y: 0.5, anchor: 'middle', t: 0.8, color: ed.ink },
      ],
    },
    {
      id: 's6', until: 40.0, kind: 'artwork', asset: 'menge',
      label: 'Experimentelle Fotomontage',
      note: 'Totale – harter Sprung auf Gesicht A – harter Sprung auf Gesicht B – zurück auf fast Totale, eine feine Linie verbindet beide. Keine Fahrt.',
      camera: [
        { t: 0, frame: { x: 0.5, y: 0.5, w: 1 } },
        { t: 2.6, frame: { x: 0.30, y: 0.42, w: 0.30 }, curve: 'cut' },
        { t: 4.4, frame: { x: 0.71, y: 0.55, w: 0.30 }, curve: 'cut' },
        { t: 5.6, frame: { x: 0.5, y: 0.5, w: 0.9 }, curve: 'cut' },
      ],
      marks: [
        { kind: 'line', points: [[0.30, 0.42], [0.71, 0.55]], t: 5.8, dur: 1.0, color: ed.signal, width: 1.5 },
      ],
    },
    {
      id: 's7', until: 48.5, kind: 'artwork', asset: 'korridor', in: { type: 'dissolve', dur: 0.7 }, fadeToBlack: 1.2,
      layers: [{ asset: 'korridor_vorn', depth: 0.25 }],
      label: 'Impossible Architecture / Klassische Skulptur',
      note: 'Langsame Fahrt in die Tiefe bis zum leeren Sockel. Abblende nach „… für das Original."',
      camera: [
        { t: 0, frame: { x: 0.5, y: 0.52, w: 1 } },
        { t: 8.5, frame: { x: 0.5, y: 0.50, w: 0.5 }, curve: 'drift' },
      ],
    },
    {
      id: 's8', until: 51.5, kind: 'black',
      label: 'Schwarz',
      note: '„Willkommen in der Gesellschaft." über Schwarz.',
    },
    {
      id: 's9', until: 55.5, kind: 'type', background: ed.paper, grain: 0.04,
      label: 'Editorial / Titel',
      text: [
        { text: 'Alle tun nur so,\nals wären sie normal', font: 'serif', size: 96, x: col(1), y: 0.47, anchor: 'bottom', lineHeight: 1.02, color: ed.ink },
        { text: 'I — Die Vorstellung', font: 'mono', size: 22, x: col(1), y: 0.53, uppercase: true, tracking: 0.08, color: ed.stone },
      ],
    },
    { id: 's10', until: 57.5, kind: 'black', label: 'Stille', note: 'Schwarz und Stille. Ende.' },
  ],

  audio: [
    { file: 'audio/voice.mp3' },
    // Optional, sobald vorhanden. Musik setzt an S5 und am Schluss bewusst aus.
    { file: 'audio/musik.mp3', volume: [[0, 0], [1.5, 0.22], [28.6, 0.22], [29.0, 0], [33.0, 0], [34.0, 0.2], [48.0, 0.2], [49.5, 0]] },
    { file: 'audio/raumton.mp3', volume: [[0, 0], [1.0, 0.35], [54.0, 0.35], [55.5, 0]] },
  ],
};
