/**
 * Rendert einen Film (oder eine Szene) nach films/<slug>/output/.
 *   npm run render -- <slug> [--scene s4] [--4k] [--publish]
 * --publish: verweigert, wenn ein benutztes Bild fehlt oder sein Rechtestatus ungeklärt ist.
 */
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { filmDir, flag, loadFilm, loadRights, option, slugArg, usedFiles, ROOT } from './common';
import { browserExecutable } from './browser';

const slug = slugArg();
const scene = option('scene');
const film = await loadFilm(slug);

if (flag('publish')) {
  const rights = loadRights(slug);
  const { images, audio } = usedFiles(film);
  const bad = [
    ...images.filter((i) => !i.exists).map((i) => `${i.file}: fehlt`),
    ...[...images.filter((i) => i.exists).map((i) => i.file), ...audio.filter((a) => a.exists).map((a) => a.file)]
      .filter((f) => !rights[f] || !rights[f].status || rights[f].status === 'ungeklärt')
      .map((f) => `${f}: Rechte ungeklärt oder nicht dokumentiert`),
  ];
  if (bad.length) { console.error('Veröffentlichungs-Rendering verweigert:\n  ' + bad.join('\n  ')); process.exit(1); }
}

const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'studio/src/index.ts'), publicDir: path.join(ROOT, 'films') });
const id = scene ? `${slug}--${scene}` : slug;
const composition = await selectComposition({ serveUrl, id, browserExecutable });
const out = path.join(filmDir(slug), 'output', `${id}${flag('4k') ? '-4k' : ''}.mp4`);
mkdirSync(path.dirname(out), { recursive: true });
let last = -1;
await renderMedia({
  serveUrl, composition, codec: 'h264', outputLocation: out, browserExecutable,
  scale: flag('4k') ? 2 : 1, crf: 16, pixelFormat: 'yuv420p', imageFormat: 'jpeg', jpegQuality: 95,
  audioBitrate: '320k',
  onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; process.stdout.write(`${p * 10}% `); } },
});
console.log(`\n→ ${path.relative(ROOT, out)}`);
