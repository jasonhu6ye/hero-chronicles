// 战斗模拟：不碰画面，只推进状态并往 fx 里丢事件
const rectDist = (px, py, b) => { const s = b.size, dx = Math.max(b.x - px, 0, px - b.x - s), dy = Math.max(b.y - py, 0, py - b.y - s); return Math.hypot(dx, dy); };
const isDef = t => !!BUILD[t].dmg;

class Battle {
  constructor(list, { mult = 1, time = 180, def = 1, hpX = 1 } = {}) {
    this.b = list.map((o, i) => { const d = BUILD[o.type], hp = (d.hp[o.lv - 1] ?? d.hp[0]) * hpX; return { ...o, id: i, size: d.size, hp, max: hp, cd: Math.random() * .5, aim: 0 }; });
    this.u = []; this.shots = []; this.fx = []; this.t = 0; this.time = time; this.mult = mult; this.def = def; this.over = false; this.ver = 0;
    this.scored = this.b.filter(b => b.type != 'wall' && !BUILD[b.type].deco);
    this.grid = new Int16Array(N * N).fill(-1);
    this.b.forEach(b => this.mark(b, b.id));
  }
  mark(b, v) { for (let i = 0; i < b.size; i++) for (let j = 0; j < b.size; j++) this.grid[(b.y + j) * N + b.x + i] = v; }
  canDrop(x, y) { return x >= 0 && y >= 0 && x < N && y < N && !this.b.some(b => b.hp > 0 && rectDist(x, y, b) < 1.6); }
  drop(type, x, y, m = this.mult) {
    const d = TROOP[type];
    this.u.push({ type, d, x, y, hp: d.hp * m, max: d.hp * m, dmg: d.dmg * m, cd: .3, z: d.fly ? 1 : 0, face: 1, walk: Math.random() * 6, hit: 9, tgt: null, path: null, sk: 2, ver: -1, ox: (Math.random() - .5) * .5, oy: (Math.random() - .5) * .5 });
  }
  get pct() { const s = this.scored; return Math.floor(100 * s.filter(b => b.hp <= 0).length / s.length); }
  get hallDown() { return this.b.some(b => b.type == 'hall' && b.hp <= 0); }
  get stars() { const p = this.pct; return (p >= 50) + this.hallDown + (p >= 100); }
  pick(u) {
    const live = this.b.filter(b => b.hp > 0 && !BUILD[b.type].deco); let pool;
    if (u.d.prefer == 'def') pool = live.filter(b => isDef(b.type));
    if (u.d.prefer == 'wall') pool = live.filter(b => b.type == 'wall');
    if (!pool?.length) pool = live.filter(b => b.type != 'wall');
    let best = null, bd = 1e9; for (const b of pool) { const d = rectDist(u.x, u.y, b); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  // A*：围墙和别的建筑可以“穿过”但代价高，走到跟前就改为先拆它
  route(u, tgt) {
    const sx = Math.max(0, Math.min(N - 1, u.x | 0)), sy = Math.max(0, Math.min(N - 1, u.y | 0)), g = new Float32Array(N * N).fill(1e9), from = new Int16Array(N * N).fill(-1), heap = [];
    const push = (f, i) => { let k = heap.push([f, i]) - 1; while (k) { const p = k - 1 >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[k], heap[c]] = [heap[c], heap[k]]; k = c; } } return top; };
    const reach = Math.max(.75, u.d.range), h = (x, y) => Math.max(0, rectDist(x + .5, y + .5, tgt) - reach), s = sy * N + sx;
    const wallCost = u.d.prefer == 'def' ? 7 : 11;
    g[s] = 0; push(h(sx, sy), s); let end = -1;
    while (heap.length) {
      const [f, i] = pop(), x = i % N, y = i / N | 0;
      if (f > g[i] + h(x, y) + 1e-3) continue;
      const occ = this.grid[i];
      if ((occ < 0 || occ == tgt.id || i == s) && rectDist(x + .5, y + .5, tgt) <= reach) { end = i; break; }
      for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) {
        if (!a && !c) continue; const nx = x + a, ny = y + c; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const j = ny * N + nx, o = this.grid[j];
        if (a && c && (this.grid[y * N + nx] >= 0 || this.grid[ny * N + x] >= 0)) continue;
        const q = g[i] + (a && c ? 1.414 : 1) + (o >= 0 && o != tgt.id ? (this.b[o].type == 'wall' ? wallCost : 30) : 0);
        if (q < g[j]) { g[j] = q; from[j] = i; push(q + h(nx, ny), j); }
      }
    }
    const path = []; for (let i = end; i >= 0 && i != s; i = from[i]) path.push(i);
    return path.reverse();
  }
  // 英雄技能
  skill(u) {
    if (u.hp <= 0 || u.sk > 0) return false; u.sk = SKILL_CD; u.hit = 0; const live = this.b.filter(b => b.hp > 0 && b.type != 'wall' && !BUILD[b.type].deco).sort((a, b) => rectDist(u.x, u.y, a) - rectDist(u.x, u.y, b)), mid = b => [b.x + b.size / 2, b.y + b.size / 2], zap = (k, x, y) => this.fx.push({ k: 'skill', id: k, x, y });
    if (u.type == '$ren') { zap('fire', u.x, u.y); for (const b of this.b) if (b.hp > 0 && rectDist(u.x, u.y, b) < 2.8) this.hurtB(b, u.dmg * 7); }
    if (u.type == '$eve') { zap('ring', u.x, u.y); for (const b of live) if (isDef(b.type) && rectDist(u.x, u.y, b) < 8) { b.stun = 5; zap('ice', ...mid(b)); } }
    if (u.type == '$gain') for (const o of this.u) if (o.hp > 0) { o.hp = Math.min(o.max, o.hp + o.max * .45); zap('heal', o.x, o.y); }
    if (u.type == '$yu') { const b = live.find(b => isDef(b.type)) || live[0]; if (b) { zap('smoke', u.x, u.y); u.x = Math.min(N - .5, b.x + b.size + .4); u.y = b.y + b.size / 2; u.tgt = b; u.path = u.block = null; zap('slash', ...mid(b)); this.hurtB(b, u.dmg * 11); } }
    if (u.type == '$balu') for (const b of live.slice(0, 5)) { zap('bolt', ...mid(b)); this.hurtB(b, u.dmg * 5); }
    return true;
  }
  hurtB(b, n) {
    if (b.hp <= 0) return; b.hp -= n; b.shake = .2;
    if (b.hp <= 0) { b.hp = 0; this.mark(b, -1); this.ver++; this.fx.push({ k: b.type == 'wall' ? 'crack' : 'boom', x: b.x + b.size / 2, y: b.y + b.size / 2, size: b.size, b }); }
  }
  hitU(u, n) { if (u.hp <= 0) return; u.hp -= n; u.hurt = .15; if (u.hp <= 0) this.fx.push({ k: 'poof', x: u.x, y: u.y, z: u.z, u }); }
  strike(u, b, x, y) {
    const d = u.d;
    if (d.splash) { for (const o of this.b) if (o.hp > 0 && rectDist(x, y, o) <= d.splash) this.hurtB(o, u.dmg * (o.type == 'wall' && d.wallX ? d.wallX : 1) * (o == b ? 1 : .6)); }
    else this.hurtB(b, u.dmg);
  }
  step(dt) {
    if (this.over) return; this.t += dt;
    for (const u of this.u) {
      if (u.hp <= 0) continue; u.cd -= dt; u.sk -= dt; u.hit += dt; u.hurt = Math.max(0, (u.hurt || 0) - dt);
      if (!u.tgt || u.tgt.hp <= 0) { u.tgt = this.pick(u); u.path = null; }
      if (!u.tgt) continue;
      let foe = u.block?.hp > 0 ? u.block : u.tgt; u.moving = false;
      const cb = foe, tx = Math.max(cb.x, Math.min(u.x, cb.x + cb.size)), ty = Math.max(cb.y, Math.min(u.y, cb.y + cb.size));
      if (rectDist(u.x, u.y, foe) <= (foe == u.block ? Math.max(1.1, u.d.range) : u.d.range + .12)) {
        const s = (tx - ty) - (u.x - u.y); if (Math.abs(s) > .05) u.face = s > 0 ? 1 : -1;
        if (u.cd <= 0) {
          u.cd = u.d.every; u.hit = 0;
          if (u.d.shot) { const c = u.d.fly ? [u.x, u.y] : [cb.x + cb.size / 2, cb.y + cb.size / 2]; this.shots.push({ k: u.d.shot, x: u.x, y: u.y, z: u.d.fly ? 1.4 : .5, x0: u.x, y0: u.y, tx: c[0], ty: c[1], t: 0, dur: u.d.fly ? .45 : .12 + Math.hypot(c[0] - u.x, c[1] - u.y) / 11, u, b: foe }); }
          else { this.strike(u, foe, tx, ty); this.fx.push({ k: u.type == 'bomber' ? 'bang' : 'hit', x: tx, y: ty, big: u.d.room > 3 }); if (u.type == 'bomber') { u.hp = 0; } }
        }
        continue;
      }
      u.moving = true; u.walk += dt * u.d.speed * 5;
      let gx, gy;
      if (u.d.fly) { gx = u.tgt.x + u.tgt.size / 2; gy = u.tgt.y + u.tgt.size / 2; }
      else {
        if (!u.path || u.ver != this.ver) { u.path = this.route(u, u.tgt); u.ver = this.ver; u.block = null; }
        if (!u.path.length) { gx = tx; gy = ty; }
        else {
          const i = u.path[0], o = this.grid[i];
          if (o >= 0 && o != u.tgt.id) { u.block = this.b[o]; if (rectDist(u.x, u.y, u.block) <= 1.1) continue; }
          gx = i % N + .5 + u.ox * .8; gy = (i / N | 0) + .5 + u.oy * .8;
          if (Math.hypot(gx - u.x, gy - u.y) < .12) { u.path.shift(); continue; }
        }
      }
      const dx = gx - u.x, dy = gy - u.y, l = Math.hypot(dx, dy) || 1, v = Math.min(l, u.d.speed * dt);
      u.x += dx / l * v; u.y += dy / l * v; if (Math.abs(dx - dy) > .05) u.face = dx - dy > 0 ? 1 : -1;
    }
    for (const b of this.b) {
      b.shake = Math.max(0, (b.shake || 0) - dt); const d = BUILD[b.type]; if (b.stun > 0) { b.stun -= dt; continue; } if (b.hp <= 0 || !d.dmg) continue;
      b.cd -= dt; b.kick = Math.max(0, (b.kick || 0) - dt); if (b.cd > 0) continue;
      const cx = b.x + b.size / 2, cy = b.y + b.size / 2; let best = null, bd = 1e9;
      for (const u of this.u) { if (u.hp <= 0 || (u.d.fly && b.type != 'tower')) continue; const l = Math.hypot(u.x - cx, u.y - cy); if (l <= d.range && l >= (d.min || 0) && l < bd) { bd = l; best = u; } }
      if (!best) { b.cd = .15; continue; }
      b.cd = d.every; b.kick = .2; b.aim = (best.x - best.y) - (cx - cy) >= 0 ? 1 : -1;
      this.shots.push({ k: b.type == 'tower' ? 'arrow' : b.type == 'sling' ? 'rock' : 'cracker', x: cx, y: cy, z: b.type == 'tower' ? 2.2 : 1.2, x0: cx, y0: cy, tx: best.x, ty: best.y, t: 0, dur: b.type == 'mortar' ? .9 : .08 + bd / 16, v: best, dmg: d.dmg[b.lv - 1] * this.def, splash: d.splash });
      this.fx.push({ k: 'fire', type: b.type, x: cx, y: cy });
    }
    for (const s of this.shots) {
      s.t += dt; const k = Math.min(1, s.t / s.dur); if (s.v && !s.splash) { s.tx = s.v.x; s.ty = s.v.y; }
      s.x = s.x0 + (s.tx - s.x0) * k; s.y = s.y0 + (s.ty - s.y0) * k; s.kk = k;
      if (k < 1) continue; s.done = true;
      if (s.u) { this.strike(s.u, s.b, s.tx, s.ty); this.fx.push({ k: s.k == 'arrow' ? 'tick' : 'bang', x: s.tx, y: s.ty }); }
      else if (s.splash) { for (const u of this.u) if (!u.d.fly && Math.hypot(u.x - s.tx, u.y - s.ty) <= s.splash) this.hitU(u, s.dmg); this.fx.push({ k: 'bang', x: s.tx, y: s.ty, big: true }); }
      else { this.hitU(s.v, s.dmg); this.fx.push({ k: 'tick', x: s.tx, y: s.ty }); }
    }
    this.shots = this.shots.filter(s => !s.done); this.u = this.u.filter(u => u.hp > 0);
    if (this.t >= this.time || this.pct >= 100) this.over = true;
  }
}
