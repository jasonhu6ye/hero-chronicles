// 村庄、界面、镜头、存档
const $ = s => document.querySelector(s), now = () => Date.now(), KEY = 'dango-tribe-1';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const ic = (k, s = 30) => `<canvas data-ic="${k}" data-s="${s}"></canvas>`;
const setHTML = (el, h) => { if (el._h === h) return; el._h = h; el.innerHTML = h; el.querySelectorAll('canvas[data-ic]').forEach(paintIcon); };
const dur = s => { s = Math.max(0, Math.ceil(s)); return s < 60 ? s + '秒' : s < 3600 ? (s / 60 | 0) + '分' + (s % 60 ? s % 60 + '秒' : '') : (s / 3600 | 0) + '时' + (s % 3600 / 60 | 0) + '分'; };
let toastT; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1700); };

// ---------- 存档 ----------
let nid = 1, G;
function fresh() {
  const t = now(), b = (type, x, y) => ({ id: nid++, type, x, y, lv: 1, last: t - 240e3 });
  return { gold: 900, juice: 700, candy: 10, army: { sword: 8 }, last: {}, queue: [], qEnd: 0, stars: [], q: 0, stat: {}, raidAt: 0, mute: false, intro: false,
    b: [b('hall', 11, 11), b('mine', 7, 9), b('press', 7, 13), b('vault', 11, 7), b('jar', 15, 7), b('barracks', 16, 11), b('camp', 11, 16), b('sling', 16, 15), b('hut', 8, 6), b('hut', 8, 17), b('lantern', 10, 15), b('lantern', 15, 15)] };
}
try { G = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!G?.b) G = fresh(); nid = Math.max(...G.b.map(b => b.id)) + 1;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch {} };
addEventListener('visibilitychange', save); addEventListener('pagehide', save); setInterval(save, 5000);
self.claude?.hot?.snapshot?.(() => (save(), {}));

// ---------- 声音 ----------
let AC; const tone = (f, d = .1, type = 'square', v = .05, to = f, at = 0) => { if (G.mute) return; try { AC ??= new AudioContext(); if (AC.state == 'suspended') { AC.resume(); } const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); } catch {} };
let lastS = 0; const sfx = { tap: () => tone(520, .06, 'triangle', .08, 700), coin: () => { tone(880, .08, 'triangle', .08); tone(1320, .14, 'triangle', .08, 1320, .07); }, ok: () => [523, 659, 784].forEach((f, i) => tone(f, .16, 'triangle', .08, f, i * .08)), no: () => tone(180, .15, 'square', .04, 120), hit: () => { if (now() - lastS > 60) { lastS = now(); tone(240, .06, 'square', .025, 120); } }, boom: () => { tone(140, .4, 'sawtooth', .09, 35); tone(70, .5, 'triangle', .14, 25); }, win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .2, 'triangle', .09, f, i * .12)), lose: () => [392, 330, 262].forEach((f, i) => tone(f, .28, 'triangle', .08, f, i * .2)) };

// ---------- 规则 ----------
const hall = () => G.b.find(b => b.type == 'hall').lv, level = t => Math.max(0, ...G.b.filter(b => b.type == t).map(b => b.lv));
const count = t => G.b.filter(b => b.type == t).length;
const capOf = r => BUILD.hall.store[hall() - 1] + G.b.reduce((s, b) => s + (BUILD[b.type].keeps == r && b.lv ? BUILD[b.type].store[b.lv - 1] : 0), 0);
const gain = r => { for (const k in r) G[k] = k == 'candy' ? G[k] + r[k] : Math.max(G[k], Math.min(capOf(k), G[k] + r[k])); };
const rooms = () => G.b.reduce((s, b) => s + (b.type == 'camp' && b.lv ? BUILD.camp.room[b.lv - 1] : 0), 0);
const armyRoom = a => Object.entries(a).reduce((s, [k, n]) => s + TROOP[k].room * n, 0);
const usedRoom = () => armyRoom(G.army) + G.queue.reduce((s, t) => s + TROOP[t].room, 0);
const mult = () => 1 + .15 * (Math.max(1, level('barracks')) - 1);
const busy = () => G.b.filter(b => b.end).length, smiths = () => G.b.filter(b => b.type == 'hut' && b.lv).length;
const stored = b => { const d = BUILD[b.type]; if (!d.rate || !b.lv) return 0; const r = d.rate[b.lv - 1]; return Math.floor(Math.min(r * 30, r * (now() - b.last) / 60e3)); };
const rush = s => Math.max(1, Math.ceil(s / 25));
const stat = (k, n = 1, set) => { G.stat[k] = set ? Math.max(G.stat[k] || 0, n) : (G.stat[k] || 0) + n; };
const cleared = () => { let i = 0; while (G.stars[i] > 0) i++; return i; };
const questVal = q => ({ hall, barracks: () => level('barracks'), stage: cleared })[q.key]?.() ?? (G.stat[q.key] || 0);
const pay = (res, n) => { if (G[res] < n) { toast(`${RES[res]}不够，还差 ${n - G[res]}`); sfx.no(); return false; } G[res] -= n; return true; };
function tick() {
  const t = now();
  for (const b of G.b) if (b.end && t >= b.end) { delete b.end; b.lv++; if (b.lv == 1) b.last = t; stat('built_' + b.type); const s = BUILD[b.type].size / 2; if (mode == 'home') fx.push({ k: 'word', text: b.lv == 1 ? '完工！' : '升级！', x: b.x + s, y: b.y + s, t: 0, dur: 1.4, big: 1 }); if (mode == 'home') sfx.ok(); nav = null; save(); }
  while (G.queue.length && t >= G.qEnd) { const k = G.queue.shift(); G.army[k] = (G.army[k] || 0) + 1; stat('trained'); if (G.queue.length) G.qEnd += TROOP[G.queue[0]].time * 1e3; }
}
const train = k => { const d = TROOP[k]; if (usedRoom() + d.room > rooms()) { toast('营地住满了，升级篝火营地能带更多兵'); sfx.no(); return false; } if (!pay('juice', d.cost)) return false; G.queue.push(k); if (G.queue.length == 1) G.qEnd = now() + d.time * 1e3; sfx.tap(); return true; };
const trainLeft = () => G.queue.length ? (G.qEnd - now()) / 1e3 + G.queue.slice(1).reduce((s, k) => s + TROOP[k].time, 0) : 0;

// ---------- 镜头 ----------
const cv = $('#view'), X = cv.getContext('2d'), cam = { x: 0, y: 13 * TH, z: .6 };
let VW, VH, DPR;
const iso = (x, y) => [(x - y) * TW / 2, (x + y) * TH / 2];
const toScr = (x, y, z = 0) => { const [a, b] = iso(x, y); return [(a - cam.x) * cam.z + VW / 2, (b - z - cam.y) * cam.z + VH / 2]; };
const toCell = (sx, sy) => { const a = ((sx - VW / 2) / cam.z + cam.x) / (TW / 2), b = ((sy - VH / 2) / cam.z + cam.y) / (TH / 2); return [(a + b) / 2, (b - a) / 2]; };
const resize = () => { DPR = Math.min(2, devicePixelRatio || 1); VW = innerWidth; VH = innerHeight; cv.width = VW * DPR; cv.height = VH * DPR; }; addEventListener('resize', resize); resize();
const clampCam = () => { cam.z = Math.max(.28, Math.min(1.7, cam.z)); cam.x = Math.max(-700, Math.min(700, cam.x)); cam.y = Math.max(0, Math.min(N * TH, cam.y)); };
const frameCam = wide => { cam.x = 0; cam.y = 13 * TH - 10; cam.z = wide ? Math.max(.3, Math.min(.8, VW / 1330, VH / 900) * (VW < 600 ? 1.25 : 1)) : Math.min(1, Math.max(.52, VW / 1000)); };

