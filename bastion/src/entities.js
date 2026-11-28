// Einheiten, Geschosse, Trümmer und Partikel.
import * as THREE from 'three';
import { G, HALF, KEEP, ENEMIES, DEFENDERS, worldToCell, cellToWorldX, cellToWorldZ } from './config.js';
import { enemyModel, defenderModel, mat } from './models.js';
import { DOT_TEXTURE } from './scene.js';

const KX0 = KEEP.x0 - HALF, KX1 = KX0 + KEEP.size, KZ0 = KEEP.z0 - HALF, KZ1 = KZ0 + KEEP.size;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + Math.random() * (b - a);
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

export function keepDistance(p) {
  const cx = clamp(p.x, KX0, KX1), cz = clamp(p.z, KZ0, KZ1);
  return Math.hypot(p.x - cx, p.z - cz);
}
export function keepDistance3(p) {
  const cx = clamp(p.x, KX0, KX1), cz = clamp(p.z, KZ0, KZ1), cy = clamp(p.y, 0, KEEP.height);
  return Math.hypot(p.x - cx, p.y - cy, p.z - cz);
}
export const KEEP_CENTER = new THREE.Vector3((KX0 + KX1) / 2, 3, (KZ0 + KZ1) / 2);

function angleLerp(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/** Ballistische Startgeschwindigkeit, um nach Zeit t bei `to` anzukommen. */
export function ballistic(from, to, t, g) {
  return new THREE.Vector3((to.x - from.x) / t, (to.y - from.y + 0.5 * g * t * t) / t, (to.z - from.z) / t);
}

// ---------- Lebensbalken ----------
const barBgGeo = new THREE.PlaneGeometry(1, 0.1);
const barFgGeo = new THREE.PlaneGeometry(1, 0.1).translate(0.5, 0, 0);
const barBgMat = new THREE.MeshBasicMaterial({ color: 0x140a08, transparent: true, opacity: 0.75, depthWrite: false });
const barMats = {
  enemy: new THREE.MeshBasicMaterial({ color: 0xe0443a, depthWrite: false, transparent: true }),
  def: new THREE.MeshBasicMaterial({ color: 0x5ec3ff, depthWrite: false, transparent: true }),
};
class HealthBar {
  constructor(scene, w, team) {
    this.w = w;
    this.g = new THREE.Group();
    const bg = new THREE.Mesh(barBgGeo, barBgMat); bg.scale.x = w + 0.06; bg.scale.y = 1.4;
    this.fg = new THREE.Mesh(barFgGeo, barMats[team]); this.fg.position.set(-w / 2, 0, 0.001);
    bg.renderOrder = 10; this.fg.renderOrder = 11;
    this.g.add(bg, this.fg);
    this.g.visible = false;
    this.scene = scene; scene.add(this.g);
  }
  update(pos, y, ratio, cam) {
    if (ratio >= 0.999) { this.g.visible = false; return; }
    this.g.visible = true;
    this.g.position.set(pos.x, pos.y + y, pos.z);
    this.g.quaternion.copy(cam.quaternion);
    this.fg.scale.x = Math.max(0.001, this.w * ratio);
  }
  dispose() { this.scene.remove(this.g); }
}

// ---------- Angreifer ----------
export class Enemy {
  constructor(g, kind, pos, hpScale) {
    this.g = g; this.kind = kind; this.def = ENEMIES[kind];
    this.maxHp = this.def.hp * hpScale; this.hp = this.maxHp;
    this.mesh = enemyModel(kind);
    this.mesh.position.copy(pos);
    g.scene.add(this.mesh);
    this.pos = this.mesh.position;
    this.vel = new THREE.Vector3();
    this.heading = Math.atan2(-pos.x, -pos.z);
    this.mesh.rotation.y = this.heading;
    this.atkT = Math.random() * this.def.hitRate || 0.5;
    this.reloadT = (this.def.reload || 1) * rand(0.3, 0.8);
    this.target = null; this.retarget = 0;
    this.dead = false; this.deathT = 0; this.remove = false;
    this.walk = Math.random() * 10; this.fireAnim = 0; this.lunge = 0;
    this.bar = new HealthBar(g.scene, this.def.siege ? 1.1 : 0.55, 'enemy');
    this.stuckT = 0;
  }
  center(out) { return out.set(this.pos.x, this.pos.y + this.def.height * 0.55, this.pos.z); }
  hit(dmg) {
    if (this.dead) return;
    this.hp -= dmg;
    if (this.hp <= 0) this.die();
  }
  die() {
    this.dead = true; this.bar.dispose();
    this.g.onEnemyKilled(this);
  }
  get range() {
    // Zieht sich eine Nacht in die Länge, rücken Katapulte näher heran.
    const r = this.def.range;
    if (this.kind !== 'catapult') return r;
    const late = Math.max(0, Math.min(1, (this.g.nightTime - 100) / 60));
    return r - late * (r - 6);
  }
  findRangedTarget() {
    const g = this.g, r = this.range;
    let best = null, bd = r;
    const isCat = this.kind === 'catapult';
    for (const d of g.defenders) {
      if (d.dead || d.falling) continue;
      const dist = Math.hypot(d.pos.x - this.pos.x, d.pos.z - this.pos.z);
      if (dist < bd) { bd = dist; best = d; }
    }
    // Katapulte beschießen bevorzugt Mauern: Verteidiger nur, wenn sie nah sind oder selten zufällig.
    if (best && (!isCat || bd < 7 || Math.random() < 0.25)) return { type: 'def', ref: best };
    if (!isCat) return null;
    if (keepDistance(this.pos) < r) return { type: 'keep' };
    const grid = g.grid;
    const cx = worldToCell(this.pos.x), cz = worldToCell(this.pos.z);
    const R = Math.ceil(r);
    let bb = null; bd = r * r;
    if (best) bb = { type: 'def', ref: best };
    for (let z = Math.max(0, cz - R); z <= Math.min(G - 1, cz + R); z++) {
      for (let x = Math.max(0, cx - R); x <= Math.min(G - 1, cx + R); x++) {
        if (!grid.type[x + z * G]) continue;
        const dx = cellToWorldX(x) - this.pos.x, dz = cellToWorldZ(z) - this.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bd) {
          let top = 0; while (top + 1 < 10 && grid.get(x, top + 1, z)) top++;
          bd = d2; bb = { type: 'block', x, y: top, z };
        }
      }
    }
    return bb;
  }
  targetValid() {
    const t = this.target;
    if (!t) return false;
    if (t.type === 'def') return !t.ref.dead && !t.ref.falling && Math.hypot(t.ref.pos.x - this.pos.x, t.ref.pos.z - this.pos.z) < this.range + 0.5;
    if (t.type === 'block') return this.g.grid.get(t.x, t.y, t.z) > 0 && Math.hypot(cellToWorldX(t.x) - this.pos.x, cellToWorldZ(t.z) - this.pos.z) < this.range + 0.5;
    if (t.type === 'keep') return keepDistance(this.pos) < this.range + 0.5;
    return true;
  }
  targetPoint(out) {
    const t = this.target;
    if (t.type === 'def') return out.set(t.ref.pos.x, t.ref.pos.y + 0.5, t.ref.pos.z);
    if (t.type === 'block') return out.set(cellToWorldX(t.x), t.y + 0.6, cellToWorldZ(t.z));
    return out.set(clamp(this.pos.x, KX0 + 0.5, KX1 - 0.5), rand(2, 6), clamp(this.pos.z, KZ0 + 0.5, KZ1 - 0.5));
  }
  face(x, z, dt, k = 8) {
    const a = Math.atan2(x - this.pos.x, z - this.pos.z);
    this.heading = angleLerp(this.heading, a, Math.min(1, dt * k));
  }
  fire() {
    const g = this.g;
    const to = this.targetPoint(new THREE.Vector3());
    if (this.kind === 'catapult') {
      to.x += rand(-0.7, 0.7); to.z += rand(-0.7, 0.7);
      const from = tmp.set(this.pos.x - Math.sin(this.heading) * 0.6, this.pos.y + 1.6, this.pos.z - Math.cos(this.heading) * 0.6).clone();
      const d = from.distanceTo(to);
      const t = 1.3 + d * 0.06;
      g.addProjectile({ kind: 'boulder', team: 'enemy', pos: from, vel: ballistic(from, to, t, 9.8), gravity: 9.8, dmg: this.def.dmg, splash: this.def.splash });
      this.fireAnim = 1;
      g.soundAt('throw', this.pos, 0.8);
    } else {
      const from = this.center(new THREE.Vector3()); from.y += 0.2;
      const d = from.distanceTo(to);
      const t = Math.max(0.25, d / 15);
      g.addProjectile({ kind: 'bolt', team: 'enemy', pos: from, vel: ballistic(from, to, t, 6), gravity: 6, dmg: this.def.dmg, hitR: 0.45 });
      g.soundAt('arrow', this.pos, 0.5);
    }
  }
  melee(dt, onHit) {
    this.atkT -= dt;
    if (this.atkT <= 0) { this.atkT = this.def.hitRate; this.lunge = 1; onHit(); }
  }
  blockedAt(x, z) {
    const r = this.def.radius * 0.7, grid = this.g.grid;
    return grid.blockedCell(worldToCell(x - r), worldToCell(z - r)) || grid.blockedCell(worldToCell(x + r), worldToCell(z - r))
      || grid.blockedCell(worldToCell(x - r), worldToCell(z + r)) || grid.blockedCell(worldToCell(x + r), worldToCell(z + r));
  }
  update(dt) {
    const g = this.g, d = this.def;
    if (this.dead) {
      this.deathT += dt;
      const k = Math.min(1, this.deathT * 2.2);
      if (d.siege) { this.mesh.rotation.z = k * 0.35; this.pos.y = -k * 0.5; }
      else { this.mesh.rotation.x = -k * 1.45; this.pos.y = -Math.max(0, this.deathT - 1) * 0.6; }
      if (this.deathT > 2) { this.remove = true; g.scene.remove(this.mesh); }
      return;
    }
    const grid = g.grid;
    const cx = clamp(worldToCell(this.pos.x), 0, G - 1), cz = clamp(worldToCell(this.pos.z), 0, G - 1);
    let attacking = false;
    let mx = 0, mz = 0;

    if (d.range) {
      this.retarget -= dt;
      if (this.retarget <= 0 || !this.targetValid()) {
        this.retarget = rand(0.7, 1.2);
        this.target = this.findRangedTarget();
        if (this.target && !this.targetValid()) this.target = null;
      }
      if (this.target) {
        attacking = true;
        const tp = this.targetPoint(tmp2);
        this.face(tp.x, tp.z, dt, 4);
        this.reloadT -= dt;
        if (this.reloadT <= 0) { this.reloadT = d.reload * rand(0.85, 1.15); this.fire(); }
      }
    }
    if (!attacking && !d.siege) {
      for (const df of g.defenders) {
        if (df.dead || df.falling || df.y !== 0) continue;
        if (Math.hypot(df.pos.x - this.pos.x, df.pos.z - this.pos.z) < d.radius + 0.5) {
          attacking = true;
          this.face(df.pos.x, df.pos.z, dt);
          this.melee(dt, () => { df.hit(d.dmg); g.soundAt('hit', this.pos, 0.6); });
          break;
        }
      }
    }
    if (!attacking) {
      const step = grid.nextStep(cx, cz);
      if (step) {
        const tx = cellToWorldX(step.x), tz = cellToWorldZ(step.z);
        if (step.keep) {
          if (keepDistance(this.pos) < d.radius + 0.25) {
            attacking = true;
            this.face(KEEP_CENTER.x, KEEP_CENTER.z, dt);
            this.melee(dt, () => {
              g.damageKeep(d.dmg);
              g.chips(tmp.set(clamp(this.pos.x, KX0, KX1), 0.6, clamp(this.pos.z, KZ0, KZ1)), 0x9a948a, d.siege ? 10 : 3);
              g.soundAt(d.siege ? 'impact' : 'hit', this.pos, d.siege ? 0.5 : 0.5);
            });
          } else {
            mx = clamp(this.pos.x, KX0, KX1) - this.pos.x; mz = clamp(this.pos.z, KZ0, KZ1) - this.pos.z;
          }
        } else if (step.wall) {
          const bx0 = tx - 0.5, bx1 = tx + 0.5, bz0 = tz - 0.5, bz1 = tz + 0.5;
          const bd = Math.hypot(this.pos.x - clamp(this.pos.x, bx0, bx1), this.pos.z - clamp(this.pos.z, bz0, bz1));
          if (bd < d.radius + 0.15) {
            attacking = true;
            this.face(tx, tz, dt);
            this.melee(dt, () => {
              const destroyed = grid.damage(step.x, 0, step.z, d.dmg);
              if (!destroyed) g.chips(tmp.set(tx, 0.5, tz), grid.get(step.x, 0, step.z) === 1 ? 0x8d8a84 : 0x8a5a33, d.siege ? 8 : 2);
              g.soundAt(d.siege ? 'impact' : 'hit', this.pos, d.siege ? 0.45 : 0.4);
              if (d.siege) g.rig.addShake(0.05);
            });
          } else { mx = tx - this.pos.x; mz = tz - this.pos.z; }
        } else { mx = tx - this.pos.x; mz = tz - this.pos.z; }
      }
    }

    const ml = Math.hypot(mx, mz);
    if (!attacking && ml > 0.001) {
      this.vel.set((mx / ml) * d.speed, 0, (mz / ml) * d.speed);
      this.face(this.pos.x + mx, this.pos.z + mz, dt, 6);
    } else this.vel.set(0, 0, 0);

    // Abstand zu anderen Angreifern
    let sx = 0, sz = 0;
    for (const o of g.enemies) {
      if (o === this || o.dead) continue;
      const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z;
      const min = d.radius + o.def.radius;
      const dd = dx * dx + dz * dz;
      if (dd < min * min && dd > 1e-6) {
        const dist = Math.sqrt(dd), push = (min - dist) / dist;
        const w = o.def.radius / (d.radius + o.def.radius);
        sx += dx * push * w; sz += dz * push * w;
      }
    }
    const nx = this.pos.x + this.vel.x * dt + sx * Math.min(1, dt * 6);
    const nz = this.pos.z + this.vel.z * dt + sz * Math.min(1, dt * 6);
    if (!this.blockedAt(nx, nz)) { this.pos.x = nx; this.pos.z = nz; }
    else if (!this.blockedAt(nx, this.pos.z)) this.pos.x = nx;
    else if (!this.blockedAt(this.pos.x, nz)) this.pos.z = nz;
    else if (this.blockedAt(this.pos.x, this.pos.z)) {
      // in einem Block gefangen (z. B. Trümmer neu gebaut): zum Zellmittelpunkt des freien Nachbarn schieben
      this.pos.x += (cellToWorldX(cx) - this.pos.x) * 0.1; this.pos.z += (cellToWorldZ(cz) - this.pos.z) * 0.1;
    }
    this.pos.x = clamp(this.pos.x, -HALF + 0.3, HALF - 0.3);
    this.pos.z = clamp(this.pos.z, -HALF + 0.3, HALF - 0.3);

    // Animation
    this.mesh.rotation.y = this.heading;
    const moving = this.vel.lengthSq() > 0.01;
    if (moving) this.walk += dt * d.speed * 6;
    if (this.mesh.userData.legs) {
      const s = moving ? Math.sin(this.walk) * 0.6 : 0;
      this.mesh.userData.legs[0].rotation.x = s;
      this.mesh.userData.legs[1].rotation.x = -s;
      this.pos.y = moving ? Math.abs(Math.sin(this.walk)) * 0.04 : 0;
    }
    if (this.lunge > 0) {
      this.lunge = Math.max(0, this.lunge - dt * 4);
      const l = Math.sin(this.lunge * Math.PI);
      if (this.mesh.userData.log) this.mesh.userData.log.position.z = l * 0.45;
      else this.mesh.rotation.x = l * 0.3;
    }
    if (this.mesh.userData.arm) {
      if (this.fireAnim > 0) {
        this.fireAnim = Math.max(0, this.fireAnim - dt * 1.2);
        const f = this.fireAnim;
        this.mesh.userData.arm.rotation.x = f > 0.8 ? 0.35 - (1 - f) * 5 * 1.6 : -1.25 + (0.8 - f) / 0.8 * 1.6;
      } else this.mesh.userData.arm.rotation.x = 0.35;
    }
    this.bar.update(this.pos, d.height + 0.35, this.hp / this.maxHp, g.camera);
  }
}

