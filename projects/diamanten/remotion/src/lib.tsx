import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';

/** Schriften liegen lokal in public/fonts (Google Fonts, SIL Open Font License). */
const FONT_FILES = {
	anton: ['Anton', 'anton.woff2', '400'],
	abril: ['Abril Fatface', 'abril.woff2', '400'],
	shrikhand: ['Shrikhand', 'shrikhand.woff2', '400'],
	marker: ['Permanent Marker', 'marker.woff2', '400'],
	bodoni: ['Bodoni Moda', 'bodoni.woff2', '700'],
	elite: ['Special Elite', 'elite.woff2', '400'],
	playfair: ['Playfair Display', 'playfair.woff2', '700'],
	rubik: ['Rubik Mono One', 'rubik.woff2', '400'],
} as const;
for (const [family, file, weight] of Object.values(FONT_FILES)) {
	loadFont({family, url: staticFile(`fonts/${file}`), weight});
}
export const F = Object.fromEntries(Object.entries(FONT_FILES).map(([k, [fam]]) => [k, `'${fam}'`])) as Record<keyof typeof FONT_FILES, string>;

export const C = {
	ocker: '#E3A21A',
	schwarz: '#151314',
	weiss: '#E8E4DC',
	rot: '#D7263D',
	blau: '#0B4F9C',
	gruen: '#0F7B3E',
	orange: '#F26A21',
};

/** Animation „auf Zweiern“: das Bild ändert sich nur jeden zweiten Frame. */
export const useTwos = () => {
	const f = useCurrentFrame();
	return Math.floor(f / 2) * 2;
};

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t: number) => t * t * t;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Fortschritt 0..1 zwischen start und start+dur (mit Easing). */
export const p = (f: number, start: number, dur: number, e: (t: number) => number = easeOut) =>
	e(clamp((f - start) / dur));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const rand = (seed: number) => {
	let t = seed + 0x6d2b79f5;
	return () => {
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

export const Paper: React.FC<{name: string}> = ({name}) => (
	<AbsoluteFill>
		<Img src={staticFile(`img/paper_${name}.png`)} style={{width: '100%', height: '100%'}} />
	</AbsoluteFill>
);

/** Filmkorn, wechselt auf Zweiern zwischen drei Rauschbildern. */
export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.07}) => {
	const f = useTwos();
	const i = (f / 2) % 3;
	return (
		<AbsoluteFill style={{mixBlendMode: 'overlay', opacity, pointerEvents: 'none'}}>
			<Img src={staticFile(`img/grain_${i}.png`)} style={{width: '100%', height: '100%'}} />
		</AbsoluteFill>
	);
};

/** Geschliffener Diamant (Seitenansicht), flache Facetten wie die Objekte in Los Borbones. */
export const Diamond: React.FC<{size: number; tone?: number; style?: React.CSSProperties}> = ({size, tone = 0, style}) => {
	const shades = ['#FFFFFF', '#EEF3F6', '#D7E1E8', '#BFCDD8', '#A9BAC8', '#F7FAFC'];
	const s = (i: number) => shades[(i + tone) % shades.length];
	const stroke = '#1d1d1f';
	const sw = 3.2;
	// Krone: Tafel 60..140 bei y=22, Rundiste 0..200 bei y=58, Kalette (100,170)
	const crown: [string, number][] = [
		['0,58 60,22 30,58', 1],
		['30,58 60,22 80,58', 0],
		['80,58 60,22 100,22 100,58', 2],
		['100,58 100,22 140,22 120,58', 5],
		['120,58 140,22 170,58', 1],
		['170,58 140,22 200,58', 3],
	];
	const pav: [string, number][] = [
		['0,58 30,58 100,170', 3],
		['30,58 80,58 100,170', 4],
		['80,58 120,58 100,170', 1],
		['120,58 170,58 100,170', 2],
		['170,58 200,58 100,170', 4],
	];
	return (
		<svg width={size} height={size * 0.9} viewBox="-6 14 212 162" style={style}>
			{[...crown, ...pav].map(([pts, i], k) => (
				<polygon key={k} points={pts} fill={s(i)} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
			))}
			<line x1="0" y1="58" x2="200" y2="58" stroke={stroke} strokeWidth={sw + 1} />
		</svg>
	);
};

/** Vierzackiges Funkeln. */
export const Sparkle: React.FC<{size: number; style?: React.CSSProperties}> = ({size, style}) => (
	<svg width={size} height={size} viewBox="-50 -50 100 100" style={style}>
		<path d="M0,-50 C6,-8 8,-6 50,0 C8,6 6,8 0,50 C-6,8 -8,6 -50,0 C-8,-6 -6,-8 0,-50Z" fill="#fff" />
	</svg>
);

