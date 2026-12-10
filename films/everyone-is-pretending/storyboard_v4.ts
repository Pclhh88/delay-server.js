/**
 * „Alle tun nur so, als wären sie normal" – Skript v4, Anfang (Festsaal bis Eye of the Beholder).
 *
 * LAYOUTFASSUNG: Zu v4 gibt es noch keine Sprachaufnahme. Die Zeiten sind aus der Textlänge
 * geschätzt (Sprechtempo der alten Aufnahme), der Sprechertext läuft als Lese-Untertitel mit.
 * Sobald die neue voice.mp3 da ist, kommen gemessene Satzzeiten in SPOKEN, die Untertitel fallen weg.
 */
import type { Caption, CameraKey, Film, Framing, Scene } from '../../studio/src/engine/types';

// ───────────── Sprechertext (aus SKRIPT.md, v4) ─────────────
const PARAS: string[] = [
  /*  0 */ 'Schau dir dieses Bild an.',
  /*  1 */ 'Ein Festsaal. Abendgarderobe. Weiße Tischdecken. Alles wirkt geordnet, höflich, beinahe feierlich.',
  /*  2 */ 'Und doch stimmt etwas nicht.',
  /*  3 */ 'Fast alle Männer in diesem Raum tragen dasselbe Gesicht. Keine echten Gesichter, sondern Masken.',
  /*  4 */ 'Nur einer nicht.',
  /*  5 */ 'Und je länger man hinsieht, desto weniger wirken die Maskierten falsch. Stattdessen beginnt der Einzige ohne Maske seltsam zu wirken. Als wäre nicht die Gleichförmigkeit das Unheimliche, sondern die Abweichung davon.',
  /*  6 */ 'Eigentlich müsste er der einzig Normale sein. Aber in diesem Raum ist plötzlich er der Fremdkörper.',
  /*  7 */ 'Achtzehnhundertneunundneunzig malte James Ensor sich selbst, umringt von Masken. Auch er ist der Einzige mit einem eigenen Gesicht. Und auch er wirkt in diesem Gedränge wie der Fremde.',
  /*  8 */ 'Warum?',
  /*  9 */ 'Weil Normalität nichts ist, was aus uns selbst kommt. Normal ist das, worauf sich eine Gruppe stillschweigend einigt.',
  /* 10 */ 'Wenn alle dieselbe Maske tragen, wird nicht die Maske verdächtig. Sondern das Gesicht.',
  /* 11 */ 'Und vielleicht beginnt genau so ein großer Teil unseres sozialen Lebens. Menschen schauen einander an, übernehmen Tonfall, Haltung, Mimik, Urteile, und nennen das dann normal.',
  /* 12 */ 'Nicht weil irgendjemand wirklich weiß, wie man sein soll. Sondern weil jeder es bei den anderen vermutet.',
  /* 13 */ 'Du kennst diesen Moment. Du betrittst einen Raum voller Fremder, und für ein paar Sekunden tust du nichts, außer zu beobachten. Wie laut man hier spricht. Wann man lacht. Wie nah man beieinandersteht. Erst dann bewegst du dich.',
  /* 14 */ 'Wir lesen die Regeln aus den Gesichtern der anderen ab.',
  /* 15 */ 'Neunzehnhundertsechzig erzählte The Twilight Zone von einer Frau, die sich operieren lässt, um endlich auszusehen wie alle anderen. Was unter ihren Verbänden zum Vorschein kommt, muss man nicht erklären. Man muss nur sehen, wie die anderen darauf reagieren.',
  /* 16 */ 'Schönheit, Hässlichkeit, Normalität. Nichts davon steckt im Gesicht selbst. Es steckt in den Augen derer, die hinsehen.',
  /* 17 */ 'Nur haben diese Augen einen blinden Fleck. Die Gesichter der anderen zeigen nicht, was in ihnen vorgeht. Sie zeigen nur, was sie für angemessen halten.',
];

// ───────────── Geschätztes Timing ─────────────
const CPS = 16.5;      // Zeichen pro Sekunde (gemessen an der alten Aufnahme)
const SENT_GAP = 0.3;  // Pause zwischen Sätzen
const PARA_GAP = 0.6;  // Pause zwischen Absätzen
const LEAD = 2.0;      // Bild steht, bevor die Stimme beginnt

/** Bewusste Stillen nach Absatz i (s), zusätzlich zur Absatzpause. */
const PAUSE: Record<number, number> = { 0: 1.0, 2: 0.4, 4: 1.8, 6: 0.6, 8: 0.8, 10: 0.6, 14: 0.8, 16: 0.4 };