// ---------- Verteidiger ----------
export class Defender {
  constructor(g, kind, x, y, z) {
    this.g = g; this.kind = kind; this.def = DEFENDERS[kind];
    this.x = x; this.y = y; this.z = z;
    this.maxHp = this.def.hp; this.hp = this.maxHp;
    this.mesh = defenderModel(kind);
    this.mesh.position.set(cellToWorldX(x), y, cellToWorldZ(z));
    this.pos = this.mesh.position;
    g.scene.add(this.mesh);
    this.heading = Math.atan2(-this.pos.x, -this.pos.z) + Math.PI;
    this.reloadT = 0.4; this.target = null; this.retarget = 0;
    this.dead = false; this.falling = false; this.vy = 0; this.recoil = 0;
    this.bar = new HealthBar(g.scene, 0.6, 'def');
  }
  get range() { return this.def.range + this.y * this.def.heightBonus; }
  hit(dmg) {
    if (this.dead) return;
    this.hp -= dmg;
    if (this.hp <= 0) this.die();
  }
  die() {
    if (this.dead) return;
    this.dead = true;
    this.g.scene.remove(this.mesh);
    this.bar.dispose();
    this.g.onDefenderLost(this);
  }
  findTarget() {
    const r = this.range, r2 = r * r;
    let best = null, bs = Infinity;
    for (const e of this.g.enemies) {
      if (e.dead) continue;
      const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > r2) continue;
      let score = d2;
      if (this.kind === 'ballista' && e.def.siege) score -= 1000;
      score += keepDistance(e.pos) * 0.5; // Feinde nahe am Bergfried bevorzugen
      if (score < bs) { bs = score; best = e; }
    }
    return best;
  }
  update(dt) {
    if (this.dead) return;
    const g = this.g;
    if (this.falling) {
      this.vy -= 20 * dt;
      this.pos.y += this.vy * dt;
      this.mesh.rotation.z += dt * 5;
      const below = Math.floor(this.pos.y - 0.01);
      if (this.pos.y <= 0 || (below >= 0 && g.grid.solidAt(this.x, below, this.z) && this.pos.y - below < 1.02)) {
        g.dustAt(this.pos, 4, 0x9a8f80);
        this.die();
      }
      return;
    }
    if (this.y > 0 && g.grid.get(this.x, this.y - 1, this.z) === 0) { this.falling = true; this.bar.update(this.pos, 0, 1, g.camera); return; }

    this.retarget -= dt;
    const t = this.target;
    const r = this.range;
    if (this.retarget <= 0 || !t || t.dead || Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z) > r) {
      this.retarget = 0.3;
      this.target = this.findTarget();
    }
    const tg = this.target;
    if (tg) {
      const a = Math.atan2(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z);
      this.heading = angleLerp(this.heading, a, Math.min(1, dt * 10));
    }
    this.reloadT -= dt;
    if (tg && this.reloadT <= 0) {
      this.reloadT = this.def.reload * rand(0.9, 1.1);
      this.fire(tg);
    }
    if (this.kind === 'ballista') {
      this.mesh.userData.head.rotation.y = this.heading;
      if (this.recoil > 0) { this.recoil = Math.max(0, this.recoil - dt * 3); this.mesh.userData.head.position.z = 0; this.mesh.userData.head.rotation.x = -this.recoil * 0.15; }
    } else {
      this.mesh.rotation.y = this.heading;
    }
    this.bar.update(this.pos, 1.25, this.hp / this.maxHp, g.camera);
  }
  fire(tg) {
    const g = this.g;
    const from = new THREE.Vector3(this.pos.x, this.pos.y + (this.kind === 'ballista' ? 0.65 : 0.7), this.pos.z);
    const to = tg.center(new THREE.Vector3());
    const speed = this.def.speed;
    let t = from.distanceTo(to) / speed;
    to.addScaledVector(tg.vel, t);
    t = Math.max(0.12, from.distanceTo(to) / speed);
    if (this.kind === 'ballista') {
      g.addProjectile({ kind: 'ballbolt', team: 'def', pos: from, vel: ballistic(from, to, t, 2), gravity: 2, dmg: this.def.dmg, hitR: 0.55, pierce: 3 });
      this.recoil = 1;
      g.soundAt('ballista', this.pos, 0.6);
    } else {
      g.addProjectile({ kind: 'arrow', team: 'def', pos: from, vel: ballistic(from, to, t, 7), gravity: 7, dmg: this.def.dmg, hitR: 0.42 });
      g.soundAt('arrow', this.pos, 0.35);
    }
  }
}

