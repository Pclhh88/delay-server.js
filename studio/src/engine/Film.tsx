import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/inter-tight/400.css';
import '@fontsource/inter-tight/500.css';
import '@fontsource/ibm-plex-mono/400.css';
import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill, Html5Audio, Img, Sequence, continueRender, delayRender, interpolate,
  staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import { framingAt, parallax, toTransform } from './camera';
import { CURVES, FONTS, TEXT_FADE } from './design';
import { placeScenes, toFrames, type PlacedScene } from './timeline';
import type { ArtworkScene, AssetInfo, AudioTrack, Film as FilmT, Mark, Scene, TextBlock } from './types';

export type FilmProps = { film: FilmT; assets: AssetInfo; only?: string };

const src = (film: FilmT, file: string) => staticFile(`${film.slug}/${file}`);

/** Wartet, bis die drei Schriften geladen sind, damit kein Frame mit Ersatzschrift entsteht. */
function useFonts() {
  const [handle] = useState(() => delayRender('Schriften laden'));
  useEffect(() => {
    Promise.all(
      Object.values(FONTS).map((f) => document.fonts.load(`${f.style} ${f.weight} 40px "${f.family}"`)),
    ).then(() => continueRender(handle));
  }, [handle]);
}

export const Film: React.FC<FilmProps> = ({ film, assets, only }) => {
  useFonts();
  const { fps } = useVideoConfig();
  const placed = placeScenes(film);
  const target = only ? placed.find((p) => p.scene.id === only) : undefined;
  // Einzelszenen-Vorschau: ganzer Film, um den Szenenbeginn verschoben.
  const shift = target ? -toFrames(target.renderStart, fps) : 0;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Sequence from={shift} layout="none">
        {placed.map((p) => (
          <Sequence
            key={p.scene.id}
            from={toFrames(p.renderStart, fps)}
            durationInFrames={toFrames(p.end, fps) - toFrames(p.renderStart, fps)}
            name={`${p.scene.id}${p.scene.label ? ' · ' + p.scene.label : ''}`}
          >
            <SceneView p={p} film={film} assets={assets} />
          </Sequence>
        ))}
        {film.audio.map((a, i) => <Track key={i} film={film} track={a} missing={assets[`audio:${a.file}`]?.missing} />)}
      </Sequence>
    </AbsoluteFill>
  );
};

const Track: React.FC<{ film: FilmT; track: AudioTrack; missing?: boolean }> = ({ film, track, missing }) => {
  const { fps } = useVideoConfig();
  if (missing) return null;
  const start = track.start ?? 0;
  const env = track.volume;
  return (
    <Sequence from={toFrames(start, fps)} layout="none" name={`Audio ${track.file}${track.from !== undefined ? ` ${track.from.toFixed(1)}–${track.to?.toFixed(1) ?? ''}` : ''}`}>
      <Html5Audio
        src={src(film, track.file)}
        trimBefore={track.from !== undefined ? toFrames(track.from, fps) : undefined}
        durationInFrames={track.to !== undefined ? toFrames(track.to - (track.from ?? 0), fps) : undefined}
        volume={(f) => {
          if (!env || env.length === 0) return 1;
          const t = start + f / fps;
          return interpolate(t, env.map((e) => e[0]), env.map((e) => e[1]), {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          });
        }}
      />
    </Sequence>
  );
};

const SceneView: React.FC<{ p: PlacedScene; film: FilmT; assets: AssetInfo }> = ({ p, film, assets }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = p.scene;
  const t = frame / fps - (p.start - p.renderStart); // Zeit relativ zum nominellen Szenenbeginn
  const len = p.end - p.start;

  let opacity = 1;
  if (s.in?.type === 'dissolve' && p.index > 0) opacity = interpolate(t, [-s.in.dur, 0], [0, 1], clamp);
  let black = 0;
  if (s.in?.type === 'fromBlack') black = interpolate(t, [0, s.in.dur], [1, 0], clamp);
  if (s.fadeToBlack) black = Math.max(black, interpolate(t, [len - s.fadeToBlack, len], [0, 1], clamp));

  const grain = s.grain === false ? 0 : s.grain ?? film.grain ?? 0;
  return (
    <AbsoluteFill style={{ opacity }}>
      <SceneBody scene={s} t={t} film={film} assets={assets} />
      {s.text?.map((b, i) => <Text key={i} block={b} t={t} />)}
      {film.vignette ? <Vignette amount={film.vignette} /> : null}
      {grain > 0 ? <Grain amount={grain} frame={frame} /> : null}
      {black > 0 ? <AbsoluteFill style={{ background: '#000', opacity: black }} /> : null}
    </AbsoluteFill>
  );
};

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const SceneBody: React.FC<{ scene: Scene; t: number; film: FilmT; assets: AssetInfo }> = ({ scene, t, film, assets }) => {
  if (scene.kind === 'black') return <AbsoluteFill style={{ background: '#000' }} />;
  if (scene.kind === 'type') return <AbsoluteFill style={{ background: scene.background }} />;
  return <Artwork scene={scene} t={t} film={film} assets={assets} />;
};

