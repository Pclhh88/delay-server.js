/**
 * Datenmodell eines Films. Bewusst klein: was hier nicht einstellbar ist
 * (Rotation, Federn, Zufallsübergänge, Schatten, Konturen), gibt es im Studio nicht.
 *
 * Zeiten: `until` und Audio-Zeiten sind absolute Sekunden auf der Zeitachse des Films
 * (= Zeitachse der Sprecheraufnahme). Zeiten innerhalb einer Szene (Kamera, Text,
 * Markierungen) sind relativ zum Szenenbeginn.
 */

/** Bildausschnitt im Koordinatensystem des Kunstwerks.
 *  x, y = Mittelpunkt als Anteil von Bildbreite/-höhe (0..1),
 *  w = sichtbare Breite als Anteil der Bildbreite (1 = ganze Breite). */
export type Framing = { x: number; y: number; w: number };

/** Die einzigen Bewegungskurven.
 *  cut: springt zum Zeitpunkt t; drift: sehr ruhige Fahrt; settle: Fahrt, die weich ankommt. */
export type Curve = 'cut' | 'drift' | 'settle';

/** Kamera-Schlüssel: bei t (s, relativ) ist `frame` erreicht. Die Fahrt dorthin beginnt
 *  beim vorherigen Schlüssel. Stillstand = Abstand zwischen zwei Schlüsseln mit gleichem Ausschnitt. */
export type CameraKey = { t: number; frame: Framing; curve?: Curve };

export type FontRole = 'serif' | 'serifItalic' | 'sans' | 'sansMedium' | 'mono';

export type TextBlock = {
  text: string;
  font: FontRole;
  /** Schriftgröße in px auf 1920×1080. */
  size: number;
  /** Position als Anteil der Bildfläche (0..1). Bezugspunkt hängt von `align` ab. */
  x: number;
  y: number;
  align?: 'left' | 'center' | 'right';
  /** Vertikaler Bezug: y ist Oberkante, Mitte oder Grundlinie-ähnlich Unterkante. */
  anchor?: 'top' | 'middle' | 'bottom';
  maxWidth?: number;
  color?: string;
  /** Laufweite in em (z. B. 0.08 für Versalien-Beschriftungen). */
  tracking?: number;
  lineHeight?: number;
  uppercase?: boolean;
  /** Sichtbar ab t (s, relativ zur Szene), bis `until` (relativ). */
  t?: number;
  until?: number;
  appear?: 'cut' | 'fade';
};

/** Grafische Markierung über einem Kunstwerk, in Bildkoordinaten (0..1). Bewegt sich mit der Kamera. */
export type Mark =
  | { kind: 'line'; points: [number, number][]; t: number; dur?: number; color?: string; width?: number }
  | { kind: 'circle'; center: [number, number]; r: number; t: number; dur?: number; color?: string; width?: number };

export type Transition =
  | { type: 'cut' }
  /** Überblendung aus der vorherigen Szene, `dur` Sekunden (überlappt deren Ende). */
  | { type: 'dissolve'; dur: number }
  /** Aufblende aus Schwarz, `dur` Sekunden. */
  | { type: 'fromBlack'; dur: number };

type SceneBase = {
  id: string;
  /** Ende der Szene, absolute Sekunden. Beginn = Ende der vorherigen Szene. */
  until: number;
  in?: Transition;
  /** Abblende nach Schwarz am Szenenende, Sekunden. */
  fadeToBlack?: number;
  /** Stilrichtung / Notiz fürs Storyboard (wird nicht gerendert). */
  label?: string;
  note?: string;
  text?: TextBlock[];
  /** Filmkorn für diese Szene abschalten oder anders dosieren. */
  grain?: number | false;
};

