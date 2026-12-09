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

/** Gemessene [Beginn, Ende] je Absatz in voice.mp3 (s). null = schätzen. */
export const MEASURED: [number, number][] | null = null;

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