// ---------- Geschosse ----------
const PGEO = {
  arrow: new THREE.CylinderGeometry(0.015, 0.015, 0.6, 4).rotateX(Math.PI / 2),
  bolt: new THREE.CylinderGeometry(0.02, 0.02, 0.45, 4).rotateX(Math.PI / 2),
  ballbolt: new THREE.CylinderGeometry(0.04, 0.04, 1.1, 5).rotateX(Math.PI / 2),
  boulder: new THREE.DodecahedronGeometry(0.28, 0),
};
const PMAT = {
  arrow: mat(0xe8dcc0), bolt: mat(0x3a2a1a), ballbolt: mat(0x6b4b2a), boulder: mat(0x7d7870, { flatShading: true }),
};

export class Projectile {
  constructor(g, o) {
    this.g = g;
    this.kind = o.kind; this.team = o.team; this.dmg = o.dmg;
    this.splash = o.splash || 0; this.gravity = o.gravity ?? 9.8; this.hitR = o.hitR || 0.4;
    this.pierce = o.pierce || 1;
    this.pos = o.pos.clone(); this.vel = o.vel.clone();
    this.mesh = new THREE.Mesh(PGEO[this.kind], PMAT[this.kind]);
    this.mesh.castShadow = this.kind === 'boulder' || this.kind === 'ballbolt';
    this.mesh.position.copy(this.pos);
    g.scene.add(this.mesh);
    this.stuck = 0; this.remove = false; this.age = 0; this.hitSet = null;
    this.spin = new THREE.Vector3(rand(-6, 6), rand(-6, 6), rand(-6, 6));
  }
  kill() { this.remove = true; this.g.scene.remove(this.mesh); }
  update(dt) {
    if (this.stuck > 0) {
      this.stuck += dt;
      if (this.stuck > 2.5) this.kill();
      return;
    }
    this.age += dt;
    if (this.age > 8) { this.kill(); return; }
    const sp = this.vel.length();
    const steps = Math.max(1, Math.ceil((sp * dt) / 0.25));
    const sdt = dt / steps;
    for (let s = 0; s < steps; s++) {
      this.vel.y -= this.gravity * sdt;
      this.pos.addScaledVector(this.vel, sdt);
      if (this.collide()) break;
    }
    if (this.remove) return;
    this.mesh.position.copy(this.pos);
    if (this.kind === 'boulder') {
      this.mesh.rotation.x += this.spin.x * dt; this.mesh.rotation.y += this.spin.y * dt;
    } else if (this.stuck === 0) {
      this.mesh.lookAt(tmp.copy(this.pos).add(this.vel));
    }
  }
  stick() {
    this.stuck = 0.0001;
    this.mesh.position.copy(this.pos);
    this.mesh.lookAt(tmp.copy(this.pos).add(this.vel));
  }
  collide() {
    const g = this.g, p = this.pos;
    if (this.team === 'def') {
      for (const e of g.enemies) {
        if (e.dead || (this.hitSet && this.hitSet.has(e))) continue;
        const r = this.hitR + e.def.radius;
        const dx = e.pos.x - p.x, dz = e.pos.z - p.z;
        if (dx * dx + dz * dz > r * r) continue;
        if (p.y < e.pos.y - 0.1 || p.y > e.pos.y + e.def.height + 0.3) continue;
        e.hit(this.dmg);
        g.chips(p, e.def.siege ? 0x6d4a2a : 0x9e3a2e, e.def.siege ? 4 : 2);
        g.soundAt('hit', p, 0.4);
        (this.hitSet ||= new Set()).add(e);
        if (--this.pierce <= 0) { this.kill(); return true; }
      }
    } else if (this.kind === 'bolt') {
      for (const d of g.defenders) {
        if (d.dead) continue;
        const dx = d.pos.x - p.x, dz = d.pos.z - p.z;
        if (dx * dx + dz * dz > 0.5 * 0.5) continue;
        if (p.y < d.pos.y - 0.1 || p.y > d.pos.y + 1.2) continue;
        d.hit(this.dmg);
        g.soundAt('hit', p, 0.4);
        this.kill(); return true;
      }
    }
    if (p.y <= 0) {
      p.y = 0.02;
      if (this.kind === 'boulder') { g.explosion(p, this.splash, this.dmg); this.kill(); }
      else { g.dustAt(p, 1, 0x9a8f78, 0.4); this.stick(); }
      return true;
    }
    const cx = worldToCell(p.x), cy = Math.floor(p.y), cz = worldToCell(p.z);
    if (cx < -6 || cz < -6 || cx > G + 6 || cz > G + 6) { this.kill(); return true; }
    if (this.kind === 'boulder' && g.grid.solidAt(cx, cy, cz)) { g.explosion(p, this.splash, this.dmg); this.kill(); return true; }
    if (this.team === 'enemy' && g.grid.solidAt(cx, cy, cz)) { this.stick(); return true; }
    return false;
  }
}