const LAYER_FADE = 0.8;

/** Platzhalter-Größe für fehlende Assets (16:9, groß genug für Kamerafahrten). */
const PH = { width: 3840, height: 2160 };

const Artwork: React.FC<{ scene: ArtworkScene; t: number; film: FilmT; assets: AssetInfo }> = ({ scene, t, film, assets }) => {
  const { width: VW, height: VH } = useVideoConfig();
  const info = assets[scene.asset] ?? { ...PH, missing: true };
  const W = info.missing ? PH.width : info.width;
  const H = info.missing ? PH.height : info.height;
  const f = framingAt(scene.camera, t);
  const origin = scene.camera?.[0]?.frame ?? f;
  const base = toTransform(f, W, H, VW, VH);

  const plane = (key: string, assetId: string, depth: number, show?: [number, number?], fade = LAYER_FADE) => {
    const tr = depth ? toTransform(parallax(f, origin, depth), W, H, VW, VH) : base;
    const a = assets[assetId];
    const style: React.CSSProperties = {
      position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0',
      transform: `translate(${tr.tx}px, ${tr.ty}px) scale(${tr.s})`,
    };
    if (show) {
      const [a0, a1] = show;
      let o = interpolate(t, [a0, a0 + fade], [0, 1], clamp);
      if (a1 != null) o = Math.min(o, interpolate(t, [a1, a1 + fade], [1, 0], clamp));
      if (o <= 0) return null;
      style.opacity = o;
    }
    if (!a || a.missing) {
      return depth ? null : <div key={key} style={{ ...style, background: '#E9E5DB', ...GRID }} />;
    }
    return <Img key={key} src={src(film, film.assets[assetId].file)} style={style} />;
  };

  return (
    <AbsoluteFill style={{ background: scene.matte ?? '#000', overflow: 'hidden' }}>
      {plane('base', scene.asset, 0)}
      {scene.layers?.filter((l) => assets[l.asset] && !assets[l.asset].missing).map((l, i) => plane(`l${i}`, l.asset, l.depth, l.show, l.fade))}
      {scene.overlays?.map((o, i) => {
        const a = assets[o.asset];
        if (!a || a.missing) return null;
        const op = o.opacity ? interpolate(t, o.opacity.map((k) => k[0]), o.opacity.map((k) => k[1]), clamp) : 1;
        if (op <= 0) return null;
        const ow = o.w * W * (1 + (o.grow ?? 0) * t), oh = ow * (a.height / a.width);
        const cx = (o.x + (o.drift?.[0] ?? 0) * t) * W, cy = (o.y + (o.drift?.[1] ?? 0) * t) * H;
        return (
          <Img key={`o${i}`} src={src(film, film.assets[o.asset].file)} style={{
            position: 'absolute', left: 0, top: 0, width: ow, height: oh, opacity: op, transformOrigin: '0 0',
            transform: `translate(${base.tx + (cx + (o.flip ? ow : -ow) / 2) * base.s}px, ${base.ty + (cy - oh / 2) * base.s}px) scale(${o.flip ? -base.s : base.s}, ${base.s})`,
          }} />
        );
      })}
      {info.missing ? <Missing id={scene.asset} brief={film.assets[scene.asset]?.brief} /> : null}
      {scene.marks ? <Marks marks={scene.marks} t={t} map={(x, y) => [base.tx + x * W * base.s, base.ty + y * H * base.s]} /> : null}
    </AbsoluteFill>
  );
};

/** Raster des Platzhalters: bewegt sich mit der Kamera, damit Fahrten auch ohne Bild beurteilbar sind. */
const GRID: React.CSSProperties = {
  backgroundImage: 'linear-gradient(#0002 3px, transparent 3px), linear-gradient(90deg, #0002 3px, transparent 3px)',
  backgroundSize: '320px 320px',
};

