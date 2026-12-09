/**
 * „Alle tun nur so, als wären sie normal" – ganzes Video (~8,5–9,5 min, 16:9, 24 fps).
 *
 * Alle Schnitte hängen an den Absätzen des Sprechertextes (beats.ts) über T (timing.ts).
 * Solange audio/voice.mp3 fehlt, sind die Zeiten geschätzt; mit den gemessenen Zeiten in
 * timing.ts → MEASURED wandert der ganze Schnitt automatisch mit.
 *
 * Bildlogik:
 *  - Fundstücke (assets/fund/) sind meist ~1100 px breit. Sie stehen deshalb als „Abzug"
 *    auf dunklem Grund (ca. 80 % Bildhöhe ≈ native Auflösung) und werden nur leicht
 *    herangeholt. Die großen Kodachromes laufen randlos.
 *  - Fehlende Bilder erscheinen als beschrifteter Platzhalter (Briefing im Asset).
 *  - Keine Rotation, keine Federn. Bewegung nur drift/settle, sehr langsam.
 */
import type { CameraKey, Film, Framing, Scene, TextBlock } from '../../studio/src/engine/types';
import { col, margin } from '../../studio/src/engine/design';
import { T } from './timing';

const MATTE = '#0d0d0c';
const LIGHT = '#EDE6D9';
const DIM = '#8C877E';

/** Pixelmaße der gelieferten Fundstücke (für die Abzug-Darstellung). */
const SIZE: Record<string, [number, number]> = {
  babymasken: [1147, 860], ball: [1286, 860], dinner_familie: [2515, 1737], dinner_weiss: [2541, 1647],
  disco_bank: [1200, 800], familie_rund: [1024, 695], flasche: [1273, 860], kissen: [1024, 1280],
  maskengruppe: [1147, 860], party_knaeuel: [768, 766], schweinemasken: [1318, 860], smog_strasse: [1147, 860],
  tanz_blick: [1024, 1033], tanzpaar_kinder: [1024, 1023], tuecher: [1075, 860], vorstadtparty: [1276, 860],
};

/** Ausschnittbreite, bei der das Bild `frac` der Bildhöhe einnimmt (zentriert, mit Matte). */
const print = (id: string, frac = 0.8): number => {
  const [w, h] = SIZE[id];
  return (1920 * h) / (w * frac * 1080);
};
const P = (id: string, frac = 0.8): Framing => ({ x: 0.5, y: 0.5, w: print(id, frac) });

/** Ruhiges Heranholen eines Abzugs: frac a → b über die ganze Szene. */
const push = (id: string, dur: number, a = 0.8, b = 0.86, hold = 0): CameraKey[] => [
  { t: 0, frame: P(id, a) },
  ...(hold ? [{ t: hold, frame: P(id, a) }] : []),
  { t: dur, frame: P(id, b), curve: 'drift' as const },
];

/** Kapitelzeile, unten links, hell, blendet ein und aus. */
const chapter = (s: string): TextBlock => ({
  text: s, font: 'mono', size: 22, x: col(0), y: 1 - margin.y, anchor: 'bottom',
  uppercase: true, tracking: 0.1, color: LIGHT, t: 0.8, until: 5.0, appear: 'fade',
});

/** Zahl/Satz auf dunklem Grund. */
const fig = (text: string, t: number, y: number, size = 120, font: TextBlock['font'] = 'serif', color = LIGHT): TextBlock => ({
  text, font, size, x: col(2), y, anchor: 'middle', color, t, appear: 'fade',
});

// Fundstücke (vom Nutzer geliefert)
const fund = (id: string, ext = 'jpg', brief = '') => ({ file: `assets/fund/${id}.${ext}`, brief });

// Platzhalter-Briefings (aus BILDER.md, gekürzt)
const need = (file: string, brief: string) => ({ file: `assets/${file}`, brief });

const ICH_TEILE = Array.from({ length: 15 }, (_, i) => `key_ich_teil${String(i + 1).padStart(2, '0')}`);

