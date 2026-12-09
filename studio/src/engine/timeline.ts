import type { Film, Scene } from './types';

export type PlacedScene = {
  scene: Scene;
  index: number;
  /** Nomineller Beginn (= Ende der vorherigen Szene), Sekunden. */
  start: number;
  end: number;
  /** Tatsächlicher Renderbeginn (bei Überblendung früher). */
  renderStart: number;
};

/** Legt die Szenen hintereinander. Eine Überblendung beginnt `dur` vor dem nominellen Beginn. */
export function placeScenes(film: Film): PlacedScene[] {
  let prev = 0;
  return film.scenes.map((scene, index) => {
    const start = prev;
    if (scene.until <= start) throw new Error(`Szene ${scene.id}: until (${scene.until}) liegt nicht nach ${start}`);
    prev = scene.until;
    const overlap = scene.in?.type === 'dissolve' && index > 0 ? scene.in.dur : 0;
    return { scene, index, start, end: scene.until, renderStart: start - overlap };
  });
}

export const filmDuration = (film: Film) => film.scenes[film.scenes.length - 1]?.until ?? 1;

export const toFrames = (sec: number, fps: number) => Math.round(sec * fps);
