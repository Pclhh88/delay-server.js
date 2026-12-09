/**
 * Zeitmodell: Absätze des Sprechertextes → Zeiten im Film.
 *
 * Solange keine voice.mp3 da ist, werden die Absatzzeiten aus der Wortzahl geschätzt
 * (ruhiges ElevenLabs-Tempo). Sobald die MP3 da ist, kommen die gemessenen Zeiten in
 * MEASURED – alle Schnitte wandern automatisch mit.
 *
 * PAUSE_AFTER fügt nach einem Absatz bewusste Stille in den Film ein: Die durchlaufende
 * Sprecheraufnahme wird dafür in Stücke geteilt (Tonspur-Ausschnitte).
 */
import type { AudioTrack } from '../../studio/src/engine/types';
import { BEATS } from './beats';

const WPS = 2.45;   // geschätzte Wörter pro Sekunde
const GAP = 0.55;   // geschätzte Absatzpause in der TTS-Datei
const LEAD = 0.4;   // Stille am Anfang der Datei

/** Gemessene [Beginn, Ende] je Absatz in voice.mp3 (s), null = schätzen.
 *  Gemessen 2026-12-09: Whisper-Transkript je Sprechabschnitt (Stille ≥ 0,25 s), an den Text
 *  angeglichen; vier Absatzgrenzen ohne lange Pause über kurze Stillen (≥ 0,08 s) gesetzt. */
export const MEASURED: [number, number][] | null = [
  [0.0, 2.32], [2.74, 11.55], [12.09, 16.86], [17.38, 20.71], [20.86, 21.98],
  [22.34, 23.93], [24.35, 34.91], [35.45, 43.37], [43.91, 54.85], [55.35, 66.25],
  [66.67, 70.89], [71.5, 76.44], [76.83, 81.4], [81.71, 90.17], [90.8, 94.23],
  [94.57, 108.77], [109.22, 112.26], [112.72, 125.06], [125.76, 130.1], [130.42, 140.18],
  [140.59, 147.05], [147.78, 166.3], [166.81, 171.75], [172.3, 182.85], [183.23, 188.38],
  [188.95, 200.33], [200.96, 208.75], [209.28, 219.85], [220.33, 229.9], [230.36, 236.18],
  [236.67, 241.25], [241.75, 251.47], [252.02, 263.7], [264.11, 272.36], [272.76, 290.63],
  [290.88, 293.24], [293.71, 305.97], [306.43, 315.91], [316.15, 331.06], [331.56, 340.28],
  [340.79, 351.33], [351.62, 356.71], [357.54, 363.38], [363.75, 375.65], [376.05, 379.98],
  [380.8, 394.8], [395.27, 400.67], [401.5, 409.62], [410.15, 419.1], [419.45, 424.93],
  [425.83, 430.52], [430.88, 431.24], [431.75, 441.6], [441.94, 454.1], [454.43, 459.35],
  [460.29, 470.77], [471.01, 484.33], [484.88, 493.76], [494.39, 504.1], [504.68, 509.65],
];

/** Zusätzliche Stille im Film nach Absatz i (s). */
export const PAUSE_AFTER: Record<number, number> = {
  5: 0.8,    // „Also schreibt er auch weiter.“
  7: 0.8,    // Auflösung: die anderen gehören zum Experiment
  13: 1.2,   // ruhige Gesichter
  16: 2.5,   // „… vollkommen normal.“ – Stille
  17: 5.0,   // Titelkarte
  24: 1.5,   // Ende Kapitel I
  32: 1.5,   // Ende Kapitel II
  41: 2.0,   // Gefängnis – Ende Kapitel III
  49: 1.5,   // Ende Kapitel IV
  54: 2.0,   // Ende Kapitel V
  58: 2.0,   // „… aus den Masken entstanden.“
  59: 4.0,   // Schlussfrage – Stille, Ende
};

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

const file: [number, number][] = MEASURED ?? (() => {
  let t = LEAD;
  return BEATS.map((b) => { const s = t; t += words(b) / WPS; const e = t; t += GAP; return [s, e] as [number, number]; });
})();

const offset: number[] = [];
{ let acc = 0; for (let i = 0; i < BEATS.length; i++) { offset.push(acc); acc += PAUSE_AFTER[i] ?? 0; } }

const r = (x: number) => Math.round(x * 100) / 100;

export const T = {
  /** Film-Zeit, zu der Absatz i beginnt. */
  at: (i: number) => r(file[i][0] + offset[i]),
  /** Film-Zeit, zu der Absatz i endet (ohne Pause danach). */
  end: (i: number) => r(file[i][1] + offset[i]),
  /** Punkt innerhalb von Absatz i (0..1). */
  within: (i: number, f: number) => r(file[i][0] + offset[i] + f * (file[i][1] - file[i][0])),
  /** Schnitt nach Absatz i: kurz bevor der nächste Absatz einsetzt (bzw. Filmende). */
  upto: (i: number) => i + 1 < BEATS.length ? r(file[i + 1][0] + offset[i + 1] - 0.2) : T.filmEnd(),
  filmEnd: () => r(file[BEATS.length - 1][1] + offset[BEATS.length - 1] + (PAUSE_AFTER[BEATS.length - 1] ?? 0)),
  /** Sprecherspur, an den Pausen in Stücke geteilt. */
  voice(fileName: string): AudioTrack[] {
    const tracks: AudioTrack[] = [];
    let a = 0;
    for (let i = 0; i < BEATS.length; i++) {
      if (PAUSE_AFTER[i] !== undefined || i === BEATS.length - 1) {
        const from = Math.max(0, file[a][0] - 0.25);
        tracks.push({ file: fileName, from: r(from), to: r(file[i][1] + 0.3), start: r(from + offset[a]) });
        a = i + 1;
      }
    }
    return tracks;
  },
};