/** Beschrifteter Platzhalter (fest im Bild): welches Bild hier fehlt – nie ein generisches Ersatzbild. */
const Missing: React.FC<{ id: string; brief?: string }> = ({ id, brief }) => (
  <div style={{ position: 'absolute', left: 120, bottom: 96, maxWidth: 1100, fontFamily: `"${FONTS.mono.family}"`, color: '#171717' }}>
    <div style={{ fontSize: 26, letterSpacing: '0.08em' }}>ASSET FEHLT — {id}</div>
    {brief ? <div style={{ fontSize: 22, marginTop: 14, lineHeight: 1.4, color: '#4a4844' }}>{brief}</div> : null}
  </div>
);

const Marks: React.FC<{ marks: Mark[]; t: number; map: (x: number, y: number) => [number, number] }> = ({ marks, t, map }) => {
  const { width, height } = useVideoConfig();
  return (
    <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
      {marks.map((m, i) => {
        const dur = m.dur ?? 1;
        if (t < m.t) return null;
        const p = CURVES.settle(Math.min(1, (t - m.t) / dur));
        const stroke = m.color ?? '#171717';
        const sw = m.width ?? 2;
        if (m.kind === 'line') {
          const pts = m.points.map(([x, y]) => map(x, y));
          let L = 0;
          for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
          const d = pts.map(([x, y], k) => `${k ? 'L' : 'M'}${x},${y}`).join(' ');
          return <path key={i} d={d} fill="none" stroke={stroke} strokeWidth={sw} strokeDasharray={L} strokeDashoffset={L * (1 - p)} />;
        }
        const [cx, cy] = map(m.center[0], m.center[1]);
        const [ex] = map(m.center[0] + m.r, m.center[1]);
        const r = Math.abs(ex - cx);
        const L = 2 * Math.PI * r;
        return (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={stroke} strokeWidth={sw}
            strokeDasharray={L} strokeDashoffset={L * (1 - p)} transform={`rotate(-90 ${cx} ${cy})`} />
        );
      })}
    </svg>
  );
};

const Text: React.FC<{ block: TextBlock; t: number }> = ({ block: b, t }) => {
  const { width, height } = useVideoConfig();
  const from = b.t ?? 0;
  if (t < from || (b.until !== undefined && t >= b.until)) return null;
  let opacity = 1;
  if (b.appear === 'fade') {
    opacity = interpolate(t, [from, from + TEXT_FADE], [0, 1], clamp);
    if (b.until !== undefined) opacity = Math.min(opacity, interpolate(t, [b.until - TEXT_FADE, b.until], [1, 0], clamp));
  }
  const font = FONTS[b.font];
  const align = b.align ?? 'left';
  const anchor = b.anchor ?? 'top';
  const tx = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0';
  const ty = anchor === 'middle' ? '-50%' : anchor === 'bottom' ? '-100%' : '0';
  return (
    <div style={{
      position: 'absolute', left: b.x * width, top: b.y * height, transform: `translate(${tx}, ${ty})`,
      maxWidth: b.maxWidth ? b.maxWidth * width : undefined, width: b.maxWidth ? 'max-content' : undefined,
      fontFamily: `"${font.family}"`, fontWeight: font.weight, fontStyle: font.style,
      fontSize: b.size, lineHeight: b.lineHeight ?? 1.15, letterSpacing: b.tracking ? `${b.tracking}em` : undefined,
      textTransform: b.uppercase ? 'uppercase' : undefined, color: b.color ?? '#171717', textAlign: align,
      whiteSpace: 'pre-wrap', opacity, fontKerning: 'normal', fontFeatureSettings: '"kern", "liga"',
    }}>{b.text}</div>
  );
};

const Vignette: React.FC<{ amount: number }> = ({ amount }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,${amount}) 100%)` }} />
);

/** Analoges Korn: neue Rauschstruktur pro Frame, sehr dezent, deterministisch (Seed = Frame). */
const Grain: React.FC<{ amount: number; frame: number }> = ({ amount, frame }) => (
  <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, mixBlendMode: 'overlay', opacity: amount }}>
    <filter id={`g${frame}`}>
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 97} stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter={`url(#g${frame})`} />
  </svg>
);
