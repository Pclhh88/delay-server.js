import React from 'react';
import {AbsoluteFill, Audio, Freeze, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {
	C, F, Diamond, DrawPath, Grain, Label, Paper, Pin, Profile, RoughStone, Sparkle,
	clamp, easeIn, easeInOut, easeOut, lerp, p, rand, useTwos,
} from './lib';

/* ------------------------------------------------------------------
   Testszene „MANGEL“ (Skript 2.1–2.3): Mine → Land → Zaun → Stille
   1920×1080, 25 fps, Animation auf Zweiern. Frames sind global.
   ------------------------------------------------------------------ */

const SCENE_END = 980;
/* ---- Musik-Synchronisation ----
 * Die Szenen sind in „Szenen-Frames“ (0–980) gebaut. MUSIK_OFFSET schneidet die Stille vor dem ersten
 * Schlag weg; WARP legt Szenen-Frames auf Musik-Sekunden (Zeiten aus der Analyse des Scherzos).
 * Bis zum Kapitel-Endbild springt die Karte nur auf den Schlägen (Stufen), danach läuft die Zeit stückweise linear. */
const MUSIK_OFFSET = 22; // Frames (0,88 s)
const HITS: [number, number][] = [[1.06, 0], [1.35, 6], [2.18, 15], [2.55, 24], [3.15, 36]];
const WARP: [number, number][] = [
	[3.15, 36], [4.3, 54], [5.85, 96], [7.0, 128], [10.0, 190], [15.0, 300], [20.0, 398], [20.6, 414],
	[27.0, 548], [36.05, 746], [38.25, 800], [42.0, 918], [43.2, 950], [43.6, 980],
];
export const TOTAL = Math.round(43.6 * 25) - MUSIK_OFFSET;
const sceneFrame = (videoFrame: number) => {
	const m = (videoFrame + MUSIK_OFFSET) / 25; // Musik-Sekunden
	if (m < HITS[HITS.length - 1][0]) {
		let s = 0;
		for (const [ht, sf] of HITS) if (m >= ht) s = sf;
		return s;
	}
	return Math.min(SCENE_END - 1, Math.round(interpolate(m, WARP.map((w) => w[0]), WARP.map((w) => w[1]), {extrapolateRight: 'clamp'})));
};
const W = 1920;
const H = 1080;

/** Polygon für gerissene Kanten als CSS clip-path (deterministisch). */
const tornPoly = (w: number, h: number, amp: number, seed: number, edges = 'tblr', step = 14) => {
	const r = rand(seed);
	const j = (on: boolean) => (on ? (r() - 0.5) * 2 * amp : 0);
	const pts: string[] = [];
	for (let x = 0; x <= w; x += step) pts.push(`${x}px ${amp + j(edges.includes('t'))}px`);
	for (let y = 0; y <= h; y += step) pts.push(`${w - amp + j(edges.includes('r'))}px ${y}px`);
	for (let x = w; x >= 0; x -= step) pts.push(`${x}px ${h - amp + j(edges.includes('b'))}px`);
	for (let y = h; y >= 0; y -= step) pts.push(`${amp + j(edges.includes('l'))}px ${y}px`);
	return `polygon(${pts.join(',')})`;
};

/** Senkrechte Risslinie (für Split), liefert Punkte von oben nach unten. */
const crackX = (x0: number, amp: number, seed: number, step = 18) => {
	const r = rand(seed);
	const pts: [number, number][] = [];
	for (let y = 0; y <= H + step; y += step) pts.push([x0 + (r() - 0.5) * 2 * amp, y]);
	return pts;
};

/* ============================ 0 · Kapitelkarte ============================ */
const VARIANTS: {font: string; bg: string; fg: string; size: number; skew?: number; spacing?: number}[] = [
	{font: F.shrikhand, bg: C.rot, fg: C.ocker, size: 250, skew: -6},
	{font: F.bodoni, bg: '#fff', fg: C.blau, size: 270},
	{font: F.marker, bg: C.blau, fg: '#fff', size: 260},
	{font: F.anton, bg: C.gruen, fg: C.ocker, size: 330, spacing: 8},
	{font: F.abril, bg: C.ocker, fg: C.rot, size: 260},
	{font: F.rubik, bg: C.schwarz, fg: '#fff', size: 190},
	{font: F.shrikhand, bg: C.blau, fg: C.rot, size: 250, skew: 4},
	{font: F.bodoni, bg: C.rot, fg: '#fff', size: 270},
	{font: F.marker, bg: C.ocker, fg: C.schwarz, size: 260},
	{font: F.abril, bg: C.gruen, fg: '#fff', size: 260},
	{font: F.rubik, bg: '#fff', fg: C.rot, size: 190},
	{font: F.shrikhand, bg: C.schwarz, fg: C.ocker, size: 250, skew: -4},
];

const Kapitelkarte: React.FC = () => {
	const f = useCurrentFrame();
	const final = f >= 36;
	const v = VARIANTS[Math.floor(f / 3) % VARIANTS.length];
	const bg = final ? C.ocker : v.bg;
	// Abgang: Papier wird nach links weggezogen, rechte Kante gerissen
	const out = p(f, 54, 12, easeIn);
	const tx = Math.round((-W - 200) * (Math.floor(out * 6) / 6));
	return (
		<AbsoluteFill style={{transform: `translateX(${tx}px)`, clipPath: tornPoly(W + 60, H, 26, 5, 'r', 22)}}>
			{final ? <Paper name="ocker" /> : <AbsoluteFill style={{background: bg}} />}
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
				<div
					style={{
						fontFamily: final ? F.anton : v.font,
						fontSize: final ? 360 : v.size,
						color: final ? C.schwarz : v.fg,
						letterSpacing: final ? 10 : v.spacing ?? 0,
						transform: `skewX(${final ? 0 : v.skew ?? 0}deg) scale(${final ? lerp(1.08, 1, p(f, 36, 4)) : 1})`,
						lineHeight: 1,
					}}
				>
					MANGEL
				</div>
			</AbsoluteFill>
			{final && (
				<Label
					text="Kapitel II"
					size={40}
					bg={C.rot}
					font={F.elite}
					style={{left: 1290, top: 690, transform: `rotate(-4deg) scale(${lerp(1.4, 1, p(f, 40, 4))})`}}
				/>
			)}
		</AbsoluteFill>
	);
};

/* ============================ 1 · Der Kiesel ============================ */
const MANY = (() => {
	const r = rand(42);
	const arr: {x: number; y: number; s: number; rot: number; tone: number; at: number; fallAt: number}[] = [];
	let i = 0;
	while (arr.length < 150 && i < 5000) {
		i++;
		const x = 60 + r() * (W - 120);
		const y = 60 + r() * (H - 120);
		if (Math.hypot(x - W / 2, (y - H / 2) * 1.3) < 260) continue;
		const n = arr.length;
		const at = 128 + Math.floor((48 * Math.log(n + 1)) / Math.log(150) / 2) * 2;
		arr.push({x, y, s: 40 + r() * 110, rot: (r() - 0.5) * 50, tone: Math.floor(r() * 6), at, fallAt: 178 + Math.floor(r() * 6) * 2});
	}
	return arr;
})();

const Kiesel: React.FC = () => {
	const f = useTwos(); // globale Frames (Sequence startet bei 0)
	const drop = p(f, 60, 8);
	const fall = (start: number) => {
		const t = Math.max(0, f - start);
		return 2.6 * t * t;
	};
	return (
		<AbsoluteFill>
			<Paper name="weiss" />
			{/* Fundstück: Ockerfetzen mit dem Stein */}
			<div
				style={{
					position: 'absolute',
					left: W / 2 - 240,
					top: H / 2 - 150 + lerp(-760, 0, drop) + fall(188),
					width: 480,
					height: 320,
					background: C.ocker,
					clipPath: tornPoly(480, 320, 12, 77),
					transform: 'rotate(-3deg)',
					filter: 'drop-shadow(8px 9px 0 rgba(0,0,0,0.25))',
				}}
			/>
			<div style={{position: 'absolute', left: W / 2 - 175, top: H / 2 - 190 + lerp(-760, 0, drop) + fall(186)}}>
				<Diamond size={350} style={{filter: 'drop-shadow(12px 14px 0 rgba(0,0,0,0.28))'}} />
				{f >= 96 && f < 104 && <Sparkle size={120} style={{position: 'absolute', left: 205, top: -20}} />}
			</div>
			{/* rote Marker-Schleife: „ist ein Diamant“ */}
			{f >= 78 && f < 178 && (
				<svg width={W} height={H} style={{position: 'absolute'}}>
					<DrawPath
						d={`M${W / 2 + 230},${H / 2 - 150} C${W / 2 + 330},${H / 2 - 40} ${W / 2 + 250},${H / 2 + 190} ${W / 2 - 10},${H / 2 + 200} C${W / 2 - 300},${H / 2 + 205} ${W / 2 - 330},${H / 2 - 60} ${W / 2 - 180},${H / 2 - 175} C${W / 2 - 60},${H / 2 - 265} ${W / 2 + 180},${H / 2 - 240} ${W / 2 + 270},${H / 2 - 120}`}
						t={clamp((f - 78) / 12)}
						len={1900}
						color={C.rot}
						width={9}
					/>
				</svg>
			)}
			{MANY.map((d, k) =>
				f >= d.at ? (
					<div
						key={k}
						style={{
							position: 'absolute',
							left: d.x - d.s / 2,
							top: d.y - d.s / 2 + fall(d.fallAt),
							transform: `rotate(${d.rot}deg) scale(${f - d.at < 2 ? 0.55 : 1})`,
						}}
					>
						<RoughStone size={d.s} seed={k + 3} style={{filter: 'drop-shadow(5px 6px 0 rgba(0,0,0,0.22))'}} />
					</div>
				) : null,
			)}
		</AbsoluteFill>
	);
};

/* ============================ 2 · Hügel → Loch → Ameisen ============================ */
const GROUND = 560;
const NPTS = 192;
const JAG = (() => {
	const r = rand(17);
	return Array.from({length: NPTS + 1}, () => r() - 0.5);
})();
const curve = (k: number) => {
	// k: 0 = Hügel, 1 = Loch. Gibt Punkte von x=0 bis x=W zurück.
	const pts: [number, number][] = [];
	for (let i = 0; i <= NPTS; i++) {
		const x = (i / NPTS) * W;
		const b = Math.exp(-Math.pow((x - W / 2) / 360, 2));
		const jag = k * Math.min(1, b * 4) * JAG[i] * 16;
		const y = GROUND - lerp(250, -430, k) * b + jag;
		pts.push([x, y]);
	}
	return pts;
};
const toD = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const polyLen = (pts: [number, number][]) => pts.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - pts[i][0], y - pts[i][1]), 0);

