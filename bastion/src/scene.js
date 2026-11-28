// Szene: Renderer, Licht, Gelände, Bäume, Blöcke, Tag/Nacht.
import * as THREE from 'three';
import { G, H, HALF, MARGIN } from './config.js';
import { N } from './world.js';
import { stoneTexture, woodTexture, grassTexture, softDot } from './textures.js';
import { keepModel, mat, GEO } from './models.js';

export const IS_TOUCH = matchMedia('(pointer: coarse)').matches;

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) { return noise(x, z) * 0.6 + noise(x * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, z * 4.3) * 0.1; }

export function terrainHeight(x, z) {
  const edge = HALF + 1.5;
  const d = Math.max(Math.abs(x), Math.abs(z)) - edge;
  if (d <= 0) return 0;
  const k = Math.min(1, d / 14);
  return (k * k) * (2 + fbm(x * 0.06, z * 0.06) * 9) + Math.max(0, d - 14) * 0.25;
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, IS_TOUCH ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const skyDay = new THREE.Color(0x9fc6e6), skyNight = new THREE.Color(0x1c2a48);
  scene.background = skyDay.clone();
  scene.fog = new THREE.Fog(skyDay.clone(), 70, 170);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 400);

  const hemi = new THREE.HemisphereLight(0xdde8ff, 0x4a5530, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
  sun.position.set(30, 45, 18);
  sun.castShadow = true;
  const sm = IS_TOUCH ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  const sc = sun.shadow.camera;
  sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 5; sc.far = 130;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun); scene.add(sun.target);

  // Gelände
  const size = 220, seg = 110;
  const tg = new THREE.PlaneGeometry(size, size, seg, seg);
  tg.rotateX(-Math.PI / 2);
  const p = tg.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const cA = new THREE.Color(0x8fae5a), cB = new THREE.Color(0x6f9145), cC = new THREE.Color(0x9a8a62), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const h = terrainHeight(x, z);
    p.setY(i, h);
    const n = fbm(x * 0.08 + 10, z * 0.08);
    tmp.copy(cA).lerp(cB, n);
    if (h > 6) tmp.lerp(cC, Math.min(1, (h - 6) / 8) * 0.6);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tg.computeVertexNormals();
  const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: grassTexture(), vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true;
  scene.add(ground);

  // Baugrenze und Raster
  const lo = MARGIN - HALF, hi = HALF - MARGIN;
  const gridPts = [];
  for (let i = lo; i <= hi; i++) {
    gridPts.push(i, 0.02, lo, i, 0.02, hi, lo, 0.02, i, hi, 0.02, i);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
  const gridLines = new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: 0x2c3a1a, transparent: true, opacity: 0.12, depthWrite: false }));
  scene.add(gridLines);
  const border = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(lo, 0.04, lo), new THREE.Vector3(hi, 0.04, lo), new THREE.Vector3(hi, 0.04, hi), new THREE.Vector3(lo, 0.04, hi)]),
    new THREE.LineBasicMaterial({ color: 0xf2e2a8, transparent: true, opacity: 0.55 }));
  scene.add(border);

  // Bäume und Felsen außerhalb des Spielfelds
  const trees = 520;
  const trunk = new THREE.InstancedMesh(GEO.cyl6, mat(0x5a3b22), trees);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 7), mat(0x3f6b34, { flatShading: true }), trees * 2);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
  let placed = 0, tries = 0;
  const cTree = new THREE.Color();
  while (placed < trees && tries < 6000) {
    tries++;
    const x = (Math.random() - 0.5) * 190, z = (Math.random() - 0.5) * 190;
    if (Math.max(Math.abs(x), Math.abs(z)) < HALF + 2.5) continue;
    if (fbm(x * 0.05, z * 0.05) < 0.42) continue;
    const h = terrainHeight(x, z);
    const sc2 = 0.8 + Math.random() * 0.9;
    m4.compose(v.set(x, h + 0.5 * sc2, z), q.identity(), s.set(0.22 * sc2, 1.0 * sc2, 0.22 * sc2));
    trunk.setMatrixAt(placed, m4);
    for (let k = 0; k < 2; k++) {
      const r = (1.5 - k * 0.45) * sc2;
      m4.compose(v.set(x, h + (1.3 + k * 0.8) * sc2, z), q.setFromAxisAngle(v.set(0, 1, 0), Math.random() * 6), s.set(r, 1.6 * sc2, r));
      crown.setMatrixAt(placed * 2 + k, m4);
      cTree.setHSL(0.27 + Math.random() * 0.06, 0.4, 0.22 + Math.random() * 0.1);
      crown.setColorAt(placed * 2 + k, cTree);
    }
    placed++;
  }
  trunk.count = placed; crown.count = placed * 2;
  trunk.castShadow = crown.castShadow = true;
  scene.add(trunk, crown);

  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.6, 0), mat(0x8a8780, { flatShading: true }), 90);
  for (let i = 0; i < 90; i++) {
    let x, z;
    do { x = (Math.random() - 0.5) * 150; z = (Math.random() - 0.5) * 150; } while (Math.max(Math.abs(x), Math.abs(z)) < HALF + 1.5);
    const sc2 = 0.5 + Math.random() * 1.6;
    m4.compose(v.set(x, terrainHeight(x, z) + 0.2 * sc2, z), q.setFromEuler(new THREE.Euler(Math.random(), Math.random(), Math.random())), s.set(sc2, sc2 * 0.7, sc2));
    rocks.setMatrixAt(i, m4);
  }
  rocks.castShadow = rocks.receiveShadow = true;
  scene.add(rocks);

  const keep = keepModel();
  scene.add(keep);
  const torchLight = new THREE.PointLight(0xff9a3c, 0, 18, 1.6);
  torchLight.position.set(keep.position.x, 3.2, keep.position.z);
  scene.add(torchLight);

  // Sterne
  const starPos = [];
  for (let i = 0; i < 700; i++) {
    const a = Math.random() * Math.PI * 2, e = Math.random() * 0.9 + 0.1;
    starPos.push(Math.cos(a) * Math.cos(e) * 300, Math.sin(e) * 300, Math.sin(a) * Math.cos(e) * 300);
  }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  scene.add(stars);

  const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe8ecff, fog: false, transparent: true, opacity: 0 }));
  moon.position.set(-120, 140, -160);
  scene.add(moon);

  const sunDay = new THREE.Color(0xfff1d6), sunNight = new THREE.Color(0xa9bcff);
  const hemiDay = new THREE.Color(0xdde8ff), hemiNight = new THREE.Color(0x8796c8);
  function setNight(k) {
    scene.background.copy(skyDay).lerp(skyNight, k);
    scene.fog.color.copy(scene.background);
    sun.color.copy(sunDay).lerp(sunNight, k);
    sun.intensity = 2.4 + (1.25 - 2.4) * k;
    sun.position.set(30 - 60 * k, 45, 18 + 10 * k);
    hemi.color.copy(hemiDay).lerp(hemiNight, k);
    hemi.intensity = 0.9 + (0.7 - 0.9) * k;
    stars.material.opacity = k;
    moon.material.opacity = k;
    gridLines.material.opacity = 0.12 * (1 - k);
    border.material.opacity = 0.55 * (1 - k * 0.7);
    torchLight.userData.base = k * 26;
    for (const t of keep.userData.torches) t.visible = k > 0.15;
  }
  setNight(0);

  return { renderer, scene, camera, sun, keep, torchLight, setNight, ground };
}

