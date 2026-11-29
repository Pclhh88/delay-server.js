/* Uhrwerk – Darstellung, Steuerung, Sound. Spiellogik liegt in core.js. */
(function () {
  'use strict';
  const C = window.UhrwerkCore;
  const { W, H, PARTS, PART_ORDER, LEVELS, DT, BALL_R } = C;
  const DEG = Math.PI / 180;
  const $ = (id) => document.getElementById(id);

  const COLORS = {
    r: { fill: '#ff5f57', light: '#ffb3a8', dark: '#a8231d', name: 'Rot' },
    b: { fill: '#4cc4ff', light: '#c2ecff', dark: '#1569a3', name: 'Blau' },
    any: { fill: '#e0a83e', light: '#ffe2a3', dark: '#8a5c12', name: '' },
  };

  // ---------- Zustand ----------
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('uhrwerk.v1')) || {}; } catch (e) { return {}; } },
    set(v) { try { localStorage.setItem('uhrwerk.v1', JSON.stringify(v)); } catch (e) { /* egal */ } },
  };
  const saved = store.get();
  const state = {
    levelIndex: 0,
    parts: [],
    builds: {},              // Aufbau je Level (in dieser Sitzung)
    stars: saved.stars || {}, // levelId -> Sterne
    muted: !!saved.muted,
    mode: 'build',           // build | run
    sim: null,
    selected: null,
    invalid: new Set(),
    fast: false,
    nextId: 1,
    hintShown: {},
  };
  const level = () => LEVELS[state.levelIndex];

  // ---------- Canvas ----------
  const cv = $('cv'), ctx = cv.getContext('2d');
  const stage = $('stage');
  let view = { s: 40, ox: 0, oy: 0, dpr: 1, cw: 0, ch: 0 };

  function resize() {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const pad = 10;
    const s = Math.min((r.width - pad * 2) / W, (r.height - pad * 2) / H);
    view = { s, ox: (r.width - W * s) / 2, oy: (r.height - H * s) / 2, dpr, cw: r.width, ch: r.height };
    placeActions();
  }
  const sx = (x) => view.ox + x * view.s;
  const sy = (y) => view.oy + (H - y) * view.s;
  const toWorld = (px, py) => ({ x: (px - view.ox) / view.s, y: H - (py - view.oy) / view.s });

  // ---------- Sound (WebAudio, alles erzeugt) ----------
  const Sound = (() => {
    let ac = null, master = null, lastHit = 0;
    function ensure() {
      if (ac) return ac;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
      return ac;
    }
    function env(node, t, a, peak, d) {
      node.gain.setValueAtTime(0.0001, t);
      node.gain.exponentialRampToValueAtTime(peak, t + a);
      node.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    }
    function tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0) {
      if (state.muted || !ensure()) return;
      const t = ac.currentTime + delay;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
      env(g, t, 0.005, vol, dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
    }
    function noise(dur, freq, vol, q = 1) {
      if (state.muted || !ensure()) return;
      const t = ac.currentTime;
      const len = Math.ceil(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource(); src.buffer = buf;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      const g = ac.createGain(); env(g, t, 0.002, vol, dur);
      src.connect(f); f.connect(g); g.connect(master); src.start(t);
    }
    return {
      unlock() { if (ensure() && ac.state === 'suspended') ac.resume(); },
      click() { noise(0.05, 2400, 0.35, 2); tone(900, 0.04, 'square', 0.04); },
      pick() { noise(0.04, 1500, 0.25, 3); },
      hit(speed, mat) {
        const now = performance.now();
        if (now - lastHit < 35) return; lastHit = now;
        const v = Math.min(1, speed / 9);
        if (mat === 'metal') { tone(1300 + Math.random() * 300, 0.12, 'triangle', 0.08 + v * 0.14); tone(2600, 0.06, 'sine', 0.04 * v); }
        else if (mat === 'wood') { tone(320 + Math.random() * 60, 0.07, 'triangle', 0.1 + v * 0.18, 0.7); noise(0.03, 900, 0.15 * v, 2); }
        else if (mat === 'belt') { noise(0.05, 500, 0.2 * v + 0.05, 1); }
        else if (mat === 'ball') { tone(1800, 0.05, 'sine', 0.08 * v); }
        else { tone(200, 0.07, 'triangle', 0.1 + v * 0.15, 0.6); noise(0.04, 700, 0.2 * v, 1.5); }
      },
      spring() { tone(180, 0.28, 'sine', 0.28, 3.2); tone(360, 0.18, 'triangle', 0.06, 2.2); },
      spawn() { noise(0.08, 300, 0.12, 0.8); tone(140, 0.08, 'sine', 0.1, 0.8); },
      sw() { tone(700, 0.05, 'square', 0.05); noise(0.04, 3000, 0.2, 4); },
      catch(n) {
        const base = [523.25, 587.33, 659.25, 783.99, 880, 1046.5][Math.min(5, n - 1)];
        tone(base, 0.5, 'sine', 0.22); tone(base * 2, 0.35, 'sine', 0.07); tone(base * 3.01, 0.2, 'sine', 0.03);
      },
      wrong() { tone(220, 0.3, 'sawtooth', 0.1, 0.6); tone(233, 0.3, 'sawtooth', 0.08, 0.6); },
      fail() { tone(392, 0.18, 'triangle', 0.15); tone(311, 0.3, 'triangle', 0.15, 0.9, 0.16); },
      win() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => { tone(f, 0.45, 'triangle', 0.16, 0, i * 0.09); tone(f / 2, 0.4, 'sine', 0.08, 0, i * 0.09); }); },
      star(i) { tone(880 * Math.pow(1.26, i), 0.25, 'sine', 0.15); },
      bad() { tone(160, 0.15, 'square', 0.06); },
    };
  })();

  // ---------- Partikel ----------
  const particles = [];
  function burst(x, y, color, n = 18, speed = 4, life = 0.8, size = 0.07) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + speed * 0.3, life, max: life, color, size: size * (0.6 + Math.random() * 0.8), g: 6 });
    }
  }
  function confetti() {
    const cols = ['#e0a83e', '#ff5f57', '#4cc4ff', '#7ad67a', '#f4f1e8'];
    for (let i = 0; i < 90; i++) {
      particles.push({ x: Math.random() * W, y: H + Math.random() * 2, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 2,
        life: 3 + Math.random() * 1.5, max: 4.5, color: cols[i % cols.length], size: 0.09 + Math.random() * 0.06, g: 2.2, spin: Math.random() * 6, rect: true });
    }
  }
  const rings = []; // Aufleuchtende Ringe (Fehler, Fang)
  let shake = 0;

  // ---------- Zeichnen: Bauteile ----------
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }

  // Zeichnet ein Teil im lokalen Koordinatensystem (Einheit = Meter, y nach unten bereits gespiegelt).
  function drawPartShape(c, type, opt) {
    const d = PARTS[type];
    const t = opt.time || 0;
    if (type === 'ramp') {
      const g = c.createLinearGradient(0, -d.hh, 0, d.hh);
      g.addColorStop(0, '#c98d55'); g.addColorStop(0.5, '#a86b38'); g.addColorStop(1, '#7a4a22');
      c.fillStyle = g; rr(c, -d.hw, -d.hh, d.hw * 2, d.hh * 2, 0.05); c.fill();
      c.strokeStyle = 'rgba(60,30,10,.55)'; c.lineWidth = 0.015;
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 0.38, -d.hh + 0.02); c.lineTo(i * 0.38 + 0.1, d.hh - 0.02); c.stroke(); }
      c.fillStyle = '#e8c070';
      [-d.hw + 0.12, d.hw - 0.12].forEach(px => { c.beginPath(); c.arc(px, 0, 0.045, 0, Math.PI * 2); c.fill(); });
      c.fillStyle = 'rgba(255,240,210,.35)'; c.fillRect(-d.hw + 0.05, -d.hh, d.hw * 2 - 0.1, 0.03);
    } else if (type === 'spring') {
      const sq = opt.squash || 0;
      const top = -d.hh - 0.18 + sq * 0.12;
      c.fillStyle = '#5b6b7d'; rr(c, -d.hw, d.hh - 0.08, d.hw * 2, 0.1, 0.03); c.fill();
      c.strokeStyle = '#c8d3df'; c.lineWidth = 0.05; c.lineJoin = 'round';
      c.beginPath();
      const n = 6, y0 = d.hh - 0.08, y1 = top + 0.06;
      for (let i = 0; i <= n; i++) { const yy = y0 + (y1 - y0) * (i / n); c.lineTo((i % 2 ? 1 : -1) * (d.hw - 0.12), yy); }
      c.stroke();
      const g = c.createLinearGradient(0, top - 0.06, 0, top + 0.08);
      g.addColorStop(0, '#ff8a5c'); g.addColorStop(1, '#c4492a');
      c.fillStyle = g; rr(c, -d.hw, top - 0.04, d.hw * 2, 0.12, 0.05); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-d.hw + 0.06, top - 0.04, d.hw * 2 - 0.12, 0.025);
    } else if (type === 'gear') {
      const r = d.hw;
      // Zahnrad-Scheibe
      c.save(); c.rotate(-(opt.angle || 0));
      c.fillStyle = 'rgba(224,168,62,.10)'; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#b07a22';
      c.beginPath();
      const teeth = 12, ri = 0.36, ro = 0.46;
      for (let i = 0; i < teeth * 2; i++) {
        const a0 = (i / (teeth * 2)) * Math.PI * 2, rad = i % 2 ? ri : ro;
        c.lineTo(Math.cos(a0 - 0.1) * rad, Math.sin(a0 - 0.1) * rad); c.lineTo(Math.cos(a0 + 0.1) * rad, Math.sin(a0 + 0.1) * rad);
      }
      c.closePath(); c.fill();
      // Schaufeln
      const g = c.createLinearGradient(-r, 0, r, 0);
      g.addColorStop(0, '#f0c25e'); g.addColorStop(0.5, '#ffe09a'); g.addColorStop(1, '#c48a2a');
      c.fillStyle = g;
      for (let k = 0; k < 4; k++) { c.save(); c.rotate(k * Math.PI / 4); rr(c, -r, -0.07, r * 2, 0.14, 0.05); c.fill(); c.restore(); }
      c.fillStyle = '#3b2a10'; c.beginPath(); c.arc(0, 0, 0.12, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffe09a'; c.beginPath(); c.arc(0, 0, 0.05, 0, Math.PI * 2); c.fill();
      c.restore();
      if (opt.showDir) drawSpinArrow(c, r + 0.12, opt.flip ? 1 : -1);
    } else if (type === 'belt') {
      const hw = d.hw, hh = d.hh;
      c.fillStyle = '#1f2833'; rr(c, -hw, -hh, hw * 2, hh * 2, hh); c.fill();
      c.strokeStyle = '#5b6b7d'; c.lineWidth = 0.03; c.stroke();
      c.save(); rr(c, -hw + 0.02, -hh + 0.02, hw * 2 - 0.04, hh * 2 - 0.04, hh); c.clip();
      const dir = opt.flip ? -1 : 1;
      const off = ((t * 4.2 * dir) % 0.4 + 0.4) % 0.4;
      c.strokeStyle = '#e0a83e'; c.lineWidth = 0.045; c.lineCap = 'round';
      for (let x = -hw - 0.4; x < hw + 0.4; x += 0.4) {
        const xx = x + off;
        c.beginPath(); c.moveTo(xx - 0.07 * dir, -0.07); c.lineTo(xx + 0.05 * dir, 0); c.lineTo(xx - 0.07 * dir, 0.07); c.stroke();
      }
      c.restore();
      c.fillStyle = '#9fb0c2';
      [-hw + hh, hw - hh].forEach(px => { c.beginPath(); c.arc(px, 0, 0.06, 0, Math.PI * 2); c.fill(); });
    } else if (type === 'switch') {
      const a = opt.angle || 0; // Weltwinkel der Klappe
      if (opt.ghost) {
        c.save(); c.rotate(a); c.globalAlpha *= 0.22; c.fillStyle = '#c8d3df'; rr(c, -d.hw, -d.hh, d.hw * 2, d.hh * 2, 0.06); c.fill(); c.restore();
      }
      c.save(); c.rotate(-a);
      const g = c.createLinearGradient(0, -d.hh, 0, d.hh);
      g.addColorStop(0, '#dfe7ef'); g.addColorStop(1, '#7d8fa3');
      c.fillStyle = g; rr(c, -d.hw, -d.hh, d.hw * 2, d.hh * 2, 0.06); c.fill();
      c.restore();
      c.fillStyle = '#2b3a4b'; c.beginPath(); c.arc(0, 0, 0.16, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#e0a83e'; c.beginPath(); c.arc(0, 0, 0.08, 0, Math.PI * 2); c.fill();
    }
  }

  function drawSpinArrow(c, r, dir) {
    c.save();
    c.strokeStyle = 'rgba(224,168,62,.85)'; c.fillStyle = 'rgba(224,168,62,.85)'; c.lineWidth = 0.05;
    const a0 = -Math.PI * 0.85, a1 = -Math.PI * 0.15;
    c.beginPath(); c.arc(0, 0, r, a0, a1); c.stroke();
    const end = dir < 0 ? a1 : a0; // dir<0: im Uhrzeigersinn (Bildschirm)
    const ex = Math.cos(end) * r, ey = Math.sin(end) * r;
    const tang = dir < 0 ? end + Math.PI / 2 : end - Math.PI / 2;
    c.beginPath();
    c.moveTo(ex + Math.cos(tang) * 0.16, ey + Math.sin(tang) * 0.16);
    c.lineTo(ex + Math.cos(tang + 2.4) * 0.14, ey + Math.sin(tang + 2.4) * 0.14);
    c.lineTo(ex + Math.cos(tang - 2.4) * 0.14, ey + Math.sin(tang - 2.4) * 0.14);
    c.closePath(); c.fill();
    c.restore();
  }

  // Teil an Weltposition zeichnen
  function drawPart(p, o) {
    const s = view.s;
    ctx.save();
    ctx.translate(sx(o.x), sy(o.y));
    ctx.scale(s, s);
    const rot = (p.type === 'gear' || p.type === 'switch') ? 0 : o.angle;
    ctx.rotate(-rot);
    if (o.invalid) ctx.globalAlpha = 0.85;
    // Schatten
    ctx.save(); ctx.translate(0.06, 0.08); ctx.globalAlpha *= 0.3; ctx.filter = 'blur(2px)';
    ctx.fillStyle = '#000';
    const d = PARTS[p.type];
    if (p.type === 'gear') { ctx.beginPath(); ctx.arc(0, 0, 0.5, 0, Math.PI * 2); ctx.fill(); }
    else if (p.type === 'switch') { ctx.rotate(-o.angle); ctx.fillRect(-d.hw, -d.hh, d.hw * 2, d.hh * 2); }
    else ctx.fillRect(-d.hw, -d.hh, d.hw * 2, d.hh * 2);
    ctx.restore();
    drawPartShape(ctx, p.type, { angle: o.angle, flip: p.flip, time: o.time, squash: o.squash, showDir: o.showDir, ghost: o.ghost });
    if (o.invalid || o.selected) {
      ctx.setLineDash([0.12, 0.08]);
      ctx.lineWidth = 0.04;
      ctx.strokeStyle = o.invalid ? '#ff5f57' : '#ffe09a';
      if (p.type === 'gear') { ctx.beginPath(); ctx.arc(0, 0, d.hw + 0.08, 0, Math.PI * 2); ctx.stroke(); }
      else if (p.type === 'switch') { ctx.strokeRect(-d.hw - 0.1, -0.55, d.hw * 2 + 0.2, 1.1); }
      else ctx.strokeRect(-d.hw - 0.1, -d.hh - 0.12, d.hw * 2 + 0.2, d.hh * 2 + 0.24);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // ---------- Zeichnen: Level ----------
  let hatch = null;
  function hatchPattern() {
    if (hatch) return hatch;
    const c = document.createElement('canvas'); c.width = c.height = 12;
    const g = c.getContext('2d');
    g.fillStyle = '#4a5f77'; g.fillRect(0, 0, 12, 12);
    g.strokeStyle = 'rgba(20,32,46,.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-2, 14); g.lineTo(14, -2); g.moveTo(-8, 8); g.lineTo(8, -8); g.moveTo(4, 20); g.lineTo(20, 4); g.stroke();
    hatch = ctx.createPattern(c, 'repeat');
    return hatch;
  }

  function drawRectWorld(r, fill, edge) {
    ctx.save();
    ctx.translate(sx(r.x), sy(r.y)); ctx.rotate(-(r.a || 0) * DEG);
    const w = r.w * view.s, h = r.h * view.s;
    ctx.fillStyle = fill; ctx.fillRect(-w / 2, -h / 2, w, h);
    if (edge) { ctx.fillStyle = edge; ctx.fillRect(-w / 2, -h / 2, w, Math.max(1.5, view.s * 0.04)); }
    ctx.restore();
  }

  function drawBackground() {
    const s = view.s;
    ctx.fillStyle = '#0b1724'; ctx.fillRect(0, 0, view.cw, view.ch);
    // Feld
    const fx = sx(0), fy = sy(H), fw = W * s, fh = H * s;
    const g = ctx.createRadialGradient(fx + fw / 2, fy + fh * 0.4, fw * 0.1, fx + fw / 2, fy + fh / 2, fh * 0.75);
    g.addColorStop(0, '#13304d'); g.addColorStop(1, '#0e2136');
    ctx.fillStyle = g; rr(ctx, fx, fy, fw, fh, 10); ctx.fill();
    ctx.save(); rr(ctx, fx, fy, fw, fh, 10); ctx.clip();
    // Raster: 0,5 m fein, 1 m kräftig
    for (let i = 0; i <= W * 2; i++) {
      ctx.strokeStyle = i % 2 ? 'rgba(76,140,200,.07)' : 'rgba(76,140,200,.15)'; ctx.lineWidth = 1;
      const x = Math.round(sx(i / 2)) + 0.5; ctx.beginPath(); ctx.moveTo(x, fy); ctx.lineTo(x, fy + fh); ctx.stroke();
    }
    for (let j = 0; j <= H * 2; j++) {
      ctx.strokeStyle = j % 2 ? 'rgba(76,140,200,.07)' : 'rgba(76,140,200,.15)';
      const y = Math.round(sy(j / 2)) + 0.5; ctx.beginPath(); ctx.moveTo(fx, y); ctx.lineTo(fx + fw, y); ctx.stroke();
    }
    // Abgrund unten
    const ag = ctx.createLinearGradient(0, sy(0.9), 0, sy(0));
    ag.addColorStop(0, 'rgba(5,10,18,0)'); ag.addColorStop(1, 'rgba(5,10,18,.75)');
    ctx.fillStyle = ag; ctx.fillRect(fx, sy(0.9), fw, s * 0.9);
    // Maßstab (1 m)
    ctx.strokeStyle = 'rgba(200,220,240,.45)'; ctx.lineWidth = 1.5;
    const mx = sx(0.35), my = sy(0.35);
    ctx.beginPath(); ctx.moveTo(mx, my - 4); ctx.lineTo(mx, my); ctx.lineTo(mx + s, my); ctx.lineTo(mx + s, my - 4); ctx.stroke();
    ctx.fillStyle = 'rgba(200,220,240,.55)'; ctx.font = `500 ${Math.max(9, s * 0.26)}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center'; ctx.fillText('1 m', mx + s / 2, my - 6);
    ctx.restore();
    ctx.strokeStyle = 'rgba(76,140,200,.35)'; ctx.lineWidth = 1.5; rr(ctx, fx + 0.75, fy + 0.75, fw - 1.5, fh - 1.5, 10); ctx.stroke();
  }

  function drawLevel(time) {
    const L = level();
    const s = view.s;
    for (const r of L.solids) drawRectWorld(r, hatchPattern(), 'rgba(190,210,230,.45)');
    // Körbe
    L.baskets.forEach((b, i) => {
      const col = COLORS[b.color];
      const glow = basketGlow[i] || 0;
      ctx.save();
      ctx.shadowColor = col.fill; ctx.shadowBlur = 10 + glow * 30;
      for (const r of C.basketRects(b)) drawRectWorld(r, col.fill, col.light);
      ctx.restore();
      // Innenfläche
      ctx.fillStyle = hexA(col.fill, 0.10 + glow * 0.25);
      ctx.fillRect(sx(b.x - b.w / 2), sy(b.y + 0.85), b.w * s, 0.85 * s);
      // Beschriftung
      if (col.name) {
        ctx.fillStyle = hexA(col.light, 0.9);
        ctx.font = `800 ${Math.max(10, s * 0.32)}px "Big Shoulders Display", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(col.name.toUpperCase(), sx(b.x), sy(b.y + 0.35));
      }
    });
    // Ausgabe-Rohre
    L.spawners.forEach((sp, i) => drawSpawner(sp, i, time));
  }

  function drawSpawner(sp, i, time) {
    const s = view.s;
    const x = sx(sp.x), y = sy(sp.y);
    ctx.save();
    // Rohr nach oben
    const g = ctx.createLinearGradient(x - 0.32 * s, 0, x + 0.32 * s, 0);
    g.addColorStop(0, '#7a5414'); g.addColorStop(0.45, '#f2c66a'); g.addColorStop(1, '#8d6118');
    ctx.fillStyle = g;
    ctx.fillRect(x - 0.28 * s, y - 1.1 * s, 0.56 * s, 1.1 * s);
    ctx.fillRect(x - 0.36 * s, y - 0.12 * s, 0.72 * s, 0.2 * s);
    ctx.fillStyle = '#0b1724'; ctx.beginPath(); ctx.ellipse(x, y + 0.08 * s, 0.26 * s, 0.07 * s, 0, 0, Math.PI * 2); ctx.fill();
    // Warteschlange der Kugeln
    const st = state.sim && state.sim.spawnState[i];
    const idx = st ? st.idx : 0;
    const rest = sp.seq.slice(idx);
    // als kleine Kugeln, die im Rohr von unten nach oben anstehen
    const n = Math.min(rest.length, 5);
    for (let k = 0; k < n; k++) {
      const col = COLORS[rest[k]];
      const bx = x, by = y - (0.26 + k * 0.2) * s;
      ctx.fillStyle = col.fill; ctx.globalAlpha = 1 - k * 0.12;
      ctx.beginPath(); ctx.arc(bx, by, 0.085 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    void time;
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function drawBall(b) {
    const p = b.getPosition(), u = b.getUserData();
    const col = COLORS[u.color];
    const s = view.s, r = BALL_R * s;
    // Spur
    const tr = u.trail;
    for (let i = 0; i < tr.length - 2; i += 2) {
      const k = i / tr.length;
      ctx.fillStyle = hexA(col.fill, k * 0.35);
      ctx.beginPath(); ctx.arc(sx(tr[i]), sy(tr[i + 1]), r * (0.3 + k * 0.6), 0, Math.PI * 2); ctx.fill();
    }
    const x = sx(p.x), y = sy(p.y);
    ctx.save();
    ctx.shadowColor = col.fill; ctx.shadowBlur = r * 1.6;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, col.light); g.addColorStop(0.45, col.fill); g.addColorStop(1, col.dark);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Drehmarke, damit man das Rollen sieht
    const a = b.getAngle();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = Math.max(1, r * 0.15);
    ctx.beginPath(); ctx.arc(x, y, r * 0.6, -a - 0.5, -a + 0.5); ctx.stroke();
  }

  // ---------- Hauptzeichnung ----------
  const basketGlow = [];
  let time = 0;

  function render() {
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 8, (Math.random() - 0.5) * shake * 8);
    drawBackground();
    drawLevel(time);

    if (state.mode === 'build') {
      for (const p of state.parts) {
        const a = p.type === 'switch' ? (p.flip ? C.SWITCH_ANGLE : -C.SWITCH_ANGLE) : (p.type === 'gear' ? time * 0.6 * (p.flip ? 1 : -1) : p.angle * DEG);
        drawPart(p, { x: p.x, y: p.y, angle: a, time, invalid: state.invalid.has(p.id), selected: state.selected === p, showDir: true, ghost: p.type === 'switch' });
      }
    } else if (state.sim) {
      for (const { part, body } of state.sim.bodies) {
        const pos = body.getPosition();
        const u = body.getUserData();
        drawPart(part, { x: pos.x, y: pos.y, angle: body.getAngle(), time, squash: u.squash || 0 });
      }
      for (const b of state.sim.balls) drawBall(b);
    }

    // Ringe
    for (const r of rings) {
      const k = 1 - r.life / r.max;
      ctx.strokeStyle = hexA(r.color, (1 - k) * 0.9); ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(sx(r.x), sy(r.y), (0.2 + k * r.size) * view.s, 0, Math.PI * 2); ctx.stroke();
    }
    // Partikel
    for (const p of particles) {
      const a = Math.min(1, p.life / p.max * 1.5);
      ctx.fillStyle = p.color; ctx.globalAlpha = a;
      if (p.rect) {
        ctx.save(); ctx.translate(sx(p.x), sy(p.y)); ctx.rotate(p.spin * p.life);
        ctx.fillRect(-p.size * view.s, -p.size * view.s * 0.5, p.size * view.s * 2, p.size * view.s); ctx.restore();
      } else { ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.size * view.s, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // ---------- Schleife ----------
  let last = performance.now(), acc = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    time += dt;
    if (state.mode === 'run' && state.sim) {
      acc += dt * (state.fast ? 2.5 : 1);
      let n = 0;
      while (acc >= DT && n < 8) { state.sim.step(); handleEvents(); acc -= DT; n++; }
      if (n === 8) acc = 0;
      for (const { body } of state.sim.bodies) { const u = body.getUserData(); if (u.squash) u.squash = Math.max(0, u.squash - dt * 5); }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.rect) p.vx *= 0.99;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) { rings[i].life -= dt; if (rings[i].life <= 0) rings.splice(i, 1); }
    for (let i = 0; i < basketGlow.length; i++) basketGlow[i] = Math.max(0, (basketGlow[i] || 0) - dt * 1.6);
    shake = Math.max(0, shake - dt * 3);
    render();
    requestAnimationFrame(frame);
  }

  function handleEvents() {
    const sim = state.sim;
    for (const e of sim.events) {
      switch (e.type) {
        case 'hit':
          Sound.hit(e.speed, e.mat);
          if (e.speed > 4) burst(e.x, e.y, '#ffe09a', 4, 2, 0.35, 0.035);
          break;
        case 'spring': Sound.spring(); burst(e.x, e.y, '#ff8a5c', 8, 3, 0.4, 0.04); break;
        case 'spawn': Sound.spawn(); break;
        case 'switch': Sound.sw(); break;
        case 'catch': {
          Sound.catch(e.n);
          burst(e.x, e.y + 0.2, COLORS[e.color].fill, 26, 5, 0.9);
          rings.push({ x: e.x, y: e.y, color: COLORS[e.color].fill, life: 0.6, max: 0.6, size: 1.2 });
          const bi = level().baskets.findIndex(b => Math.abs(b.x - e.x) < b.w);
          if (bi >= 0) basketGlow[bi] = 1;
          updateDots();
          break;
        }
        case 'wrong': Sound.wrong(); rings.push({ x: e.x, y: e.y, color: '#ff5f57', life: 1, max: 1, size: 1.6 }); break;
        case 'fail':
          Sound.fail(); shake = 0.6;
          rings.push({ x: e.x, y: e.y, color: '#ff5f57', life: 1.2, max: 1.2, size: 2 });
          onFail(e.reason);
          break;
        case 'win': onWin(); break;
      }
    }
    sim.events.length = 0;
  }

  // ---------- Level-Steuerung ----------
  function loadLevel(i) {
    stopRun(true);
    state.builds[level().id] = state.parts;
    state.levelIndex = i;
    state.parts = (state.builds[level().id] || []).map(p => ({ ...p }));
    state.selected = null;
    particles.length = 0; rings.length = 0;
    revalidate();
    $('lvlNum').textContent = `Level ${level().id} von ${LEVELS.length}`;
    $('lvlName').textContent = level().name;
    buildToolbar();
    updateDots();
    hideToast();
    if (!state.hintShown[level().id]) { showHint(level().hint); state.hintShown[level().id] = true; }
    else $('hint').hidden = true;
  }

  function used(type) { return state.parts.filter(p => p.type === type).length; }

  function buildToolbar() {
    const box = $('parts');
    box.innerHTML = '';
    const inv = level().inventory;
    for (const type of PART_ORDER) {
      if (!inv[type]) continue;
      const left = inv[type] - used(type);
      const b = document.createElement('button');
      b.className = 'part-btn';
      b.disabled = left <= 0 || state.mode === 'run';
      b.setAttribute('aria-label', `${PARTS[type].name} hinzufügen, noch ${left}`);
      const c = document.createElement('canvas'); c.width = 112; c.height = 68;
      const g = c.getContext('2d');
      g.translate(56, 34);
      const scale = type === 'gear' ? 30 : (type === 'belt' ? 18 : 20);
      g.scale(scale, scale);
      const ang = type === 'ramp' ? 20 * DEG : (type === 'spring' ? 0 : 0);
      if (type !== 'gear' && type !== 'switch') g.rotate(-ang);
      drawPartShape(g, type, { angle: type === 'switch' ? -C.SWITCH_ANGLE : 0.3, time: 0 });
      const span = document.createElement('span'); span.textContent = PARTS[type].name;
      const badge = document.createElement('b'); badge.textContent = left;
      b.append(c, span, badge);
      b.addEventListener('click', () => addPart(type));
      box.append(b);
    }
  }

  function updateDots() {
    const box = $('dots');
    const L = level();
    const seq = L.spawners.map(s => s.seq).join('');
    const caught = state.sim ? state.sim.caught : 0;
    box.innerHTML = '';
    for (let i = 0; i < seq.length; i++) {
      const d = document.createElement('i');
      d.style.color = COLORS[seq[i]].fill;
      if (i < caught) d.className = 'on';
      box.append(d);
    }
  }

  function revalidate() { state.invalid = C.validate(level(), state.parts); }

  function addPart(type) {
    if (state.mode !== 'build') return;
    Sound.unlock();
    const inv = level().inventory[type] || 0;
    if (used(type) >= inv) return;
    const p = { id: state.nextId++, type, x: W / 2, y: H / 2, angle: type === 'ramp' ? -15 : 0, flip: false };
    // freien Platz suchen: spiralförmig von der Mitte aus
    let placed = false;
    outer: for (let rad = 0; rad < 8; rad += 0.5) {
      for (let k = 0; k < Math.max(1, rad * 6); k++) {
        const a = (k / Math.max(1, rad * 6)) * Math.PI * 2;
        p.x = +(W / 2 + Math.cos(a) * rad).toFixed(1);
        p.y = +(H * 0.55 + Math.sin(a) * rad).toFixed(1);
        if (!C.validate(level(), [...state.parts, p]).size) { placed = true; break outer; }
      }
    }
    if (!placed) { p.x = W / 2; p.y = H / 2; }
    state.parts.push(p);
    state.selected = p;
    revalidate();
    buildToolbar();
    Sound.click();
    $('hint').hidden = true;
    placeActions();
  }

  function removePart(p) {
    state.parts = state.parts.filter(q => q !== p);
    if (state.selected === p) state.selected = null;
    revalidate(); buildToolbar(); placeActions();
    Sound.pick();
  }

  // ---------- Start / Stopp ----------
  function startRun() {
    if (state.mode === 'run') return;
    Sound.unlock();
    revalidate();
    if (state.invalid.size) {
      showToast('Rot markierte Teile überlappen etwas. Verschiebe sie zuerst.');
      Sound.bad(); shake = 0.3;
      return;
    }
    state.selected = null; placeActions();
    $('hint').hidden = true;
    state.sim = C.createSim(level(), state.parts.map(p => ({ ...p })));
    state.mode = 'run';
    acc = 0;
    $('btnPlay').classList.add('running');
    $('btnPlay').setAttribute('aria-label', 'Maschine anhalten und umbauen');
    $('icoPlay').innerHTML = '<rect x="6" y="6" width="12" height="12" rx="2"/>';
    $('btnFast').hidden = false;
    hideToast();
    buildToolbar(); updateDots();
  }

  function stopRun(silent) {
    if (state.mode !== 'run') return;
    state.mode = 'build';
    state.sim = null;
    clearTimeout(failTimer);
    $('btnPlay').classList.remove('running');
    $('btnPlay').setAttribute('aria-label', 'Maschine starten');
    $('icoPlay').innerHTML = '<path d="M7 4.5v15l13-7.5z"/>';
    $('btnFast').hidden = true;
    state.fast = false; $('btnFast').classList.remove('on');
    if (!silent) Sound.pick();
    buildToolbar(); updateDots();
  }

  let failTimer = 0;
  function onFail(reason) {
    showToast(reason + ' Tippe auf ■ und baue um.');
    clearTimeout(failTimer);
    failTimer = setTimeout(() => { if (state.mode === 'run' && state.sim && state.sim.status === 'lost') stopRun(); }, 2600);
  }

  function onWin() {
    const L = level();
    const n = state.parts.length;
    const stars = C.starsFor(L, n);
    const best = Math.max(stars, state.stars[L.id] || 0);
    state.stars[L.id] = best;
    store.set({ stars: state.stars, muted: state.muted });
    Sound.win(); confetti();
    setTimeout(() => {
      $('resTitle').textContent = stars === 3 ? 'Perfekt!' : 'Geschafft!';
      const box = $('resStars'); box.innerHTML = '';
      for (let i = 0; i < 3; i++) box.insertAdjacentHTML('beforeend', starSVG(i < stars, i < stars ? 'on' : ''));
      for (let i = 0; i < stars; i++) setTimeout(() => Sound.star(i), 150 + i * 150);
      const tip = stars < 3 ? ` · 3 Sterne mit ${L.par} ${L.par === 1 ? 'Teil' : 'Teilen'}` : '';
      $('resMeta').textContent = `${n} ${n === 1 ? 'Teil' : 'Teile'} verbaut${tip}`;
      $('btnNext').textContent = state.levelIndex < LEVELS.length - 1 ? 'Nächstes Level' : 'Zur Werkstatt';
      $('ovResult').hidden = false;
    }, 900);
  }

  function starSVG(on, cls) {
    return `<svg class="${cls}" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="${on ? '#e0a83e' : 'none'}" stroke="${on ? '#f6d27f' : '#3b5878'}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  }

  // ---------- Hinweise ----------
  let toastTimer = 0;
  function showToast(text, good) {
    const t = $('toast'); t.textContent = text; t.className = 'toast' + (good ? ' good' : ''); t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, 4200);
  }
  function hideToast() { $('toast').hidden = true; }
  function showHint(text) { $('hintText').textContent = text; $('hint').hidden = false; }

  // ---------- Auswahl-Knöpfe ----------
  function placeActions() {
    const box = $('actions');
    const p = state.selected;
    if (!p || state.mode !== 'build') { box.hidden = true; return; }
    const d = PARTS[p.type];
    $('actRotL').hidden = !d.rotatable;
    $('actRotR').hidden = !d.rotatable;
    $('actFlip').hidden = !d.flippable;
    box.hidden = false;
    const ext = p.type === 'gear' ? d.hw : (p.type === 'switch' ? 0.7 : Math.abs(Math.sin(p.angle * DEG)) * d.hw + 0.25);
    let x = sx(p.x), y = sy(p.y + ext) - 12;
    const bw = box.offsetWidth || 200;
    x = Math.max(bw / 2 + 6, Math.min(view.cw - bw / 2 - 6, x));
    if (y < 60) y = sy(p.y - ext) + 12 + 44; // unter das Teil, wenn oben kein Platz
    box.style.left = x + 'px'; box.style.top = y + 'px';
  }

  function rotateSel(dir) {
    const p = state.selected; if (!p) return;
    p.angle = ((p.angle + dir * 15 + 180) % 360 + 360) % 360 - 180;
    if (p.angle === -180) p.angle = 180;
    revalidate(); placeActions(); Sound.click();
  }

  // ---------- Zeiger-Steuerung ----------
  let drag = null;
  function hitPart(w) {
    for (let i = state.parts.length - 1; i >= 0; i--) {
      const p = state.parts[i];
      const d = PARTS[p.type];
      if (p.type === 'gear') { if (Math.hypot(w.x - p.x, w.y - p.y) < d.hw + 0.2) return p; continue; }
      const a = p.type === 'switch' ? 0 : p.angle * DEG;
      const dx = w.x - p.x, dy = w.y - p.y;
      const lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
      const padY = p.type === 'switch' ? 0.6 : Math.max(0.4, d.hh + 0.3);
      if (Math.abs(lx) < d.hw + 0.2 && Math.abs(ly) < padY) return p;
    }
    return null;
  }

  function localPoint(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  cv.addEventListener('pointerdown', (e) => {
    Sound.unlock();
    if (state.mode !== 'build') return;
    const lp = localPoint(e), w = toWorld(lp.x, lp.y);
    const p = hitPart(w);
    if (p) {
      state.selected = p;
      drag = { p, dx: p.x - w.x, dy: p.y - w.y, sx: lp.x, sy: lp.y, moved: false, id: e.pointerId };
      cv.setPointerCapture(e.pointerId);
      Sound.pick();
      $('hint').hidden = true;
    } else {
      state.selected = null;
    }
    placeActions();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const lp = localPoint(e);
    if (!drag.moved && Math.hypot(lp.x - drag.sx, lp.y - drag.sy) < 4) return;
    drag.moved = true;
    const w = toWorld(lp.x, lp.y);
    // Teil leicht über dem Finger halten, damit man es sieht
    const lift = e.pointerType === 'touch' ? 0.6 : 0;
    drag.p.x = Math.round(Math.max(0.3, Math.min(W - 0.3, w.x + drag.dx)) * 10) / 10;
    drag.p.y = Math.round(Math.max(0.5, Math.min(H - 0.5, w.y + drag.dy + lift)) * 10) / 10;
    revalidate(); placeActions();
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) Sound.click();
    drag = null;
  };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);

  // Tastatur (Desktop): Q/E drehen, Entf löschen, Leertaste starten
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ' && $('ovTitle').hidden && $('ovResult').hidden && $('ovLevels').hidden) { e.preventDefault(); state.mode === 'run' ? stopRun() : startRun(); }
    if (state.mode !== 'build' || !state.selected) return;
    if (e.key === 'q' || e.key === 'Q') rotateSel(1);
    if (e.key === 'e' || e.key === 'E') rotateSel(-1);
    if (e.key === 'Delete' || e.key === 'Backspace') removePart(state.selected);
  });

  // ---------- Knöpfe ----------
  $('btnPlay').addEventListener('click', () => (state.mode === 'run' ? stopRun() : startRun()));
  $('btnFast').addEventListener('click', () => { state.fast = !state.fast; $('btnFast').classList.toggle('on', state.fast); Sound.click(); });
  $('actRotL').addEventListener('click', () => rotateSel(1));
  $('actRotR').addEventListener('click', () => rotateSel(-1));
  $('actFlip').addEventListener('click', () => { const p = state.selected; if (!p) return; p.flip = !p.flip; revalidate(); Sound.click(); });
  $('actDel').addEventListener('click', () => state.selected && removePart(state.selected));
  $('hintClose').addEventListener('click', () => { $('hint').hidden = true; });

  function renderSoundIcon() {
    $('icoSound').innerHTML = state.muted
      ? '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 5M22 9l-5 5"/>'
      : '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/>';
  }
  $('btnSound').addEventListener('click', () => {
    state.muted = !state.muted; renderSoundIcon();
    store.set({ stars: state.stars, muted: state.muted });
    Sound.unlock(); Sound.click();
  });

  function openLevels() {
    const grid = $('levelGrid'); grid.innerHTML = '';
    LEVELS.forEach((L, i) => {
      const unlocked = i === 0 || (state.stars[LEVELS[i - 1].id] || 0) > 0 || (state.stars[L.id] || 0) > 0;
      const b = document.createElement('button');
      b.className = 'lv'; b.disabled = !unlocked;
      const st = state.stars[L.id] || 0;
      b.innerHTML = `<span class="n">${L.id}</span><span class="t">${L.name}</span><span class="s">${[0, 1, 2].map(k => starSVG(k < st, '')).join('')}</span>`;
      b.setAttribute('aria-label', `Level ${L.id}: ${L.name}${unlocked ? '' : ' (gesperrt)'}`);
      b.addEventListener('click', () => { $('ovLevels').hidden = true; loadLevel(i); Sound.click(); });
      grid.append(b);
    });
    $('ovLevels').hidden = false;
  }
  $('btnLevels').addEventListener('click', () => { Sound.unlock(); Sound.click(); openLevels(); });
  $('btnLevelsClose').addEventListener('click', () => { $('ovLevels').hidden = true; });
  $('btnStart').addEventListener('click', () => {
    Sound.unlock(); Sound.click();
    $('ovTitle').hidden = true;
    // beim ersten Level ohne Sterne starten
    const first = LEVELS.findIndex(L => !state.stars[L.id]);
    loadLevel(first < 0 ? 0 : first);
  });
  $('btnRetry').addEventListener('click', () => { $('ovResult').hidden = true; stopRun(); });
  $('btnNext').addEventListener('click', () => {
    $('ovResult').hidden = true;
    if (state.levelIndex < LEVELS.length - 1) loadLevel(state.levelIndex + 1);
    else { stopRun(); openLevels(); }
  });

  // Titel-Zahnrad
  (function () {
    let d = '';
    const teeth = 14, ri = 44, ro = 56;
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2, r = i % 2 ? ri : ro;
      const a0 = a - 0.09, a1 = a + 0.09;
      d += (i ? 'L' : 'M') + (Math.cos(a0) * r).toFixed(1) + ' ' + (Math.sin(a0) * r).toFixed(1) + 'L' + (Math.cos(a1) * r).toFixed(1) + ' ' + (Math.sin(a1) * r).toFixed(1);
    }
    $('tg').setAttribute('d', d + 'Z');
  })();

  // ---------- Start ----------
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
  renderSoundIcon();
  resize();
  loadLevel(0);
  state.hintShown = {}; // Hinweis erst nach dem Titelbild zeigen
  $('hint').hidden = true;
  requestAnimationFrame(frame);

  // Für automatische Tests
  window.__uhrwerk = { state, C, loadLevel, startRun, stopRun };
})();