/** Seile über dem Seilnetz-Foto: Diagonalen vom Rand in die Claims (Foto-Koordinaten 1895×695). */
const ROPES = (() => {
	const r = rand(9);
	return Array.from({length: 22}, (_, i) => {
		const x0 = 40 + r() * 1500;
		const y0 = 30 + r() * 90;
		const ang = (24 + r() * 14) * (Math.PI / 180);
		const len = 420 + r() * 520;
		return {x0, y0, x1: x0 + Math.cos(ang) * len, y1: y0 + Math.sin(ang) * len, at: 218 + Math.floor(i * 2 / 2) * 2};
	});
})();

const LANDERS = (() => {
	const r = rand(13);
	return Array.from({length: 13}, (_, i) => {
		const x = W / 2 + (r() - 0.5) * 620;
		return {x, s: 46 + r() * 50, rot: (r() - 0.5) * 60, tone: i % 6, at: 190 + Math.floor(r() * 12) * 2};
	});
})();

const Ant: React.FC<{phase: number}> = ({phase}) => {
	const a = phase % 2 === 0 ? 1 : -1;
	return (
		<svg width={110} height={70} viewBox="0 0 110 70" style={{overflow: 'visible'}}>
			<g stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round">
				<ellipse cx="22" cy="36" rx="16" ry="11" />
				<ellipse cx="52" cy="36" rx="10" ry="8" />
				<circle cx="76" cy="34" r="9" />
				<path d="M82,27 Q92,12 102,14 M84,29 Q98,20 106,26" />
				{[40, 52, 62].map((x, i) => (
					<g key={i}>
						<path d={`M${x},40 L${x + 10 * a * (i % 2 ? -1 : 1)},58`} />
						<path d={`M${x},32 L${x - 10 * a * (i % 2 ? -1 : 1)},14`} />
					</g>
				))}
			</g>
		</svg>
	);
};