/** Twilight-Zone-Ausschnitte (Quellzeiten in s). */
const TZ1_LEN = 11.3;          // Verbände werden aufgeschnitten
const TZ2A = [0, 3.4] as const; // ihr Gesicht
const TZ2B = [5.0, 20.4] as const; // Flucht, Arzt und Schwester

type Sent = { text: string; para: number; t: number; end: number };
const SENTS: Sent[] = [];
const PSTART: number[] = [];
const PEND: number[] = [];
{
  let t = LEAD;
  PARAS.forEach((p, i) => {
    PSTART[i] = t;
    p.split(/(?<=[.?!])\s+/).forEach((s, k) => {
      if (k) t += SENT_GAP;
      const d = s.length / CPS;
      SENTS.push({ text: s, para: i, t, end: t + d });
      t += d;
    });
    PEND[i] = t;
    t += PARA_GAP + (PAUSE[i] ?? 0);
    if (i === 15) {
      // Nach „… darauf reagieren." läuft die Reaktion im Original weiter, die Stimme schweigt.
      const freeze = tz().freeze;
      t = Math.max(t, freeze + 0.8);
    }
  });
}

/** Zeitpunkt, an dem `frag` gesprochen wird (Satzbeginn + Zeichenanteil). */
function at(frag: string): number {
  const s = SENTS.find((x) => x.text.includes(frag));
  if (!s) throw new Error(`Textstelle nicht gefunden: ${frag}`);
  return s.t + s.text.indexOf(frag) / CPS;
}
/** Ende des Satzes, der `frag` enthält. */
function endOf(frag: string): number {
  const s = SENTS.find((x) => x.text.includes(frag));
  if (!s) throw new Error(`Textstelle nicht gefunden: ${frag}`);
  return s.end;
}
/** Schnittpunkte der Twilight-Zone-Passage. */
function tz() {
  const a = PSTART[15] - 0.6;           // Clip 1 beginnt kurz vor der Stimme
  const b = at('Was unter ihren') + 0.8; // ihr Gesicht
  const c = b + (TZ2A[1] - TZ2A[0]);     // Reaktion der anderen
  const freeze = c + (TZ2B[1] - TZ2B[0]);
  return { a: Math.min(a, b - 1), b, c, freeze };
}

// ───────────── Bildgeometrie ─────────────
const MATTE = '#0b0b0a';
const SIZE = {
  festsaal: [1672, 941], ensor: [877, 1260], friseur: [2576, 1738], haltung: [4000, 3355], tzStill: [1054, 720],
} as const;
/** Ausschnittbreite, bei der das Bild `frac` der Bildhöhe einnimmt (zentriert, mit Matte). */
const printW = (id: keyof typeof SIZE, frac: number) => (1920 * SIZE[id][1]) / (SIZE[id][0] * frac * 1080);
const F = (x: number, y: number, w: number): Framing => ({ x, y, w });

// Szenengrenzen (absolut)
const S_ENSOR = PSTART[7];
const S_FRISEUR = PSTART[9];
const S_HALTUNG = PSTART[11];
const TZ = tz();
const S_STILL = TZ.freeze;
const END = PEND[17] + 2.4;

/** Kamera-Schlüssel mit absoluten Zeiten, relativ zum Szenenbeginn `s0` umgerechnet. */
const keys = (s0: number, ks: [number, Framing][]): CameraKey[] =>
  ks.map(([t, frame], i) => ({ t: Math.max(0, t - s0), frame, ...(i ? { curve: 'drift' as const } : {}) }));

