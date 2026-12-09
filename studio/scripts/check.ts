/**
 * Restraint-Check: technischer Bericht zum Film. Ersetzt nicht das künstlerische Urteil,
 * macht aber sichtbar, wo Bewegung, Übergänge, Auflösung oder Rechte aus dem Ruder laufen.
 *   npm run check -- <slug>
 */
import { framingAt } from '../src/engine/camera';
import { FONTS } from '../src/engine/design';
import { placeScenes } from '../src/engine/timeline';
import { loadFilm, loadRights, slugArg, usedFiles } from './common';

const film = await loadFilm(slugArg());
const placed = placeScenes(film);
const warn: string[] = [];
const fmt = (s: number) => s.toFixed(1).padStart(5);

console.log(`\n${film.title}  (${film.width}×${film.height}, ${film.fps} fps, ${placed.at(-1)!.end.toFixed(1)} s)\n`);
console.log('Szene   von    bis  Dauer  Übergang       Bewegung  Etikett');
const transitions: Record<string, number> = {};
let stillTime = 0, total = 0;

for (const p of placed) {
  const s = p.scene, len = p.end - p.start;
  const tr = p.index === 0 ? (s.in?.type ?? 'cut') : s.in?.type ?? 'cut';
  transitions[tr] = (transitions[tr] ?? 0) + 1;
  if (s.fadeToBlack) transitions['toBlack'] = (transitions['toBlack'] ?? 0) + 1;

  // Bewegung abtasten (Bildschirmbreiten pro Sekunde; harte Ausschnitt-Sprünge zählen nicht).
  let maxPan = 0, maxZoom = 0, still = 0;
  const dt = 1 / film.fps;
  if (s.kind === 'artwork') {
    for (let t = 0; t < len; t += dt) {
      const a = framingAt(s.camera, t), b = framingAt(s.camera, t + dt);
      const pan = Math.hypot(b.x - a.x, (b.y - a.y) * 9 / 16) / a.w / dt;
      const zoom = Math.abs(Math.log(b.w / a.w)) / dt;
      if (pan > 1 || zoom > 1) continue; // Schnitt innerhalb der Szene
      maxPan = Math.max(maxPan, pan); maxZoom = Math.max(maxZoom, zoom);
      if (pan < 1e-4 && zoom < 1e-4) still += dt;
    }
  } else still = len;
  stillTime += still; total += len;
  const motion = s.kind === 'artwork' ? `${Math.round((1 - still / len) * 100)}%`.padStart(8) : '       –';
  console.log(`${s.id.padEnd(6)}${fmt(p.start)}  ${fmt(p.end)}  ${fmt(len)}  ${tr.padEnd(13)}${motion}  ${s.label ?? ''}`);

  if (maxPan > 0.12) warn.push(`${s.id}: Schwenk ${maxPan.toFixed(2)} Bildbreiten/s – unruhig (Richtwert ≤ 0,12)`);
  if (maxZoom > 0.15) warn.push(`${s.id}: Zoomrate ${maxZoom.toFixed(2)}/s – zu schnell (Richtwert ≤ 0,15)`);
  if (len < 2.5 && s.kind === 'artwork') warn.push(`${s.id}: nur ${len.toFixed(1)} s – reicht die Zeit, das Bild wahrzunehmen?`);
  const fams = new Set((s.text ?? []).map((b) => FONTS[b.font].family));
  if (fams.size > 2) warn.push(`${s.id}: ${fams.size} Schriftfamilien in einer Szene`);
  const prev = placed[p.index - 1]?.scene;
  if (prev && prev.label && prev.label === s.label) warn.push(`${s.id}: gleiche Stilrichtung wie ${prev.id} („${s.label}")`);
}

const n = Object.values(transitions).reduce((a, b) => a + b, 0);
console.log(`\nÜbergänge: ${Object.entries(transitions).map(([k, v]) => `${k} ${v}`).join(', ')}`);
if ((transitions['dissolve'] ?? 0) / n > 0.25) warn.push('Mehr als ein Viertel Überblendungen – bewusst so?');
console.log(`Stillstand: ${Math.round((stillTime / total) * 100)} % der Laufzeit`);

// Assets: vorhanden? Auflösung reicht für den engsten Ausschnitt?
const rights = loadRights(film.slug);
const { images, audio } = usedFiles(film);
console.log('\nBilder:');
for (const img of images) {
  // w > 1 = Abzug auf Matte: das Bild ist kleiner als die Bildfläche und braucht entsprechend weniger Pixel.
  const minW = Math.min(4, ...film.scenes.flatMap((s) =>
    s.kind === 'artwork' && (s.asset === img.id || s.layers?.some((l) => l.asset === img.id)) ? (s.camera ?? []).map((k) => k.frame.w) : []));
  const need4k = Math.ceil(3840 / minW), needHd = Math.ceil(1920 / minW);
  const r = rights[img.file]?.status ?? 'nicht dokumentiert';
  if (!img.exists) { console.log(`  ✗ ${img.file.padEnd(28)} fehlt  (braucht ≥ ${needHd} px Breite, für 4K ≥ ${need4k})`); continue; }
  const ok = img.width >= need4k ? '4K ok' : img.width >= needHd ? 'nur HD scharf' : 'zu klein';
  console.log(`  ✓ ${img.file.padEnd(28)} ${img.width}×${img.height}  ${ok}  · Rechte: ${r}`);
  if (img.width * 1.25 < needHd) warn.push(`${img.file}: ${img.width} px – engster Ausschnitt braucht ${needHd} px (Kamera weiter weg oder größeres Bild)`);
  if (r === 'nicht dokumentiert' || r === 'ungeklärt') warn.push(`${img.file}: Rechte ${r}`);
}
console.log('Audio:');
for (const a of audio.filter((x, i) => audio.findIndex((y) => y.file === x.file) === i)) console.log(`  ${a.exists ? '✓' : '·'} ${a.file}${a.exists ? '' : '  (noch nicht da – wird übersprungen)'}`);

console.log(warn.length ? `\nHinweise:\n  - ${warn.join('\n  - ')}\n` : '\nKeine Hinweise.\n');