export type ArtworkScene = SceneBase & {
  kind: 'artwork';
  asset: string;
  /** Passgenaue freigestellte Ebenen (gleiche Pixelmaße wie `asset`) für kontrollierte Parallaxe.
   *  depth 0 = Bildebene, 0.1–0.3 = leicht davor. show = [ein, aus] in s relativ zur Szene
   *  (weiche Blende von 0,8 s), z. B. damit sich ein Bild Teil für Teil zusammensetzt. */
  layers?: { asset: string; depth: number; show?: [number, number?]; /** Blendendauer (s), Standard 0,8. */ fade?: number }[];
  /** Frei platzierte Collage-Ebenen (z. B. gezeichneter Rauch als transparentes PNG). Liegen in
   *  Bildkoordinaten des Grundbildes und bewegen sich mit der Kamera. */
  overlays?: Overlay[];
  camera?: CameraKey[];
  marks?: Mark[];
  /** Farbe außerhalb des Bildes, falls der Ausschnitt breiter ist als das Bild. */
  matte?: string;
};

export type Overlay = {
  asset: string;
  /** Mitte (Anteil von Breite/Höhe des Grundbildes) und Breite (Anteil der Grundbildbreite). */
  x: number; y: number; w: number;
  /** Deckkraft-Hüllkurve [t relativ zur Szene (s), 0..1], dazwischen linear. Standard: 1. */
  opacity?: [number, number][];
  /** Langsames Treiben: Verschiebung pro Sekunde (Anteile des Grundbildes). */
  drift?: [number, number];
  /** Langsames Wachsen: relative Vergrößerung pro Sekunde (z. B. 0.01). */
  grow?: number;
  /** Spiegeln, damit dieselbe Zeichnung mehrfach verwendet werden kann. */
  flip?: boolean;
};

export type TypeScene = SceneBase & { kind: 'type'; background: string };
export type BlackScene = SceneBase & { kind: 'black' };

/** Filmausschnitt (z. B. Zitat aus einer Fernsehfolge), als Bild im Bild auf Schwarz. */
export type VideoScene = SceneBase & {
  kind: 'video';
  /** Datei relativ zum Filmordner. */
  file: string;
  /** Pixelmaße der Quelle. */
  source: [number, number];
  /** Startpunkt in der Quelle (s). */
  from?: number;
  /** Sichtbarer Ausschnitt der Quelle in Pixeln [x, y, w, h], z. B. um schwarze Ränder abzuschneiden. */
  crop?: [number, number, number, number];
  /** Höhe des Ausschnitts als Anteil der Bildhöhe. Standard 0,86. */
  height?: number;
  /** Langsames Heranholen: relative Vergrößerung pro Sekunde (z. B. 0.003). */
  grow?: number;
  /** Lautstärke-Hüllkurve des Originaltons [t relativ zur Szene (s), 0..1]. Standard: stumm. */
  volume?: [number, number][];
};

export type Scene = ArtworkScene | TypeScene | BlackScene | VideoScene;

/** Lese-Untertitel für Layoutfassungen ohne Sprachaufnahme (absolute Zeiten). */
export type Caption = { t: number; until: number; text: string };

export type AudioTrack = {
  file: string;
  /** Beginn auf der Filmzeitachse (s). */
  start?: number;
  /** Ausschnitt aus der Quelldatei (s): von / bis. So lassen sich in eine durchlaufende
   *  Sprecheraufnahme bewusste Stillen einfügen. */
  from?: number;
  to?: number;
  /** Lautstärke-Hüllkurve: [Zeit absolut (s), Faktor 0..1]. Dazwischen linear. */
  volume?: [number, number][];
};

export type AssetSpec = {
  file: string;
  /** Was das Bild leisten soll – erscheint im Platzhalter, solange die Datei fehlt. */
  brief: string;
};

export type Film = {
  slug: string;
  /** Kompositions-ID, falls mehrere Fassungen denselben Filmordner nutzen. Standard: slug. */
  id?: string;
  /** Lese-Untertitel (nur für Layoutfassungen ohne Stimme). */
  captions?: Caption[];
  title: string;
  fps: number;
  width: number;
  height: number;
  assets: Record<string, AssetSpec>;
  scenes: Scene[];
  audio: AudioTrack[];
  /** Filmkorn-Stärke 0..1 (Standard für alle Szenen), 0 = aus. */
  grain?: number;
  /** Vignette 0..1, 0 = aus. */
  vignette?: number;
};

/** Zur Laufzeit ermittelte Infos über Assets (Pixelmaße, vorhanden?). */
export type AssetInfo = Record<string, { width: number; height: number; missing: boolean }>;