// ---------- Herabstürzende Blöcke ----------
export class Debris {
  constructor(g, x, y, z, type, delay) {
    this.g = g; this.type = type; this.delay = delay;
    this.mesh = new THREE.Mesh(g.blocks.geo, g.blocks.materials[type]);
    this.mesh.castShadow = true;
    this.mesh.position.set(cellToWorldX(x), y + 0.5, cellToWorldZ(z));
    this.pos = this.mesh.position;
    this.vel = new THREE.Vector3(rand(-0.6, 0.6), rand(0, 0.5), rand(-0.6, 0.6));
    this.ang = new THREE.Vector3(rand(-2.5, 2.5), rand(-1, 1), rand(-2.5, 2.5));
    this.remove = false;
    g.scene.add(this.mesh);
  }
  update(dt) {
    if (this.delay > 0) { this.delay -= dt; return; }
    this.vel.y -= 24 * dt;
    this.pos.addScaledVector(this.vel, dt);
    this.mesh.rotation.x += this.ang.x * dt; this.mesh.rotation.y += this.ang.y * dt; this.mesh.rotation.z += this.ang.z * dt;
    const bottom = this.pos.y - 0.45;
    const cx = worldToCell(this.pos.x), cz = worldToCell(this.pos.z), cy = Math.floor(bottom);
    if (bottom <= 0 || this.g.grid.solidAt(cx, cy, cz)) {
      this.remove = true;
      this.g.scene.remove(this.mesh);
      this.g.debrisImpact(this, cx, bottom <= 0 ? -1 : cy, cz, Math.abs(this.vel.y));
    }
  }
}

