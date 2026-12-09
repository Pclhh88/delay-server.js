/**
 * Listet die Sprechpausen der Sprecheraufnahme – Grundlage für die Schnittzeiten (`until`).
 *   npm run pauses -- <slug> [--min 0.35] [--db -38]
 */
import path from 'node:path';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { filmDir, option, slugArg } from './common';

const file = path.join(filmDir(slugArg()), 'audio', 'voice.mp3');
if (!existsSync(file)) { console.error(`Noch keine Sprecheraufnahme: ${file}`); process.exit(1); }
const min = option('min') ?? '0.35', db = option('db') ?? '-38';
const r = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', `silencedetect=noise=${db}dB:d=${min}`, '-f', 'null', '-'], { encoding: 'utf8' });
const starts = [...r.stderr.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
const ends = [...r.stderr.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
const dur = r.stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
console.log('Nr  Pause von   bis    Länge   (Schnitt meist am Pausenbeginn + 0,1–0,3 s)');
starts.forEach((s, i) => {
  const [e, d] = ends[i] ?? [NaN, NaN];
  console.log(`${String(i + 1).padStart(2)}   ${s.toFixed(2).padStart(7)}  ${e.toFixed(2).padStart(6)}  ${d.toFixed(2).padStart(5)} s`);
});
if (dur) console.log(`\nLänge der Aufnahme: ${(+dur[1] * 3600 + +dur[2] * 60 + +dur[3]).toFixed(2)} s`);
