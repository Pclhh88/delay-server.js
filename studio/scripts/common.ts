import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { imageSize } from 'image-size';
import type { Film } from '../src/engine/types';

export const ROOT = path.resolve(import.meta.dirname, '..', '..');
export const filmDir = (slug: string) => path.join(ROOT, 'films', slug);

export function slugArg(): string {
  const slug = process.argv.slice(2).find((a) => !a.startsWith('--'));
  if (!slug) { console.error('Bitte Film angeben, z. B.: npm run check -- everyone-is-pretending'); process.exit(1); }
  return slug;
}
export const flag = (name: string) => process.argv.includes(`--${name}`);
export function option(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

export async function loadFilm(slug: string): Promise<Film> {
  const mod = await import(path.join(filmDir(slug), 'storyboard.ts'));
  return mod.film as Film;
}

export type Rights = Record<string, { status?: string; quelle?: string }>;
export function loadRights(slug: string): Rights {
  const p = path.join(filmDir(slug), 'rights.json');
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {};
}

/** Alle Dateien, die der Film tatsächlich benutzt, mit Existenz und Pixelmaßen. */
export function usedFiles(film: Film) {
  const dir = filmDir(film.slug);
  const used = new Set<string>();
  for (const s of film.scenes) if (s.kind === 'artwork') { used.add(s.asset); s.layers?.forEach((l) => used.add(l.asset)); s.overlays?.forEach((o) => used.add(o.asset)); }
  const images = [...used].map((id) => {
    const file = film.assets[id]?.file ?? `(unbekannte Asset-ID ${id})`;
    const abs = path.join(dir, file);
    const exists = existsSync(abs);
    let width = 0, height = 0;
    if (exists) { const d = imageSize(readFileSync(abs)); width = d.width ?? 0; height = d.height ?? 0; }
    return { id, file, exists, width, height };
  });
  const media = [...film.audio.map((a) => a.file), ...film.scenes.flatMap((s) => (s.kind === 'video' ? [s.file] : []))];
  const audio = [...new Set(media)].map((file) => ({ file, exists: existsSync(path.join(dir, file)) }));
  return { images, audio };
}
