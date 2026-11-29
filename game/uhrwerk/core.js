/* Uhrwerk – Spiellogik (Physik, Level, Regeln).
 * Läuft im Browser und in Node (für automatische Level-Tests).
 * Koordinaten: Meter, y zeigt nach oben, Spielfeld 9 × 16.
 */
(function (root) {
  'use strict';
  const planck = root.planck || (typeof require === 'function' ? require('planck') : null);
  const V = (x, y) => new planck.Vec2(x, y);
  const DEG = Math.PI / 180;

  const W = 9, H = 16;
  const DT = 1 / 60;
  const BALL_R = 0.2;

  // ---------- Bauteile ----------
  const PARTS = {
    ramp:   { name: 'Rampe',      hw: 1.3,  hh: 0.09, rotatable: true },
    spring: { name: 'Feder',      hw: 0.55, hh: 0.13, rotatable: true },
    gear:   { name: 'Zahnrad',    hw: 0.95, hh: 0.95, rotatable: false, flippable: true },
    belt:   { name: 'Förderband', hw: 1.4,  hh: 0.14, rotatable: true, flippable: true },
    switch: { name: 'Weiche',     hw: 0.8,  hh: 0.09, rotatable: false, flippable: true },
  };
  const PART_ORDER = ['ramp', 'spring', 'gear', 'belt', 'switch'];
  const SWITCH_ANGLE = 32 * DEG;
  const BELT_SPEED = 4.2;
  const GEAR_SPEED = 2.6; // rad/s
  const SPRING_SPEED = 10.5;

  // ---------- Level ----------
  // solids: {x,y,w,h,a}  (Mitte, volle Breite/Höhe, Winkel in Grad)
  // baskets: {x,y,w,color}  (x = Mitte, y = Boden, w = Innenbreite)
  // spawners: {x,y,vx,vy,seq,interval,delay}
  const LEVELS = [
    {
      id: 1, name: 'Der erste Weg',
      hint: 'Ziehe eine Rampe ins Feld und lenke die Kugeln in den Korb. Dann ▶ drücken.',
      spawners: [{ x: 1.6, y: 14.6, vx: 0, vy: 0, seq: 'rrr', interval: 1.1, delay: 0.4 }],
      baskets: [{ x: 6.9, y: 1.2, w: 1.6, color: 'r' }],
      solids: [],
      inventory: { ramp: 3 },
      par: 1,
    },
    {
      id: 2, name: 'Sprungfeder',
      hint: 'Federn schleudern Kugeln weg. Der Winkel entscheidet, wohin.',
      spawners: [{ x: 1.4, y: 14.6, vx: 0, vy: 0, seq: 'rrr', interval: 1.4, delay: 0.4 }],
      baskets: [{ x: 7.2, y: 8.2, w: 1.4, color: 'r' }],
      solids: [
        { x: 7.2, y: 7.95, w: 2.4, h: 0.3, a: 0 },
        { x: 4.5, y: 4.6, w: 0.3, h: 9.2, a: 0 },
      ],
      inventory: { spring: 2 },
      par: 1,
    },
    {
      id: 3, name: 'Das Schaufelrad',
      hint: 'Das Zahnrad dreht sich von selbst und hebt Kugeln nach oben. Tippe es an und ändere die Drehrichtung.',
      spawners: [{ x: 0.8, y: 12.0, vx: 0, vy: 0, seq: 'rrrr', interval: 1.5, delay: 0.4 }],
      baskets: [{ x: 7.9, y: 5.5, w: 1.6, color: 'r' }],
      solids: [
        { x: 1.9, y: 9.0, w: 3.4, h: 0.25, a: -6 },
        { x: 7.0, y: 9.7, w: 2.6, h: 0.25, a: -8 },
        { x: 8.85, y: 8.0, w: 0.2, h: 5.0, a: 0 },
      ],
      inventory: { gear: 1 },
      par: 1,
    },
    {
      id: 4, name: 'Bergauf',
      hint: 'Förderbänder tragen Kugeln sogar nach oben. Tippe ein Band an und ändere die Laufrichtung.',
      spawners: [{ x: 1.0, y: 5.6, vx: 0, vy: 0, seq: 'rrrr', interval: 1.4, delay: 0.4 }],
      baskets: [{ x: 7.1, y: 6.6, w: 1.4, color: 'r' }],
      solids: [
        { x: 7.1, y: 3.2, w: 2.0, h: 6.4, a: 0 },
      ],
      inventory: { belt: 2, ramp: 1 },
      par: 2,
    },
    {
      id: 5, name: 'Rot und Blau',
      hint: 'Die Weiche wechselt nach jeder Kugel die Richtung. Rote Kugeln nach links, blaue nach rechts.',
      spawners: [{ x: 4.5, y: 14.8, vx: 0, vy: 0, seq: 'rbrbrb', interval: 1.3, delay: 0.4 }],
      baskets: [
        { x: 0.95, y: 1.2, w: 1.3, color: 'r' },
        { x: 8.05, y: 1.2, w: 1.3, color: 'b' },
      ],
      solids: [
        { x: 4.5, y: 3.0, w: 0.3, h: 6.0, a: 0 },
      ],
      inventory: { switch: 1, ramp: 2 },
      par: 1,
    },
  ];

  // ---------- Geometrie ----------
  function obb(cx, cy, hw, hh, angle) { return { cx, cy, hw, hh, angle }; }

  function partOBB(p) {
    const d = PARTS[p.type];
    if (p.type === 'gear') return { cx: p.x, cy: p.y, r: d.hw, hw: d.hw, hh: d.hw, angle: 0 };
    if (p.type === 'switch') return obb(p.x, p.y, d.hw, 0.5, 0);
    return obb(p.x, p.y, d.hw, d.hh + 0.04, p.angle * DEG);
  }

  function solidOBB(s) { return obb(s.x, s.y, s.w / 2, s.h / 2, (s.a || 0) * DEG); }

  function basketRects(b) {
    const t = 0.15, wallH = 1.0;
    const hw = b.w / 2;
    return [
      { x: b.x, y: b.y - t / 2, w: b.w + 2 * t, h: t, a: 0 },
      { x: b.x - hw - t / 2, y: b.y + wallH / 2 - t, w: t, h: wallH, a: 0 },
      { x: b.x + hw + t / 2, y: b.y + wallH / 2 - t, w: t, h: wallH, a: 0 },
    ];
  }

  // Überlappung zweier Formen (OBB oder Kreis mit r)
  function overlapOBB(a, b) {
    if (a.r && b.r) return Math.hypot(a.cx - b.cx, a.cy - b.cy) < a.r + b.r;
    if (a.r || b.r) {
      const c = a.r ? a : b, o = a.r ? b : a;
      const dx = c.cx - o.cx, dy = c.cy - o.cy;
      const ux = Math.cos(o.angle), uy = Math.sin(o.angle);
      const lx = Math.max(-o.hw, Math.min(o.hw, dx * ux + dy * uy));
      const ly = Math.max(-o.hh, Math.min(o.hh, -dx * uy + dy * ux));
      const px = lx * ux - ly * uy, py = lx * uy + ly * ux;
      return Math.hypot(dx - px, dy - py) < c.r;
    }
    const axes = [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2];
    for (const ang of axes) {
      const ax = Math.cos(ang), ay = Math.sin(ang);
      const pa = project(a, ax, ay), pb = project(b, ax, ay);
      if (pa.max <= pb.min || pb.max <= pa.min) return false;
    }
    return true;
  }
  function project(o, ax, ay) {
    const c = o.cx * ax + o.cy * ay;
    const ux = Math.cos(o.angle), uy = Math.sin(o.angle);
    const r = o.hw * Math.abs(ux * ax + uy * ay) + o.hh * Math.abs(-uy * ax + ux * ay);
    return { min: c - r, max: c + r };
  }

  function levelBlockers(level) {
    const list = level.solids.map(solidOBB);
    for (const b of level.baskets) {
      for (const r of basketRects(b)) list.push(solidOBB(r));
      list.push(obb(b.x, b.y + 0.4, b.w / 2, 0.45, 0));
    }
    for (const s of level.spawners) list.push(obb(s.x, s.y + 0.4, 0.35, 0.7, 0));
    return list;
  }

  // Liefert die IDs aller Teile, die falsch platziert sind.
  function validate(level, parts) {
    const bad = new Set();
    const blockers = levelBlockers(level);
    const boxes = parts.map(partOBB);
    parts.forEach((p, i) => {
      const o = boxes[i];
      if (p.x < 0.2 || p.x > W - 0.2 || p.y < 0.4 || p.y > H - 0.4) bad.add(p.id);
      for (const bl of blockers) if (overlapOBB(o, bl)) { bad.add(p.id); break; }
      for (let j = 0; j < i; j++) if (overlapOBB(o, boxes[j])) { bad.add(p.id); bad.add(parts[j].id); }
    });
    return bad;
  }

  // ---------- Simulation ----------
  function createSim(level, parts) {
    const world = new planck.World({ gravity: V(0, -10) });
    const ground = world.createBody();
    const sim = {
      world, level, t: 0,
      balls: [], bodies: [], events: [],
      total: level.spawners.reduce((n, s) => n + s.seq.length, 0),
      spawned: 0, caught: 0,
      status: 'running', reason: '',
      lastProgress: 0,
    };

    const addStatic = (r, kind) => {
      const b = world.createBody({ type: 'static', position: V(r.x, r.y), angle: (r.a || 0) * DEG });
      b.createFixture(new planck.Box(r.w / 2, r.h / 2), { friction: 0.3, restitution: 0.15 });
      b.setUserData({ kind, mat: kind === 'basket' ? 'metal' : 'stone' });
      return b;
    };

    level.solids.forEach(s => addStatic(s, 'solid'));
    level.baskets.forEach((bk, i) => {
      basketRects(bk).forEach(r => addStatic(r, 'basket'));
      const sensor = world.createBody({ type: 'static', position: V(bk.x, bk.y + 0.3) });
      sensor.createFixture(new planck.Box(bk.w / 2 - 0.02, 0.28), { isSensor: true });
      sensor.setUserData({ kind: 'goal', basket: i, color: bk.color });
    });

    // Bauteile anlegen
    for (const p of parts) {
      const d = PARTS[p.type];
      const a = (p.angle || 0) * DEG;
      if (p.type === 'ramp') {
        const b = world.createBody({ type: 'static', position: V(p.x, p.y), angle: a });
        b.createFixture(new planck.Box(d.hw, d.hh), { friction: 0.25, restitution: 0.1 });
        b.setUserData({ kind: 'ramp', part: p, mat: 'wood' });
        sim.bodies.push({ part: p, body: b });
      } else if (p.type === 'spring') {
        const b = world.createBody({ type: 'static', position: V(p.x, p.y), angle: a });
        b.createFixture(new planck.Box(d.hw, d.hh), { friction: 0.2, restitution: 0.2 });
        b.setUserData({ kind: 'spring', part: p, mat: 'spring', cooldown: {} , squash: 0 });
        sim.bodies.push({ part: p, body: b });
      } else if (p.type === 'gear') {
        const b = world.createBody({ type: 'kinematic', position: V(p.x, p.y), angle: 0 });
        b.createFixture(new planck.Circle(0.28), { friction: 0.6 });
        for (let k = 0; k < 4; k++) {
          b.createFixture(new planck.Box(d.hw, 0.07, V(0, 0), k * Math.PI / 4), { friction: 0.6, restitution: 0.05 });
        }
        b.setAngularVelocity((p.flip ? 1 : -1) * GEAR_SPEED);
        b.setUserData({ kind: 'gear', part: p, mat: 'metal' });
        sim.bodies.push({ part: p, body: b });
      } else if (p.type === 'belt') {
        const b = world.createBody({ type: 'static', position: V(p.x, p.y), angle: a });
        b.createFixture(new planck.Box(d.hw, d.hh), { friction: 1.2, restitution: 0.05 });
        b.setUserData({ kind: 'belt', part: p, mat: 'belt', speed: p.flip ? -BELT_SPEED : BELT_SPEED, touching: new Set() });
        sim.bodies.push({ part: p, body: b });
      } else if (p.type === 'switch') {
        const target = p.flip ? SWITCH_ANGLE : -SWITCH_ANGLE;
        const b = world.createBody({ type: 'kinematic', position: V(p.x, p.y), angle: target });
        b.createFixture(new planck.Box(d.hw, d.hh), { friction: 0.15, restitution: 0.0 });
        b.setUserData({ kind: 'switch', part: p, mat: 'metal', target, touching: new Set(), armed: null });
        sim.bodies.push({ part: p, body: b });
      }
    }

    // Spawner-Zustand
    sim.spawnState = level.spawners.map(s => ({ s, next: s.delay, idx: 0 }));

    // Kontakte
    const pending = { springs: [], catches: [] };
    const pair = (c) => {
      const A = c.getFixtureA().getBody(), B = c.getFixtureB().getBody();
      const ua = A.getUserData() || {}, ub = B.getUserData() || {};
      if (ua.kind === 'ball') return { ball: A, bu: ua, other: B, ou: ub };
      if (ub.kind === 'ball') return { ball: B, bu: ub, other: A, ou: ua };
      return null;
    };

    world.on('pre-solve', (c) => {
      const p = pair(c);
      if (!p) return;
      if (p.ou.kind === 'switch') c.setRestitution(0);
      if (p.ou.kind === 'spring') {
        c.setEnabled(false);
        const id = p.bu.id;
        if (!(p.ou.cooldown[id] > sim.t)) {
          p.ou.cooldown[id] = sim.t + 0.25;
          pending.springs.push({ ball: p.ball, spring: p.other });
        }
      }
    });

    world.on('begin-contact', (c) => {
      const p = pair(c);
      if (!p) return;
      if (p.ou.kind === 'goal') {
        pending.catches.push({ ball: p.ball, goal: p.ou });
        return;
      }
      if (p.ou.kind === 'switch') { p.ou.touching.add(p.bu.id); p.ou.armed = p.ball; }
      if (p.ou.kind === 'belt') p.ou.touching.add(p.ball);
      const v = p.ball.getLinearVelocity();
      const speed = Math.hypot(v.x, v.y);
      if (speed > 1.2 && p.ou.kind !== 'spring') {
        const pos = p.ball.getPosition();
        sim.events.push({ type: 'hit', x: pos.x, y: pos.y, speed, mat: p.ou.mat || (p.ou.kind === 'ball' ? 'ball' : 'stone') });
      }
    });

    world.on('end-contact', (c) => {
      const p = pair(c);
      if (!p) return;
      if (p.ou.kind === 'switch') p.ou.touching.delete(p.bu.id);
      if (p.ou.kind === 'belt') p.ou.touching.delete(p.ball);
    });

    let ballId = 0;
    function spawnBall(s, color) {
      const b = world.createBody({ type: 'dynamic', position: V(s.x, s.y - 0.35), bullet: true });
      b.createFixture(new planck.Circle(BALL_R), { density: 1.0, friction: 0.3, restitution: 0.3 });
      b.setLinearVelocity(V(s.vx || 0, s.vy || 0));
      const u = { kind: 'ball', id: ++ballId, color, still: 0, done: false, trail: [] };
      b.setUserData(u);
      sim.balls.push(b);
      sim.spawned++;
      sim.events.push({ type: 'spawn', x: s.x, y: s.y, color });
    }

    function fail(reason, x, y) {
      if (sim.status !== 'running') return;
      sim.status = 'lost'; sim.reason = reason;
      sim.events.push({ type: 'fail', reason, x, y });
    }

    sim.step = function () {
      if (sim.status !== 'running') { world.step(DT, 8, 3); sim.t += DT; return; }
      // Kugeln ausgeben
      for (const st of sim.spawnState) {
        if (st.idx < st.s.seq.length && sim.t >= st.next) {
          spawnBall(st.s, st.s.seq[st.idx]);
          st.idx++;
          st.next += st.s.interval;
        }
      }
      // Förderbänder und Weichen
      for (const { body } of sim.bodies) {
        const u = body.getUserData();
        if (u.kind === 'belt') {
          const a = body.getAngle();
          const ax = Math.cos(a), ay = Math.sin(a);
          for (const ball of u.touching) {
            if (ball.getUserData().done) continue;
            const v = ball.getLinearVelocity();
            const vt = v.x * ax + v.y * ay, vn = -v.x * ay + v.y * ax;
            const nt = vt + (u.speed - vt) * 0.35;
            ball.setLinearVelocity(V(ax * nt - ay * vn, ay * nt + ax * vn));
            ball.setAngularVelocity(-nt / BALL_R);
          }
          continue;
        }
        if (u.kind !== 'switch') continue;
        // Umschalten, sobald die Kugel die Weiche wirklich verlassen hat
        if (u.armed && u.touching.size === 0) {
          const bp = u.armed.getPosition(), sp = body.getPosition();
          const gone = u.armed.getUserData().done || Math.hypot(bp.x - sp.x, bp.y - sp.y) > PARTS.switch.hw + 0.45;
          if (gone) {
            u.target = -u.target; u.armed = null;
            sim.events.push({ type: 'switch', x: sp.x, y: sp.y });
          }
        }
        const diff = u.target - body.getAngle();
        body.setAngularVelocity(Math.abs(diff) < 0.01 ? 0 : Math.max(-9, Math.min(9, diff * 30)));
      }

      world.step(DT, 8, 3);
      sim.t += DT;

      // Federn
      for (const { ball, spring } of pending.springs) {
        const a = spring.getAngle();
        const nx = -Math.sin(a), ny = Math.cos(a);
        const v = ball.getLinearVelocity();
        const dn = v.x * nx + v.y * ny;
        const tx = ny, ty = -nx;
        const vt = v.x * tx + v.y * ty;
        // Die Feder wirft immer in Richtung ihrer Oberseite
        const sideSign = ((ball.getPosition().x - spring.getPosition().x) * nx + (ball.getPosition().y - spring.getPosition().y) * ny) >= 0 ? 1 : -1;
        void dn;
        ball.setLinearVelocity(V(nx * SPRING_SPEED * sideSign + tx * vt * 0.5, ny * SPRING_SPEED * sideSign + ty * vt * 0.5));
        spring.getUserData().squash = 1;
        const pos = ball.getPosition();
        sim.events.push({ type: 'spring', x: pos.x, y: pos.y });
      }
      pending.springs.length = 0;

      // Körbe
      for (const { ball, goal } of pending.catches) {
        const u = ball.getUserData();
        if (u.done) continue;
        u.done = true;
        const pos = ball.getPosition();
        if (goal.color === 'any' || goal.color === u.color) {
          sim.caught++;
          sim.lastProgress = sim.t;
          sim.events.push({ type: 'catch', x: pos.x, y: pos.y, color: u.color, n: sim.caught });
        } else {
          sim.events.push({ type: 'wrong', x: pos.x, y: pos.y, color: u.color });
          fail('Falscher Korb: Diese Kugel gehört woandershin.', pos.x, pos.y);
        }
        world.destroyBody(ball);
        sim.balls.splice(sim.balls.indexOf(ball), 1);
      }
      pending.catches.length = 0;

      // Verloren / festgesteckt
      for (const b of sim.balls) {
        const p = b.getPosition();
        const u = b.getUserData();
        u.trail.push(p.x, p.y);
        if (u.trail.length > 24) u.trail.splice(0, 2);
        if (p.y < -0.6 || p.x < -0.6 || p.x > W + 0.6) {
          fail('Eine Kugel ist aus dem Feld gefallen.', Math.max(0, Math.min(W, p.x)), Math.max(0, p.y));
          break;
        }
        const v = b.getLinearVelocity();
        if (Math.hypot(v.x, v.y) < 0.08) u.still += DT; else u.still = 0;
        if (u.still > 2.5) { fail('Eine Kugel ist liegen geblieben.', p.x, p.y); break; }
      }
      if (sim.status === 'running' && sim.spawned === sim.total && sim.t - Math.max(sim.lastProgress, lastSpawnTime()) > 14) {
        fail('Die Zeit ist abgelaufen.', W / 2, H / 2);
      }
      if (sim.status === 'running' && sim.caught === sim.total) {
        sim.status = 'won';
        sim.events.push({ type: 'win' });
      }
    };

    function lastSpawnTime() {
      return Math.max(...level.spawners.map(s => s.delay + (s.seq.length - 1) * s.interval));
    }

    return sim;
  }

  function starsFor(level, partCount) {
    if (partCount <= level.par) return 3;
    if (partCount <= level.par + 1) return 2;
    return 1;
  }

  // Läuft eine Lösung ohne Darstellung durch (für Tests).
  function runHeadless(level, parts, maxSeconds = 60) {
    const sim = createSim(level, parts);
    const steps = Math.round(maxSeconds / DT);
    for (let i = 0; i < steps && sim.status === 'running'; i++) sim.step();
    return { status: sim.status, reason: sim.reason, caught: sim.caught, total: sim.total, t: +sim.t.toFixed(2) };
  }

  const api = {
    W, H, DT, BALL_R, PARTS, PART_ORDER, LEVELS, SWITCH_ANGLE, BELT_SPEED,
    partOBB, solidOBB, basketRects, overlapOBB, validate, createSim, starsFor, runHeadless,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.UhrwerkCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