// ---------- 地面 ----------
const EDGE = 2.4;
function ground(foe) {
  return sprite('ground' + foe, 1960, 1260, 980, 170, c => {
    const r = rng(foe ? 5 : 3), d = (e, dy) => c => { const p = [[-e, -e], [N + e, -e], [N + e, N + e], [-e, N + e]].map(q => iso(...q)); c.moveTo((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2 + dy); for (let i = 1; i < 5; i++) { const a = p[i % 4], b = p[(i + 1) % 4]; c.arcTo(a[0], a[1] + dy, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + dy, 90); c.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + dy); } c.closePath(); };
    c.lineJoin = 'round'; c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); d(EDGE + 1.1, 34)(c); c.fill(); c.fillStyle = foe ? '#6a86c4' : '#4cc3dc'; c.beginPath(); d(EDGE + .75, 32)(c); c.fill();
    S(c, foe ? '#6b5688' : '#c08a52', d(EDGE, 34), { sh: 0, lw: 5 }); S(c, foe ? '#8b74ad' : '#e0ad6a', d(EDGE, 18), { sh: 0, lw: 0 });
    S(c, foe ? '#b3a0d6' : '#9bd65a', d(EDGE, 0), { sh: 0, lw: 5 }); c.save(); c.beginPath(); d(EDGE - .05, 0)(c); c.clip();
    c.fillStyle = foe ? '#aa95d0' : '#92ce50';
    for (let x = 0; x < N; x += 2) for (let y = 0; y < N; y += 2) if ((x + y) % 4 == 0) { c.beginPath(); poly(c, ...iso(x, y), ...iso(x + 2, y), ...iso(x + 2, y + 2), ...iso(x, y + 2)); c.fill(); }
    for (let i = 0; i < 230; i++) { const [x, y] = iso(r() * (N + 4) - 2, r() * (N + 4) - 2); if (r() < .7) { L(c, 2.4, foe ? '#8a74b5' : '#6fb23c', x - 5, y - 6, x - 2, y, x, y - 9, x + 2, y, x + 6, y - 5); } else { c.fillStyle = foe ? '#e6dbff' : ['#fff', '#ffb3cb', '#ffe45c'][i % 3]; for (let k = 0; k < 5; k++) { c.beginPath(); el(c, x + Math.cos(k * 1.257) * 3.6, y + Math.sin(k * 1.257) * 2.8, 2.4); c.fill(); } c.fillStyle = '#ff9f43'; c.beginPath(); el(c, x, y, 1.8); c.fill(); } }
    c.restore();
  });
}
const TREES = (() => { const r = rng(21), out = []; for (let i = -1; i < N + 2; i += 1.5) for (const [x, y] of [[i, -1.4], [-1.4, i], [i, N + 1.3], [N + 1.3, i]]) if (r() < .72 && !(x < 0 && y < 0) && x + y < 2 * N - 1 && Math.abs(x - y) < N - 1) out.push({ x: x + r() * .7, y: y + r() * .7, k: r() < .6 ? 0 : r() < .7 ? 1 : 2, s: .8 + r() * .35 }); return out; })();

// ---------- 画面 ----------
let mode = 'home', bt = null, fx = [], shake = 0, sel = null, place = null, nav = null, war = null, clock = 0;
const chars = [];
const bubble = (c, x, y, t) => { c.font = '19px "ZCOOL KuaiLe",sans-serif'; const w = c.measureText(t).width + 22; c.beginPath(); c.roundRect(x - w / 2, y - 32, w, 30, 13); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.moveTo(x - 6, y - 3.5); c.lineTo(x + 1, y + 7); c.lineTo(x + 6, y - 3.5); c.fill(); c.beginPath(); c.moveTo(x - 6, y - 2); c.lineTo(x + 1, y + 7); c.lineTo(x + 6, y - 2); c.stroke(); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y - 16); };
const SAY = ['今天也软软糯糯', '加油加油！', '谁偷吃了果浆？', '砖头好重呀', '墨墨怪别来哦', '开工啦！', '肚子饿了…', '灯笼真好看'];
const CHEER = ['冲呀！', '尝尝这个！', '糯米无敌！', '拆它！'];
function burst(c, x, y, r, col, n = 9) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? r * .62 : r * (1 + (i * 7 % 5) * .06); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q * .8); } c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke(); }
function word(c, x, y, t, s, col, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.font = s + 'px "ZCOOL KuaiLe",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = s * .26; c.strokeStyle = INK; c.strokeText(t, 0, 0); c.lineWidth = s * .08; c.fillStyle = col; c.fillText(t, 0, 0); c.restore(); }
const footprint = (c, b, n, col, line) => { c.beginPath(); poly(c, ...iso(b.x, b.y), ...iso(b.x + n, b.y), ...iso(b.x + n, b.y + n), ...iso(b.x, b.y + n)); c.fillStyle = col; c.fill(); if (line) { c.lineWidth = 3; c.strokeStyle = line; c.stroke(); } };
function hpbar(c, x, y, w, k, col) { c.fillStyle = INK; c.beginPath(); c.roundRect(x - w / 2 - 2, y - 2, w + 4, 10, 5); c.fill(); c.fillStyle = col; c.beginPath(); c.roundRect(x - w / 2, y, Math.max(3, w * k), 6, 3); c.fill(); }
function flame(c, x, y) { for (const [s, col] of [[1, '#ff6b3d'], [.6, '#ffd23f']]) { const a = Math.sin(clock * 11) * 4, h = (38 + Math.sin(clock * 17) * 5) * s; c.beginPath(); c.moveTo(x - 14 * s, y); c.bezierCurveTo(x - 20 * s, y - h * .5, x - 4 * s + a, y - h * .6, x + a, y - h); c.bezierCurveTo(x + 6 * s + a, y - h * .6, x + 20 * s, y - h * .5, x + 14 * s, y); c.quadraticCurveTo(x, y + 7 * s, x - 14 * s, y); c.fillStyle = col; c.fill(); if (s == 1) { c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); } } }