// ---------- Partikel ----------
export class Particles {
  constructor(scene, cap = 1800) {
    this.cap = cap;
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), cap);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    scene.add(this.mesh);
    this.p = new Float32Array(cap * 3); this.v = new Float32Array(cap * 3); this.c = new Float32Array(cap * 3);
    this.life = new Float32Array(cap); this.size = new Float32Array(cap); this.rot = new Float32Array(cap);
    this.n = 0;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(); this._v = new THREE.Vector3(); this._c = new THREE.Color();
  }
  emit(pos, count, o = {}) {
    const col = this._c.set(o.color ?? 0x888888);
    const speed = o.speed ?? 3, up = o.up ?? 3, size = o.size ?? 0.12, life = o.life ?? 1.2, spread = o.spread ?? 0.3;
    for (let i = 0; i < count; i++) {
      if (this.n >= this.cap) return;
      const k = this.n++, j = k * 3;
      this.p[j] = pos.x + rand(-spread, spread); this.p[j + 1] = pos.y + rand(-spread, spread) * 0.6; this.p[j + 2] = pos.z + rand(-spread, spread);
      const a = Math.random() * Math.PI * 2, s = Math.random() * speed;
      this.v[j] = Math.cos(a) * s; this.v[j + 1] = rand(0.3, 1) * up; this.v[j + 2] = Math.sin(a) * s;
      const sh = rand(0.75, 1.1);
      this.c[j] = col.r * sh; this.c[j + 1] = col.g * sh; this.c[j + 2] = col.b * sh;
      this.life[k] = life * rand(0.6, 1.2); this.size[k] = size * rand(0.5, 1.4); this.rot[k] = Math.random() * 6;
    }
  }
  update(dt) {
    const p = this.p, v = this.v, c = this.c;
    for (let k = 0; k < this.n; k++) {
      this.life[k] -= dt;
      if (this.life[k] <= 0) {
        const last = --this.n;
        if (k !== last) {
          for (let a = 0; a < 3; a++) { p[k * 3 + a] = p[last * 3 + a]; v[k * 3 + a] = v[last * 3 + a]; c[k * 3 + a] = c[last * 3 + a]; }
          this.life[k] = this.life[last]; this.size[k] = this.size[last]; this.rot[k] = this.rot[last];
        }
        k--; continue;
      }
      const j = k * 3;
      v[j + 1] -= 14 * dt;
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
      const s = this.size[k];
      if (p[j + 1] < s * 0.5) { p[j + 1] = s * 0.5; v[j + 1] *= -0.3; v[j] *= 0.55; v[j + 2] *= 0.55; }
      else this.rot[k] += dt * 5;
    }
    for (let k = 0; k < this.n; k++) {
      const j = k * 3;
      const s = this.size[k] * Math.min(1, this.life[k] / 0.35);
      this._e.set(this.rot[k], this.rot[k] * 0.7, 0);
      this._m.compose(this._v.set(p[j], p[j + 1], p[j + 2]), this._q.setFromEuler(this._e), this._s.set(s, s, s));
      this.mesh.setMatrixAt(k, this._m);
      this._c.setRGB(c[j], c[j + 1], c[j + 2]);
      this.mesh.setColorAt(k, this._c);
    }
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  clear() { this.n = 0; this.mesh.count = 0; }
}

