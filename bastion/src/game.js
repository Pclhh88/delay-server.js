// Spiellogik: Phasen, Wellen, Werkzeuge, Bauen, Effekte.
import * as THREE from 'three';
import {
  G, H, HALF, KEEP, BLOCKS, DEFENDERS, START_GOLD, VOLLEY,
  waveComposition, waveSides, cellToWorldX, cellToWorldZ, worldToCell,
} from './config.js';
import { Grid } from './world.js';
import { createScene, BlockRenderer, Ghost, SideMarkers, IS_TOUCH } from './scene.js';
import { CameraRig, Input } from './camera.js';
import { Enemy, Defender, Projectile, Debris, Particles, Dust, keepDistance, keepDistance3, KEEP_CENTER } from './entities.js';
import { animateBanner } from './models.js';
import { Sfx } from './audio.js';
import { UI } from './ui.js';

export const TOOLS = [
  { id: 'pan', name: 'Ansehen', key: '1', hint: IS_TOUCH ? 'Ziehen: Karte verschieben · Zwei Finger: zoomen und drehen' : 'Ziehen: Karte verschieben · Rechte Maustaste: drehen · Mausrad: zoomen' },
  { id: 'stone', name: 'Stein', cost: BLOCKS[1].cost, block: 1, key: '2', hint: 'Steinmauer – robust, darf 2 Felder frei überstehen. Ziehen baut eine ganze Reihe.' },
  { id: 'wood', name: 'Holz', cost: BLOCKS[2].cost, block: 2, key: '3', hint: 'Holzwand – billig und schnell, aber schwach. Nur 1 Feld Überhang.' },
  { id: 'archer', name: 'Schütze', cost: DEFENDERS.archer.cost, key: '4', hint: 'Bogenschütze – auf eine Mauer stellen: je höher, desto weiter schießt er.' },
  { id: 'ballista', name: 'Balliste', cost: DEFENDERS.ballista.cost, key: '5', hint: 'Balliste – durchschlagende Bolzen, nimmt Belagerungsgerät zuerst ins Visier.' },
  { id: 'repair', name: 'Reparieren', key: '6', hint: 'Beschädigte Blöcke oder Verteidiger antippen, um sie zu reparieren.' },
  { id: 'demolish', name: 'Abriss', key: '7', hint: 'Abreißen. Tagsüber volle Erstattung für unbeschädigte Teile. Vorsicht: Darüberliegendes stürzt ein!' },
  { id: 'volley', name: 'Pfeilhagel', key: '8', hint: 'Nachts: Ziel antippen – ein Pfeilhagel geht auf das Gebiet nieder.' },
];

