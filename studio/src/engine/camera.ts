import { CURVES } from './design';
import type { CameraKey, Framing } from './types';

const FULL: Framing = { x: 0.5, y: 0.5, w: 1 };

/** Ausschnitt zur Zeit t (s, relativ zur Szene). Zoom wird logarithmisch interpoliert,
 *  damit eine Fahrt gleichmäßig wirkt (gleiche Vergrößerung pro Zeit). */
export function framingAt(keys: CameraKey[] | undefined, t: number): Framing {
  if (!keys || keys.length === 0) return FULL;
  if (t <= keys[0].t) return keys[0].frame;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t < b.t) {
      const curve = b.curve ?? 'drift';
      if (curve === 'cut') return a.frame;
      const p = CURVES[curve]((t - a.t) / (b.t - a.t));
      return {
        x: a.frame.x + (b.frame.x - a.frame.x) * p,
        y: a.frame.y + (b.frame.y - a.frame.y) * p,
        w: Math.exp(Math.log(a.frame.w) + (Math.log(b.frame.w) - Math.log(a.frame.w)) * p),
      };
    }
  }
  return keys[keys.length - 1].frame;
}

/** Ebene vor der Bildebene: bewegt sich um (1+depth) stärker als die Kamera → Parallaxe. */
export function parallax(f: Framing, origin: Framing, depth: number): Framing {
  const k = 1 + depth;
  return {
    x: origin.x + (f.x - origin.x) * k,
    y: origin.y + (f.y - origin.y) * k,
    w: origin.w * Math.pow(f.w / origin.w, k),
  };
}

export type Transform = { s: number; tx: number; ty: number };

/** Rechnet einen Ausschnitt in eine Transformation des Bildes (Pixel W×H) auf die Bildfläche
 *  (VW×VH) um. Der Ausschnitt wird so begrenzt, dass nie über den Bildrand hinaus gezeigt wird
 *  (außer das Bild ist schmaler/flacher als der Ausschnitt – dann zentriert, mit Matte). */
export function toTransform(f: Framing, W: number, H: number, VW: number, VH: number): Transform {
  const s = VW / (f.w * W);
  const halfW = VW / s / 2, halfH = VH / s / 2;
  const clamp = (c: number, half: number, size: number) =>
    half * 2 >= size ? size / 2 : Math.min(Math.max(c, half), size - half);
  const cx = clamp(f.x * W, halfW, W);
  const cy = clamp(f.y * H, halfH, H);
  return { s, tx: VW / 2 - cx * s, ty: VH / 2 - cy * s };
}