const Grube: React.FC = () => {
	const f = useTwos();
	const morph = p(f, 286, 14, easeInOut);
	const pts = curve(morph);
	const d = toD(pts);
	const drawT = p(f, 190, 18, (t) => t);
	const hole = f >= 300;
	// Seilnetz-Foto als Querschnitt unter der Erde
	const ropeIn = p(f, 210, 10);
	const ropeOut = p(f, 282, 14, easeIn);
	const ropeY = lerp(H + 40, 600, ropeIn) + lerp(0, 760, ropeOut);
	const sc = 0.84;
	// Sturz in das Loch
	const zoom = lerp(1, 2.2, p(f, 322, 30, easeInOut));
	const i0 = Math.round(NPTS * 0.12), i1 = Math.round(NPTS * 0.88);
	const holeClip = toD([...pts.slice(i0, i1 + 1), [pts[i1][0], GROUND], [pts[i0][0], GROUND]]) + ' Z';
	return (
		<AbsoluteFill>
			<Paper name="ocker" />
			<AbsoluteFill style={{transform: `scale(${zoom})`, transformOrigin: `${W / 2}px 780px`}}>
				{/* Loch mit Foto der Grube */}
				{hole && (
					<svg width={W} height={H} style={{position: 'absolute'}}>
						<defs>
							<clipPath id="hole">
								<path d={holeClip} />
							</clipPath>
							<filter id="inner">
								<feGaussianBlur stdDeviation="14" />
							</filter>
						</defs>
						<g clipPath="url(#hole)">
							<image href={staticFile('img/grube.png')} x={W / 2 - 900} y={GROUND - 120} width={1800} height={1190} preserveAspectRatio="xMidYMid slice" />
							<path d={holeClip} fill="none" stroke="rgba(0,0,0,0.75)" strokeWidth="46" filter="url(#inner)" />
						</g>
						<path d={toD(pts.slice(i0, i1 + 1))} fill="none" stroke="#F4F0E6" strokeWidth="12" strokeLinejoin="round" />
					</svg>
				)}
				{/* Stein-Landungen auf dem Hügel */}
				{LANDERS.map((l, k) => {
					if (f < l.at || hole) return null;
					const i = Math.round((l.x / W) * NPTS);
					const yS = pts[i][1] - l.s * 0.62;
					const t = clamp((f - l.at) / 8);
					const y = lerp(-140, yS, easeIn(t));
					return (
						<div key={k} style={{position: 'absolute', left: l.x - l.s / 2, top: y, transform: `rotate(${l.rot * (1 - morph)}deg)`}}>
							<RoughStone size={l.s} seed={k + 40} />
						</div>
					);
				})}
				<svg width={W} height={H} style={{position: 'absolute'}}>
					<DrawPath d={d} t={drawT} len={polyLen(pts)} width={7} />
				</svg>
				{/* Seilnetz-Foto */}
				<div style={{position: 'absolute', left: W / 2 - (1967 * sc) / 2, top: ropeY, transform: 'rotate(-1.5deg)'}}>
					<Img src={staticFile('img/seilnetz_riss.png')} style={{width: 1967 * sc, filter: 'drop-shadow(10px 12px 0 rgba(0,0,0,0.3))'}} />
					<svg width={1967 * sc} height={767 * sc} viewBox="-36 -36 1967 767" style={{position: 'absolute', left: 0, top: 0}}>
						{ROPES.map((r, k) => {
							const t = clamp((f - r.at) / 6);
							if (t <= 0) return null;
							const len = Math.hypot(r.x1 - r.x0, r.y1 - r.y0);
							return <DrawPath key={k} d={`M${r.x0},${r.y0} L${r.x1},${r.y1}`} t={t} len={len} width={2.6} color="rgba(255,255,255,0.8)" />;
						})}
					</svg>
					{f >= 236 && (
						<Label text="Zehntausende" size={58} style={{left: 1080, top: 110, transform: `rotate(-4deg) scale(${f - 236 < 4 ? 1.35 : 1})`}} />
					)}
				</div>
			</AbsoluteFill>
			{/* Lupe: Menschen so klein wie Ameisen */}
			{f >= 354 && f < 414 && <Lupe f={f} />}
		</AbsoluteFill>
	);
};