function drawB(c, b, foe, list) {
  const d = BUILD[b.type], n = d.size, [x, y] = iso(b.x + n / 2, b.y + n / 2), lv = Math.max(1, b.lv);
  if (bt && b.hp <= 0) { if (b.type != 'wall') put(c, sprite('rub' + n, n * 60 + 20, n * 40 + 30, n * 30 + 10, n * 20 + 15, c => rubble(c, n)), x, y); return; }
  const j = b.shake > 0 && !calm ? Math.sin(clock * 70) * 2.5 : 0;
  if (b.type == 'wall') {
    const at = (dx, dy) => list.some(o => o.type == 'wall' && o.x == b.x + dx && o.y == b.y + dy && (o.hp ?? 1) > 0), [a, e] = foe ? ['#8b7bab', '#5a4a7a'] : WALLC[lv - 1];
    put(c, bSprite('wall', lv, foe), x + j, y);
    for (const [dx, dy, sx] of [[1, 0, 1], [0, 1, -1]]) if (at(dx, dy)) put(c, sprite(`seg${lv}${foe}${sx}`, 60, 60, 30, 36, c => { S(c, a, c => poly(c, sx * 8, -10, sx * 24, -1, sx * 24, 14, sx * 8, 6), { sh: 0, lw: 2.6 }); c.fillStyle = e; c.beginPath(); poly(c, sx * 9.5, 1, sx * 22.5, 8, sx * 22.5, 11.5, sx * 9.5, 5); c.fill(); }), x + j, y);
  } else if (b.lv == 0) {
    c.save(); c.globalAlpha = .55; put(c, bSprite(b.type, 1), x, y); c.restore();
  } else { const k = b.kick > 0 ? 1 - b.kick * .35 : 1; put(c, bSprite(b.type, lv, foe), x + j, y, (b.type == 'sling' || b.type == 'mortar') && b.aim < 0 ? -1 : 1, k); }
  if (b.end) { const w = n * 22; for (const k of [-1, 1]) { LL(c, 4, '#c98d52', x + k * w, y + 4, x + k * w, y - 62); } LL(c, 4, '#c98d52', x - w - 8, y - 48, x + w + 8, y - 48); LL(c, 4, '#c98d52', x - w, y - 8, x + w, y - 42); }
  if (b.type == 'camp' && b.lv) flame(c, x, y);
  if (bt && b.hp < b.max) hpbar(c, x, y - (n > 1 ? n * 26 + 14 : 40), Math.max(30, n * 18), b.hp / b.max, foe ? '#ff5a4d' : '#7ecb4b');
}
function drawU(c, u) {
  const [x, y] = iso(u.x, u.y), z = u.d.fly ? 34 : 0, e = u.d.every, atk = u.hit < .4 ? u.hit / .4 : -1;
  c.fillStyle = 'rgba(40,20,60,.28)'; c.beginPath(); el(c, x, y, u.d.room > 3 && u.type != 'mage' ? 22 : 13, u.d.room > 3 && u.type != 'mage' ? 10 : 6); c.fill();
  c.save(); if (u.hurt > 0) c.globalAlpha = .6; put(c, uSprite(u.type, u.moving || u.d.fly ? u.walk / 6.283 : 0, atk), x, y - z, u.face * .86, .86); c.restore();
  if (u.hp < u.max) hpbar(c, x, y - z - (u.d.room > 3 ? 88 : 64), 30, u.hp / u.max, u.d.foe ? '#ff5a4d' : '#7ecb4b');
  if (u.say > 0) bubble(c, x, y - z - 62, u.line);
}
function drawShot(c, s) {
  const [x, y0] = iso(s.x, s.y), arc = s.k == 'cracker' ? 120 : s.k == 'rock' ? 22 : 0, base = s.z * 30, y = y0 - base * (1 - s.kk) - 14 * s.kk - Math.sin(s.kk * Math.PI) * arc;
  if (s.k == 'arrow') { const [a, b] = iso(s.tx, s.ty), t = Math.atan2(b - 14 - y, a - x); c.save(); c.translate(x, y); c.rotate(t); LL(c, 2, '#c98d52', -18, 0, 0, 0); S(c, '#d9ec7c', c => poly(c, 9, 0, -2, -5, -2, 5), { lw: 2, sh: 0 }); c.restore(); }
  else if (s.k == 'rock') S(c, '#8b95a3', c => el(c, x, y, 8), { sh: 0 });
  else if (s.k == 'orb') { S(c, '#8af0ff', c => el(c, x, y, 9 + Math.sin(clock * 30) * 1.5), { sh: 0 }); c.fillStyle = '#fff'; c.beginPath(); el(c, x - 2, y - 2, 3.5); c.fill(); }
  else if (s.k == 'bomb') S(c, INK, c => el(c, x, y, 8), { sh: 0 });
  else { c.save(); c.translate(x, y); c.rotate(clock * 12); S(c, '#e8333f', c => rr(c, -6, -11, 12, 22, 3), { sh: 0, lw: 2.6 }); L(c, 3, '#ffd23f', -5, -5, 5, -5); c.restore(); }
}
function drawFx(c, f) {
  const [x, y0] = iso(f.x, f.y), k = f.t / f.dur, pop = Math.min(1, k * 6) * (k > .75 ? 1 - (k - .75) * 4 : 1), y = y0 - 20;
  if (f.k == 'boom') { burst(c, x, y - 10, (34 + f.size * 17) * pop, '#ffd23f', 11); burst(c, x, y - 10, (20 + f.size * 10) * pop, '#fff', 9); if (pop > .2) word(c, x, y - 14, f.text, (22 + f.size * 9) * pop, '#ff5a4d', f.rot); }
  else if (f.k == 'bang') { burst(c, x, y + 8, (f.big ? 46 : 28) * pop, '#ff9f43', 8); burst(c, x, y + 8, (f.big ? 26 : 15) * pop, '#fff6b0', 8); if (f.text && pop > .3) word(c, x, y - 12, f.text, 30 * pop, '#ffe45c', f.rot); }
  else if (f.k == 'hit' || f.k == 'tick' || f.k == 'crack') { const r = f.k == 'tick' ? 9 : f.big ? 26 : 16; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.rot, q = r * (.5 + k); L(c, 3.4, i % 2 ? '#fff' : INK, x + Math.cos(a) * q, y + 6 + Math.sin(a) * q, x + Math.cos(a) * (q + r * .5 * (1 - k)), y + 6 + Math.sin(a) * (q + r * .5 * (1 - k))); } if (f.text) word(c, x, y - 18 - k * 10, f.text, 24 * pop, '#fff', f.rot); }
  else if (f.k == 'poof') { for (let i = 0; i < 5; i++) { const a = i * 1.257, q = 6 + k * 18; S(c, f.dark ? '#5a4a7a' : '#fff', c => el(c, x + Math.cos(a) * q, y + Math.sin(a) * q * .6 - (f.z ? 34 : 0), 10 * (1 - k)), { sh: 0, lw: 2.4 }); } }
  else if (f.k == 'word') word(c, x, y - 60 - k * 30, f.text, (f.big ? 40 : 28) * Math.min(1, pop + .01), f.col || '#ffe45c', f.rot || -.06);
}
const WORD = { boom: ['轰！', '嘭！', '哗啦！'], bang: ['砰！', '啪！'], hit: ['咚', '锵', '哐'], crack: ['咔！'] };
function pushFx(f) {
  if (f.k == 'fire') { sfx.hit(); return; }
  f.t = 0; f.rot = (Math.random() - .5) * .4; f.dur = { boom: .95, bang: .45, hit: .25, tick: .2, crack: .5, poof: .5 }[f.k]; f.dark = f.u?.d.foe;
  if (f.k == 'boom' || f.k == 'crack' || Math.random() < (f.k == 'bang' ? .35 : .1)) f.text = WORD[f.k]?.[Math.random() * WORD[f.k].length | 0];
  if (f.k == 'boom') { shake = f.size * 2.2; sfx.boom(); } else if (f.k == 'bang' && f.big) tone(200, .2, 'sawtooth', .05, 50); else if (f.k == 'hit') sfx.hit();
  if (fx.length < 90 || f.k == 'boom') fx.push(f);
}
function render() {
  const c = X, foe = mode == 'atk'; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = foe ? '#5570b5' : '#38b2d0'; c.fillRect(0, 0, VW, VH);
  const sx = calm ? 0 : (Math.random() - .5) * shake, sy = calm ? 0 : (Math.random() - .5) * shake;
  c.setTransform(DPR * cam.z, 0, 0, DPR * cam.z, DPR * (VW / 2 - cam.x * cam.z + sx), DPR * (VH / 2 - cam.y * cam.z + sy)); c.lineJoin = c.lineCap = 'round';
  // 海浪
  c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 46; i++) { const wx = (i * 379 % 2800) - 1400 + Math.sin(clock * .7 + i) * 12, wy = (i * 211 % 1700) - 400; c.beginPath(); c.arc(wx, wy, 14, Math.PI * 1.15, Math.PI * 1.85); c.arc(wx + 25, wy, 14, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  put(c, ground(foe), 0, 0);
  const list = bt ? bt.b : G.b;
  if (war && war.red > 0) { c.fillStyle = `rgba(255,70,70,${Math.min(.32, war.red)})`; for (const i of war.cells) { c.beginPath(); const x = i % N, y = i / N | 0; poly(c, ...iso(x, y), ...iso(x + 1, y), ...iso(x + 1, y + 1), ...iso(x, y + 1)); c.fill(); } }
  if (sel && !place) { const d = BUILD[sel.type]; footprint(c, sel, d.size, 'rgba(255,255,255,.45)', '#fff'); if (d.range) { const [x, y] = iso(sel.x + d.size / 2, sel.y + d.size / 2); c.beginPath(); el(c, x, y, d.range * TW * .707, d.range * TH * .707); c.fillStyle = 'rgba(255,255,255,.16)'; c.fill(); c.lineWidth = 4; c.setLineDash([16, 12]); c.strokeStyle = '#fff'; c.stroke(); c.setLineDash([]); } }
  const E = TREES.map(t => ({ d: t.x + t.y, f: () => put(c, sprite('tr' + t.k, 90, 110, 45, 90, c => tree(c, t.k)), ...iso(t.x, t.y), t.s, t.s) }));
  for (const b of list) { if (place?.b == b) continue; const h = BUILD[b.type].size / 2; E.push({ d: b.x + b.y + 2 * h, f: () => drawB(c, b, foe, list) }); }
  for (const u of bt ? bt.u : chars) E.push({ d: u.x + u.y + (u.d.fly ? 6 : 0), f: () => drawU(c, u) });
  E.sort((a, b) => a.d - b.d).forEach(e => e.f());
  if (place) { const n = BUILD[place.b.type].size, ok = fits(place.b); footprint(c, place.b, n, ok ? 'rgba(126,235,80,.75)' : 'rgba(255,70,70,.75)', '#fff'); c.save(); c.globalAlpha = .82; const [x, y] = iso(place.b.x + n / 2, place.b.y + n / 2); put(c, bSprite(place.b.type, Math.max(1, place.b.lv)), x, y - 6); c.restore(); }
  if (bt) for (const s of bt.shots) drawShot(c, s);
  for (const f of fx) drawFx(c, f);
  if (mode == 'home') for (const b of G.b) {
    const d = BUILD[b.type], [x, y] = iso(b.x + d.size / 2, b.y + d.size / 2);
    if (b.end) { const tot = d.time[b.lv] * 1e3 || 1; hpbar(c, x, y - 92, 70, 1 - Math.max(0, b.end - now()) / tot, '#49b7e8'); word(c, x, y - 108, dur((b.end - now()) / 1e3), 20, '#fff', 0); }
    else if (stored(b) >= 15) { const k = Math.sin(clock * 3 + b.id) * 4, r = d.makes; c.beginPath(); el(c, x, y - 104 + k, 25); c.fillStyle = G[r] >= capOf(r) ? '#ffb3aa' : '#fff'; c.fill(); c.lineWidth = 3.4; c.strokeStyle = INK; c.stroke(); put(c, sprite('ic' + r, 60, 60, 30, 30, c => { c.lineJoin = c.lineCap = 'round'; ICON[r](c); }), x, y - 104 + k, .75, .75); }
  }
}

// ---------- 村民 ----------
function crew() {
  const want = [...Array(smiths()).fill('smith')], arm = []; for (const k of TROOPS) for (let i = 0; i < Math.min(5, G.army[k] || 0); i++) arm.push(k);
  want.push(...arm.slice(0, 16)); const sig = want.join() + G.b.filter(b => b.type == 'camp').map(b => b.x + ',' + b.y);
  if (chars.sig == sig) return; chars.sig = sig; chars.length = 0; const camps = G.b.filter(b => b.type == 'camp' && b.lv);
  want.forEach((k, i) => { const camp = camps[i % camps.length], h = G.b.find(b => b.type == 'hut'); const d = TROOP[k] || { speed: 1.5, room: 1, range: .7, every: 1 }, a = i * 2.4; const p = k == 'smith' ? [h.x + 2.2, h.y + 1 + i * .5] : [camp.x + 2 + Math.cos(a) * 1.55, camp.y + 2 + Math.sin(a) * 1.55]; chars.push({ type: k, d, x: p[0], y: p[1], hp: 1, max: 1, hit: 9, walk: i, face: i % 2 ? 1 : -1, wait: Math.random() * 3, home: k != 'smith', say: 0 }); });
}
function live(dt) {
  crew(); nav ??= new Battle(G.b); const jobs = G.b.filter(b => b.end); let si = 0;
  for (const u of chars) {
    u.hit += dt; u.say -= dt; if (u.home) { if (u.d.fly) u.walk += dt * 4; if (Math.random() < dt * .012) { u.say = 2.5; u.line = SAY[Math.random() * SAY.length | 0]; } continue; }
    const job = jobs[si++]; u.moving = false;
    const goTo = t => { const p = nav.route(u, t); return p.some(i => nav.grid[i] >= 0 && nav.grid[i] != t.id) ? [] : p; };
    if (job && u.job != job.id) { u.job = job.id; u.path = goTo({ x: job.x, y: job.y, size: BUILD[job.type].size, id: nav.grid[job.y * N + job.x] }); } if (!job) u.job = 0;
    if (u.path?.length) { const i = u.path[0], gx = i % N + .5, gy = (i / N | 0) + .5, dx = gx - u.x, dy = gy - u.y, l = Math.hypot(dx, dy); if (l < .1) { u.path.shift(); continue; } const v = Math.min(l, dt * (job ? 3 : 1.5)); u.x += dx / l * v; u.y += dy / l * v; u.walk += dt * 8; u.moving = true; if (Math.abs(dx - dy) > .05) u.face = dx > dy ? 1 : -1; continue; }
    if (job) { if (u.hit > .8) u.hit = 0; const s = BUILD[job.type].size / 2; u.face = (job.x + s - job.y - s) > u.x - u.y ? 1 : -1; continue; }
    u.wait -= dt; if (u.wait < 0) { u.wait = 1 + Math.random() * 4; if (Math.random() < .35) { u.say = 2.5; u.line = SAY[Math.random() * SAY.length | 0]; } else u.path = goTo({ x: 3 + Math.random() * 20 | 0, y: 3 + Math.random() * 20 | 0, size: .5, id: -9 }); }
  }
}

// ---------- 建造 ----------
const fits = b => { const n = BUILD[b.type].size; return b.x >= 1 && b.y >= 1 && b.x + n <= N - 1 && b.y + n <= N - 1 && !G.b.some(o => o.id != b.id && o.x < b.x + n && o.x + BUILD[o.type].size > b.x && o.y < b.y + n && o.y + BUILD[o.type].size > b.y); };
function startPlace(type, near) {
  const n = BUILD[type].size, b = { id: 0, type, lv: 0, x: 0, y: 0 }, [cx, cy] = near || toCell(VW / 2, VH / 2); let best = null, bd = 1e9;
  for (let x = 1; x < N - n; x++) for (let y = 1; y < N - n; y++) { const d = Math.hypot(x + n / 2 - cx, y + n / 2 - cy); if (d < bd && fits({ ...b, x, y })) { bd = d; best = [x, y]; } }
  if (!best) return toast('村里放不下啦'); [b.x, b.y] = best; place = { b, isNew: true }; sel = null; closeModal(); dock();
}
function confirmPlace() {
  const { b, isNew, from } = place; if (!fits(b)) { toast('这里放不下'); return sfx.no(); }
  if (isNew) {
    const d = BUILD[b.type]; if (d.time[0] && busy() >= smiths()) { toast('工匠都在忙，等一等吧'); return sfx.no(); } if (!pay(d.res, d.cost[0])) return;
    b.id = nid++; b.last = now(); G.b.push(b); if (d.time[0]) b.end = now() + d.time[0] * 1e3; else { b.lv = 1; stat('built_' + b.type); }
    if (b.type == 'wall' && count('wall') < d.cap[hall() - 1] && G.gold >= d.cost[0]) { nav = null; sfx.tap(); const dir = place.dir || [1, 0]; const nx = { ...b, id: 0, lv: 0, x: b.x + dir[0], y: b.y + dir[1] }; if (fits(nx)) { delete nx.end; place = { b: nx, isNew: true, dir }; save(); return dock(); } return startPlace('wall', [b.x + .5, b.y + .5]); }
  }
  sfx.ok(); place = null; nav = null; sel = b; save(); dock();
}
const cancelPlace = () => { if (!place.isNew) Object.assign(place.b, place.from); place = null; dock(); };
function upgrade(b) {
  const d = BUILD[b.type]; if (b.type != 'hall' && b.lv >= hall()) { toast('要先升级部落大屋'); return sfx.no(); }
  if (d.time[b.lv] && busy() >= smiths()) { toast('工匠都在忙，等一等吧'); return sfx.no(); } if (!pay(d.res, d.cost[b.lv])) return;
  if (d.time[b.lv]) { b.end = now() + d.time[b.lv] * 1e3; sfx.tap(); } else { b.lv++; sfx.ok(); fx.push({ k: 'word', text: '升级！', x: b.x + .5, y: b.y + .5, t: 0, dur: 1 }); } save(); dock();
}
function collect(b) { const d = BUILD[b.type], n = stored(b), room = capOf(d.makes) - G[d.makes]; if (room <= 0) { toast(`${RES[d.makes]}装满了，先花掉一些或升级${d.makes == 'gold' ? '贝币罐' : '果浆缸'}`); return sfx.no(); } const got = Math.min(n, Math.floor(room)); G[d.makes] += got; b.last = now() - (n - got) / d.rate[b.lv - 1] * 60e3; stat('collect'); sfx.coin(); fx.push({ k: 'word', text: '+' + got, x: b.x + 1.5, y: b.y + 1.5, t: 0, dur: 1, col: d.makes == 'gold' ? '#ffe45c' : '#ff9fc0' }); save(); }

// ---------- 界面 ----------
const cost = (r, n) => `<span class="cost ${G[r] < n ? 'no' : ''}">${ic(r, 22)}${n}</span>`;
function info(b, d = BUILD[b.type]) {
  const i = Math.max(0, b.lv - 1), up = b.lv && b.lv < d.max, a = (n, arr) => `${n} ${arr[i]}${up ? ' → ' + arr[i + 1] : ''}`;
  const s = []; if (d.rate) s.push(a('每分钟产', d.rate)); if (d.store) s.push(a('存放', d.store)); if (d.room) s.push(a('住兵', d.room)); if (d.dmg) s.push(a('攻击', d.dmg), `打${d.hits}`); if (b.type == 'barracks') { const k = TROOPS.find(t => TROOP[t].need == b.lv + 1); s.push(k ? `下一级解锁${TROOP[k].name}` : '全部兵种已解锁'); } if (!d.deco) s.push(a('生命', d.hp)); return s.join('，');
}
function dock() {
  const el = $('#dock');
  if (mode != 'home') return warDock();
  if (place) { const d = BUILD[place.b.type]; setHTML(el, `<div class="card sel">${ic('b:' + place.b.type + ':' + Math.max(1, place.b.lv), 58)}<div style="flex:1"><h3>${d.name}</h3><p>拖动地图上的建筑，挑个好位置${place.isNew ? '' : '，点“放这里”保存'}</p></div></div><div class="row"><button data-a="noPlace">取消</button><button class="g" data-a="okPlace">放这里 ${place.isNew ? cost(d.res, d.cost[0]) : ''}</button></div>`); return; }
  if (sel) {
    const b = sel, d = BUILD[b.type], left = b.end ? (b.end - now()) / 1e3 : 0; let btn = '';
    if (b.end) btn = `<button class="b" data-a="rush">立刻完工 ${cost('candy', rush(left))}</button>`;
    else { if (b.lv < d.max) btn = `<button class="g" data-a="up">升级 ${cost(d.res, d.cost[b.lv])}${d.time[b.lv] ? ' ' + dur(d.time[b.lv]) : ''}</button>`; if (d.rate) btn += `<button class="y" data-a="collect">收取 ${stored(b)}</button>`; if (b.type == 'barracks' || b.type == 'camp') btn += `<button class="y" data-a="train">训练小兵</button>`; }
    setHTML(el, `<div class="card"><button class="x r" data-a="unsel" aria-label="关闭">✕</button><div class="sel">${ic('b:' + b.type + ':' + Math.max(1, b.lv), 62)}<div style="flex:1"><h3>${d.name} ${d.max > 1 ? (b.lv || '建造中') + (b.lv ? ' 级' : '') : ''}</h3><p>${b.end ? '施工中，还要' + dur(left) : info(b) || d.desc}</p></div></div><div class="row">${btn}<button data-a="move">移动</button></div></div>`); return;
  }
  const n = Object.values(G.army).reduce((a, b) => a + b, 0);
  setHTML(el, `<div class="nav"><button class="r" data-a="map">${ic('attack', 46)}出征</button><button class="y" data-a="train">${ic('u:sword', 40)}训练<span class="tag">${armyRoom(G.army)}/${rooms()}</span></button><button class="g" data-a="shop">${ic('shop', 40)}商店</button><button class="b" data-a="raid">${ic('shield', 40)}守村</button></div>`);
}
function topBar() {
  const el = $('#top'), q = $('#quest');
  if (mode != 'home') { q.style.display = 'none'; return warTop(); }
  const r = k => `<div class="res" title="${RES[k]}"><i style="width:${Math.min(100, G[k] / capOf(k) * 100)}%;background:${k == 'gold' ? '#ffcf33' : '#ff8fb0'}"></i>${ic(k, 28)}<span>${Math.floor(G[k])}</span></div>`;
  setHTML(el, r('gold') + r('juice') + `<div class="res c">${ic('candy', 26)}<span>${G.candy}</span></div><div class="res c">${ic('smith', 28)}<span>${Math.max(0, smiths() - busy())}/${smiths()}</span></div><button class="sq" data-a="menu" aria-label="设置">设置</button>`);
  const Q = QUESTS[G.q]; q.style.display = Q && !place ? '' : 'none'; if (!Q) return; const v = Math.min(Q.n, questVal(Q)), done = v >= Q.n; q.className = done ? 'done' : '';
  setHTML(q, `${ic('u:smith:happy', 40)}<span>${done ? '完成啦！点我领奖' : Q.t}${Q.n > 1 && !done ? ` ${v}/${Q.n}` : ''}</span>`);
}
$('#quest').onclick = () => { const Q = QUESTS[G.q]; if (!Q) return; if (questVal(Q) >= Q.n) { gain(Q.r); G.q++; sfx.ok(); toast('获得 ' + Object.entries(Q.r).map(([k, n]) => RES[k] + n).join('，')); save(); topBar(); dock(); } else toast(Q.t); };
let modalTick = null;
const openModal = (title, html, live) => { const m = $('#modal'); m.hidden = false; m._h = null; setHTML(m, `<div class="sheet" role="dialog" aria-label="${title}">${title ? `<h2>${title}</h2><button class="x r" data-a="close" aria-label="关闭">✕</button>` : ''}<div class="in">${html}</div></div>`); modalTick = live; };
const closeModal = () => { $('#modal').hidden = true; modalTick = null; };
const body = h => { const e = $('#modal .in'), y = e.scrollTop; setHTML(e, h); e.scrollTop = y; };
const shopHTML = () => Object.entries(SHOP).map(([g, l]) => `<h3>${g}</h3><div class="grid">${l.map(t => { const d = BUILD[t], c = count(t), m = d.cap[hall() - 1], full = c >= m, nx = d.cap.findIndex(v => v > c) + 1; return `<button class="it ${full ? 'lock' : ''}" data-a="buy:${t}">${ic('b:' + t + ':1', 78)}${d.name} ${c}/${m}<small>${full ? (nx ? `大屋 ${nx} 级可再建` : '已经建满') : d.desc}</small>${full ? '' : cost(d.res, d.cost[0])}</button>`; }).join('')}</div>`).join('');
const trainHTML = () => {
  const lv = level('barracks'), left = trainLeft(), q = {}; G.queue.forEach(k => q[k] = (q[k] || 0) + 1);
  const p = (k, n, x = '') => `<span class="pill">${ic('u:' + k, 36)}${n}${x}</span>`, need = refill();
  return `<h3>待命的部队 ${armyRoom(G.army)}/${rooms()}</h3><div class="army">${TROOPS.filter(k => G.army[k]).map(k => p(k, G.army[k])).join('') || '营地空空的，快招些小兵'}</div>` +
    (G.queue.length ? `<h3>训练中，还要 ${dur(left)}</h3><div class="army">${Object.entries(q).map(([k, n]) => p(k, n)).join('')}</div><div class="row"><button class="b" data-a="rushTrain">立刻练完 ${cost('candy', rush(left))}</button></div>` : '') +
    (need.length ? `<div class="row"><button class="y" data-a="refill">补齐上次阵容 ${cost('juice', need.reduce((s, k) => s + TROOP[k].cost, 0))}</button></div>` : '') +
    `<h3>选小兵</h3><div class="grid">${TROOPS.map(k => { const d = TROOP[k], ok = lv >= d.need; return `<button class="it ${ok ? '' : 'lock'}" data-a="tr:${k}">${ic('u:' + k, 72)}${d.name}<small>${ok ? d.desc + ` 占 ${d.room} 格` : `练兵帐 ${d.need} 级解锁`}</small>${ok ? cost('juice', d.cost) : ''}</button>`; }).join('')}</div>`;
};
const refill = () => { const out = [], q = {}; let room = rooms() - usedRoom(); G.queue.forEach(k => q[k] = (q[k] || 0) + 1); for (const k of TROOPS) for (let n = (G.last[k] || 0) - (G.army[k] || 0) - (q[k] || 0); n > 0 && room >= TROOP[k].room; n--) { out.push(k); room -= TROOP[k].room; } return out; };
const starRow = (n, s = 24) => `<span class="stars">${[1, 2, 3].map(i => ic(i <= n ? 'star' : 'nostar', s)).join('')}</span>`;
const mapHTML = () => { const c = cleared(); return `<div class="st">${STAGES.map((n, i) => { const lock = i > c, e = lock ? null : enemyBase(i + 1, SEED[i]); return `<button data-a="go:${i}" ${lock ? 'disabled' : ''}>${ic(i == 9 ? 'u:ogre' : 'u:imp', 44)}<span>第${i + 1}关 ${n}<small>${lock ? '先通过上一关' : `可抢贝币和果浆各 ${stageLoot(i, e)}`}</small></span>${lock ? '' : starRow(G.stars[i] || 0, 20)}</button>`; }).join('')}<button class="y" data-a="go:-1" ${c < 3 ? 'disabled' : ''}>${ic('attack', 44)}<span>随机据点<small>${c < 3 ? '通过第 3 关后开放' : '每次都不一样，抢资源的好地方'}</small></span></button></div>`; };
const stageLoot = (i, e) => Math.round(e.loot.gold * (G.stars[i] == 3 ? .5 : 1));

// ---------- 出征与守村 ----------
function startAttack(i) {
  if (!Object.values(G.army).some(n => n > 0)) { toast('还没有兵，先去训练吧'); sfx.no(); closeModal(); return openTrain(); }
  const p = i < 0 ? Math.min(12, Math.max(2, cleared() * .85 + Math.random())) : i + 1, e = enemyBase(p, i < 0 ? 100 + Math.random() * 1e6 | 0 : SEED[i]), loot = i < 0 ? e.loot.gold : stageLoot(i, e);
  closeModal(); sel = null; fx = []; bt = new Battle(e.list, { mult: mult(), def: i == 9 ? BOSS_DEF : 1 }); mode = 'atk'; war = { i, name: i < 0 ? '随机据点' : STAGES[i], loot, army: { ...G.army }, used: 0, pick: TROOPS.find(k => G.army[k]), speed: 1, red: .5, started: false, cells: [] };
  G.last = { ...G.army }; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!bt.canDrop(x + .5, y + .5)) war.cells.push(y * N + x);
  frameCam(1); $('#dock')._h = null; topBar(); dock(); toast('点空地放兵，按住可以连放');
}
function startRaid() {
  const w = G.raidAt - now(); if (w > 0) { toast(`墨墨怪还在逃跑，${dur(w / 1e3)}后再来`); return sfx.no(); }
  const h = hall(); closeModal(); sel = null; fx = []; bt = new Battle(G.b.filter(b => b.lv), { mult: raidMult(h), time: 100, def: RAID_DEF }); mode = 'raid'; war = { raid: true, speed: 1, red: 0, started: true, cells: [], waves: [] };
  war.waves = raidWaves(h);
  frameCam(1); $('#dock')._h = null; topBar(); dock(); toast('墨墨怪来啦！大本营靠你的防御塔了');
}
const looted = () => { const w = t => t == 'hall' ? 4 : ['mine', 'press', 'vault', 'jar'].includes(t) ? 2 : 0; let a = 0, s = 0; for (const b of bt.b) { a += w(b.type); if (b.hp <= 0) s += w(b.type); } return Math.round(war.loot * s / a); };
function warTop() {
  const left = Math.max(0, bt.time - bt.t), t = `${left / 60 | 0}:${String(Math.ceil(left % 60) % 60).padStart(2, '0')}`;
  setHTML($('#top'), war.raid ? `<div class="score"><span>守住村子！</span><span>损毁 ${bt.pct}%</span><span>${t}</span></div>` : `<div class="score"><span>${war.name}<br>${bt.pct}%</span>${starRow(bt.stars, 28)}<span class="cost">${ic('gold', 22)}${looted()}</span><span>${war.started ? t : '准备'}</span></div>`);
}
function warDock() {
  const sp = `<button data-a="speed">${war.speed == 1 ? '加速 ×2' : '恢复 ×1'}</button>`;
  setHTML($('#dock'), war.raid ? `<div class="hud"><button data-a="quit">收兵</button>${sp}</div>` : `<div class="hud"><button data-a="quit">${war.started ? '结束战斗' : '回村'}</button>${sp}</div><div class="war">${TROOPS.filter(k => war.army[k]).map(k => `<button data-a="pick:${k}" class="${war.pick == k ? 'on' : ''}" ${G.army[k] ? '' : 'disabled'} aria-label="${TROOP[k].name}">${ic('u:' + k, 50)}×${G.army[k] || 0}</button>`).join('')}</div>`);
}
function dropAt(sx, sy) {
  const [x, y] = toCell(sx, sy), k = war.pick; if (!k || !G.army[k]) return;
  if (!bt.canDrop(x, y)) { if (war.red <= 0) sfx.no(); war.red = .6; if (!war.warn || now() - war.warn > 2000) { war.warn = now(); toast('太近了，放到红色区域外面'); } return; }
  G.army[k]--; war.used++; if (!war.started) war.started = true; bt.drop(k, x + (Math.random() - .5) * .3, y + (Math.random() - .5) * .3); const u = bt.u.at(-1); if (Math.random() < .25) { u.say = 1.4; u.line = CHEER[Math.random() * 4 | 0]; }
  sfx.tap(); if (!G.army[k]) war.pick = TROOPS.find(t => G.army[t]); dock();
}
function endWar(quit) {
  if (war.done) return; war.done = true; const pct = bt.pct;
  if (war.raid) {
    const win = !quit && pct < 50 && !bt.hallDown, h = hall(), r = win ? { gold: 200 * h, juice: 200 * h, candy: 2 } : { gold: 50 * h }; gain(r); if (win) stat('defended'); G.raidAt = now() + 9e4; win ? sfx.win() : sfx.lose();
    result(win, win ? '守住啦！' : quit ? '先撤了' : '被踩平了', `村子损毁 ${pct}%。${win ? '墨墨怪灰溜溜地跑了。' : '建筑会自动修好。试试多造几座防御塔，再用石墩墙围起来。'}`, r, -1);
  } else {
    if (!war.started) return goHome(); const s = bt.stars, l = looted(), old = G.stars[war.i] || 0, r = { gold: l, juice: l }; if (war.i >= 0 && s > old) { r.candy = (s - old) * 2; G.stars[war.i] = s; } else if (war.i < 0 && s) r.candy = 1; gain(r); s ? sfx.win() : sfx.lose();
    result(s > 0, ['再接再厉', '赢了！', '大胜！', '完胜！'][s], s ? `摧毁了 ${pct}% 的据点。` : `摧毁了 ${pct}%。达到 50% 或拆掉大屋就能拿到星星。`, r, s);
  } save();
}
const result = (win, t, p, r, s) => openModal('', `<div class="end"><div class="stamp ${win ? '' : 'lose'}">${t}</div>${s >= 0 ? starRow(s, 64) : `<div style="display:grid;place-items:center">${ic(win ? 'u:sword:happy' : 'u:imp', 110)}</div>`}<p>${p}</p><div class="loot">${Object.entries(r).filter(e => e[1]).map(([k, n]) => `<span>${ic(k, 34)}+${n}</span>`).join('')}</div><div class="row"><button class="g" data-a="home">回村</button></div></div>`);
function goHome() { closeModal(); mode = 'home'; bt = war = null; sel = place = null; fx = []; nav = null; chars.sig = 0; frameCam(); $('#dock')._h = null; topBar(); dock(); }
const openTrain = () => openModal('训练小兵', trainHTML(), () => body(trainHTML()));

