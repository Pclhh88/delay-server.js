// Low-Poly-Modelle aus Grundkörpern (eigene Gestaltung).
import * as THREE from 'three';
import { KEEP, HALF } from './config.js';
import { stoneTexture, bannerTexture } from './textures.js';

const mats = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts }));
  return mats.get(key);
}

export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(0.5, 12, 8),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  cone: new THREE.ConeGeometry(0.5, 1, 10),
  cone4: new THREE.ConeGeometry(0.5, 1, 4),
  wheel: new THREE.CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(Math.PI / 2),
  bow: new THREE.TorusGeometry(0.22, 0.018, 4, 14, Math.PI),
  ring: new THREE.RingGeometry(0.92, 1, 64).rotateX(-Math.PI / 2),
};

function part(geo, material, s, p, parent, r) {
  const m = new THREE.Mesh(geo, material);
  m.scale.set(s[0], s[1], s[2]);
  m.position.set(p[0], p[1], p[2]);
  if (r) m.rotation.set(r[0], r[1], r[2]);
  m.castShadow = true;
  parent.add(m);
  return m;
}

const SKIN = 0xd9a98a, IRON = 0x8c9196, DARKWOOD = 0x5a3b22, WOOD = 0x8a5a33;

function humanoid(tunic, extra) {
  const g = new THREE.Group();
  const legs = [];
  for (const sx of [-0.08, 0.08]) {
    const pivot = new THREE.Group(); pivot.position.set(sx, 0.36, 0); g.add(pivot);
    part(GEO.box, mat(0x3a3330), [0.1, 0.36, 0.12], [0, -0.18, 0], pivot);
    legs.push(pivot);
  }
  part(GEO.box, mat(tunic), [0.32, 0.36, 0.2], [0, 0.54, 0], g);
  part(GEO.box, mat(0x4a3424), [0.33, 0.05, 0.21], [0, 0.42, 0], g);
  part(GEO.sphere, mat(SKIN), [0.2, 0.2, 0.2], [0, 0.83, 0], g);
  g.userData.legs = legs;
  extra(g);
  return g;
}