const LUPE = {x: 1240, y: 600, r: 265};
const Lupe: React.FC<{f: number}> = ({f}) => {
	const s = f - 354 < 4 ? 0.6 : 1;
	// Ausschnitt aus grube.png (2268×1499): untere Mitte mit winzigen Arbeitern
	const srcX = 1120, srcY = 1180, mag = 1.6;
	const antX = lerp(-180, 330, clamp((f - 362) / 34));
	return (
		<div style={{position: 'absolute', left: LUPE.x - LUPE.r, top: LUPE.y - LUPE.r, width: LUPE.r * 2, height: LUPE.r * 2, transform: `scale(${s})`}}>
			<div style={{position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#000'}}>
				<Img
					src={staticFile('img/grube.png')}
					style={{position: 'absolute', width: 2268 * mag, left: -(srcX * mag) + LUPE.r, top: -(srcY * mag) + LUPE.r}}
				/>
				<div style={{position: 'absolute', left: antX, top: LUPE.r + 30, transform: 'scale(1.5)'}}>
					<Ant phase={Math.floor(f / 2)} />
				</div>
			</div>
			<div style={{position: 'absolute', inset: -14, borderRadius: '50%', border: `22px solid ${C.schwarz}`, boxShadow: '10px 12px 0 rgba(0,0,0,0.3)'}} />
		</div>
	);
};

/* ============================ 3 · Das Land ============================ */
const LAND = {w: 1000, h: 560};
const LandContent: React.FC<{f: number}> = ({f}) => {
	const tug = f >= 440 && f < 500 ? 14 + Math.round(Math.sin(f * 0.9) * 10) : 0;
	const snap = f >= 500 ? 0 : tug;
	const pinT = p(f, 492, 8, easeIn);
	const shake = f >= 500 && f < 504 ? (f % 4 === 0 ? 9 : -9) : 0;
	const profIn = p(f, 418, 12);
	const profOut = p(f, 506, 14, easeIn);
	const profX = lerp(-700, -40, profIn) - lerp(0, 760, profOut);
	const profTop = 330;
	const red = f >= 502;
	const half = (side: 'l' | 'r') => {
		const cx = W / 2 + (side === 'l' ? -snap : snap);
		const clip =
			side === 'l'
				? `polygon(0 0, ${crackLand.map(([x, y]) => `${x}px ${y}px`).join(',')}, 0 100%)`
				: `polygon(100% 0, ${crackLand.map(([x, y]) => `${x}px ${y}px`).join(',')}, 100% 100%)`;
		return (
			<div style={{position: 'absolute', left: cx - LAND.w / 2, top: 270, width: LAND.w, height: LAND.h, clipPath: clip}}>
				<div style={{width: LAND.w, height: LAND.h, clipPath: tornPoly(LAND.w, LAND.h, 9, 61), position: 'relative'}}>
					<Img src={staticFile('img/land.png')} style={{width: LAND.w, height: LAND.h, objectFit: 'cover'}} />
					{red && <AbsoluteFill style={{background: C.rot, mixBlendMode: 'multiply', opacity: 0.85}} />}
				</div>
			</div>
		);
	};
	return (
		<AbsoluteFill style={{transform: `translate(${shake}px, ${shake / 2}px)`}}>
			<Paper name="blau" />
			<div style={{position: 'absolute', left: profX, top: profTop}}>
				<Profile h={720} id="pl" />
			</div>
			<div style={{position: 'absolute', right: profX, top: profTop}}>
				<Profile h={720} flip id="pr" stripe={C.ocker} />
			</div>
			<div style={{filter: 'drop-shadow(10px 12px 0 rgba(0,0,0,0.3))'}}>
				{half('l')}
				{half('r')}
			</div>
			{f >= 488 && (
				<div style={{position: 'absolute', left: W / 2 - 75, top: lerp(-520, 270 + LAND.h / 2 - 330, pinT), filter: 'drop-shadow(14px 16px 0 rgba(0,0,0,0.3))'}}>
					<Pin size={150} />
				</div>
			)}
			{f >= 512 && (
				<Label text="Griqualand West" size={54} bg="#fff" color={C.schwarz} style={{left: 1020, top: 790, transform: `rotate(2.5deg) scale(${f - 512 < 4 ? 1.35 : 1})`}} />
			)}
		</AbsoluteFill>
	);
};
const crackLand = (() => {
	const r = rand(5);
	const pts: [number, number][] = [];
	for (let y = 0; y <= LAND.h + 20; y += 20) pts.push([LAND.w / 2 + (r() - 0.5) * 30, y]);
	return pts;
})();

/** Übergang Split: Land-Szene reißt in der Mitte auf, darunter die nächste Szene. */
const LandScene: React.FC = () => {
	const f = useTwos();
	const iris = p(f, 398, 16, easeIn);
	const radius = lerp(LUPE.r, 2300, iris);
	const split = p(f, 548, 14, easeIn);
	const off = lerp(0, 1100, split);
	const ck = crackX(W / 2, 22, 33);
	const leftClip = `polygon(0 0, ${ck.map(([x, y]) => `${x}px ${y}px`).join(',')}, 0 100%)`;
	const rightClip = `polygon(100% 0, ${ck.map(([x, y]) => `${x}px ${y}px`).join(',')}, 100% 100%)`;
	const inner = <LandContent f={f} />;
	if (f < 548) {
		return (
			<AbsoluteFill style={{clipPath: `circle(${radius}px at ${LUPE.x}px ${LUPE.y}px)`}}>
				{inner}
				{f < 414 && (
					<div style={{position: 'absolute', left: LUPE.x - radius - 14, top: LUPE.y - radius - 14, width: (radius + 14) * 2, height: (radius + 14) * 2, borderRadius: '50%', border: `22px solid ${C.schwarz}`}} />
				)}
			</AbsoluteFill>
		);
	}
	return (
		<>
			<AbsoluteFill style={{clipPath: leftClip, transform: `translateX(${-off}px)`}}>{inner}</AbsoluteFill>
			<AbsoluteFill style={{clipPath: rightClip, transform: `translateX(${off}px)`}}>{inner}</AbsoluteFill>
		</>
	);
};

/* ============================ 4 · Zaun ============================ */
const MONTHS = ['JAN', 'FEB', 'MÄR', 'APR', 'MAI', 'JUN', 'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DEZ'];
const POSTS = (() => {
	const r = rand(21);
	return Array.from({length: 5}, (_, i) => ({x: 150 + i * 405 + (r() - 0.5) * 80, top: 110 + r() * 90, lean: (r() - 0.5) * 5, w: 13 + r() * 6, at: 656 + i * 4}));
})();
const WIRES = [250, 420, 590, 760, 930];
const NET: {y: number; sag: number; at: number}[] = [];

/** gebogener Draht zwischen den Pfosten, leicht durchhängend */
const wirePath = (y: number, k: number, off: number) => {
	let d = `M-20,${y + off}`;
	const xs = [-20, ...POSTS.map((po) => po.x + po.lean * ((y - po.top) / 80)), W + 20];
	for (let i = 1; i < xs.length; i++) {
		const tilt = ((i + k) % 3 - 1) * 10;
		const sag = 14 + ((i * 7 + k * 3) % 5) * 5;
		d += ` Q${(xs[i - 1] + xs[i]) / 2},${y + sag + off} ${xs[i]},${y + tilt + off}`;
	}
	return d;
};

const Barb: React.FC<{x: number; y: number; r: number}> = ({x, y, r}) => (
	<g transform={`translate(${x},${y}) rotate(${r})`}>
		<path d="M-14,-12 L14,12 M-14,12 L14,-12" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" />
		<circle r={5} fill="#fff" />
	</g>
);

const Fence: React.FC<{f: number; full?: boolean}> = ({f, full}) => {
	const T = (at: number, dur: number) => (full ? 1 : clamp((f - at) / dur));
	return (
		<svg width={W} height={H} style={{position: 'absolute', overflow: 'visible'}}>
			<defs>
				<filter id="chalk">
					<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3" />
					<feDisplacementMap in="SourceGraphic" scale="3" />
				</filter>
			</defs>
			<g filter="url(#chalk)">
				{POSTS.map((po, k) => {
					const t = T(po.at, 4);
					if (t <= 0) return null;
					const y0 = H + 30;
					const y1 = lerp(y0, po.top, easeOut(t));
					const x1 = po.x + po.lean * ((y0 - po.top) / 80);
					return (
						<g key={'p' + k}>
							<line x1={po.x} y1={y0} x2={x1} y2={y1} stroke={C.schwarz} strokeWidth={po.w + 10} strokeLinecap="square" />
							<line x1={po.x} y1={y0} x2={x1} y2={y1} stroke="#fff" strokeWidth={po.w} strokeLinecap="square" />
							<line x1={po.x - 3} y1={y0} x2={x1 - 3} y2={y1 + 30} stroke={C.schwarz} strokeWidth={2} opacity={0.5} />
						</g>
					);
				})}
				{WIRES.map((y, k) => (
					<g key={'w' + k}>
						<DrawPath d={wirePath(y, k, -2)} t={T(678 + k * 4, 14)} len={2600} width={2.6} />
						<DrawPath d={wirePath(y, k, 3)} t={T(679 + k * 4, 14)} len={2600} width={1.8} />
					</g>
				))}
				{WIRES.map((y, k) =>
					[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
						const x = 60 + i * 225 + ((k * 97) % 140);
						return full || f >= 690 + k * 2 + (i % 3) * 2 ? <Barb key={`b${k}-${i}`} x={x} y={y + 12 + ((i + k) % 3) * 4} r={(i * 37 + k * 23) % 90} /> : null;
					}),
				)}
			</g>
		</svg>
	);
};

const Zaun: React.FC = () => {
	const f = useTwos();
	const arbIn = p(f, 556, 12);
	const shift = p(f, 628, 12);
	const compIn = p(f, 630, 12);
	const arbX = lerp(W / 2, 640, shift);
	const arbY = lerp(lerp(H + 500, 520, arbIn), 620, shift);
	const arbS = lerp(0.62, 0.5, shift);
	const calIn = p(f, 666, 6);
	const flips = clamp(Math.floor((f - 672) / 2), 0, 16);
	const month = MONTHS[(2 + flips) % 12];
	const stamp = f >= 746;
	const stampS = f - 746 < 2 ? 1.5 : 1;
	const shake = f >= 746 && f < 750 ? (f % 4 === 0 ? 7 : -7) : 0;
	return (
		<AbsoluteFill style={{transform: `translate(${shake}px, ${-shake / 2}px)`}}>
			<Paper name="schwarz" />
			<div style={{position: 'absolute', left: arbX - (2004 * arbS) / 2, top: arbY - (1333 * arbS) / 2, transform: `rotate(${lerp(-2, -4, shift)}deg)`}}>
				<Img src={staticFile('img/arbeiter_riss.png')} style={{width: 2004 * arbS, filter: 'drop-shadow(10px 12px 0 rgba(0,0,0,0.5))'}} />
			</div>
			{f >= 630 && (
				<div style={{position: 'absolute', left: lerp(W + 100, 1150 - 682, compIn), top: 470 - 388, transform: 'rotate(2deg)'}}>
					<Img src={staticFile('img/compound_farbe_riss.png')} style={{width: 1364, filter: 'drop-shadow(12px 14px 0 rgba(0,0,0,0.5))'}} />
				</div>
			)}
			<Fence f={f} />
			{/* Abreißkalender: monatelang */}
			{f >= 666 && (
				<div style={{position: 'absolute', left: 1600, top: lerp(H + 40, 700, calIn), width: 230, height: 270, transform: 'rotate(4deg)'}}>
					<div style={{position: 'absolute', inset: 0, background: '#f4f1ea', boxShadow: '9px 10px 0 rgba(0,0,0,0.45)'}} />
					<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 56, background: C.rot}} />
					<div style={{position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', fontFamily: F.anton, fontSize: 120, color: C.schwarz, lineHeight: 1.1}}>{month}</div>
					{flips > 0 && flips < 16 && f % 2 === 0 && (
						<div style={{position: 'absolute', left: 20, top: -30 - (f % 4) * 8, width: 190, height: 60, background: '#f4f1ea', transform: `rotate(${(f % 4) * 6 - 8}deg)`, clipPath: tornPoly(190, 60, 6, f)}} />
					)}
				</div>
			)}
			{/* Vertrag */}
			{f >= 708 && (
				<div
					style={{
						position: 'absolute',
						left: lerp(W, 1290, p(f, 708, 8)),
						top: 900,
						width: 360,
						padding: '16px 22px',
						background: '#efe9dc',
						fontFamily: F.elite,
						color: C.schwarz,
						fontSize: 34,
						transform: 'rotate(-6deg)',
						boxShadow: '8px 9px 0 rgba(0,0,0,0.45)',
					}}
				>
					VERTRAG
					<div style={{fontSize: 18, marginTop: 8, letterSpacing: 2}}>.................................</div>
					<div style={{fontSize: 18, letterSpacing: 2}}>.................................</div>
				</div>
			)}
			{stamp && <Stamp scale={stampS} />}
			{/* Ein einzelner Stein, hinter dem Draht gefangen */}
			{f >= 772 && (
				<div style={{position: 'absolute', left: 1010, top: 520}}>
					<Diamond size={64} />
				</div>
			)}
			{f >= 776 && (
				<svg width={W} height={H} style={{position: 'absolute'}}>
					<DrawPath d="M960,566 L1120,562" t={clamp((f - 776) / 6)} len={170} width={4} />
				</svg>
			)}
		</AbsoluteFill>
	);
};

const Stamp: React.FC<{scale: number}> = ({scale}) => (
	<div style={{position: 'absolute', left: 250, top: 120, transform: `rotate(-9deg) scale(${scale})`, transformOrigin: 'center'}}>
		<svg width={700} height={230} viewBox="0 0 700 230">
			<defs>
				<filter id="ink">
					<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="8" result="n" />
					<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.95" result="m" />
					<feComposite in="SourceGraphic" in2="m" operator="in" />
				</filter>
			</defs>
			<g filter="url(#ink)" fill="none" stroke={C.rot}>
				<rect x="12" y="12" width="676" height="206" rx="18" strokeWidth="10" />
				<rect x="30" y="30" width="640" height="170" rx="10" strokeWidth="4" />
				<text x="350" y="158" textAnchor="middle" fontFamily={F.anton} fontSize="132" fill={C.rot} stroke="none" letterSpacing="10">
					OFFIZIELL
				</text>
			</g>
		</svg>
	</div>
);

/* ============================ 5 · Stille ============================ */
const Stille: React.FC = () => {
	const f = useTwos();
	const curtain = p(f, 918, 32, easeInOut);
	return (
		<AbsoluteFill>
			<Paper name="schwarz" />
			<div style={{position: 'absolute', left: W / 2 - 812, top: H / 2 - 470}}>
				<Img src={staticFile('img/compound_riss.png')} style={{width: 1624}} />
			</div>
			<Fence f={f} full />
			<div style={{position: 'absolute', left: 0, top: lerp(-H - 60, 0, curtain), width: W, height: H + 60, clipPath: tornPoly(W, H + 60, 18, 91, 'b', 20)}}>
				<Paper name="schwarz" />
			</div>
		</AbsoluteFill>
	);
};

/* ============================ Gesamt ============================ */
const Szenen: React.FC = () => {
	return (
		<AbsoluteFill style={{background: C.schwarz}}>
			<Sequence from={54} durationInFrames={190 - 54}>
				<KieselGlobal />
			</Sequence>
			<Sequence from={0} durationInFrames={66}>
				<Kapitelkarte />
			</Sequence>
			<Sequence from={190} durationInFrames={414 - 190}>
				<GrubeGlobal />
			</Sequence>
			<Sequence from={548} durationInFrames={800 - 548}>
				<ZaunGlobal />
			</Sequence>
			<Sequence from={398} durationInFrames={562 - 398}>
				<LandGlobal />
			</Sequence>
			<Sequence from={800}>
				<StilleGlobal />
			</Sequence>
		</AbsoluteFill>
	);
};

export const Testszene: React.FC = () => {
	const frame = useCurrentFrame();
	const sf = sceneFrame(Math.floor(frame / 2) * 2); // auf Zweiern
	return (
		<AbsoluteFill style={{background: C.schwarz}}>
			<Freeze frame={sf}>
				<Szenen />
			</Freeze>
			<Grain opacity={0.08} />
			<Audio
				src={staticFile('audio/musik.mp3')}
				startFrom={MUSIK_OFFSET}
				volume={(f) => interpolate(f, [TOTAL - 8, TOTAL - 1], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
			/>
		</AbsoluteFill>
	);
};

/* Sequences verschieben den lokalen Frame; die Szenen rechnen mit globalen Frames. */
const withOffset = (Comp: React.FC, offset: number): React.FC => () => {
	return (
		<Offset offset={offset}>
			<Comp />
		</Offset>
	);
};
const Offset: React.FC<{offset: number; children: React.ReactNode}> = ({offset, children}) => (
	<Sequence from={-offset} layout="none">
		{children}
	</Sequence>
);
const KieselGlobal = withOffset(Kiesel, 54);
const GrubeGlobal = withOffset(Grube, 190);
const ZaunGlobal = withOffset(Zaun, 548);
const LandGlobal = withOffset(LandScene, 398);
const StilleGlobal = withOffset(Stille, 800);
