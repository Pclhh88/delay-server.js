// Voxel-Raster: Blöcke, Statik, Wegfindung (Flussfeld) und Strahl-Abfrage.
import { G, H, HALF, MARGIN, KEEP, BLOCKS } from './config.js';

export const N = G * G * H;
const L = G * G;

class MinHeap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v;
    let i = k.length; k.push(key); v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p]; v[i] = v[p]; i = p;
    }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v;
    const top = v[0], topK = k[0];
    const lk = k.pop(), lv = v.pop();
    if (k.length) {
      let i = 0; const n = k.length;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= lk) break;
        k[i] = k[c]; v[i] = v[c]; i = c;
      }
      k[i] = lk; v[i] = lv;
    }
    this.lastKey = topK;
    return top;
  }
}

const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export class Grid {
  constructor() {
    this.type = new Uint8Array(N);
    this.hp = new Float32Array(N);
    this.stable = new Uint8Array(N);
    this.flow = new Float64Array(L);
    this._dist = new Int16Array(L);
    this._queue = new Int32Array(L);
    this.count = 0;
    this.renderDirty = true;
    this.structDirty = false;
    this.flowDirty = true;
    this.onDestroyed = null;
  }

  clear() {
    this.type.fill(0); this.hp.fill(0); this.count = 0;
    this.renderDirty = true; this.flowDirty = true; this.structDirty = false;
  }

  idx(x, y, z) { return x + z * G + y * L; }
  inside(x, y, z) { return x >= 0 && x < G && z >= 0 && z < G && y >= 0 && y < H; }
  get(x, y, z) { return this.inside(x, y, z) ? this.type[x + z * G + y * L] : 0; }
  hpAt(x, y, z) { return this.inside(x, y, z) ? this.hp[x + z * G + y * L] : 0; }
  isKeep(x, z) {
    return x >= KEEP.x0 && x < KEEP.x0 + KEEP.size && z >= KEEP.z0 && z < KEEP.z0 + KEEP.size;
  }
  solidAt(x, y, z) {
    if (y < 0) return true;
    if (this.isKeep(x, z) && y < KEEP.height) return true;
    return this.get(x, y, z) > 0;
  }
  buildable(x, z) {
    return x >= MARGIN && z >= MARGIN && x < G - MARGIN && z < G - MARGIN && !this.isKeep(x, z);
  }
  blockedCell(x, z) { // für Bodentruppen unpassierbar
    if (x < 0 || z < 0 || x >= G || z >= G) return true;
    return this.type[x + z * G] > 0 || this.isKeep(x, z);
  }

  set(x, y, z, t) {
    const i = this.idx(x, y, z);
    if (!this.type[i]) this.count++;
    this.type[i] = t; this.hp[i] = BLOCKS[t].hp;
    this._touch(y);
  }
  remove(x, y, z) {
    if (!this.inside(x, y, z)) return 0;
    const i = this.idx(x, y, z);
    const t = this.type[i];
    if (!t) return 0;
    this.type[i] = 0; this.hp[i] = 0; this.count--;
    this._touch(y);
    return t;
  }
  _touch(y) {
    this.renderDirty = true; this.structDirty = true;
    if (y === 0) this.flowDirty = true;
  }

  /** Schaden an einem Block. Gibt true zurück, wenn er zerstört wurde. */
  damage(x, y, z, amount) {
    if (!this.inside(x, y, z)) return false;
    const i = this.idx(x, y, z);
    if (!this.type[i]) return false;
    this.hp[i] -= amount;
    this.renderDirty = true;
    if (this.hp[i] <= 0) {
      const t = this.remove(x, y, z);
      if (this.onDestroyed) this.onDestroyed(x, y, z, t);
      return true;
    }
    return false;
  }

  /**
   * Statik: Ein Block hält, wenn direkt unter ihm ein haltender Block steht (oder Boden),
   * oder wenn er seitlich höchstens `overhang` Felder von so einer Stütze entfernt ist.
   * Blöcke neben dem Bergfried gelten als gestützt. Gibt [x,y,z, x,y,z, ...] der
   * instabilen Blöcke zurück.
   */
  computeStability() {
    const out = [];
    const st = this.stable; st.fill(0);
    const dist = this._dist, q = this._queue, type = this.type;
    for (let y = 0; y < H; y++) {
      dist.fill(-1);
      let qh = 0, qt = 0;
      const base = y * L;
      for (let c = 0; c < L; c++) {
        if (!type[base + c]) continue;
        let ok = y === 0 || st[base - L + c] === 1;
        if (!ok && y < KEEP.height) {
          const x = c % G, z = (c / G) | 0;
          ok = this.isKeep(x + 1, z) || this.isKeep(x - 1, z) || this.isKeep(x, z + 1) || this.isKeep(x, z - 1);
        }
        if (ok) { dist[c] = 0; q[qt++] = c; }
      }
      while (qh < qt) {
        const c = q[qh++];
        const d = dist[c] + 1;
        const x = c % G, z = (c / G) | 0;
        for (let k = 0; k < 4; k++) {
          const nx = x + DIRS8[k][0], nz = z + DIRS8[k][1];
          if (nx < 0 || nz < 0 || nx >= G || nz >= G) continue;
          const nc = nx + nz * G;
          const t = type[base + nc];
          if (!t || dist[nc] !== -1) continue;
          if (d <= BLOCKS[t].overhang) { dist[nc] = d; q[qt++] = nc; }
        }
      }
      for (let c = 0; c < L; c++) {
        if (!type[base + c]) continue;
        if (dist[c] >= 0) st[base + c] = 1;
        else out.push(c % G, y, (c / G) | 0);
      }
    }
    return out;
  }

  /** Flussfeld zum Bergfried. Mauern sind passierbar, kosten aber je nach Haltbarkeit. */
  computeFlow() {
    const f = this.flow; f.fill(Infinity);
    const heap = new MinHeap();
    for (let z = KEEP.z0; z < KEEP.z0 + KEEP.size; z++) {
      for (let x = KEEP.x0; x < KEEP.x0 + KEEP.size; x++) {
        f[x + z * G] = 0; heap.push(0, x + z * G);
      }
    }
    while (heap.size) {
      const c = heap.pop();
      const d = heap.lastKey;
      if (d > f[c]) continue;
      const x = c % G, z = (c / G) | 0;
      for (let k = 0; k < 8; k++) {
        const dx = DIRS8[k][0], dz = DIRS8[k][1];
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= G || nz >= G) continue;
        if (this.isKeep(nx, nz)) continue;
        const nc = nx + nz * G;
        const wall = this.type[nc] > 0;
        let step = 1;
        if (k >= 4) {
          if (wall) continue;
          if (this.type[x + nz * G] || this.type[nx + z * G]) continue;
          if (!this.isKeep(x, z) && (this.isKeep(x, nz) || this.isKeep(nx, z))) continue;
          step = 1.414;
        }
        if (wall) {
          let col = this.hp[nc];
          for (let y = 1; y < H; y++) col += this.hp[nc + y * L] * 0.15;
          step += 2 + col / 9;
        }
        const nd = d + step;
        if (nd < f[nc]) { f[nc] = nd; heap.push(nd, nc); }
      }
    }
    this.flowDirty = false;
  }

  /** Nächstes Feld Richtung Bergfried. */
  nextStep(x, z) {
    const f = this.flow;
    let best = f[x + z * G], bx = -1, bz = -1, bk = 0;
    for (let k = 0; k < 8; k++) {
      const dx = DIRS8[k][0], dz = DIRS8[k][1];
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= G || nz >= G) continue;
      if (k >= 4) {
        if (this.blockedCell(x + dx, z) || this.blockedCell(x, z + dz)) continue;
        if (this.type[nx + nz * G]) continue;
      }
      const v = f[nx + nz * G];
      if (v < best) { best = v; bx = nx; bz = nz; bk = k; }
    }
    if (bx < 0) return null;
    return { x: bx, z: bz, keep: this.isKeep(bx, bz), wall: this.type[bx + bz * G] > 0, diag: bk >= 4 };
  }

  /** DDA-Strahl durch das Raster (Weltkoordinaten). */
  raycast(o, d, maxT = 250) {
    const px = o.x + HALF, py = o.y, pz = o.z + HALF;
    let x = Math.floor(px), y = Math.floor(py), z = Math.floor(pz);
    const sx = d.x > 0 ? 1 : -1, sy = d.y > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
    const tdx = d.x !== 0 ? Math.abs(1 / d.x) : Infinity;
    const tdy = d.y !== 0 ? Math.abs(1 / d.y) : Infinity;
    const tdz = d.z !== 0 ? Math.abs(1 / d.z) : Infinity;
    let tmx = d.x > 0 ? (x + 1 - px) * tdx : d.x < 0 ? (px - x) * tdx : Infinity;
    let tmy = d.y > 0 ? (y + 1 - py) * tdy : d.y < 0 ? (py - y) * tdy : Infinity;
    let tmz = d.z > 0 ? (z + 1 - pz) * tdz : d.z < 0 ? (pz - z) * tdz : Infinity;
    const tGround = d.y < 0 ? py / -d.y : Infinity;
    let nx = 0, ny = 0, nz = 0, t = 0;
    for (let it = 0; it < 600; it++) {
      if (y >= 0 && y < H && x >= 0 && z >= 0 && x < G && z < G) {
        const keep = this.isKeep(x, z) && y < KEEP.height;
        if (keep || this.type[x + z * G + y * L]) return { x, y, z, nx, ny, nz, t, keep, ground: false };
      }
      if (tmx < tmy && tmx < tmz) { t = tmx; x += sx; tmx += tdx; nx = -sx; ny = 0; nz = 0; }
      else if (tmy < tmz) { t = tmy; y += sy; tmy += tdy; nx = 0; ny = -sy; nz = 0; }
      else { t = tmz; z += sz; tmz += tdz; nx = 0; ny = 0; nz = -sz; }
      if (t > tGround + 1e-6) {
        const gx = px + d.x * tGround, gz = pz + d.z * tGround;
        return { x: Math.floor(gx), y: -1, z: Math.floor(gz), nx: 0, ny: 1, nz: 0, t: tGround, keep: false, ground: true };
      }
      if (t > maxT) return null;
    }
    return null;
  }
}
