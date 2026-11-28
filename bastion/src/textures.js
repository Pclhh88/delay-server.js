// Prozedurale Texturen (Canvas), damit keine Bilddateien nötig sind.
import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

function finish(c, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}

function speckle(ctx, size, r, n, alpha) {
  for (let i = 0; i < n; i++) {
    const v = r() < 0.5 ? 0 : 255;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * r()})`;
    ctx.fillRect(r() * size, r() * size, 1 + r() * 2, 1 + r() * 2);
  }
}

export function stoneTexture(seed = 7) {
  const S = 128; const [c, ctx] = canvas(S); const r = rng(seed);
  ctx.fillStyle = '#6d6a66'; ctx.fillRect(0, 0, S, S);
  const rows = 4, rh = S / rows;
  for (let row = 0; row < rows; row++) {
    const off = row % 2 ? S / 4 : 0;
    for (let col = -1; col < 3; col++) {
      const x = col * (S / 2) + off, y = row * rh;
      const g = 135 + r() * 40 | 0;
      ctx.fillStyle = `rgb(${g},${g - 4},${g - 10})`;
      ctx.fillRect(x + 2, y + 2, S / 2 - 4, rh - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 2, y + 2, S / 2 - 4, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + 2, y + rh - 5, S / 2 - 4, 3);
    }
  }
  speckle(ctx, S, r, 2200, 0.18);
  return finish(c);
}

export function woodTexture(seed = 3) {
  const S = 128; const [c, ctx] = canvas(S); const r = rng(seed);
  const planks = 4, pw = S / planks;
  for (let p = 0; p < planks; p++) {
    const base = 105 + r() * 30 | 0;
    ctx.fillStyle = `rgb(${base + 40},${base},${base - 45})`;
    ctx.fillRect(p * pw, 0, pw, S);
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = `rgba(60,35,15,${0.15 + r() * 0.25})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const x0 = p * pw + 3 + r() * (pw - 6);
      ctx.moveTo(x0, 0);
      for (let y = 0; y <= S; y += 16) ctx.lineTo(x0 + Math.sin(y * 0.05 + i) * 1.5, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(30,18,8,0.55)';
    ctx.fillRect(p * pw, 0, 2, S);
  }
  ctx.fillStyle = '#3b3b3e';
  for (const y of [14, S - 18]) {
    ctx.fillRect(0, y, S, 5);
    for (let p = 0; p < planks; p++) { ctx.beginPath(); ctx.arc(p * pw + pw / 2, y + 2.5, 2.2, 0, 7); ctx.fillStyle = '#56565a'; ctx.fill(); ctx.fillStyle = '#3b3b3e'; }
  }
  speckle(ctx, S, r, 900, 0.12);
  return finish(c);
}

export function grassTexture(seed = 11) {
  const S = 256; const [c, ctx] = canvas(S); const r = rng(seed);
  ctx.fillStyle = '#5d7a3a'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) {
    const g = r();
    ctx.fillStyle = g < 0.5 ? `rgba(80,110,45,${0.25 * r()})` : `rgba(120,140,70,${0.2 * r()})`;
    ctx.beginPath(); ctx.arc(r() * S, r() * S, 6 + r() * 22, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 5000; i++) {
    const g = 70 + r() * 80 | 0;
    ctx.fillStyle = `rgba(${g - 20},${g + 20},${g - 40},0.35)`;
    ctx.fillRect(r() * S, r() * S, 1, 2 + r() * 3);
  }
  return finish(c, 40);
}

export function softDot() {
  const S = 64; const [c, ctx] = canvas(S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function bannerTexture() {
  const W = 64, Hh = 96; const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f3d7a'; ctx.fillRect(0, 0, W, Hh);
  ctx.fillStyle = '#d9b44a';
  ctx.beginPath(); ctx.moveTo(W / 2, 20); ctx.lineTo(W / 2 + 14, 44); ctx.lineTo(W / 2, 68); ctx.lineTo(W / 2 - 14, 44); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, W, 5); ctx.fillRect(0, Hh - 5, W, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
