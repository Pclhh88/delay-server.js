// Verfolgt die erste Kugel einer Konfiguration (Entwickler-Werkzeug).
const path = require('path');
const Core = require(path.join(__dirname, '..', 'core.js'));
const li = +process.argv[2]; const parts = JSON.parse(process.argv[3]).map((p, i) => ({ id: i, angle: 0, flip: false, ...p }));
const sim = Core.createSim(Core.LEVELS[li], parts);
for (let i = 0; i < 60 * 12 && sim.status === 'running'; i++) {
  sim.step();
  if (i % 15 === 0) console.log(sim.t.toFixed(2), sim.balls.map(b => { const p = b.getPosition(); return p.x.toFixed(2) + ',' + p.y.toFixed(2); }).join(' | '));
}
console.log(sim.status, sim.reason, sim.caught);