// ---------- 按钮 ----------
const ACT = {
  shop: () => openModal('商店', shopHTML(), () => body(shopHTML())), train: openTrain, map: () => openModal('选择据点', mapHTML()), raid: () => openModal('守村战', `<div class="end">${`<div style="display:flex;justify-content:center">${ic('u:imp', 80)}${ic('u:ogre', 110)}${ic('u:imp', 80)}</div>`}<p>三波墨墨怪会从四面八方冲过来，由你的防御塔自动迎战。大屋没倒、损毁不到 50% 就算守住。</p><p>输了也没关系，建筑会自动修好。</p><div class="loot"><span>${ic('gold', 30)}${200 * hall()}</span><span>${ic('juice', 30)}${200 * hall()}</span><span>${ic('candy', 30)}2</span></div><div class="row"><button class="r" data-a="goRaid">放马过来！</button></div></div>`),
  goRaid: startRaid, close: closeModal, home: goHome, quit: () => endWar(true), speed: () => { war.speed = 3 - war.speed; dock(); }, unsel: () => { sel = null; dock(); },
  up: () => upgrade(sel), collect: () => { collect(sel); dock(); }, move: () => { place = { b: sel, from: { x: sel.x, y: sel.y } }; dock(); }, okPlace: confirmPlace, noPlace: cancelPlace,
  rush: () => { if (sel.end && pay('candy', rush((sel.end - now()) / 1e3))) { sel.end = now(); tick(); dock(); } }, rushTrain: () => { if (G.queue.length && pay('candy', rush(trainLeft()))) { for (const k of G.queue) { G.army[k] = (G.army[k] || 0) + 1; stat('trained'); } G.queue = []; sfx.ok(); modalTick?.(); } },
  refill: () => { for (const k of refill()) if (!train(k)) break; modalTick?.(); },
  menu: () => openModal('设置', `<div class="row"><button data-a="mute">声音：${G.mute ? '关' : '开'}</button><button data-a="intro">重看开场漫画</button></div><p>单指拖动地图，双指缩放。点建筑可以升级和移动。进度自动保存在这台设备的浏览器里，换设备或清除浏览数据后会重新开始。</p><div class="row"><button class="r" data-a="reset1">重新开始</button></div>`),
  mute: () => { G.mute = !G.mute; ACT.menu(); }, reset1: () => body('<p>村庄、小兵和关卡进度都会清空，确定吗？</p><div class="row"><button data-a="close">不了</button><button class="r" data-a="reset2">确定清空</button></div>'), reset2: () => { G = fresh(); save(); goHome(); intro(); },
  start: () => { G.intro = true; closeModal(); sfx.ok(); save(); }, intro: () => intro(),
  buy: t => { const d = BUILD[t]; if (count(t) >= d.cap[hall() - 1]) { toast('要先升级部落大屋'); return sfx.no(); } if (G[d.res] < d.cost[0]) return void pay(d.res, d.cost[0]); startPlace(t); },
  tr: k => { if (level('barracks') < TROOP[k].need) { toast(`练兵帐 ${TROOP[k].need} 级解锁`); return sfx.no(); } train(k); modalTick?.(); }, go: i => startAttack(+i), pick: k => { war.pick = k; dock(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const [a, v] = b.dataset.a.split(':'); if (!['up', 'tr', 'okPlace', 'refill'].includes(a)) sfx.tap(); ACT[a](v); topBar(); });
const intro = () => openModal('', `<div class="manga"><div>${ic('b:hall:1', 170)}${ic('u:smith:happy', 84)}<p class="say">团子部落的每一天，都香喷喷、软乎乎。</p></div><div class="p2">${ic('u:ogre', 130)}<p class="say">点心和颜色，统统归我墨墨怪！</p></div><div class="p3">${ic('u:sword:angry', 125)}<p class="say">抄起竹剑，把它们抢回来！</p></div></div><div class="row"><button class="r" style="font-size:24px" data-a="start">建设我的部落</button></div>`);

// ---------- 触控 ----------
const ptr = new Map(); let g = null;
const hitB = (sx, sy) => { const [x, y] = toCell(sx, sy), inB = (b, x, y) => { const s = BUILD[b.type].size; return x >= b.x && y >= b.y && x < b.x + s && y < b.y + s; }; const under = G.b.find(b => inB(b, x, y)); const tall = G.b.filter(b => BUILD[b.type].size > 1).sort((a, b) => b.x + b.y - a.x - a.y).find(b => { const n = BUILD[b.type].size, [cx, cy] = toScr(b.x + n / 2, b.y + n / 2), up = b.type == 'camp' ? 10 : stored(b) >= 15 ? 128 : 74; return Math.abs(sx - cx) < 26 * cam.z * (n / 3) + 6 && sy < cy && sy > cy - up * cam.z; }); return tall && (!under || tall.x + tall.y > under.x + under.y) ? tall : under; };
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch {} ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptr.size == 2) { const [a, b] = [...ptr.values()]; g = { pinch: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; return; }
  if (ptr.size > 2) return; g = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, t: now(), moved: false };
  if (mode == 'home') { if (place) { const [x, y] = toCell(e.clientX, e.clientY), b = place.b, s = BUILD[b.type].size; if (hitPlace(e) || (x >= b.x - .7 && y >= b.y - .7 && x < b.x + s + .7 && y < b.y + s + .7)) g.drag = [x - b.x, y - b.y]; } else if (sel && hitB(e.clientX, e.clientY) == sel) { const [x, y] = toCell(e.clientX, e.clientY); g.lift = [x - sel.x, y - sel.y]; } }
});
const hitPlace = e => { const n = BUILD[place.b.type].size, [cx, cy] = toScr(place.b.x + n / 2, place.b.y + n / 2); return Math.abs(e.clientX - cx) < 30 * cam.z * n / 2 + 8 && e.clientY < cy + 10 && e.clientY > cy - 80 * cam.z; };
const slide = (e, off) => { const [x, y] = toCell(e.clientX, e.clientY), b = place.b, n = BUILD[b.type].size, nx = Math.max(1, Math.min(N - 1 - n, Math.round(x - off[0]))), ny = Math.max(1, Math.min(N - 1 - n, Math.round(y - off[1]))); if (nx != b.x || ny != b.y) { if (place.isNew && b.type == 'wall') { const l = G.b.at(-1); if (l.type == 'wall' && Math.abs(nx - l.x) + Math.abs(ny - l.y) == 1) place.dir = [nx - l.x, ny - l.y]; } b.x = nx; b.y = ny; } };
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p || !g) return; p.x = e.clientX; p.y = e.clientY;
  if (g.pinch) { if (ptr.size < 2) return; const [a, b] = [...ptr.values()]; zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, g.z * Math.hypot(a.x - b.x, a.y - b.y) / g.pinch); return; }
  const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.moved && Math.hypot(dx, dy) > 9 && !g.hold) { g.moved = true; if (g.lift) { ACT.move(); g.drag = g.lift; } }
  if (!g.moved) return; if (g.drag) return slide(e, g.drag); cam.x = g.cx - dx / cam.z; cam.y = g.cy - dy / cam.z; clampCam();
});
const zoomAt = (sx, sy, z) => { const wx = (sx - VW / 2) / cam.z + cam.x, wy = (sy - VH / 2) / cam.z + cam.y; cam.z = z; clampCam(); cam.x = wx - (sx - VW / 2) / cam.z; cam.y = wy - (sy - VH / 2) / cam.z; clampCam(); };
const up = e => {
  if (!ptr.delete(e.pointerId)) return; const s = g; if (ptr.size) { g = { pinch: 1e9, z: cam.z, dead: true }; return; } g = null; if (!s || s.pinch || s.moved || e.type == 'pointercancel') return;
  if (mode == 'atk') { if (!s.hold && !bt.over) dropAt(e.clientX, e.clientY); return; } if (mode != 'home') return;
  if (place) { const n = BUILD[place.b.type].size; if (!s.drag) slide(e, [n / 2, n / 2]); return; }
  const b = hitB(e.clientX, e.clientY); if (b && stored(b) >= 15 && !b.end) { collect(b); topBar(); return; } sel = b == sel ? null : b || null; sfx.tap(); dock();
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, cam.z * Math.exp(-e.deltaY * .0015)); }, { passive: false });
addEventListener('keydown', e => { if (e.key == 'Escape') { if (!$('#modal').hidden && $('#modal .x')) closeModal(); else if (place) cancelPlace(); else if (sel) ACT.unsel(); } });