const SIDE_NAMES = { N: 'Norden', S: 'Süden', W: 'Westen', E: 'Osten' };
const BLOCK_COLORS = { 1: 0x8d8a84, 2: 0x8a5a33 };

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    const s = createScene(canvas);
    Object.assign(this, s);
    this.grid = new Grid();
    this.grid.onDestroyed = (x, y, z, t) => this.onBlockDestroyed(x, y, z, t);
    this.blocks = new BlockRenderer(this.scene, this.grid);
    this.ghost = new Ghost(this.scene);
    this.markers = new SideMarkers(this.scene);
    this.rig = new CameraRig(this.camera);
    this.particles = new Particles(this.scene);
    this.dust = new Dust(this.scene);
    this.sfx = new Sfx();
    this.enemies = []; this.defenders = []; this.projectiles = []; this.debris = [];
    this.tool = 'pan';
    this.speed = 1; this.paused = false;
    this.phase = 'menu';
    this.nightK = 0;
    this.time = 0;
    this.hover = null; this.line = null;
    this.flowTimer = 0;
    this.pendingVolleys = [];
    this.best = 0;
    try { this.best = +localStorage.getItem('bastion.best') || 0; } catch { /* privat */ }

    this.ui = new UI(this);
    this.input = new Input(canvas, this.rig, {
      wantsDraw: () => !!this.toolDef().block,
      onHover: (x, y) => { this.hover = { x, y }; this.refreshPreview(); },
      onTap: (x, y, type) => this.onTap(x, y, type),
      onDragStart: (x, y) => this.lineStart(x, y),
      onDrag: (x, y) => this.lineMove(x, y),
      onDragEnd: () => this.lineEnd(),
      onDragCancel: () => { this.line = null; this.ghost.hide(); },
      onKey: (e) => this.onKey(e),
      onAnyInput: () => this.sfx.unlock(),
    });
    canvas.addEventListener('pointerleave', () => { if (!this.line) { this.hover = null; this.ghost.hide(); } });

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.reset();
    this.phase = 'menu';
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.rig.resize(w, h);
  }

  toolDef() { return TOOLS.find((t) => t.id === this.tool); }

  // ---------------- Spielablauf ----------------
  reset() {
    for (const list of [this.enemies, this.projectiles, this.debris]) for (const e of list) { this.scene.remove(e.mesh); if (e.bar) e.bar.dispose(); }
    for (const d of this.defenders) { this.scene.remove(d.mesh); d.bar.dispose(); }
    this.enemies = []; this.defenders = []; this.projectiles = []; this.debris = [];
    this.grid.clear();
    this.particles.clear(); this.dust.clear();
    this.gold = START_GOLD;
    this.wave = 1;
    this.keepHp = KEEP.hp;
    this.kills = 0;
    this.volleyCd = 0;
    this.spawnQueue = []; this.spawnT = 0; this.nightTime = 0;
    this.pendingVolleys = [];
    this.keep.userData.sink = 0;
    this.paused = false;
    this.phase = 'day';
    this.chooseSides();
    this.grid.computeFlow();
    this.setTool('pan');
    this.rig.target.set(0, 0, 4); this.rig.dist = IS_TOUCH ? 46 : 40;
  }

  start() {
    this.reset();
    this.sfx.unlock();
    this.ui.hideOverlays();
    this.ui.toast(`Tag 1 · Späher melden: Angriff aus ${this.sideText()}`, 4200);
    setTimeout(() => { if (this.phase === 'day' && this.wave === 1) this.ui.toast('Baue Mauern und stelle Schützen auf – dann „Nacht beginnen“.', 5000); }, 4400);
  }

  chooseSides() {
    const all = ['N', 'E', 'S', 'W'];
    const n = waveSides(this.wave);
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    this.sides = all.slice(0, n);
    this.markers.show(this.sides);
  }
  sideText() {
    const names = this.sides.map((s) => SIDE_NAMES[s]);
    return names.length > 1 ? names.slice(0, -1).join(', ') + ' und ' + names[names.length - 1] : names[0];
  }

  startNight() {
    if (this.phase !== 'day') return;
    this.phase = 'night';
    const { list, hpScale } = waveComposition(this.wave);
    this.hpScale = hpScale;
    const infantry = list.filter((k) => k === 'soldier' || k === 'archer').sort(() => Math.random() - 0.5);
    const siege = list.filter((k) => k === 'ram' || k === 'catapult');
    const q = [];
    let t = 1.5;
    infantry.forEach((k, i) => { q.push({ kind: k, t, side: this.sides[i % this.sides.length] }); t += k === 'archer' ? 0.75 : 0.55; });
    siege.forEach((k, i) => q.push({ kind: k, t: 4 + i * (t / Math.max(1, siege.length)) * 0.8, side: this.sides[i % this.sides.length] }));
    q.sort((a, b) => a.t - b.t);
    this.spawnQueue = q; this.spawnT = 0; this.nightTime = 0;
    this.waveTotal = q.length;
    this.sfx.play('horn');
    this.ui.toast(`Nacht ${this.wave} · ${q.length} Angreifer aus ${this.sideText()}!`, 3500);
    if (this.tool === 'volley') this.refreshPreview();
  }

  spawn(kind, side) {
    const off = (Math.random() - 0.5) * 18;
    const e = HALF - 0.8;
    const p = { N: [off, -e], S: [off, e], W: [-e, off], E: [e, off] }[side];
    this.enemies.push(new Enemy(this, kind, new THREE.Vector3(p[0], 0, p[1]), this.hpScale));
  }

  endNight() {
    const reward = 80 + this.wave * 30;
    this.gold += reward;
    this.ui.toast(`Nacht ${this.wave} überstanden! +${reward} Gold`, 3500);
    this.sfx.play('victory');
    this.best = Math.max(this.best, this.wave);
    try { localStorage.setItem('bastion.best', String(this.best)); } catch { /* privat */ }
    this.wave++;
    this.phase = 'day';
    this.chooseSides();
    for (const p of this.projectiles) if (p.stuck > 0) p.kill();
    setTimeout(() => { if (this.phase === 'day') this.ui.toast(`Tag ${this.wave} · Angriff erwartet aus ${this.sideText()}`, 4000); }, 3600);
    if (this.tool === 'volley') this.setTool('pan');
  }

  gameOver() {
    if (this.phase === 'over') return;
    this.phase = 'over';
    this.keepHp = 0;
    this.sfx.play('defeat');
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        const p = new THREE.Vector3(KEEP_CENTER.x + (Math.random() - 0.5) * 3, 1 + Math.random() * 6, KEEP_CENTER.z + (Math.random() - 0.5) * 3);
        this.particles.emit(p, 40, { color: 0x8a857c, speed: 5, up: 6, size: 0.25, life: 2.5 });
        this.dust.emit(p, 6, 0x8a8070, 2.2);
        this.sfx.play('crumble');
        this.rig.addShake(0.3);
      }, i * 220);
    }
    this.keep.userData.sink = 0.001;
    this.best = Math.max(this.best, this.wave - 1);
    try { localStorage.setItem('bastion.best', String(this.best)); } catch { /* privat */ }
    setTimeout(() => this.ui.showGameOver({ nights: this.wave - 1, kills: this.kills, best: this.best }), 2200);
  }

  damageKeep(d) {
    if (this.phase === 'over') return;
    this.keepHp -= d;
    this.ui.flashKeep();
    if (this.keepHp <= 0) this.gameOver();
  }

  // ---------------- Werkzeuge ----------------
  setTool(id) {
    if (id === 'volley' && this.phase !== 'night') { this.ui.toast('Der Pfeilhagel kann nur nachts eingesetzt werden.', 2000); return; }
    this.tool = id;
    this.ui.setActiveTool(id);
    this.ui.info(this.toolDef().hint);
    this.line = null;
    this.refreshPreview();
  }

  onKey(e) {
    if (this.phase === 'menu') return;
    const t = TOOLS.find((x) => x.key === e.key);
    if (t) { this.setTool(t.id); return; }
    if (e.code === 'Space') { e.preventDefault(); if (this.phase === 'day') this.startNight(); }
    else if (e.code === 'KeyP') this.togglePause();
    else if (e.code === 'Escape') this.setTool('pan');
  }

  togglePause() { this.paused = !this.paused; this.ui.setPaused(this.paused); }
  toggleSpeed() { this.speed = this.speed === 1 ? 2 : 1; return this.speed; }

  /** Ziel unter dem Zeiger für den aktuellen Werkzeugtyp. */
  pick(px, py) {
    const ray = this.rig.rayFrom(px, py);
    const hit = this.grid.raycast(ray.origin, ray.direction);
    return { hit, ray };
  }
  pickDefender(ray, maxT) {
    let best = null, bt = maxT;
    const v = new THREE.Vector3();
    for (const d of this.defenders) {
      if (d.dead) continue;
      v.set(d.pos.x, d.pos.y + 0.5, d.pos.z);
      const t = v.clone().sub(ray.origin).dot(ray.direction);
      if (t < 0 || t > bt) continue;
      const dist = ray.at(t, new THREE.Vector3()).distanceTo(v);
      if (dist < 0.55) { bt = t; best = d; }
    }
    return best;
  }

  defenderAt(x, y, z) { return this.defenders.find((d) => !d.dead && d.x === x && d.y === y && d.z === z); }
  enemyInCell(x, z) {
    const wx = cellToWorldX(x), wz = cellToWorldZ(z);
    return this.enemies.some((e) => !e.dead && Math.abs(e.pos.x - wx) < 0.5 + e.def.radius * 0.7 && Math.abs(e.pos.z - wz) < 0.5 + e.def.radius * 0.7);
  }

  blockTarget(px, py) {
    const { hit } = this.pick(px, py);
    if (!hit || hit.keep) return null;
    return { x: hit.x + hit.nx, y: hit.y + hit.ny, z: hit.z + hit.nz };
  }

  validateBlocks(cells, type) {
    const g = this.grid, cost = BLOCKS[type].cost;
    const L = G * G;
    const saved = [];
    for (const c of cells) {
      c.ok = g.inside(c.x, c.y, c.z) && g.buildable(c.x, c.z) && !g.get(c.x, c.y, c.z)
        && !this.defenderAt(c.x, c.y, c.z) && !(c.y === 0 && this.enemyInCell(c.x, c.z));
      if (c.ok) { const i = c.x + c.z * G + c.y * L; saved.push(i); g.type[i] = type; c.i = i; }
    }
    const unstable = new Set();
    if (saved.length) {
      const out = g.computeStability();
      for (let k = 0; k < out.length; k += 3) unstable.add(out[k] + out[k + 2] * G + out[k + 1] * L);
      for (const i of saved) g.type[i] = 0;
    }
    let budget = this.gold;
    for (const c of cells) {
      if (!c.ok) continue;
      if (unstable.has(c.i)) { c.ok = false; c.reason = 'Statik'; continue; }
      if (budget < cost) { c.ok = false; c.reason = 'Gold'; continue; }
      budget -= cost;
    }
    return cells;
  }

  defenderTarget(px, py) {
    const { hit } = this.pick(px, py);
    if (!hit || hit.keep) return null;
    let x = hit.x, z = hit.z, y;
    if (hit.ground) y = 0;
    else { y = hit.y + 1; while (y < H && this.grid.get(x, y, z)) y++; }
    const kind = this.tool;
    const g = this.grid;
    let ok = y < H && g.buildable(x, z) && !g.get(x, y, z) && !this.defenderAt(x, y, z) && (y === 0 || g.get(x, y - 1, z) > 0);
    if (ok && y === 0 && this.enemyInCell(x, z)) ok = false;
    const afford = this.gold >= DEFENDERS[kind].cost;
    return { x, y, z, ok: ok && afford, reason: !ok ? 'Platz' : !afford ? 'Gold' : '' };
  }

  editTarget(px, py) {
    const { hit, ray } = this.pick(px, py);
    const maxT = hit ? hit.t + 0.3 : 300;
    const d = this.pickDefender(ray, maxT);
    if (d) return { def: d };
    if (!hit || hit.keep || hit.ground) return null;
    return { x: hit.x, y: hit.y, z: hit.z, type: this.grid.get(hit.x, hit.y, hit.z) };
  }

  repairCost(t) {
    if (t.def) return Math.ceil(DEFENDERS[t.def.kind].cost * (1 - t.def.hp / t.def.maxHp) * 0.5);
    const b = BLOCKS[t.type];
    return Math.ceil(b.cost * (1 - this.grid.hpAt(t.x, t.y, t.z) / b.hp) * 0.7);
  }
  refundValue(t) {
    if (t.def) return Math.floor(DEFENDERS[t.def.kind].cost * 0.6 * (t.def.hp / t.def.maxHp));
    const b = BLOCKS[t.type];
    const ratio = this.grid.hpAt(t.x, t.y, t.z) / b.hp;
    return Math.floor(b.cost * ratio * (this.phase === 'day' && ratio >= 0.999 ? 1 : 0.5));
  }

  refreshPreview() {
    if (this.line) return;
    this.ghost.hide();
    if (!this.hover || this.phase === 'menu' || this.phase === 'over') return;
    const { x: px, y: py } = this.hover;
    const tool = this.toolDef();
    if (tool.block) {
      const c = this.blockTarget(px, py);
      if (!c) return;
      const cells = this.validateBlocks([c], tool.block);
      this.ghost.setCells(cells);
      if (!cells[0].ok && cells[0].reason === 'Statik') this.ui.info('Hier hätte der Block keinen Halt – erst eine Stütze bauen.');
      else this.ui.info(tool.hint);
    } else if (tool.id === 'archer' || tool.id === 'ballista') {
      const t = this.defenderTarget(px, py);
      if (!t) return;
      this.ghost.setCells([{ x: t.x, y: t.y, z: t.z, ok: t.ok, color: 0x6ab8ff }]);
      const r = DEFENDERS[tool.id].range + t.y * DEFENDERS[tool.id].heightBonus;
      this.ghost.showRing(cellToWorldX(t.x), t.y, cellToWorldZ(t.z), r, t.ok);
    } else if (tool.id === 'repair' || tool.id === 'demolish') {
      const t = this.editTarget(px, py);
      if (!t) return;
      if (t.def) {
        this.ghost.showEdges(t.def.x, t.def.y, t.def.z, tool.id === 'repair' ? 0x7dff8a : 0xff5040);
        this.ui.info(tool.id === 'repair' ? `${DEFENDERS[t.def.kind].name} heilen: ${this.repairCost(t)} Gold` : `${DEFENDERS[t.def.kind].name} entlassen: +${this.refundValue(t)} Gold`);
      } else {
        this.ghost.showEdges(t.x, t.y, t.z, tool.id === 'repair' ? 0x7dff8a : 0xff5040);
        this.ui.info(tool.id === 'repair' ? `Reparatur: ${this.repairCost(t)} Gold` : `Abriss: +${this.refundValue(t)} Gold`);
      }
    } else if (tool.id === 'volley') {
      const p = this.rig.screenToGround(px, py);
      if (p) this.ghost.showDisc(p.x, p.z, VOLLEY.radius);
    }
  }

  lineCells(end) {
    const s = this.line.start;
    const dx = end.x - s.x, dz = end.z - s.z;
    const cells = [];
    const n = Math.min(40, Math.max(Math.abs(dx), Math.abs(dz)));
    const alongX = Math.abs(dx) >= Math.abs(dz);
    for (let i = 0; i <= n; i++) {
      cells.push(alongX ? { x: s.x + Math.sign(dx) * i, y: s.y, z: s.z } : { x: s.x, y: s.y, z: s.z + Math.sign(dz) * i });
    }
    return cells;
  }
  lineStart(px, py) {
    const c = this.blockTarget(px, py);
    if (!c) { this.line = null; return; }
    this.line = { start: c, cells: [c] };
    this.lineMove(px, py);
  }
  lineMove(px, py) {
    if (!this.line) return;
    const s = this.line.start;
    const p = this.rig.screenToGround(px, py, s.y);
    if (!p) return;
    const end = { x: worldToCell(p.x), z: worldToCell(p.z) };
    const cells = this.validateBlocks(this.lineCells(end), this.toolDef().block);
    this.line.cells = cells;
    this.ghost.setCells(cells);
    const ok = cells.filter((c) => c.ok).length;
    this.ui.info(`${ok} Block${ok === 1 ? '' : 'e'} · ${ok * this.toolDef().cost} Gold` + (cells.some((c) => c.reason === 'Gold') ? ' · nicht genug Gold für alle' : ''));
  }
  lineEnd() {
    if (!this.line) return;
    const cells = this.line.cells;
    this.line = null;
    this.ghost.hide();
    this.placeBlocks(cells);
    this.ui.info(this.toolDef().hint);
  }
  placeBlocks(cells) {
    const type = this.toolDef().block;
    const cost = BLOCKS[type].cost;
    let n = 0;
    for (const c of cells) {
      if (!c.ok || this.gold < cost) continue;
      this.grid.set(c.x, c.y, c.z, type);
      this.gold -= cost; n++;
      this.dust.emit(new THREE.Vector3(cellToWorldX(c.x), c.y + 0.1, cellToWorldZ(c.z)), 1, 0xc8bca0, 0.5);
    }
    if (n) this.sfx.play(type === 1 ? 'place' : 'wood');
    else this.sfx.play('error');
    // Platzieren darf keine Statik ändern, aber zur Sicherheit sofort prüfen
    this.grid.structDirty = true;
  }

  onTap(px, py, ptype) {
    if (this.phase === 'menu' || this.phase === 'over') return;
    this.hover = { x: px, y: py };
    const tool = this.toolDef();
    if (tool.block) {
      const c = this.blockTarget(px, py);
      if (!c) return;
      const cells = this.validateBlocks([c], tool.block);
      if (!cells[0].ok) { this.sfx.play('error'); if (cells[0].reason === 'Gold') this.ui.toast('Nicht genug Gold', 1200); else if (cells[0].reason === 'Statik') this.ui.toast('Kein Halt – erst eine Stütze bauen', 1500); }
      else this.placeBlocks(cells);
    } else if (tool.id === 'archer' || tool.id === 'ballista') {
      const t = this.defenderTarget(px, py);
      if (!t) return;
      if (!t.ok) { this.sfx.play('error'); if (t.reason === 'Gold') this.ui.toast('Nicht genug Gold', 1200); return; }
      this.gold -= DEFENDERS[tool.id].cost;
      this.addDefender(tool.id, t.x, t.y, t.z);
      this.sfx.play('place');
    } else if (tool.id === 'repair') {
      const t = this.editTarget(px, py);
      if (!t) return;
      const c = this.repairCost(t);
      if (c <= 0) return;
      if (this.gold < c) { this.sfx.play('error'); this.ui.toast('Nicht genug Gold', 1200); return; }
      this.gold -= c;
      if (t.def) t.def.hp = t.def.maxHp;
      else { this.grid.hp[this.grid.idx(t.x, t.y, t.z)] = BLOCKS[t.type].hp; this.grid.renderDirty = true; }
      this.sfx.play('place');
    } else if (tool.id === 'demolish') {
      const t = this.editTarget(px, py);
      if (!t) return;
      this.gold += this.refundValue(t);
      if (t.def) { t.def.die(); this.sfx.play('click'); }
      else {
        this.grid.remove(t.x, t.y, t.z);
        this.onBlockDestroyed(t.x, t.y, t.z, t.type);
      }
    } else if (tool.id === 'volley') {
      if (this.phase !== 'night') return;
      if (this.volleyCd > 0) { this.sfx.play('error'); return; }
      const p = this.rig.screenToGround(px, py);
      if (!p) return;
      this.volleyCd = VOLLEY.cooldown;
      this.launchVolley(p);
    }
    if (ptype === 'mouse') this.refreshPreview(); else this.ghost.hide();
  }

  repairAll() {
    const g = this.grid, L = G * G;
    let total = 0;
    const todo = [];
    for (let i = 0; i < g.type.length; i++) {
      const t = g.type[i];
      if (!t) continue;
      const b = BLOCKS[t];
      if (g.hp[i] < b.hp) { const c = b.cost * (1 - g.hp[i] / b.hp) * 0.7; todo.push([i, c, b.hp]); total += c; }
    }
    for (const d of this.defenders) if (!d.dead && d.hp < d.maxHp) { const c = DEFENDERS[d.kind].cost * (1 - d.hp / d.maxHp) * 0.5; todo.push([d, c]); total += c; }
    if (!todo.length) { this.ui.toast('Alles ist in bestem Zustand.', 1500); return; }
    todo.sort((a, b) => a[1] - b[1]);
    let spent = 0, done = 0;
    for (const item of todo) {
      const c = Math.ceil(item[1]);
      if (this.gold < c) break;
      this.gold -= c; spent += c; done++;
      if (typeof item[0] === 'number') g.hp[item[0]] = item[2];
      else item[0].hp = item[0].maxHp;
    }
    g.renderDirty = true;
    void L;
    this.sfx.play(done ? 'place' : 'error');
    this.ui.toast(done === todo.length ? `Alles repariert (${spent} Gold)` : `${done} von ${todo.length} repariert – Gold reicht nicht`, 2000);
  }
  repairAllCost() {
    const g = this.grid;
    let total = 0;
    for (let i = 0; i < g.type.length; i++) {
      const t = g.type[i];
      if (t && g.hp[i] < BLOCKS[t].hp) total += Math.ceil(BLOCKS[t].cost * (1 - g.hp[i] / BLOCKS[t].hp) * 0.7);
    }
    for (const d of this.defenders) if (!d.dead && d.hp < d.maxHp) total += Math.ceil(DEFENDERS[d.kind].cost * (1 - d.hp / d.maxHp) * 0.5);
    return total;
  }

  launchVolley(p) {
    this.sfx.play('volley');
    for (let i = 0; i < VOLLEY.arrows; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * VOLLEY.radius;
      const to = new THREE.Vector3(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r);
      const from = new THREE.Vector3(KEEP_CENTER.x + (Math.random() - 0.5) * 2, 9, KEEP_CENTER.z + (Math.random() - 0.5) * 2);
      const t = 1.6 + Math.random() * 0.5;
      this.pendingVolleys.push({ at: this.time + i * 0.025, from, to, t });
    }
  }

  // ---------------- Effekte & Callbacks ----------------
  addDefender(kind, x, y, z) { const d = new Defender(this, kind, x, y, z); this.defenders.push(d); return d; }
  addProjectile(o) { this.projectiles.push(new Projectile(this, o)); }
  soundAt(name, pos, vol = 1) {
    const d = Math.hypot(pos.x - this.rig.target.x, pos.z - this.rig.target.z);
    const k = Math.max(0, 1 - d / 55) * Math.max(0.35, 1 - this.rig.dist / 110);
    this.sfx.play(name, vol * k);
  }
  chips(pos, color, n = 4) { this.particles.emit(pos, n, { color, speed: 2.2, up: 3, size: 0.09, life: 0.9, spread: 0.15 }); }
  dustAt(pos, n, color = 0xa89c88, size = 1) { this.dust.emit(pos, n, color, size); }

  onBlockDestroyed(x, y, z, t) {
    const p = new THREE.Vector3(cellToWorldX(x), y + 0.5, cellToWorldZ(z));
    this.particles.emit(p, 14, { color: BLOCK_COLORS[t], speed: 2.8, up: 4, size: 0.18, life: 1.6, spread: 0.4 });
    this.dust.emit(p, 3, t === 1 ? 0xa59d90 : 0x9a8466, 1.1);
    this.soundAt('crumble', p, 0.6);
  }

  explosion(p, r, dmg) {
    const g = this.grid;
    const R = r + 0.5;
    const x0 = worldToCell(p.x - R), x1 = worldToCell(p.x + R), z0 = worldToCell(p.z - R), z1 = worldToCell(p.z + R);
    const y0 = Math.max(0, Math.floor(p.y - R)), y1 = Math.min(H - 1, Math.floor(p.y + R));
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      if (!g.get(x, y, z)) continue;
      const d = Math.hypot(cellToWorldX(x) - p.x, y + 0.5 - p.y, cellToWorldZ(z) - p.z);
      if (d < R) g.damage(x, y, z, dmg * (1 - (d / R) * 0.75));
    }
    if (keepDistance3(p) < r) this.damageKeep(dmg * 0.5);
    for (const d of this.defenders) {
      if (d.dead) continue;
      const dist = Math.hypot(d.pos.x - p.x, d.pos.y + 0.5 - p.y, d.pos.z - p.z);
      if (dist < r) d.hit(dmg * 0.8 * (1 - dist / r));
    }
    this.particles.emit(p, 22, { color: 0x7d7870, speed: 4, up: 5, size: 0.16, life: 1.4, spread: 0.3 });
    this.dust.emit(p, 6, 0x9c9282, 1.6);
    this.soundAt('impact', p, 1);
    const cd = Math.hypot(p.x - this.rig.target.x, p.z - this.rig.target.z);
    this.rig.addShake(Math.max(0, 0.35 - cd * 0.012));
  }

  debrisImpact(deb, cx, cy, cz, speed) {
    const g = this.grid;
    if (cy >= 0) {
      if (g.get(cx, cy, cz)) g.damage(cx, cy, cz, (8 + speed * 5) * BLOCKS[deb.type].mass);
      else if (g.isKeep(cx, cz)) this.damageKeep(4);
    }
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.pos.x - deb.pos.x, e.pos.z - deb.pos.z) < 0.6 + e.def.radius) e.hit(20 + speed * 4);
    }
    for (const d of this.defenders) {
      if (!d.dead && d.x === cx && d.z === cz && Math.abs(d.pos.y - deb.pos.y) < 1.5) d.hit(30);
    }
    const p = deb.pos;
    this.particles.emit(p, 9, { color: BLOCK_COLORS[deb.type], speed: 3, up: 3.5, size: 0.17, life: 1.5, spread: 0.35 });
    this.dust.emit(p, 2, deb.type === 1 ? 0xa59d90 : 0x9a8466, 1.3);
    this.soundAt('crumble', p, 0.7);
    this.rig.addShake(0.04);
  }

  onEnemyKilled(e) {
    this.kills++;
    this.gold += e.def.gold;
    this.soundAt('death', e.pos, 0.6);
    if (e.def.siege) {
      const c = e.center(new THREE.Vector3());
      this.particles.emit(c, 26, { color: 0x6d4a2a, speed: 3.5, up: 5, size: 0.16, life: 1.8, spread: 0.5 });
      this.dust.emit(c, 4, 0x8a7a60, 1.4);
      this.soundAt('crumble', c, 0.8);
      this.soundAt('coin', c, 0.6);
    }
  }
  onDefenderLost(d) {
    this.particles.emit(new THREE.Vector3(d.pos.x, d.pos.y + 0.5, d.pos.z), 8, { color: 0x2c4f8f, speed: 2, up: 3, size: 0.1, life: 1 });
    if (this.phase === 'night') this.ui.toast(`${DEFENDERS[d.kind].name} gefallen`, 1400);
  }

  // ---------------- Hauptschleife ----------------
  step(dt) {
    this.time += dt;
    const g = this.grid;
    if (this.phase === 'night') {
      this.spawnT += dt; this.nightTime += dt;
      while (this.spawnQueue.length && this.spawnQueue[0].t <= this.spawnT) {
        const s = this.spawnQueue.shift();
        this.spawn(s.kind, s.side);
      }
      this.volleyCd = Math.max(0, this.volleyCd - dt);
    }
    while (this.pendingVolleys.length && this.pendingVolleys[0].at <= this.time) {
      const v = this.pendingVolleys.shift();
      this.addProjectile({ kind: 'arrow', team: 'def', pos: v.from, vel: new THREE.Vector3().subVectors(v.to, v.from).divideScalar(v.t).add(new THREE.Vector3(0, 0.5 * 9.8 * v.t, 0)), gravity: 9.8, dmg: VOLLEY.dmg, hitR: 0.5 });
    }

    if (g.flowDirty) {
      this.flowTimer -= dt;
      if (this.flowTimer <= 0) { g.computeFlow(); this.flowTimer = 0.25; }
    }

    for (const e of this.enemies) e.update(dt);
    for (const d of this.defenders) d.update(dt);
    for (const p of this.projectiles) p.update(dt);
    for (const d of this.debris) d.update(dt);

    if (g.structDirty) {
      const out = g.computeStability();
      for (let k = 0; k < out.length; k += 3) {
        const x = out[k], y = out[k + 1], z = out[k + 2];
        const t = g.remove(x, y, z);
        if (t) this.debris.push(new Debris(this, x, y, z, t, Math.random() * 0.12));
      }
      if (out.length >= 6) this.soundAt('crumble', new THREE.Vector3(cellToWorldX(out[0]), out[1], cellToWorldZ(out[2])), 1);
      g.structDirty = false;
    }

    this.enemies = this.enemies.filter((e) => !e.remove);
    this.defenders = this.defenders.filter((d) => !d.dead);
    this.projectiles = this.projectiles.filter((p) => !p.remove);
    this.debris = this.debris.filter((d) => !d.remove);

    this.particles.update(dt);
    this.dust.update(dt);

    if (this.phase === 'night' && !this.spawnQueue.length && !this.enemies.some((e) => !e.dead)) this.endNight();
  }

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const rdt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.input.updateKeys(rdt);
    if (this.phase === 'menu') this.rig.yaw += rdt * 0.05;
    this.rig.update(rdt);

    if (!this.paused && this.phase !== 'menu') {
      for (let i = 0; i < this.speed; i++) this.step(rdt);
    } else if (this.phase === 'menu') {
      this.particles.update(rdt); this.dust.update(rdt);
    }

    const target = this.phase === 'night' ? 1 : 0;
    if (Math.abs(this.nightK - target) > 0.001) {
      this.nightK += Math.sign(target - this.nightK) * Math.min(Math.abs(target - this.nightK), rdt * 0.5);
      this.setNight(this.nightK);
      for (const m of Object.values(this.markers.items)) m.userData.arrow.material.userData.k = 1 - this.nightK * 0.6;
    }
    const tl = this.torchLight;
    tl.intensity = (tl.userData.base || 0) * (0.85 + 0.1 * Math.sin(now * 0.013) + 0.05 * Math.sin(now * 0.031));
    animateBanner(this.keep, now / 1000);
    this.markers.animate(now / 1000);
    if (this.keep.userData.sink) {
      this.keep.userData.sink = Math.min(4, this.keep.userData.sink + rdt * 1.5);
      this.keep.position.y = -this.keep.userData.sink;
      this.keep.rotation.z = this.keep.userData.sink * 0.03;
    } else if (this.keep.position.y !== 0) { this.keep.position.y = 0; this.keep.rotation.z = 0; }

    this.blocks.update();
    if (this.hover && !this.line && this.tool !== 'pan' && (this.grid.renderDirty === false)) {
      // Vorschau gelegentlich auffrischen (Gold, Gegner bewegen sich)
      if ((this._pv = (this._pv || 0) + rdt) > 0.2) { this._pv = 0; if (!IS_TOUCH) this.refreshPreview(); }
    }
    this.renderer.render(this.scene, this.camera);
    this.ui.update(rdt);
  }
}
