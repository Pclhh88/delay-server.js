import { Easing } from 'remotion';
import type { Curve, FontRole } from './types';

/** Schriften für die ersten Experimente (alle SIL OFL, lokal über @fontsource). */
export const FONTS: Record<FontRole, { family: string; weight: number; style: 'normal' | 'italic' }> = {
  serif: { family: 'Instrument Serif', weight: 400, style: 'normal' },
  serifItalic: { family: 'Instrument Serif', weight: 400, style: 'italic' },
  sans: { family: 'Inter Tight', weight: 400, style: 'normal' },
  sansMedium: { family: 'Inter Tight', weight: 500, style: 'normal' },
  mono: { family: 'IBM Plex Mono', weight: 400, style: 'normal' },
};

/** Farbmodi aus Briefing 02 – Vorschläge, keine Pflicht. */
export const PALETTES = {
  editorial: { paper: '#F1EDE3', ink: '#171717', signal: '#E32424', stone: '#96938D' },
  absurd: { sand: '#F4DEAA', orange: '#EF5036', blue: '#233BC5', ink: '#191919' },
  dreamlike: { lilac: '#D3B7CE', violet: '#563D83', mint: '#9CC9BE', paper: '#EDE6D5' },
  dark: { black: '#151515', grey: '#393B38', sand: '#B2A38A', red: '#AD2929' },
  classical: { parchment: '#D9C6A5', umber: '#806449', green: '#354D43', paper: '#EDE6D9' },
  experimental: { light: '#EBEBEB', ink: '#161616', acid: '#CFEE16', violet: '#772BE8' },
} as const;

/** Satzspiegel: 12 Spalten auf 1920 px, Rand 120 px, Steg 24 px. Liefert x als Anteil (0..1). */
const MARGIN = 120, GUTTER = 24, COLS = 12;
const COL_W = (1920 - 2 * MARGIN - (COLS - 1) * GUTTER) / COLS;
export const col = (n: number) => (MARGIN + n * (COL_W + GUTTER)) / 1920;
export const margin = { x: MARGIN / 1920, y: 96 / 1080 };

/** Bewegungskurven. Absichtlich ruhig; kein Überschwingen. */
export const CURVES: Record<Exclude<Curve, 'cut'>, (t: number) => number> = {
  drift: Easing.bezier(0.33, 0, 0.67, 1),
  settle: Easing.bezier(0.16, 1, 0.3, 1),
};

/** Kurze Ein-/Ausblendung für Text (Sekunden). */
export const TEXT_FADE = 0.33;