/** Zeichnet alle Blöcke über InstancedMesh (eine Instanz-Liste je Blocktyp). */
export class BlockRenderer {
  constructor(scene, grid) {
    this.grid = grid;
    this.geo = new THREE.BoxGeometry(1, 1, 1);
    this.materials = {
      1: new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.9 }),
      2: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.85 }),
    };
    this.meshes = {};
    const cap = Math.min(N, 9000);
    for (const t of [1, 2]) {
      const m = new THREE.InstancedMesh(this.geo, this.materials[t], cap);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.count = 0;
      m.setColorAt(0, new THREE.Color(1, 1, 1));
      scene.add(m);
      this.meshes[t] = m;
    }
    this._m = new THREE.Matrix4();
    this._c = new THREE.Color();
  }

  update() {
    const g = this.grid;
    if (!g.renderDirty) return;
    g.renderDirty = false;
    const cnt = { 1: 0, 2: 0 };
    const type = g.type, hp = g.hp, L = G * G;
    for (let i = 0; i < N; i++) {
      const t = type[i];
      if (!t) continue;
      const mesh = this.meshes[t];
      const k = cnt[t]++;
      if (k >= mesh.instanceMatrix.count) continue;
      const y = (i / L) | 0, r = i - y * L, z = (r / G) | 0, x = r - z * G;
      this._m.makeTranslation(x - HALF + 0.5, y + 0.5, z - HALF + 0.5);
      mesh.setMatrixAt(k, this._m);
      const ratio = Math.max(0, hp[i] / (t === 1 ? 120 : 45));
      const shade = (0.86 + hash2(x, z + y * 7) * 0.14) * (0.38 + 0.62 * ratio);
      this._c.setRGB(shade, shade * (0.98 + 0.02 * ratio), shade * (0.96 + 0.04 * ratio));
      mesh.setColorAt(k, this._c);
    }
    for (const t of [1, 2]) {
      const m = this.meshes[t];
      m.count = Math.min(cnt[t], m.instanceMatrix.count);
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}

/** Halbtransparente Vorschau-Blöcke beim Bauen. */
export class Ghost {
  constructor(scene) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.02, 1.02, 1.02),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false }), 96);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    scene.add(this.mesh);
    this.ring = new THREE.Mesh(GEO.ring, new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
    this.ring.visible = false; this.ring.renderOrder = 6;
    scene.add(this.ring);
    this.edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04)), new THREE.LineBasicMaterial({ color: 0xffd34d }));
    this.edges.visible = false;
    scene.add(this.edges);
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff7040, transparent: true, opacity: 0.25, depthWrite: false }));
    this.disc.visible = false;
    scene.add(this.disc);
    this._m = new THREE.Matrix4();
    this._c = new THREE.Color();
  }
  setCells(cells) { // [{x,y,z,ok}]
    const n = Math.min(cells.length, 96);
    for (let i = 0; i < n; i++) {
      const c = cells[i];
      this._m.makeTranslation(c.x - HALF + 0.5, c.y + 0.5, c.z - HALF + 0.5);
      this.mesh.setMatrixAt(i, this._m);
      this._c.set(c.ok ? (c.color || 0x7dff8a) : 0xff4a3a);
      this.mesh.setColorAt(i, this._c);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  showRing(x, y, z, r, ok) {
    this.ring.visible = true;
    this.ring.position.set(x, y + 0.05, z);
    this.ring.scale.set(r, 1, r);
    this.ring.material.color.set(ok ? 0xffe9a0 : 0xff6a5a);
  }
  showEdges(x, y, z, color) {
    this.edges.visible = true;
    this.edges.position.set(x - HALF + 0.5, y + 0.5, z - HALF + 0.5);
    this.edges.material.color.set(color);
  }
  showDisc(x, z, r) {
    this.disc.visible = true;
    this.disc.position.set(x, 0.06, z);
    this.disc.scale.set(r, 1, r);
  }
  hide() { this.mesh.count = 0; this.ring.visible = false; this.edges.visible = false; this.disc.visible = false; }
}

/** Markierungen der erwarteten Angriffsrichtungen. */
export class SideMarkers {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group);
    this.items = {};
    const sides = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
    for (const [k, [dx, dz]] of Object.entries(sides)) {
      const g = new THREE.Group();
      const r = HALF - 1.5;
      g.position.set(dx * r, 0, dz * r);
      g.rotation.y = Math.atan2(-dx, -dz);
      for (const off of [-3, 3]) {
        const pole = new THREE.Mesh(GEO.cyl6, mat(0x3a2a1a)); pole.scale.set(0.08, 2.6, 0.08); pole.position.set(off, 1.3, 0); pole.castShadow = true; g.add(pole);
        const flag = new THREE.Mesh(GEO.box, mat(0xa3261c)); flag.scale.set(0.9, 0.6, 0.03); flag.position.set(off + 0.45, 2.25, 0); flag.castShadow = true; g.add(flag);
      }
      const arrowShape = new THREE.Shape();
      arrowShape.moveTo(-0.9, 0); arrowShape.lineTo(0.9, 0); arrowShape.lineTo(0.9, 2.2); arrowShape.lineTo(1.9, 2.2); arrowShape.lineTo(0, 4.2); arrowShape.lineTo(-1.9, 2.2); arrowShape.lineTo(-0.9, 2.2); arrowShape.closePath();
      const arrow = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0xff4a32, transparent: true, opacity: 0.45, depthWrite: false }));
      arrow.position.set(0, 0.05, 0.5);
      g.add(arrow);
      g.userData.arrow = arrow;
      g.visible = false;
      this.group.add(g);
      this.items[k] = g;
    }
  }
  show(sides) { for (const [k, g] of Object.entries(this.items)) g.visible = sides.includes(k); }
  animate(t) { for (const g of Object.values(this.items)) if (g.visible) { const m = g.userData.arrow.material; m.opacity = (0.3 + 0.2 * Math.sin(t * 4)) * (m.userData.k ?? 1); } }
}

export const DOT_TEXTURE = (() => { let t; return () => (t ||= softDot()); })();
export { H };