// ---------- 主循环 ----------
let lastT = performance.now(), uiT = 0, dropT = 0;
function frame(t) {
  const dt = Math.min(.05, (t - lastT) / 1e3); lastT = t; clock += dt; tick();
  if (mode == 'home') live(dt);
  else if (!war.done) {
    if (war.started) for (let i = 0; i < war.speed; i++) { bt.step(dt); }
    if (war.raid) { war.waves = war.waves.filter(w => { if (bt.t < w.t) return true; bt.drop(w.k, w.x + Math.random() - .5, w.y + Math.random() - .5); }); }
    if (g && !g.moved && !g.pinch && mode == 'atk' && t - dropT > 110 && now() - g.t > 280) { g.hold = true; dropT = t; dropAt(g.x, g.y); }
    bt.fx.splice(0).forEach(pushFx); bt.u.forEach(u => u.say > 0 && (u.say -= dt)); if (war.red > 0 && war.started) war.red -= dt;
    const spent = war.raid ? !war.waves.length && !bt.u.length : war.started && !bt.u.length && !bt.shots.length && !TROOPS.some(k => G.army[k]);
    if (bt.over || spent) { war.end = (war.end || 0) + dt; if (war.end > 1.1) endWar(); }
  }
  shake *= .86; for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.dur); render();
  if (t - uiT > 250) { uiT = t; topBar(); if (mode == 'home' && (sel || !place)) dock(); if (modalTick && !ptr.size) modalTick(); }
  requestAnimationFrame(frame);
}
document.fonts?.load('30px "ZCOOL KuaiLe"', '轰嘭哗啦砰啪咚锵哐咔！完工升级+0123456789分秒' + SAY.join('') + CHEER.join('')).catch(() => {});
frameCam(); tick(); topBar(); dock(); if (!G.intro) intro(); requestAnimationFrame(frame);
