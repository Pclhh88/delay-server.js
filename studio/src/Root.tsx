import React from 'react';
import { Composition, Folder, staticFile, type CalculateMetadataFunction } from 'remotion';
import { Film, type FilmProps } from './engine/Film';
import { filmDuration, placeScenes, toFrames } from './engine/timeline';
import type { AssetInfo, Film as FilmT } from './engine/types';
import { film as everyone } from '../../films/everyone-is-pretending/storyboard';
import { film as everyoneV4 } from '../../films/everyone-is-pretending/storyboard_v4';

/** Alle Filme. Ein neuer Film = neuer Ordner in films/ + ein Eintrag hier. */
const FILMS: FilmT[] = [everyoneV4, everyone];

/** Prüft beim Öffnen/Rendern, welche Assets vorhanden sind, und liest ihre Pixelmaße. */
async function probe(film: FilmT): Promise<AssetInfo> {
  const info: AssetInfo = {};
  await Promise.all([
    ...Object.entries(film.assets).map(([id, a]) => new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => { info[id] = { width: img.naturalWidth, height: img.naturalHeight, missing: false }; resolve(); };
      img.onerror = () => { info[id] = { width: 0, height: 0, missing: true }; resolve(); };
      img.src = staticFile(`${film.slug}/${a.file}`);
    })),
    ...film.audio.map(async (a) => {
      const ok = await fetch(staticFile(`${film.slug}/${a.file}`), { method: 'HEAD' }).then((r) => r.ok, () => false);
      info[`audio:${a.file}`] = { width: 0, height: 0, missing: !ok };
    }),
  ]);
  return info;
}

const metadata: CalculateMetadataFunction<FilmProps> = async ({ props }) => {
  const assets = await probe(props.film);
  const { fps } = props.film;
  let duration = filmDuration(props.film);
  if (props.only) {
    const p = placeScenes(props.film).find((x) => x.scene.id === props.only)!;
    duration = p.end - p.renderStart;
  }
  return { props: { ...props, assets }, durationInFrames: Math.max(1, toFrames(duration, fps)) };
};

export const Root: React.FC = () => (
  <>
    {FILMS.map((film) => (
      <Folder key={film.id ?? film.slug} name={film.id ?? film.slug}>
        <Composition
          id={film.id ?? film.slug}
          component={Film}
          defaultProps={{ film, assets: {} } as FilmProps}
          calculateMetadata={metadata}
          fps={film.fps} width={film.width} height={film.height} durationInFrames={1}
        />
        <Folder name="Szenen">
          {film.scenes.map((s) => (
            <Composition
              key={s.id}
              id={`${film.id ?? film.slug}--${s.id}`}
              component={Film}
              defaultProps={{ film, assets: {}, only: s.id } as FilmProps}
              calculateMetadata={metadata}
              fps={film.fps} width={film.width} height={film.height} durationInFrames={1}
            />
          ))}
        </Folder>
      </Folder>
    ))}
  </>
);