export function enemyModel(kind) {
  const red = 0x8e2a22;
  if (kind === 'soldier') {
    return humanoid(red, (g) => {
      part(GEO.cone, mat(IRON, { metalness: 0.5, roughness: 0.5 }), [0.24, 0.16, 0.24], [0, 0.95, 0], g);
      part(GEO.cyl6, mat(DARKWOOD), [0.03, 1.05, 0.03], [0.2, 0.62, 0.05], g);
      part(GEO.cone, mat(IRON, { metalness: 0.6, roughness: 0.4 }), [0.06, 0.14, 0.06], [0.2, 1.2, 0.05], g);
      part(GEO.box, mat(0x6b1d18), [0.06, 0.34, 0.26], [-0.2, 0.55, 0.04], g);
      part(GEO.box, mat(0xc9a447), [0.065, 0.06, 0.08], [-0.2, 0.58, 0.04], g);
    });
  }
  if (kind === 'archer') {
    return humanoid(0x5e3a2a, (g) => {
      part(GEO.sphere, mat(red), [0.23, 0.12, 0.23], [0, 0.92, 0], g);
      part(GEO.box, mat(DARKWOOD), [0.32, 0.06, 0.08], [0, 0.6, 0.18], g);
      part(GEO.box, mat(DARKWOOD), [0.05, 0.05, 0.3], [0, 0.6, 0.08], g);
    });
  }
  if (kind === 'ram') {
    const g = new THREE.Group();
    part(GEO.box, mat(DARKWOOD), [0.9, 0.12, 1.6], [0, 0.32, 0], g);
    for (const sx of [-0.42, 0.42]) for (const sz of [-0.7, 0.7]) part(GEO.box, mat(DARKWOOD), [0.08, 0.7, 0.08], [sx, 0.65, sz], g);
    const roof = part(GEO.cone4, mat(0x6d5338), [1.35, 0.55, 2.2], [0, 1.15, 0], g, [0, Math.PI / 4, 0]);
    roof.scale.set(1.3, 0.5, 1.3); roof.rotation.y = Math.PI / 4;
    const roofBox = part(GEO.box, mat(0x7a5e3c), [1.05, 0.08, 1.75], [0, 1.0, 0], g);
    roofBox.castShadow = true;
    const log = new THREE.Group(); log.position.set(0, 0.58, 0); g.add(log);
    part(GEO.cyl, mat(WOOD), [0.22, 2.0, 0.22], [0, 0, 0.2], log, [Math.PI / 2, 0, 0]);
    part(GEO.cone, mat(IRON, { metalness: 0.6, roughness: 0.4 }), [0.3, 0.3, 0.3], [0, 0, 1.3], log, [Math.PI / 2, 0, 0]);
    for (const sx of [-0.5, 0.5]) for (const sz of [-0.55, 0.55]) part(GEO.wheel, mat(0x4a3220), [0.08, 0.36, 0.36], [sx, 0.18, sz], g);
    g.userData.log = log;
    return g;
  }
  if (kind === 'catapult') {
    const g = new THREE.Group();
    part(GEO.box, mat(DARKWOOD), [0.9, 0.14, 1.5], [0, 0.32, 0], g);
    for (const sx of [-0.35, 0.35]) part(GEO.box, mat(DARKWOOD), [0.1, 0.8, 0.12], [sx, 0.75, -0.1], g);
    part(GEO.box, mat(DARKWOOD), [0.8, 0.1, 0.12], [0, 1.1, -0.1], g);
    part(GEO.box, mat(0x5b5b5b), [0.5, 0.35, 0.4], [0, 0.55, -0.55], g);
    for (const sx of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) part(GEO.wheel, mat(0x4a3220), [0.08, 0.4, 0.4], [sx, 0.2, sz], g);
    const arm = new THREE.Group(); arm.position.set(0, 0.5, -0.1); g.add(arm);
    part(GEO.box, mat(WOOD), [0.1, 0.1, 1.5], [0, 0, 0.55], arm);
    part(GEO.sphere, mat(DARKWOOD), [0.3, 0.16, 0.3], [0, 0.06, 1.25], arm);
    arm.rotation.x = 0.35;
    g.userData.arm = arm;
    return g;
  }
  throw new Error('unknown enemy ' + kind);
}

export function defenderModel(kind) {
  const blue = 0x2c4f8f;
  if (kind === 'archer') {
    const g = humanoid(blue, (g) => {
      part(GEO.cone, mat(0x274a85), [0.26, 0.2, 0.26], [0, 0.98, 0], g);
      const bow = part(GEO.bow, mat(DARKWOOD), [1, 1.4, 1], [0.0, 0.62, 0.2], g, [0, 0, Math.PI / 2]);
      bow.castShadow = false;
      part(GEO.box, mat(0x6b4b2a), [0.1, 0.3, 0.1], [0.1, 0.62, -0.13], g, [0.3, 0, 0]);
    });
    return g;
  }
  if (kind === 'ballista') {
    const g = new THREE.Group();
    part(GEO.cyl, mat(DARKWOOD), [0.5, 0.12, 0.5], [0, 0.06, 0], g);
    part(GEO.cyl6, mat(DARKWOOD), [0.12, 0.45, 0.12], [0, 0.32, 0], g);
    const head = new THREE.Group(); head.position.set(0, 0.6, 0); g.add(head);
    part(GEO.box, mat(WOOD), [0.16, 0.12, 1.0], [0, 0, 0.05], head);
    part(GEO.box, mat(0x6b4b2a), [1.1, 0.07, 0.08], [0, 0.04, 0.35], head, [0, 0, 0]);
    part(GEO.box, mat(IRON, { metalness: 0.5 }), [0.05, 0.05, 0.75], [0, 0.09, 0.1], head);
    part(GEO.box, mat(blue), [0.22, 0.18, 0.04], [0, -0.02, -0.45], head);
    g.userData.head = head;
    return g;
  }
  throw new Error('unknown defender ' + kind);
}