/** Rote Stecknadel (Seitenansicht, Spitze unten). */
export const Pin: React.FC<{size: number}> = ({size}) => (
	<svg width={size} height={size * 2.2} viewBox="0 0 100 220">
		<line x1="50" y1="120" x2="50" y2="216" stroke="#9a9a9a" strokeWidth="6" strokeLinecap="round" />
		<line x1="47" y1="122" x2="47" y2="210" stroke="#e8e8e8" strokeWidth="2" />
		<path d="M28,98 L72,98 L64,126 L36,126 Z" fill="#a8122a" stroke="#151314" strokeWidth="3" />
		<ellipse cx="50" cy="56" rx="44" ry="44" fill={C.rot} stroke="#151314" strokeWidth="4" />
		<ellipse cx="36" cy="40" rx="12" ry="9" fill="#ff8a9b" />
	</svg>
);

/** Profilkopf (Silhouette) mit Streifen – wie die Gegenüberstellungen in Los Borbones. */
export const Profile: React.FC<{h: number; flip?: boolean; stripe?: string; id: string}> = ({h, flip, stripe = C.orange, id}) => {
	const d =
		'M120,40 C200,0 300,20 320,110 L330,170 C335,190 345,205 372,236 L382,256 C384,263 376,268 352,270 L350,285 C362,290 362,300 350,305 C360,312 356,322 344,326 C346,345 345,360 330,372 C310,382 290,380 270,388 L262,470 L390,540 L400,600 L0,600 L18,520 C60,470 90,440 95,380 C60,300 50,150 120,40 Z';
	return (
		<svg width={(h * 400) / 600} height={h} viewBox="0 0 400 600" style={{transform: flip ? 'scaleX(-1)' : undefined}}>
			<defs>
				<clipPath id={id}>
					<path d={d} />
				</clipPath>
			</defs>
			<path d={d} fill={C.schwarz} />
			<g clipPath={`url(#${id})`}>
				{[0, 1, 2, 3, 4, 5, 6].map((i) => (
					<rect key={i} x="0" y={250 + i * 52} width="400" height="18" fill={stripe} />
				))}
			</g>
		</svg>
	);
};

/** Etikett wie die Namensschilder in Los Borbones (schwarzer Grund, weiße Serifenschrift). */
export const Label: React.FC<{text: string; size?: number; bg?: string; color?: string; font?: string; style?: React.CSSProperties}> = ({
	text,
	size = 44,
	bg = C.schwarz,
	color = '#fff',
	font = F.playfair,
	style,
}) => (
	<div
		style={{
			position: 'absolute',
			background: bg,
			color,
			fontFamily: font,
			fontSize: size,
			padding: `${size * 0.18}px ${size * 0.4}px`,
			lineHeight: 1,
			letterSpacing: 1,
			boxShadow: '6px 7px 0 rgba(0,0,0,0.35)',
			whiteSpace: 'nowrap',
			...style,
		}}
	>
		{text}
	</div>
);

/** Gezeichnete Linie (Strich zeichnet sich), Fortschritt t in 0..1. */
export const DrawPath: React.FC<{d: string; t: number; len: number; color?: string; width?: number; filter?: string}> = ({
	d,
	t,
	len,
	color = '#fff',
	width = 6,
	filter,
}) => (
	<path
		d={d}
		fill="none"
		stroke={color}
		strokeWidth={width}
		strokeLinecap="round"
		strokeLinejoin="round"
		strokeDasharray={len}
		strokeDashoffset={len * (1 - t)}
		filter={filter}
	/>
);

/** Rohdiamant (ungeschliffen): unregelmäßiges Oktaeder, matt und leicht gelblich. */
export const RoughStone: React.FC<{size: number; seed: number; style?: React.CSSProperties}> = ({size, seed, style}) => {
	const r = rand(seed);
	const n = 6 + Math.floor(r() * 3);
	const pts = Array.from({length: n}, (_, i) => {
		const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.5;
		const rad = 38 + r() * 12;
		return [50 + Math.cos(a) * rad, 50 + Math.sin(a) * rad * 0.9] as [number, number];
	});
	const c: [number, number] = [46 + r() * 8, 42 + r() * 8];
	const tones = ['#F3F0E6', '#E4DFD0', '#D3CDBB', '#F8F6EE', '#C9C2AE'];
	return (
		<svg width={size} height={size} viewBox="0 0 100 100" style={style}>
			{pts.map((pt, i) => {
				const q = pts[(i + 1) % n];
				return <polygon key={i} points={`${c[0]},${c[1]} ${pt[0]},${pt[1]} ${q[0]},${q[1]}`} fill={tones[(i + seed) % tones.length]} stroke="#1d1d1f" strokeWidth={2.6} strokeLinejoin="round" />;
			})}
		</svg>
	);
};
