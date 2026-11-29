// Gezielte Lösungssuche pro Level (Entwickler-Werkzeug).
const path = require('path');
const Core = require(path.join(__dirname, '..', 'core.js'));
const li = +process.argv[2], tries = +process.argv[3] || 2000;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const R = (a, b) => +(a + rnd() * (b - a)).toFixed(1);
const ang = () => Math.round((rnd() * 2 - 1) * 6) * 15;
const gens = {
  1: () => [{ type: 'spring', x: R(0.6, 4), y: R(1, 13), angle: ang(), flip: false }],
  2: () => [{ type: 'gear', x: R(4, 5.2), y: R(7.6, 9.6), angle: 0, flip: rnd() < .5 }],
  3: () => [{ type: 'belt', x: R(0.8, 3), y: R(2.5, 4.8), angle: Math.round(rnd() * 3) * 15, flip: false },
            { type: 'belt', x: R(3, 5.6), y: R(3.5, 6.5), angle: Math.round(rnd() * 3) * 15, flip: false }],
  4: () => [{ type: 'switch', x: R(3.8, 5.2), y: R(7, 12), angle: 0, flip: rnd() < .5 },
            { type: 'ramp', x: R(5, 8.5), y: R(3, 8), angle: ang(), flip: false },
            { type: 'ramp', x: R(0.5, 4), y: R(3, 8), angle: ang(), flip: false }],
};
const level = Core.LEVELS[li]; let n = 0, v = 0;
for (let i = 0; i < tries; i++) {
  const parts = gens[li]().map((p, j) => ({ id: j, ...p }));
  if (Core.validate(level, parts).size) continue; v++;
  const r = Core.runHeadless(level, parts, 40);
  if (r.status === 'won') { n++; if (n <= 6) console.log(JSON.stringify(parts)); }
}
console.log(`Level ${level.id}: ${n}/${v}`);