const assets: Film['assets'] = {
  // --- Fundstücke ---
  smog_strasse: fund('smog_strasse', 'jpg', 'Straße im Smog, ein Mann mit Gasmaske, alle anderen gehen weiter.'),
  dinner_familie: fund('dinner_familie', 'png', 'Kodachrome-Familientisch, alle schauen still in die Kamera.'),
  dinner_weiss: fund('dinner_weiss', 'png', 'Kodachrome-Dinner, eine Frau vorn blickt direkt in die Kamera.'),
  disco_bank: fund('disco_bank', 'jpg', 'Leerer Tanzsaal, Menschen nebeneinander auf einer Bank, jeder für sich.'),
  vorstadtparty: fund('vorstadtparty', 'jpg', 'Vorstadtparty, zwei posieren, dahinter tanzt man.'),
  party_knaeuel: fund('party_knaeuel', 'jpg', 'Dichtes Party-Knäuel, alle lachen, Blitzlicht.'),
  tuecher: fund('tuecher', 'jpg', 'Vier Menschen mit weißen Tüchern über dem Kopf an einem Tisch.'),
  familie_rund: fund('familie_rund', 'jpg', 'Große Familie am runden Tisch, alle drehen sich zur Kamera.'),
  flasche: fund('flasche', 'jpg', 'Tischrunde, Flasche, Kerze, eine Frau schaut direkt in die Kamera.'),
  ball: fund('ball', 'jpg', 'Ball, Paare tanzen, im Hintergrund eine Frau, die nur schaut.'),
  schweinemasken: fund('schweinemasken', 'jpg', 'Feier, zwei Gäste in Tiermasken zwischen lächelnden Menschen.'),
  tanz_blick: fund('tanz_blick', 'jpg', 'Tanzende, eine Frau schaut über die Schulter des Partners zur Kamera.'),
  tanzpaar_kinder: fund('tanzpaar_kinder', 'jpg', 'Zwei Kinder im leeren Tanzsaal, erstarrte Wettkampfpose.'),
  maskengruppe: fund('maskengruppe', 'jpg', 'Maskenball-Gruppe, ein Mann ohne Maske, dessen Gesicht selbst wie eine wirkt.'),
  kissen: fund('kissen', 'jpg', 'Zwei Menschen mit Kissenbezügen über den Köpfen, Spitzentisch.'),
  babymasken: fund('babymasken', 'jpg', 'Feier, Erwachsene halten sich Kindergesichter vor das Gesicht.'),

  // --- Schlüsselbilder (fehlen noch) ---
  key_rauch_01: need('key_rauch_01.jpg', 'Versuchsraum späte 1960er: drei junge Männer schreiben, Lüftungsgitter. Gleiche Perspektive für 01–05.'),
  key_rauch_02: need('key_rauch_02.jpg', 'Wie 01, erster dünner Rauch am Gitter.'),
  key_rauch_03: need('key_rauch_03.jpg', 'Wie 01, einer schaut zu den anderen, die weiterschreiben.'),
  key_rauch_04: need('key_rauch_04.jpg', 'Wie 01, Luft grau, alle drei schreiben weiter.'),
  key_rauch_05: need('key_rauch_05.jpg', 'Wie 01, fast nur noch Rauch, Umrisse.'),
  key_rauch_ebene: need('key_rauch_ebene.png', 'Passgenaue Rauch-Ebene (transparent) zu key_rauch_01.'),
  key_korridor: need('key_korridor.jpg', 'Endlose Reihe identischer Büsten, jede der nächsten zugewandt, am Ende ein leerer Sockel.'),
  key_vorderbuehne: need('key_vorderbuehne.jpg', '1950er-Wohnzimmer als Theaterkulisse, Familie perfekt arrangiert.'),
  key_hinterbuehne: need('key_hinterbuehne.jpg', 'Dieselbe Kulisse von hinten, Latten, Familie erschöpft. Gleiche Pixelmaße.'),
  key_kopierkette: need('key_kopierkette.jpg', 'Reihe von Malern, jeder malt den vor sich; der Erste vor leerer Leinwand.'),
  key_gitter: need('key_gitter.jpg', 'Ein Mensch poliert von innen sorgfältig die Gitterstäbe seiner Zelle.'),
  key_kopf_saal: need('key_kopf_saal.png', 'Anatomischer Kupferstich, Kopf im Querschnitt, darin ein voll besetzter Zuschauersaal.'),
  key_wohnzimmer: need('key_wohnzimmer.jpg', 'Person allein auf dem Sofa, davor in Stuhlreihen ein stilles Publikum.'),
  key_ich_basis: need('key_ich_basis.png', 'Leerer Kopfumriss auf Papier – Grundbild für das „Ich" aus 15 Fragmenten.'),
  ...Object.fromEntries(ICH_TEILE.map((id, i) => [id, need(`${id}.png`, `Ich-Fragment ${i + 1}/15, passgenau zu key_ich_basis.`)])),

  // --- offene Sequenzen (fehlen noch; dürfen durch Fundstücke ersetzt werden) ---
  b_01: need('b_01.jpg', 'Großer Raum, hundert Menschen – Gruppenfoto/Formation, ein Detail stimmt nicht.'),
  b_02: need('b_02.jpg', 'Menschen, die einander beobachten – Blicke kreuz und quer.'),
  k1_01: need('k1_01.jpg', 'Kontaktabzug: viele misslungene Aufnahmen und eine perfekte („Rohfassung / Premiere").'),
  k1_02: need('k1_02.jpg', 'Menschen nebeneinander, jeder für sich – Einsamkeit unter vielen.'),
  k1_03: need('k1_03.jpg', 'Publikum mit identischem Ausdruck.'),
  k2_01: need('k2_01.jpg', 'Benimmschule / Etikette-Kurs, alle üben dieselbe Haltung.'),
  k2_02: need('k2_02.jpg', '„Des Kaisers neue Kleider", gemeinfreie Illustration (z. B. Pedersen 1849).'),
  k2_03: need('k2_03.jpg', 'Applaus für eine leere Bühne.'),
  k3_01: need('k3_01.jpg', 'Weinprobe, alle schauen gleich.'),
  k3_02: need('k3_02.jpg', 'Radikal minimal: drei identische Gläser auf leerer Fläche.'),
  k3_03: need('k3_03.jpg', 'Tischrunde, die sich gemeinsam einer Person zuwendet.'),
  k3_04: need('k3_04.jpg', 'Panopticon-Grundriss (Bentham/Reveley 1791) oder Fenster voller Gesichter.'),
  k4_01: need('k4_01.jpg', 'Porträt derselben Person, Semesterbeginn (Paar mit k4_02).'),
  k4_02: need('k4_02.jpg', 'Dieselbe Person im Dezember, mit dem Ausdruck der Gruppe.'),
  k4_03: need('k4_03.jpg', 'Kellner/Berufsrolle mit eingeübter Haltung, Pariser Café.'),
  k4_04: need('k4_04.jpg', 'Spiegel, in dem andere zu sehen sind.'),
  k4_05: need('k4_05.jpg', 'Gesicht aus Fragmenten / Skulptur mit Maske ihres eigenen Gesichts.'),
  k5_01: need('k5_01.jpg', 'Leeres Theater oder leerer Saal, eine einzelne Person.'),
};