const scenes: Scene[] = [
  {
    id: 'a01-festsaal', kind: 'artwork', asset: 'festsaal', until: S_ENSOR, in: { type: 'fromBlack', dur: 1.5 },
    note: 'Alle tragen dieselbe Maske, einer nicht. Ab „Nur einer nicht." wird sein Kopf rot eingesprüht. Eine durchgehende Fahrt auf ihn zu.',
    layers: [
      { asset: 'rot1', depth: 0, show: [at('Nur einer nicht') + 0.25], fade: 0.45 },
      { asset: 'rot2', depth: 0, show: [at('Nur einer nicht') + 0.75], fade: 0.45 },
      { asset: 'rot3', depth: 0, show: [at('Nur einer nicht') + 1.35], fade: 0.6 },
    ],
    camera: keys(0, [
      [0, F(0.5, 0.5, 1)],
      [at('Und doch'), F(0.5, 0.5, 1)],
      [S_ENSOR, F(0.72, 0.22, 0.46)],
    ]),
  },
  {
    id: 'a02-ensor', kind: 'artwork', asset: 'ensor', matte: MATTE, until: S_FRISEUR,
    note: 'Harter Schnitt. Erst das ganze Gemälde, dann durch die Masken auf sein Gesicht.',
    camera: keys(S_ENSOR, [
      [S_ENSOR, F(0.5, 0.5, printW('ensor', 0.92))],
      [S_ENSOR + 1.2, F(0.5, 0.5, printW('ensor', 0.92))],
      [S_FRISEUR - 0.2, F(0.6, 0.31, 0.74)],
    ]),
  },
  {
    id: 'a03-friseur', kind: 'artwork', asset: 'friseur', until: S_HALTUNG,
    note: '„… worauf sich eine Gruppe stillschweigend einigt." Seitliche Fahrt die Reihe entlang.',
    camera: keys(S_FRISEUR, [
      [S_FRISEUR, F(0.3, 0.42, 0.62)],
      [S_HALTUNG, F(0.67, 0.4, 0.6)],
    ]),
  },
  {
    id: 'a04-haltung', kind: 'artwork', asset: 'haltung', until: TZ.a, fadeToBlack: 0.6,
    note: 'Eine Einstellung, die Kamera gleitet von Detail zu Detail: Gesichter → Hand der Lehrerin → Gläser → ganzes Bild.',
    camera: keys(S_HALTUNG, [
      [S_HALTUNG, F(0.4, 0.38, 0.8)],
      [at('Menschen schauen'), F(0.27, 0.24, 0.42)],
      [endOf('und nennen das dann normal'), F(0.6, 0.23, 0.42)],
      [endOf('Nicht weil irgendjemand'), F(0.72, 0.24, 0.36)],
      [endOf('Sondern weil jeder'), F(0.42, 0.14, 0.62)],
      [endOf('Erst dann bewegst'), F(0.45, 0.4, 1)],
      [TZ.a, F(0.45, 0.33, 0.86)],
    ]),
  },
  {
    id: 'a05-tz-verband', kind: 'video', file: 'assets/fund/tz_eye_1.mp4', source: [1280, 720], crop: [120, 22, 918, 676],
    from: 0, until: TZ.b, in: { type: 'fromBlack', dur: 0.6 }, grow: 0.002,
    note: 'Eye of the Beholder (1960): die Verbände werden aufgeschnitten. Ohne Originalton.',
  },
  {
    id: 'a06-tz-gesicht', kind: 'video', file: 'assets/fund/tz_eye_2.mp4', source: [1280, 720], crop: [100, 0, 1054, 720],
    from: TZ2A[0], until: TZ.c, grow: 0.002,
    note: 'Ihr Gesicht.',
  },
  {
    id: 'a07-tz-reaktion', kind: 'video', file: 'assets/fund/tz_eye_2.mp4', source: [1280, 720], crop: [100, 0, 1054, 720],
    from: TZ2B[0], until: S_STILL,
    note: 'Flucht, dann die Gesichter von Arzt und Schwester. Stimme schweigt, Originalton leise.',
    volume: [[0, 0.08], [endOf('Man muss nur sehen') - TZ.c, 0.08], [endOf('Man muss nur sehen') - TZ.c + 0.8, 0.6],
      [S_STILL - TZ.c - 1.2, 0.6], [S_STILL - TZ.c, 0.15]],
  },
  {
    id: 'a08-tz-standbild', kind: 'artwork', asset: 'tzStill', matte: '#000', until: END, fadeToBlack: 1.8,
    note: 'Letztes Bild der Folge als Standbild, ganz langsam auf die Gesichter.',
    camera: keys(S_STILL, [
      [S_STILL, F(0.5, 0.5, printW('tzStill', 0.86))],
      [END, F(0.56, 0.42, 1.0)],
    ]),
  },
];

const captions: Caption[] = SENTS.map((s) => ({ t: s.t, until: s.end + 0.25, text: s.text }));

const fund = (file: string, brief = '') => ({ file: `assets/fund/${file}`, brief });

export const film: Film = {
  slug: 'everyone-is-pretending',
  id: 'v4-anfang',
  title: 'Alle tun nur so, als wären sie normal – Anfang (v4, Layout)',
  fps: 24,
  width: 1920,
  height: 1080,
  grain: 0.07,
  vignette: 0.2,
  assets: {
    festsaal: fund('00_festsaal.png'),
    rot1: fund('00_festsaal_rot1.png'),
    rot2: fund('00_festsaal_rot2.png'),
    rot3: fund('00_festsaal_rot3.png'),
    ensor: fund('ensor_1899_b.jpg', 'James Ensor, Selbstbildnis mit Masken, 1899'),
    friseur: fund('friseur_trockenhauben.png'),
    haltung: fund('haltungsschule.png'),
    tzStill: fund('tz_eye_standbild.png'),
  },
  scenes,
  audio: [],
  captions,
};
