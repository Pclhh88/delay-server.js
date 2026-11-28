// Kamera-Rig und Eingabe (Maus, Tastatur, Touch mit Gesten).
import * as THREE from 'three';
import { HALF } from './config.js';

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.target = new THREE.Vector3(0, 0, 4);
    this.yaw = Math.PI * 0.18;
    this.pitch = 0.92;
    this.dist = 40;
    this.shake = 0;
    this._ray = new THREE.Raycaster();
    this._plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._v2 = new THREE.Vector2();
    this.width = 1; this.height = 1;
  }
  resize(w, h) {
    this.width = w; this.height = h;
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 60 : 45;
    this.camera.updateProjectionMatrix();
  }
  rotate(dy, dp) {
    this.yaw += dy;
    this.pitch = Math.min(1.38, Math.max(0.42, this.pitch + dp));
  }
  zoom(f) { this.dist = Math.min(75, Math.max(9, this.dist * f)); }
  update(dt) {
    const lim = HALF + 4;
    this.target.x = Math.max(-lim, Math.min(lim, this.target.x));
    this.target.z = Math.max(-lim, Math.min(lim, this.target.z));
    const cp = Math.cos(this.pitch);
    const c = this.camera;
    c.position.set(
      this.target.x + Math.sin(this.yaw) * cp * this.dist,
      this.target.y + Math.sin(this.pitch) * this.dist,
      this.target.z + Math.cos(this.yaw) * cp * this.dist,
    );
    if (this.shake > 0.001) {
      const s = this.shake;
      c.position.x += (Math.random() - 0.5) * s;
      c.position.y += (Math.random() - 0.5) * s;
      c.position.z += (Math.random() - 0.5) * s;
      this.shake *= Math.exp(-dt * 9);
    }
    c.lookAt(this.target);
  }
  addShake(a) { this.shake = Math.min(1.2, this.shake + a); }
  rayFrom(px, py) {
    this._v2.set((px / this.width) * 2 - 1, -(py / this.height) * 2 + 1);
    this._ray.setFromCamera(this._v2, this.camera);
    return this._ray.ray;
  }
  screenToGround(px, py, y = 0) {
    const r = this.rayFrom(px, py);
    this._plane.constant = -y;
    const out = new THREE.Vector3();
    return r.intersectPlane(this._plane, out) ? out : null;
  }
  panScreen(x0, y0, x1, y1) {
    const a = this.screenToGround(x0, y0), b = this.screenToGround(x1, y1);
    if (a && b) this.target.add(a.sub(b));
  }
  forward() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  right() { return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }
}

/**
 * Eingabe: primäre Geste (Linksklick / ein Finger) geht an das Spiel (Tippen, Ziehen),
 * Kamera über rechte/mittlere Maustaste, Mausrad, Tastatur und zwei Finger.
 */