const scenes: Scene[] = [
  // ───────────── PROLOG: DER VERRAUCHTE RAUM ─────────────
  {
    id: 'p01-ort', kind: 'black', until: T.upto(0), label: 'Schwarz / Ort',
    text: [{ text: 'Columbia University · New York · 1968', font: 'mono', size: 22, x: 0.5, y: 0.5, align: 'center',
      anchor: 'middle', uppercase: true, tracking: 0.12, color: LIGHT, t: 0.5, appear: 'fade' }],
  },
  {
    id: 'p02-raum', kind: 'artwork', asset: 'key_rauch_01', until: T.upto(1), in: { type: 'fromBlack', dur: 1.0 },
    label: 'key_rauchraum', note: 'Totale, fast still. Fragebögen, Gitter.',
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 9, frame: { x: 0.5, y: 0.5, w: 0.94 } }],
  },
  {
    id: 'p03-rauch', kind: 'artwork', asset: 'key_rauch_02', until: T.upto(2), in: { type: 'dissolve', dur: 0.6 },
    layers: [{ asset: 'key_rauch_ebene', depth: 0.06, show: [1.5] }],
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 0.94 } }, { t: 6, frame: { x: 0.56, y: 0.45, w: 0.82 } }],
  },
  {
    id: 'p04-blick', kind: 'artwork', asset: 'key_rauch_03', until: T.upto(5),
    note: '„Sie schreiben weiter. / Also schreibt er auch weiter." – danach 0,8 s Stille, Bild steht.',
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 0.82 } }, { t: 10, frame: { x: 0.5, y: 0.5, w: 0.78 } }],
  },
  {
    id: 'p05-grau', kind: 'artwork', asset: 'key_rauch_04', until: T.upto(6), in: { type: 'dissolve', dur: 1.2 },
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 12, frame: { x: 0.5, y: 0.5, w: 0.9 } }],
  },
  {
    id: 'p06-aufloesung', kind: 'artwork', asset: 'key_rauch_05', until: T.upto(7), in: { type: 'dissolve', dur: 1.2 },
    note: '„Die beiden anderen gehören zum Experiment." Stillstand.',
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 0.9 } }],
  },
  {
    id: 'p07-zahlen', kind: 'type', background: MATTE, until: T.upto(8), grain: 0.05,
    label: 'Typografie / Befund',
    text: [
      fig('3 von 4', 0.4, 0.40),
      { text: 'allein im Raum', font: 'mono', size: 22, x: col(2), y: 0.49, uppercase: true, tracking: 0.1, color: DIM, t: 0.9, appear: 'fade' },
      fig('1 von 10', T.within(8, 0.5) - T.upto(7), 0.62),
      { text: 'mit zwei ruhigen Eingeweihten', font: 'mono', size: 22, x: col(2), y: 0.71, uppercase: true, tracking: 0.1, color: DIM,
        t: T.within(8, 0.5) - T.upto(7) + 0.5, appear: 'fade' },
    ],
  },
  {
    id: 'p08-smog', kind: 'artwork', asset: 'smog_strasse', matte: MATTE, until: T.upto(10), in: { type: 'fromBlack', dur: 0.8 },
    label: 'Fundstück', note: 'Erklärungen, Ausreden. Alle gehen weiter, einer trägt eine Gasmaske. Langsam heran.',
    camera: push('smog_strasse', T.upto(10) - T.upto(8), 0.8, 0.95, 2),
  },
  {
    id: 'p09-drei', kind: 'type', background: MATTE, until: T.upto(12), grain: 0.05,
    text: [
      { text: 'Drei echte Teilnehmer.', font: 'serifItalic', size: 64, x: col(2), y: 0.42, anchor: 'middle', color: LIGHT, t: 1.4, appear: 'fade' },
      fig('weniger als 4 von 10', T.at(12) - T.upto(10) + 0.3, 0.58, 96),
    ],
  },
  {
    id: 'p10-gesichter', kind: 'artwork', asset: 'dinner_familie', until: T.upto(13), in: { type: 'fromBlack', dur: 0.6 },
    label: 'Fundstück / Kodachrome', note: '„… sah ruhige Gesichter." Lange still, dann kaum merklich heran.',
    camera: [
      { t: 0, frame: { x: 0.5, y: 0.55, w: 1 } },
      { t: 4, frame: { x: 0.5, y: 0.55, w: 1 } },
      { t: T.upto(13) - T.upto(12), frame: { x: 0.52, y: 0.62, w: 0.78 }, curve: 'drift' },
    ],
  },

  // ───────────── HUNDERT MENSCHEN ─────────────
  {
    id: 'h01-hundert', kind: 'artwork', asset: 'b_01', until: T.upto(14),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }],
  },
  {
    id: 'h02-beobachten', kind: 'artwork', asset: 'b_02', until: T.upto(15), in: { type: 'dissolve', dur: 0.8 },
    camera: [{ t: 0, frame: { x: 0.45, y: 0.5, w: 0.9 } }, { t: 15, frame: { x: 0.55, y: 0.5, w: 0.9 } }],
  },
  {
    id: 'h03-normal', kind: 'artwork', asset: 'dinner_weiss', until: T.upto(16),
    label: 'Fundstück / Kodachrome', note: '„… vollkommen normal." Dann 2,5 s Stille: die Frau vorn schaut uns an.',
    camera: [
      { t: 0, frame: { x: 0.5, y: 0.5, w: 1 } },
      { t: 1.5, frame: { x: 0.5, y: 0.5, w: 1 } },
      { t: T.upto(16) - T.upto(15), frame: { x: 0.6, y: 0.56, w: 0.8 }, curve: 'drift' },
    ],
  },
  {
    id: 'h04-korridor', kind: 'artwork', asset: 'key_korridor', until: T.end(17) + 1.2, fadeToBlack: 1.6,
    in: { type: 'dissolve', dur: 1.0 },
    camera: [{ t: 0, frame: { x: 0.5, y: 0.52, w: 1 } }, { t: 15, frame: { x: 0.5, y: 0.5, w: 0.62 } }],
  },
  {
    id: 'h05-titel', kind: 'type', background: MATTE, until: T.upto(17), grain: 0.05,
    label: 'Titel', note: 'In der Stille.',
    text: [{ text: 'Alle tun nur so,\nals wären sie normal', font: 'serif', size: 96, x: col(1), y: 0.5, anchor: 'middle',
      lineHeight: 1.04, color: LIGHT, t: 0.6, appear: 'fade' }],
    fadeToBlack: 0.8,
  },

  // ───────────── I — DIE VORSTELLUNG ─────────────
  {
    id: 'i01-bank', kind: 'artwork', asset: 'disco_bank', matte: MATTE, until: T.upto(18), in: { type: 'fromBlack', dur: 1.0 },
    label: 'Fundstück', note: '„Du kennst dich von innen." Menschen auf einer Bank, jeder für sich.',
    camera: push('disco_bank', T.upto(18) - T.upto(17)), text: [chapter('I — Die Vorstellung')],
  },
  {
    id: 'i02-vorstadt', kind: 'artwork', asset: 'vorstadtparty', matte: MATTE, until: T.within(19, 0.45),
    note: '„Du siehst, wie sie lächeln."', camera: push('vorstadtparty', T.within(19, 0.45) - T.upto(18), 0.82, 0.88),
  },
  {
    id: 'i03-knaeuel', kind: 'artwork', asset: 'party_knaeuel', matte: MATTE, until: T.upto(19),
    note: 'Dichtes Lachen. Wer davon ist echt?', camera: push('party_knaeuel', T.upto(19) - T.within(19, 0.45), 0.76, 0.8),
  },
  {
    id: 'i04-premiere', kind: 'artwork', asset: 'k1_01', until: T.upto(20),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 6, frame: { x: 0.6, y: 0.55, w: 0.7 } }],
  },
  {
    id: 'i05-studie', kind: 'artwork', asset: 'k1_02', until: T.within(21, 0.55), in: { type: 'dissolve', dur: 0.8 },
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 10, frame: { x: 0.5, y: 0.5, w: 0.9 } }],
  },
  {
    id: 'i06-tuecher', kind: 'artwork', asset: 'tuecher', matte: MATTE, until: T.upto(22),
    label: 'Fundstück', note: 'Einsamkeit, die niemand sieht. „Eine Gruppe, die nur aus Ausnahmen bestand." Fast still.',
    camera: push('tuecher', T.upto(22) - T.within(21, 0.55), 0.8, 0.84),
  },
  {
    id: 'i07-vorne', kind: 'artwork', asset: 'key_vorderbuehne', until: T.within(23, 0.55),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }],
  },
  {
    id: 'i08-hinten', kind: 'artwork', asset: 'key_hinterbuehne', until: T.upto(23), note: 'Harter Schnitt, gleiche Bildaufteilung.',
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 5, frame: { x: 0.5, y: 0.5, w: 0.94 } }],
  },
  {
    id: 'i09-publikum', kind: 'artwork', asset: 'k1_03', until: T.upto(24), fadeToBlack: 1.0,
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 0.9 } }, { t: 8, frame: { x: 0.5, y: 0.5, w: 0.84 } }],
  },

  // ───────────── II — DAS ORIGINAL, DAS ES NIE GAB ─────────────
  {
    id: 'ii01-tisch', kind: 'artwork', asset: 'familie_rund', matte: MATTE, until: T.upto(25), in: { type: 'fromBlack', dur: 1.0 },
    label: 'Fundstück', note: 'Pluralistische Ignoranz: alle drehen sich gleichzeitig zur Kamera.',
    camera: push('familie_rund', T.upto(25) - T.upto(24), 0.72, 0.76), text: [chapter('II — Das Original, das es nie gab')],
  },
  {
    id: 'ii02-norm', kind: 'artwork', asset: 'k2_01', until: T.upto(26),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 8, frame: { x: 0.5, y: 0.5, w: 0.92 } }],
  },
  {
    id: 'ii03-flasche', kind: 'artwork', asset: 'flasche', matte: MATTE, until: T.upto(27),
    label: 'Fundstück', note: 'Princeton, Trinken. Die Frau mit Brille schaut uns an.',
    camera: push('flasche', T.upto(27) - T.upto(26), 0.8, 0.88, 2),
  },
  {
    id: 'ii04-ball', kind: 'artwork', asset: 'ball', matte: MATTE, until: T.upto(29),
    label: 'Fundstück', note: '„… die jeder für die Kultur der anderen hielt." Alle tanzen, hinten eine, die nur zusieht.',
    camera: [
      { t: 0, frame: P('ball', 0.8) },
      { t: 3, frame: P('ball', 0.8) },
      { t: T.upto(29) - T.upto(27), frame: { x: 0.64, y: 0.42, w: 1.25 }, curve: 'drift' },
    ],
  },
  {
    id: 'ii05-kopie', kind: 'artwork', asset: 'key_kopierkette', until: T.upto(30), in: { type: 'dissolve', dur: 0.8 },
    note: '„Jeder kopiert." Seitlich die Reihe entlang bis zur leeren Leinwand.',
    camera: [{ t: 0, frame: { x: 0.6, y: 0.5, w: 0.7 } }, { t: 5, frame: { x: 0.4, y: 0.5, w: 0.7 } }],
  },
  {
    id: 'ii06-kaiser', kind: 'artwork', asset: 'k2_02', until: T.upto(31),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 9, frame: { x: 0.5, y: 0.5, w: 0.9 } }],
  },
  {
    id: 'ii07-applaus', kind: 'artwork', asset: 'k2_03', until: T.upto(32), fadeToBlack: 1.0,
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 14, frame: { x: 0.5, y: 0.45, w: 0.84 } }],
  },

  // ───────────── III — DIE UNSICHTBARE AUTORITÄT ─────────────
  {
    id: 'iii01-wein', kind: 'artwork', asset: 'k3_01', until: T.upto(33), in: { type: 'fromBlack', dur: 1.0 },
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 9, frame: { x: 0.5, y: 0.5, w: 0.92 } }],
    text: [chapter('III — Die unsichtbare Autorität')],
  },
  {
    id: 'iii02-glaeser', kind: 'artwork', asset: 'k3_02', until: T.upto(35),
    note: 'Drei Gläser. Fast still – Platz für den Versuchsaufbau.',
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 20, frame: { x: 0.5, y: 0.5, w: 0.9 } }],
  },
  {
    id: 'iii03-abweichler', kind: 'artwork', asset: 'k3_03', until: T.upto(36),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 13, frame: { x: 0.6, y: 0.5, w: 0.75 } }],
  },
  {
    id: 'iii04-masken', kind: 'artwork', asset: 'schweinemasken', matte: MATTE, until: T.upto(37),
    label: 'Fundstück', note: '„Wer eine Norm nur spielt …" Lächeln neben Tiermasken. Kein Witz – das Bild steht still.',
    camera: push('schweinemasken', T.upto(37) - T.upto(36), 0.8, 0.85),
  },
  {
    id: 'iii05-dreieck', kind: 'artwork', asset: 'key_rauch_01', until: T.upto(38), in: { type: 'fromBlack', dur: 0.8 },
    label: 'Rückblende / Diagramm', note: 'Zuschauer, Vorbild, Kontrolleur: Blicklinien zwischen den drei Köpfen.',
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 16, frame: { x: 0.5, y: 0.5, w: 0.92 } }],
    marks: [
      { kind: 'line', points: [[0.3, 0.42], [0.52, 0.4]], t: 3.0, dur: 1.0, color: LIGHT, width: 1.5 },
      { kind: 'line', points: [[0.52, 0.4], [0.72, 0.44]], t: 7.0, dur: 1.0, color: LIGHT, width: 1.5 },
      { kind: 'line', points: [[0.72, 0.44], [0.3, 0.42]], t: 11.0, dur: 1.2, color: LIGHT, width: 1.5 },
    ],
  },
  {
    id: 'iii06-blick', kind: 'artwork', asset: 'tanz_blick', matte: MATTE, until: T.upto(39),
    label: 'Fundstück', note: '„Jeder Blick, den du fürchtest …" – ihr Blick über die Schulter.',
    camera: [
      { t: 0, frame: P('tanz_blick', 0.8) },
      { t: T.upto(39) - T.upto(38), frame: { x: 0.58, y: 0.6, w: 1.6 }, curve: 'drift' },
    ],
  },
  {
    id: 'iii07-panoptikum', kind: 'artwork', asset: 'k3_04', until: T.upto(40),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 9, frame: { x: 0.5, y: 0.5, w: 0.8 } }],
  },
  {
    id: 'iii08-gitter', kind: 'artwork', asset: 'key_gitter', until: T.upto(41), fadeToBlack: 1.4, in: { type: 'dissolve', dur: 0.8 },
    note: 'Ein Gefängnis, das niemand gebaut hat. Stillstand, dann Abblende.',
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 0.9 } }],
  },

  // ───────────── IV — WENN DIE MASKE ZUM GESICHT WIRD ─────────────
  {
    id: 'iv01-september', kind: 'artwork', asset: 'k4_01', until: T.upto(42), in: { type: 'fromBlack', dur: 1.0 },
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }], text: [chapter('IV — Wenn die Maske zum Gesicht wird')],
  },
  {
    id: 'iv02-dezember', kind: 'artwork', asset: 'k4_02', until: T.upto(44), note: 'Exakt gleicher Ausschnitt wie September – harter Schnitt.',
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 18, frame: { x: 0.5, y: 0.45, w: 0.8 } }],
  },
  {
    id: 'iv03-kellner', kind: 'artwork', asset: 'k4_03', until: T.upto(45),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 13, frame: { x: 0.5, y: 0.5, w: 0.88 } }],
  },
  {
    id: 'iv04-kinder', kind: 'artwork', asset: 'tanzpaar_kinder', matte: MATTE, until: T.upto(46),
    label: 'Fundstück', note: '„Ab wann spielt er nicht mehr?" Kinder in eingeübter Pose. Völlig still.',
    camera: [{ t: 0, frame: P('tanzpaar_kinder', 0.84) }],
  },
  {
    id: 'iv05-spiegel', kind: 'artwork', asset: 'k4_04', until: T.upto(47),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 10, frame: { x: 0.5, y: 0.5, w: 0.9 } }],
  },
  {
    id: 'iv06-gesichter', kind: 'artwork', asset: 'k4_05', until: T.upto(48),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 11, frame: { x: 0.5, y: 0.45, w: 0.8 } }],
  },
  {
    id: 'iv07-maske', kind: 'artwork', asset: 'maskengruppe', matte: MATTE, until: T.upto(49), fadeToBlack: 1.2,
    label: 'Fundstück', note: '„… etwas, mit dem du siehst." Alle maskiert, nur er nicht – und doch wirkt sein Gesicht wie eine Maske.',
    camera: [
      { t: 0, frame: P('maskengruppe', 0.8) },
      { t: 1.5, frame: P('maskengruppe', 0.8) },
      { t: T.upto(49) - T.upto(48), frame: { x: 0.56, y: 0.44, w: 1.35 }, curve: 'drift' },
    ],
  },

  // ───────────── V — WER BIST DU, WENN NIEMAND ZUSIEHT? ─────────────
  {
    id: 'v01-leer', kind: 'artwork', asset: 'k5_01', until: T.upto(51), in: { type: 'fromBlack', dur: 1.2 },
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 6, frame: { x: 0.5, y: 0.5, w: 0.95 } }],
    text: [chapter('V — Wer bist du, wenn niemand zusieht?')],
  },
  {
    id: 'v02-kissen', kind: 'artwork', asset: 'kissen', matte: MATTE, until: T.upto(52),
    label: 'Fundstück', note: '„Du erklärst dich. Du rechtfertigst dich." Zwei verhüllte Köpfe im Gespräch.',
    camera: push('kissen', T.upto(52) - T.upto(51), 0.84, 0.9),
  },
  {
    id: 'v03-kopf', kind: 'artwork', asset: 'key_kopf_saal', until: T.upto(53), in: { type: 'dissolve', dur: 0.8 },
    note: 'Generalisierter Anderer. Heran in den Saal im Kopf.',
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: 12, frame: { x: 0.5, y: 0.45, w: 0.6 } }],
  },
  {
    id: 'v04-wohnzimmer', kind: 'artwork', asset: 'key_wohnzimmer', until: T.upto(54), fadeToBlack: 1.5,
    note: '„Es zieht bei dir ein." Lange Einstellung, ganz langsam zurück.',
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 0.8 } }, { t: 8, frame: { x: 0.5, y: 0.5, w: 1 } }],
  },

  // ───────────── SCHLUSS ─────────────
  {
    id: 's01-umriss', kind: 'artwork', asset: 'key_ich_basis', until: T.upto(55), in: { type: 'fromBlack', dur: 1.2 },
    note: '„… ein echtes Ich." Nur der leere Umriss.',
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }],
  },
  {
    id: 's02-ich', kind: 'artwork', asset: 'key_ich_basis', until: T.upto(57),
    label: 'Wichtigstes Bild', note: 'Sprache, Schönheit, Moral … – das Gesicht setzt sich aus 15 fremden Fragmenten zusammen.',
    layers: ICH_TEILE.map((asset, i) => ({ asset, depth: 0, show: [0.8 + i * ((T.upto(57) - T.upto(55) - 4) / 15)] as [number] })),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.5, w: 1 } }, { t: T.upto(57) - T.upto(55), frame: { x: 0.5, y: 0.48, w: 0.86 } }],
  },
  {
    id: 's03-masken', kind: 'artwork', asset: 'babymasken', matte: MATTE, until: T.upto(58),
    label: 'Fundstück', note: '„… aus den Masken entstanden." Gesichter vor Gesichtern. Danach 2 s Stille auf dem Bild.',
    camera: push('babymasken', T.upto(58) - T.upto(57), 0.8, 0.88, 1.5),
  },
  {
    id: 's04-aufloesung', kind: 'artwork', asset: 'key_ich_basis', until: T.end(59) + 2.6, fadeToBlack: 1.6,
    in: { type: 'dissolve', dur: 1.0 },
    note: '„Wer genau wäre dann noch übrig?" Die Fragmente verschwinden eins nach dem anderen.',
    layers: ICH_TEILE.map((asset, i) => ({ asset, depth: 0, show: [-1, 0.6 + i * ((T.end(59) - T.upto(58)) / 15)] as [number, number] })),
    camera: [{ t: 0, frame: { x: 0.5, y: 0.48, w: 0.86 } }],
  },
  { id: 's05-stille', kind: 'black', until: T.filmEnd(), label: 'Stille', note: 'Schwarz. Kein Outro.' },
];

export const film: Film = {
  slug: 'everyone-is-pretending',
  title: 'Alle tun nur so, als wären sie normal',
  fps: 24,
  width: 1920,
  height: 1080,
  grain: 0.07,
  vignette: 0.2,
  assets,
  scenes,
  audio: [
    ...T.voice('audio/voice.mp3'),
    // Optional, sobald geliefert: Musik setzt im Titel und am Schluss aus, Raumton trägt durch.
    { file: 'audio/musik.mp3', volume: [[0, 0], [3, 0.16], [T.end(17), 0.16], [T.end(17) + 1, 0], [T.upto(17), 0],
      [T.upto(17) + 2, 0.16], [T.end(58), 0.16], [T.end(58) + 2, 0]] },
    { file: 'audio/raumton.mp3', volume: [[0, 0], [1.5, 0.3], [T.filmEnd() - 3, 0.3], [T.filmEnd(), 0]] },
  ],
};
