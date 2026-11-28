// Spielkonstanten und Balancing für „Letzte Bastion“.

export const G = 48;        // Kartengröße in Feldern (x und z)
export const H = 10;        // maximale Bauhöhe
export const HALF = G / 2;
export const MARGIN = 5;    // Randzone ohne Bauerlaubnis (Aufmarschgebiet)

export const KEEP = { x0: 22, z0: 22, size: 4, height: 7, hp: 1500 };

export const BLOCKS = {
  1: { key: 'stone', name: 'Steinmauer', cost: 12, hp: 120, overhang: 2, mass: 1.5 },
  2: { key: 'wood', name: 'Holzwand', cost: 5, hp: 45, overhang: 1, mass: 0.8 },
};

export const DEFENDERS = {
  archer: { name: 'Bogenschütze', cost: 30, hp: 45, range: 8, heightBonus: 0.8, reload: 1.1, dmg: 11, speed: 17 },
  ballista: { name: 'Balliste', cost: 75, hp: 90, range: 13, heightBonus: 0.6, reload: 3.0, dmg: 85, speed: 30 },
};

export const ENEMIES = {
  soldier:  { name: 'Fußsoldat', hp: 36, speed: 1.5, dmg: 8, hitRate: 0.9, gold: 4, radius: 0.3, height: 0.95 },
  archer:   { name: 'Armbrustschütze', hp: 28, speed: 1.35, dmg: 6, hitRate: 0.9, range: 9, reload: 1.8, gold: 6, radius: 0.3, height: 0.95 },
  ram:      { name: 'Rammbock', hp: 280, speed: 0.6, dmg: 70, hitRate: 2.2, gold: 22, radius: 0.7, height: 1.0, siege: true },
  catapult: { name: 'Katapult', hp: 160, speed: 0.5, dmg: 75, range: 14, reload: 6.5, splash: 1.9, gold: 28, radius: 0.8, height: 1.2, siege: true },
};

export const START_GOLD = 400;
export const VOLLEY = { cooldown: 25, radius: 3.2, arrows: 34, dmg: 20 };

/** Zusammensetzung einer Angriffswelle (n beginnt bei 1). */
export function waveComposition(n) {
  const hpScale = 1 + 0.09 * (n - 1);
  const list = [];
  const soldiers = 5 + Math.round(n * 3.2);
  const archers = n >= 3 ? Math.round((n - 2) * 1.6) : 0;
  const rams = n >= 2 ? Math.floor(n / 2) : 0;
  const catapults = n >= 3 ? Math.floor((n - 1) / 2) : 0;
  for (let i = 0; i < soldiers; i++) list.push('soldier');
  for (let i = 0; i < archers; i++) list.push('archer');
  for (let i = 0; i < rams; i++) list.push('ram');
  for (let i = 0; i < catapults; i++) list.push('catapult');
  return { list, hpScale };
}

/** Anzahl der Angriffsrichtungen einer Welle. */
export function waveSides(n) {
  return Math.min(4, 1 + Math.floor((n - 1) / 2));
}

export const cellToWorldX = (x) => x - HALF + 0.5;
export const cellToWorldZ = (z) => z - HALF + 0.5;
export const worldToCell = (v) => Math.floor(v + HALF);
