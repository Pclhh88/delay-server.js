/**
 * Kontaktabzug: ein Standbild pro Szene (bei 60 % der Szenendauer) als Raster.
 * Prüft, ob einzelne Frames auch als Editorial-Seite funktionieren.
 *   npm run contact -- <slug>
 */
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { placeScenes, toFrames } from '../src/engine/timeline';
import { filmDir, loadFilm, slugArg, ROOT } from './common';
import { browserExecutable } from './browser';

const slug = slugArg();
const film = await loadFilm(slug);
const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'studio/src/index.ts'), publicDir: path.join(ROOT, 'films') });
const composition = await selectComposition({ serveUrl, id: slug, browserExecutable });
const dir = path.join(filmDir(slug), 'output', 'contact');
mkdirSync(dir, { recursive: true });
const files: string[] = [];
for (const p of placeScenes(film)) {
  const frame = toFrames(p.start + (p.end - p.start) * 0.6, film.fps);
  const out = path.join(dir, `${p.scene.id}.jpg`);
  await renderStill({ serveUrl, composition, frame, output: out, browserExecutable, imageFormat: 'jpeg', jpegQuality: 90, scale: 0.5 });
  files.push(out);
  process.stdout.write(`${p.scene.id} `);
}
const cols = 3, rows = Math.ceil(files.length / cols);
const sheet = path.join(filmDir(slug), 'output', 'kontaktabzug.jpg');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]),
  '-filter_complex', `${files.map((_, i) => `[${i}]pad=iw+16:ih+16:8:8:color=0x111111[p${i}]`).join(';')};` +
  `${files.map((_, i) => `[p${i}]`).join('')}concat=n=${files.length}:v=1:a=0,tile=${cols}x${rows}:color=0x111111`,
  '-frames:v', '1',
  '-q:v', '3', sheet]);
console.log(`\n→ ${path.relative(ROOT, sheet)}`);