export class Dust {
  constructor(scene, cap = 110) {
    this.items = [];
    for (let i = 0; i < cap; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT_TEXTURE(), color: 0xaaa090, transparent: true, opacity: 0, depthWrite: false }));
      s.visible = false; scene.add(s);
      this.items.push({ s, life: 0, max: 1, v: new THREE.Vector3(), size: 1 });
    }
    this.i = 0;
  }
  emit(pos, n, color = 0xa89c88, size = 1) {
    for (let k = 0; k < n; k++) {
      const it = this.items[this.i]; this.i = (this.i + 1) % this.items.length;
      it.s.visible = true;
      it.s.position.set(pos.x + rand(-0.4, 0.4) * size, pos.y + rand(0, 0.4) * size, pos.z + rand(-0.4, 0.4) * size);
      it.s.material.color.set(color);
      it.v.set(rand(-0.6, 0.6), rand(0.3, 1.1), rand(-0.6, 0.6)).multiplyScalar(size);
      it.max = it.life = rand(1.0, 1.8);
      it.size = size * rand(0.8, 1.4);
    }
  }
  update(dt) {
    for (const it of this.items) {
      if (!it.s.visible) continue;
      it.life -= dt;
      if (it.life <= 0) { it.s.visible = false; continue; }
      const k = 1 - it.life / it.max;
      it.s.position.addScaledVector(it.v, dt);
      it.v.multiplyScalar(Math.exp(-dt * 1.5));
      const sc = it.size * (0.6 + k * 1.8);
      it.s.scale.set(sc, sc, sc);
      it.s.material.opacity = 0.55 * (1 - k) * Math.min(1, k * 8);
    }
  }
  clear() { for (const it of this.items) it.s.visible = false; }
}