export class Input {
  constructor(el, rig, h) {
    this.el = el; this.rig = rig; this.h = h;
    this.pointers = new Map();
    this.primary = null;   // {id, x0, y0, x, y, dragging, mode}
    this.camDrag = null;   // {id, x, y, button}
    this.gesture = null;   // zwei Finger
    this.keys = new Set();
    el.addEventListener('pointerdown', (e) => this.down(e));
    window.addEventListener('pointermove', (e) => this.move(e));
    window.addEventListener('pointerup', (e) => this.up(e));
    window.addEventListener('pointercancel', (e) => this.up(e, true));
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.rig.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      this.keys.add(e.code);
      this.h.onKey && this.h.onKey(e);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }
  pos(e) {
    const r = this.el.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  down(e) {
    const [x, y] = this.pos(e);
    this.h.onAnyInput && this.h.onAnyInput();
    if (e.pointerType === 'mouse') {
      if (e.button === 0) this.primary = { id: e.pointerId, x0: x, y0: y, x, y, dragging: false, mode: null };
      else this.camDrag = { id: e.pointerId, x, y, button: e.button, shift: e.shiftKey };
      try { this.el.setPointerCapture(e.pointerId); } catch { /* egal */ }
      return;
    }
    this.pointers.set(e.pointerId, { x, y });
    try { this.el.setPointerCapture(e.pointerId); } catch { /* egal */ }
    if (this.pointers.size === 1) {
      this.primary = { id: e.pointerId, x0: x, y0: y, x, y, dragging: false, mode: null, t: performance.now() };
    } else if (this.pointers.size === 2) {
      if (this.primary) {
        if (this.primary.mode === 'draw') this.h.onDragCancel();
        this.primary = null;
      }
      this.gesture = this.twoState();
    }
  }
  twoState() {
    const [a, b] = [...this.pointers.values()];
    return { mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x) };
  }
  move(e) {
    const [x, y] = this.pos(e);
    if (e.pointerType !== 'mouse' && this.pointers.has(e.pointerId)) {
      this.pointers.set(e.pointerId, { x, y });
      if (this.pointers.size >= 2 && this.gesture) {
        const s = this.twoState(), g = this.gesture;
        this.rig.panScreen(g.mx, g.my, s.mx, s.my);
        if (s.d > 10 && g.d > 10) this.rig.zoom(g.d / s.d);
        let da = s.ang - g.ang;
        if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
        this.rig.rotate(-da, 0);
        this.gesture = s;
        return;
      }
    }
    if (this.camDrag && e.pointerId === this.camDrag.id) {
      const dx = x - this.camDrag.x, dy = y - this.camDrag.y;
      if (this.camDrag.button === 2 && !this.camDrag.shift) this.rig.rotate(-dx * 0.006, dy * 0.004);
      else this.rig.panScreen(this.camDrag.x, this.camDrag.y, x, y);
      this.camDrag.x = x; this.camDrag.y = y;
      return;
    }
    const p = this.primary;
    if (p && e.pointerId === p.id) {
      if (!p.dragging && Math.hypot(x - p.x0, y - p.y0) > (e.pointerType === 'mouse' ? 5 : 10)) {
        p.dragging = true;
        p.mode = this.h.wantsDraw() ? 'draw' : 'pan';
        if (p.mode === 'draw') this.h.onDragStart(p.x0, p.y0);
      }
      if (p.dragging) {
        if (p.mode === 'draw') this.h.onDrag(x, y);
        else this.rig.panScreen(p.x, p.y, x, y);
      }
      p.x = x; p.y = y;
      return;
    }
    if (e.pointerType === 'mouse' && e.target === this.el) this.h.onHover(x, y);
  }
  up(e, cancel = false) {
    const [x, y] = this.pos(e);
    if (this.camDrag && e.pointerId === this.camDrag.id) { this.camDrag = null; return; }
    if (e.pointerType !== 'mouse') {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.gesture = null;
    }
    const p = this.primary;
    if (p && e.pointerId === p.id) {
      this.primary = null;
      if (cancel) { if (p.mode === 'draw') this.h.onDragCancel(); return; }
      if (p.dragging) { if (p.mode === 'draw') this.h.onDragEnd(x, y); }
      else this.h.onTap(x, y, e.pointerType);
    }
  }
  /** Tastatur-Kamerasteuerung, pro Frame aufrufen. */
  updateKeys(dt) {
    const k = this.keys;
    if (!k.size) return;
    const sp = this.rig.dist * 0.9 * dt;
    const f = this.rig.forward(), r = this.rig.right();
    const mv = new THREE.Vector3();
    if (k.has('KeyW') || k.has('ArrowUp')) mv.add(f);
    if (k.has('KeyS') || k.has('ArrowDown')) mv.sub(f);
    if (k.has('KeyD') || k.has('ArrowRight')) mv.add(r);
    if (k.has('KeyA') || k.has('ArrowLeft')) mv.sub(r);
    if (mv.lengthSq()) this.rig.target.addScaledVector(mv.normalize(), sp);
    if (k.has('KeyQ')) this.rig.rotate(1.6 * dt, 0);
    if (k.has('KeyE')) this.rig.rotate(-1.6 * dt, 0);
    if (k.has('KeyR')) this.rig.rotate(0, 1.0 * dt);
    if (k.has('KeyF')) this.rig.rotate(0, -1.0 * dt);
    if (k.has('Equal') || k.has('NumpadAdd')) this.rig.zoom(Math.exp(-1.2 * dt));
    if (k.has('Minus') || k.has('NumpadSubtract')) this.rig.zoom(Math.exp(1.2 * dt));
  }
}