export function keepModel() {
  const g = new THREE.Group();
  const w = KEEP.size, h = KEEP.height;
  const cx = KEEP.x0 - HALF + w / 2, cz = KEEP.z0 - HALF + w / 2;
  g.position.set(cx, 0, cz);
  const tex = stoneTexture(21); tex.repeat.set(w, h);
  const wallMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, color: 0xd8d2c8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), wallMat);
  body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.6, w + 0.4), mat(0x6a655e));
  plinth.position.y = 0.3; plinth.castShadow = plinth.receiveShadow = true; g.add(plinth);
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.3, w + 0.5), mat(0x77726a));
  ledge.position.y = h; ledge.castShadow = true; g.add(ledge);
  const crenMat = mat(0x8a857c);
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 5; k++) {
      const t = -w / 2 + 0.25 + k * ((w - 0.5) / 4);
      const m = new THREE.Mesh(GEO.box, crenMat);
      m.scale.set(0.45, 0.55, 0.45);
      const e = w / 2 + 0.05;
      const pos = [[t, e], [t, -e], [e, t], [-e, t]][i];
      m.position.set(pos[0], h + 0.42, pos[1]); m.castShadow = true; g.add(m);
    }
  }
  const dark = mat(0x1d1a17, { roughness: 1 });
  const door = new THREE.Mesh(GEO.box, dark); door.scale.set(1.1, 1.6, 0.1); door.position.set(0, 0.95, w / 2 + 0.01); g.add(door);
  const arch = new THREE.Mesh(GEO.cyl, dark); arch.scale.set(1.1, 0.1, 1.1); arch.rotation.x = Math.PI / 2; arch.position.set(0, 1.75, w / 2 + 0.01); g.add(arch);
  for (const y of [3.2, 5.2]) {
    for (let i = 0; i < 4; i++) {
      const win = new THREE.Mesh(GEO.box, dark);
      win.scale.set(0.3, 0.6, 0.06);
      const a = (i * Math.PI) / 2;
      win.position.set(Math.sin(a) * (w / 2 + 0.01), y, Math.cos(a) * (w / 2 + 0.01));
      win.rotation.y = a;
      g.add(win);
    }
  }
  const pole = new THREE.Mesh(GEO.cyl, mat(DARKWOOD)); pole.scale.set(0.08, 3, 0.08); pole.position.set(0, h + 1.5, 0); pole.castShadow = true; g.add(pole);
  const bannerGeo = new THREE.PlaneGeometry(1.2, 1.7, 8, 1);
  bannerGeo.translate(0.6, 0, 0);
  const banner = new THREE.Mesh(bannerGeo, new THREE.MeshStandardMaterial({ map: bannerTexture(), side: THREE.DoubleSide, roughness: 0.9 }));
  banner.position.set(0.04, h + 2.1, 0); banner.castShadow = true; g.add(banner);
  g.userData.banner = banner;
  g.userData.bannerBase = bannerGeo.attributes.position.array.slice();

  const torches = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const r = w / 2 * 1.42 + 0.1;
    const tx = Math.sin(a) * r, tz = Math.cos(a) * r;
    const stick = new THREE.Mesh(GEO.cyl6, mat(DARKWOOD)); stick.scale.set(0.06, 0.5, 0.06); stick.position.set(tx, 2.4, tz); g.add(stick);
    const flame = new THREE.Mesh(GEO.sphere, new THREE.MeshBasicMaterial({ color: 0xffb347 }));
    flame.scale.setScalar(0.18); flame.position.set(tx, 2.75, tz); g.add(flame);
    torches.push(flame);
  }
  g.userData.torches = torches;
  return g;
}

export function animateBanner(keep, t) {
  const b = keep.userData.banner;
  const pos = b.geometry.attributes.position;
  const base = keep.userData.bannerBase;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3];
    pos.array[i * 3 + 2] = Math.sin(t * 3 + x * 3) * 0.12 * x;
  }
  pos.needsUpdate = true;
}
