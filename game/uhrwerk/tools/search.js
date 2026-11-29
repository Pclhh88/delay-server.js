// Zufallssuche nach Lösungen für ein Level (Entwickler-Werkzeug).
// node game/uhrwerk/tools/search.js <levelIndex> <anzahlTeile> <versuche>
const path = require('path');
const Core = require(path.join(__dirname, '..', 'core.js'));

const li = +process.argv[2] || 0;
const k = +process.argv[3] || 1;
const tries = +process.argv[4] || 500;
const level = Core.LEVELS[li];

const pool = [];
for (const [t, n] of Object.entries(level.inventory)) for (let i = 0; i < n; i++) pool.push(t);

let seed = +(process.argv[5] || 1);
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const found = [];
let valid = 0;
const t0 = Date.now();
for (let i = 0; i < tries; i++) {
  // zufällige Auswahl von k Teilen aus dem Inventar
  const types = pool.slice().sort(() => rnd() - 0.5).slice(0, k);
  const parts = types.map((type, j) => ({
    id: j, type,
    x: +(0.6 + rnd() * (Core.W - 1.2)).toFixed(1),
    y: +(0.8 + rnd() * (Core.H - 2.2)).toFixed(1),
    angle: Core.PARTS[type].rotatable ? Math.round((rnd() * 2 - 1) * 6) * 15 : 0,
    flip: rnd() < 0.5,
  }));
  if (Core.validate(level, parts).size) continue;
  valid++;
  const r = Core.runHeadless(level, parts, 40);
  if (r.status === 'won') {
    found.push(parts);
    console.log('LÖSUNG', JSON.stringify(parts.map(p => ({ type: p.type, x: p.x, y: p.y, angle: p.angle, flip: p.flip }))), r.t + 's');
  }
}
console.log(`Level ${level.id}: ${found.length} Lösungen aus ${valid} gültigen Versuchen (${k} Teile), ${((Date.now() - t0) / 1000).toFixed(1)}s`);
