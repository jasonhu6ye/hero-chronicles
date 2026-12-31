// 王城、界面、镜头、存档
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
const questVal = q => ({ hall, barracks: () => level('barracks'), ren: () => G.heroes.$ren, stage: cleared })[q.key]?.() ?? (G.stat[q.key] || 0);
const pay = (res, n) => { if (G[res] < n) { toast(`${RES[res]}不够，还差 ${n - G[res]}`); sfx.no(); return false; } G[res] -= n; return true; };
function tick() {
  const t = now();
  for (const b of G.b) if (b.end && t >= b.end) { delete b.end; b.lv++; if (b.lv == 1) b.last = t; stat('built_' + b.type); const s = BUILD[b.type].size / 2; if (mode == 'home') fx.push({ k: 'word', text: b.lv == 1 ? '完工！' : '升级！', x: b.x + s, y: b.y + s, t: 0, dur: 1.4, big: 1 }); if (mode == 'home') sfx.ok(); nav = null; save(); }
  while (G.queue.length && t >= G.qEnd) { const k = G.queue.shift(); G.army[k] = (G.army[k] || 0) + 1; stat('trained'); if (G.queue.length) G.qEnd += TROOP[G.queue[0]].time * 1e3; }
}
const train = k => { const d = TROOP[k]; if (usedRoom() + d.room > rooms()) { toast('军营住满了，升级军营能带更多兵'); sfx.no(); return false; } if (!pay('juice', d.cost)) return false; G.queue.push(k); if (G.queue.length == 1) G.qEnd = now() + d.time * 1e3; sfx.tap(); return true; };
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
// 0 = 王城；1..4 = 四个章节的地貌
const LAND = [
  { sea: '#2b86bd', sea2: '#3f9fd0', g: '#8fbf4d', g2: '#84b344', tuft: '#5d8f34', cliff: '#7c6a58', cliff2: '#9c8768', path: '#cdb383', fl: ['#fff', '#ffd23f', '#ff8f6b'] },
  { sea: '#33506b', sea2: '#41647f', g: '#7f8f5a', g2: '#76854f', tuft: '#56643c', cliff: '#4f4a52', cliff2: '#686069', path: '#9d8f74', fl: ['#c9c2b0', '#d98a5a', '#c9c2b0'] },
  { sea: '#6a4a3f', sea2: '#7f5b4a', g: '#cfae78', g2: '#c4a26b', tuft: '#a07e4c', cliff: '#7c5a40', cliff2: '#9a7350', path: '#e2cb9c', fl: ['#efe8d6', '#efe8d6', '#d9cbb0'] },
  { sea: '#c2401c', sea2: '#ef7a24', g: '#6b4a48', g2: '#614240', tuft: '#432a2c', cliff: '#3d272b', cliff2: '#573438', path: '#8a5f52', fl: ['#ff8a2e', '#ffc24a', '#ff8a2e'] },
  { sea: '#2c1a4a', sea2: '#432a6b', g: '#67568c', g2: '#5d4d80', tuft: '#443664', cliff: '#33264d', cliff2: '#4a3868', path: '#8575ab', fl: ['#d78bff', '#8f6bff', '#d78bff'] },
];
function ground(th) {
  for (const k of cache.keys()) if (k.startsWith('ground') && k != 'ground' + th && k != 'ground0') cache.delete(k);
  return sprite('ground' + th, 1960, 1520, 980, 430, c => {
    const T = LAND[th], r = rng(th * 7 + 3), d = (e, dy) => c => { const p = [[-e, -e], [N + e, -e], [N + e, N + e], [-e, N + e]].map(q => iso(...q)); c.moveTo((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2 + dy); for (let i = 1; i < 5; i++) { const a = p[i % 4], b = p[(i + 1) % 4]; c.arcTo(a[0], a[1] + dy, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + dy, 90); c.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + dy); } c.closePath(); };
    c.lineJoin = 'round'; const mc = ['#6f8fb5', '#4d5a72', '#a5785a', '#5a3034', '#4b3a78'][th];
    for (const [x, y, w, h] of [[-560, 180, 210, 250], [560, 180, 220, 270], [-300, 60, 230, 330], [330, 60, 220, 300], [0, 10, 260, 390]]) { c.save(); c.translate(x, y); mount(c, w, h, mc); c.restore(); }
    c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); d(EDGE + 1.1, 48)(c); c.fill(); c.fillStyle = T.sea2; c.beginPath(); d(EDGE + .75, 46)(c); c.fill();
    S(c, T.cliff, d(EDGE, 48), { sh: 0, lw: 5 }); S(c, T.cliff2, d(EDGE, 24), { sh: 0, lw: 0 });
    c.save(); c.beginPath(); d(EDGE, 47)(c); c.clip(); for (let i = -2; i < N + 2; i += .8) for (const p of [iso(i, N + EDGE), iso(N + EDGE, i)]) L(c, 2.6, 'rgba(20,10,35,.4)', p[0], p[1] + 6 + r() * 12, p[0] + r() * 8 - 4, p[1] + 26 + r() * 20); c.restore();
    S(c, T.g, d(EDGE, 0), { sh: 0, lw: 5 }); c.save(); c.beginPath(); d(EDGE - .05, 0)(c); c.clip();
    c.fillStyle = T.g2; for (let x = 0; x < N; x += 2) for (let y = 0; y < N; y += 2) if ((x + y) % 4 == 0) { c.beginPath(); poly(c, ...iso(x, y), ...iso(x + 2, y), ...iso(x + 2, y + 2), ...iso(x, y + 2)); c.fill(); }
    // 十字石板路，通往王城
    for (let i = -2; i < N + 2; i += .62) for (const w of [-.62, 0, .62]) for (const ax of [0, 1]) { if (r() < .13) continue; const q = 13 + w + Math.sin(i * .5 + ax * 2) * .4, [x, y] = ax ? iso(q, i) : iso(i, q); S(c, T.path, c => el(c, x, y, 13 + r() * 4, 7.5 + r() * 2), { lw: 1.8, sh: 2 }); }
    for (let i = 0; i < 260; i++) { const [x, y] = iso(r() * (N + 4) - 2, r() * (N + 4) - 2); if (r() < .72) L(c, 2.4, T.tuft, x - 5, y - 6, x - 2, y, x, y - 9, x + 2, y, x + 6, y - 5); else { c.fillStyle = T.fl[i % 3]; for (let k = 0; k < 4; k++) { c.beginPath(); el(c, x + Math.cos(k * 1.571) * 3, y + Math.sin(k * 1.571) * 2.3, 2.3); c.fill(); } } }
    if (th == 3) for (let i = 0; i < 26; i++) { let [x, y] = iso(r() * N, r() * N); const p = [x, y]; for (let k = 0; k < 4; k++) p.push(x += r() * 34 - 8, y += r() * 22 - 11); L(c, 6, '#3a1d20', ...p); L(c, 3, '#ff7a1f', ...p); }
    c.restore();
  }, 1.5);
}
const TREES = (() => { const r = rng(21), out = []; for (let i = -1; i < N + 2; i += 1.3) for (const [x, y] of [[i, -1.4], [-1.4, i], [i, N + 1.3], [N + 1.3, i]]) if (r() < .8 && !(x < 0 && y < 0) && x + y < 2 * N - 1 && Math.abs(x - y) < N - 1 && Math.abs(i - 13) > 1.6) { const q = r(); out.push({ x: x + r() * .6, y: y + r() * .6, k: q < .5 ? 0 : q < .76 ? 1 : q < .93 ? 2 : 4, s: .85 + r() * .4 }); } for (const [x, y] of [[-1.2, 10.8], [-1.2, 15.2], [10.8, -1.2], [15.2, -1.2], [27, 10.8], [27, 15.2], [10.8, 27], [15.2, 27]]) out.push({ x, y, k: 3, s: 1 }); return out; })();

// ---------- 画面 ----------
let mode = 'home', bt = null, fx = [], shake = 0, sel = null, place = null, nav = null, war = null, clock = 0;
const chars = [];
const bubble = (c, x, y, t) => { c.font = '900 17px "Noto Sans SC",sans-serif'; const w = c.measureText(t).width + 22; c.beginPath(); c.roundRect(x - w / 2, y - 32, w, 30, 13); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.moveTo(x - 6, y - 3.5); c.lineTo(x + 1, y + 7); c.lineTo(x + 6, y - 3.5); c.fill(); c.beginPath(); c.moveTo(x - 6, y - 2); c.lineTo(x + 1, y + 7); c.lineTo(x + 6, y - 2); c.stroke(); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y - 16); };
const SAY = ['为了王国！', '城墙再加高一点', '今天也要操练', '魔军敢来就试试', '开工！', '剑要天天磨', '听说前线又打胜仗了', '晚饭吃烤肉！'];
const HSAY = { $ren: ['什么时候出征？', '我的剑烧得正旺！'], $eve: ['……有点热。', '安静些。'], $gain: ['王城有我守着。', '年轻人，别急。'], $yu: ['你看见我了？', '影子里很安静。'], $balu: ['哈哈哈！来掰手腕！', '要打雷了！'] };
const CHEER = ['冲锋！', '为了王国！', '杀！', '攻破它！'];
function burst(c, x, y, r, col, n = 9) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? r * .62 : r * (1 + (i * 7 % 5) * .06); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q * .8); } c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke(); }
function word(c, x, y, t, s, col, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.font = '900 ' + s * .92 + 'px "Noto Sans SC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = s * .26; c.strokeStyle = INK; c.strokeText(t, 0, 0); c.lineWidth = s * .08; c.fillStyle = col; c.fillText(t, 0, 0); c.restore(); }
const footprint = (c, b, n, col, line) => { c.beginPath(); poly(c, ...iso(b.x, b.y), ...iso(b.x + n, b.y), ...iso(b.x + n, b.y + n), ...iso(b.x, b.y + n)); c.fillStyle = col; c.fill(); if (line) { c.lineWidth = 3; c.strokeStyle = line; c.stroke(); } };
function hpbar(c, x, y, w, k, col) { c.fillStyle = INK; c.beginPath(); c.roundRect(x - w / 2 - 2, y - 2, w + 4, 10, 5); c.fill(); c.fillStyle = col; c.beginPath(); c.roundRect(x - w / 2, y, Math.max(3, w * k), 6, 3); c.fill(); }
function flame(c, x, y) { for (const [s, col] of [[1, '#ff6b3d'], [.6, '#ffd23f']]) { const a = Math.sin(clock * 11) * 4, h = (38 + Math.sin(clock * 17) * 5) * s; c.beginPath(); c.moveTo(x - 14 * s, y); c.bezierCurveTo(x - 20 * s, y - h * .5, x - 4 * s + a, y - h * .6, x + a, y - h); c.bezierCurveTo(x + 6 * s + a, y - h * .6, x + 20 * s, y - h * .5, x + 14 * s, y); c.quadraticCurveTo(x, y + 7 * s, x - 14 * s, y); c.fillStyle = col; c.fill(); if (s == 1) { c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); } } }

function drawB(c, b, foe, list) {
  const d = BUILD[b.type], n = d.size, [x, y] = iso(b.x + n / 2, b.y + n / 2), lv = Math.max(1, b.lv);
  if (bt && b.hp <= 0) { if (b.type != 'wall') put(c, sprite('rub' + n + foe, n * 60 + 20, n * 40 + 50, n * 30 + 10, n * 20 + 35, c => rubble(c, n, foe)), x, y); return; }
  const j = b.shake > 0 && !calm ? Math.sin(clock * 70) * 2.5 : 0;
  if (b.type == 'wall') {
    const at = (dx, dy) => list.some(o => o.type == 'wall' && o.x == b.x + dx && o.y == b.y + dy && (o.hp ?? 1) > 0);
    put(c, bSprite('wall', lv, foe), x + j, y);
    for (const [dx, dy, sx] of [[1, 0, 1], [0, 1, -1]]) if (at(dx, dy)) put(c, sprite(`seg${lv}${foe}${sx}`, 80, 80, 40, 40, c => { c.lineJoin = 'round'; wallSeg(c, lv, foe, sx); }), x + j, y);
  } else if (b.lv == 0) {
    c.save(); c.globalAlpha = .55; put(c, bSprite(b.type, 1), x, y); c.restore();
  } else { const k = b.kick > 0 ? 1 - b.kick * .35 : 1; put(c, bSprite(b.type, lv, foe), x + j, y, (b.type == 'sling' || b.type == 'mortar') && b.aim < 0 ? -1 : 1, k); }
  if (b.end) { const w = n * 22; for (const k of [-1, 1]) { LL(c, 4, '#c98d52', x + k * w, y + 4, x + k * w, y - 62); } LL(c, 4, '#c98d52', x - w - 8, y - 48, x + w + 8, y - 48); LL(c, 4, '#c98d52', x - w, y - 8, x + w, y - 42); }
  if (b.type == 'camp' && b.lv) flame(c, x, y);
  if (b.stun > 0) for (const [dx, h] of [[-26, 30], [0, 46], [24, 34]]) crystal(c, x + dx, y + 16 - Math.abs(dx) * .2, 9, h, '#8fdcff');
  if (bt && b.hp < b.max) hpbar(c, x, y - (n > 1 ? ({ hall: 150, tower: 118 }[b.type] || n * 26 + 14) : 50), Math.max(30, n * 18), b.hp / b.max, foe ? '#ff5a4d' : '#7ecb4b');
}
function drawU(c, u) {
  const [x, y] = iso(u.x, u.y), z = u.d.fly ? 34 : 0, e = u.d.every, atk = u.hit < .4 ? u.hit / .4 : -1;
  if (u.d.hero) { c.beginPath(); el(c, x, y, 21, 11); c.fillStyle = u.d.col + '88'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = '#ffd457'; c.stroke(); }
  c.fillStyle = 'rgba(40,20,60,.28)'; c.beginPath(); el(c, x, y, u.d.room > 3 && u.type != 'mage' ? 22 : 13, u.d.room > 3 && u.type != 'mage' ? 10 : 6); c.fill();
  c.save(); if (u.hurt > 0) c.globalAlpha = .6; put(c, uSprite(u.type, u.moving || u.d.fly ? u.walk / 6.283 : 0, atk), x, y - z, u.face * (u.d.hero ? .95 : .8), u.d.hero ? .95 : .8); c.restore();
  if (u.hp < u.max) hpbar(c, x, y - z - (u.d.hero ? 96 : u.d.room > 3 ? 90 : 72), u.d.hero ? 44 : 30, u.hp / u.max, u.d.foe ? '#ff5a4d' : '#7ecb4b');
  if (u.say > 0) bubble(c, x, y - z - (u.d.hero ? 92 : 68), u.line);
}
function drawShot(c, s) {
  const [x, y0] = iso(s.x, s.y), arc = s.k == 'cracker' ? 120 : s.k == 'rock' ? 22 : 0, base = s.z * 30, y = y0 - base * (1 - s.kk) - 14 * s.kk - Math.sin(s.kk * Math.PI) * arc;
  if (s.k == 'arrow') { const [a, b] = iso(s.tx, s.ty), t = Math.atan2(b - 14 - y, a - x); c.save(); c.translate(x, y); c.rotate(t); LL(c, 2, '#c98d52', -18, 0, 0, 0); S(c, '#d9ec7c', c => poly(c, 9, 0, -2, -5, -2, 5), { lw: 2, sh: 0 }); c.restore(); }
  else if (s.k == 'rock') S(c, '#3a3f4c', c => el(c, x, y, 7), { sh: 2, hi: 1.4 });
  else if (s.k == 'orb') { S(c, s.u?.type == '$eve' ? '#7fd8ff' : '#b08aff', c => el(c, x, y, 9 + Math.sin(clock * 30) * 1.5), { sh: 0 }); c.fillStyle = '#fff'; c.beginPath(); el(c, x - 2, y - 2, 3.5); c.fill(); }
  else { const q = s.k == 'cracker' ? 12 : 9; for (const [k, col] of [[1, '#ff5a1f'], [.62, '#ffd23f']]) burst(c, x, y, q * k * (1 + Math.sin(clock * 40) * .12), col, 7); }
}
function drawFx(c, f) {
  const [x, y0] = iso(f.x, f.y), k = f.t / f.dur, pop = Math.min(1, k * 6) * (k > .75 ? 1 - (k - .75) * 4 : 1), y = y0 - 20;
  if (f.k == 'boom') { burst(c, x, y - 10, (34 + f.size * 17) * pop, '#ffd23f', 11); burst(c, x, y - 10, (20 + f.size * 10) * pop, '#fff', 9); if (pop > .2) word(c, x, y - 14, f.text, (22 + f.size * 9) * pop, '#ff5a4d', f.rot); }
  else if (f.k == 'bang') { burst(c, x, y + 8, (f.big ? 46 : 28) * pop, '#ff9f43', 8); burst(c, x, y + 8, (f.big ? 26 : 15) * pop, '#fff6b0', 8); if (f.text && pop > .3) word(c, x, y - 12, f.text, 30 * pop, '#ffe45c', f.rot); }
  else if (f.k == 'hit' || f.k == 'tick' || f.k == 'crack') { const r = f.k == 'tick' ? 9 : f.big ? 26 : 16; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.rot, q = r * (.5 + k); L(c, 3.4, i % 2 ? '#fff' : INK, x + Math.cos(a) * q, y + 6 + Math.sin(a) * q, x + Math.cos(a) * (q + r * .5 * (1 - k)), y + 6 + Math.sin(a) * (q + r * .5 * (1 - k))); } if (f.text) word(c, x, y - 18 - k * 10, f.text, 24 * pop, '#fff', f.rot); }
  else if (f.k == 'poof') { for (let i = 0; i < 5; i++) { const a = i * 1.257, q = 6 + k * 18; S(c, f.dark ? '#5a4a7a' : '#fff', c => el(c, x + Math.cos(a) * q, y + Math.sin(a) * q * .6 - (f.z ? 34 : 0), 10 * (1 - k)), { sh: 0, lw: 2.4 }); } }
  else if (f.k == 'skill') {
    const q = 1 - k, ys = y0;
    if (f.id == 'fire') { for (let i = 0; i < 12; i++) { const a = i * .5236, R = 40 + k * 130; burst(c, x + Math.cos(a) * R, ys + Math.sin(a) * R * .57 - 12, 26 * q + 4, i % 2 ? '#ff5a1f' : '#ffb52e', 7); } burst(c, x, ys - 14, 90 * pop, '#ff8a1f', 13); burst(c, x, ys - 14, 52 * pop, '#fff0a8', 11); }
    if (f.id == 'ring') { c.beginPath(); el(c, x, ys, 60 + k * 300, 34 + k * 170); c.lineWidth = 16 * q; c.strokeStyle = '#bff0ff'; c.stroke(); }
    if (f.id == 'ice') for (let i = 0; i < 6; i++) crystal(c, x + Math.cos(i * 1.05) * 34, ys + Math.sin(i * 1.05) * 18, 6, 34 * pop + 2, '#8fdcff');
    if (f.id == 'heal') { c.globalAlpha = q; for (const d of [-13, 4, 15]) { const yy = ys - 20 - k * 60 - d; LL(c, 4, '#ffe27a', x + d - 6, yy, x + d + 6, yy); LL(c, 4, '#ffe27a', x + d, yy - 6, x + d, yy + 6); } c.globalAlpha = 1; }
    if (f.id == 'smoke') for (let i = 0; i < 6; i++) S(c, '#6a4f9a', c => el(c, x + Math.cos(i) * 20 * (1 + k), ys - 24 + Math.sin(i * 2) * 14, 15 * q + 1), { sh: 0, lw: 2.4 });
    if (f.id == 'slash') for (const s of [-1, 1]) { const w = 62 * pop; S(c, '#f3c4ff', c => poly(c, x - s * w, ys - 74, x + 6, ys - 28, x + s * w, ys + 16, x - 6, ys - 24), { sh: 0, lw: 3 }); }
    if (f.id == 'bolt' && k < .7) { S(c, '#fff3a0', c => poly(c, x - 26, ys - 330, x + 16, ys - 200, x - 6, ys - 196, x + 26, ys - 96, x + 4, ys - 98, x, ys, x - 22, ys - 116, x - 2, ys - 112, x - 34, ys - 214, x - 12, ys - 216), { sh: 0, lw: 4 }); burst(c, x, ys - 4, 46 * pop, '#7fd8ff', 9); }
  }
  else if (f.k == 'word') word(c, x, y - 60 - k * 30, f.text, (f.big ? 40 : 28) * Math.min(1, pop + .01), f.col || '#ffe45c', f.rot || -.06);
}
const WORD = { boom: ['轰！', '嘭！', '哗啦！'], bang: ['砰！', '啪！'], hit: ['咚', '锵', '哐'], crack: ['咔！'] };
function pushFx(f) {
  if (f.k == 'fire') { sfx.hit(); return; }
  f.t = 0; f.rot = (Math.random() - .5) * .4; f.dur = { boom: .95, bang: .45, hit: .25, tick: .2, crack: .5, poof: .5, skill: .8 }[f.k]; f.dark = f.u?.d.foe;
  if (f.k == 'boom' || f.k == 'crack' || Math.random() < (f.k == 'bang' ? .35 : .1)) f.text = WORD[f.k]?.[Math.random() * WORD[f.k].length | 0];
  if (f.k == 'skill') { shake = Math.max(shake, 7); sfx.boom(); }
  if (f.k == 'boom') { shake = f.size * 2.2; sfx.boom(); } else if (f.k == 'bang' && f.big) tone(200, .2, 'sawtooth', .05, 50); else if (f.k == 'hit') sfx.hit();
  if (fx.length < 90 || f.k == 'boom' || f.k == 'skill') fx.push(f);
}
function render() {
  const c = X, foe = mode == 'atk'; c.setTransform(DPR, 0, 0, DPR, 0, 0); const th = foe ? war.theme : 0; c.fillStyle = LAND[th].sea; c.fillRect(0, 0, VW, VH);
  const sx = calm ? 0 : (Math.random() - .5) * shake, sy = calm ? 0 : (Math.random() - .5) * shake;
  c.setTransform(DPR * cam.z, 0, 0, DPR * cam.z, DPR * (VW / 2 - cam.x * cam.z + sx), DPR * (VH / 2 - cam.y * cam.z + sy)); c.lineJoin = c.lineCap = 'round';
  // 海浪
  c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 46; i++) { const wx = (i * 379 % 2800) - 1400 + Math.sin(clock * .7 + i) * 12, wy = (i * 211 % 1700) - 400; c.beginPath(); c.arc(wx, wy, 14, Math.PI * 1.15, Math.PI * 1.85); c.arc(wx + 25, wy, 14, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  put(c, ground(th), 0, 0);
  for (let i = 0; i < 6; i++) { const x = ((i * 613 + clock * (6 + i * 1.7)) % 3000) - 1500, y = [-150, -60, 1010, -110, 1080, -20][i]; c.globalAlpha = foe ? .35 : .92; put(c, sprite('cloud', 220, 90, 110, 56, cloud), x, y, .8 + i % 3 * .3, .8 + i % 3 * .3); c.globalAlpha = 1; }
  const list = bt ? bt.b : G.b;
  if (war && war.red > 0) { c.fillStyle = `rgba(255,70,70,${Math.min(.32, war.red)})`; for (const i of war.cells) { c.beginPath(); const x = i % N, y = i / N | 0; poly(c, ...iso(x, y), ...iso(x + 1, y), ...iso(x + 1, y + 1), ...iso(x, y + 1)); c.fill(); } }
  if (sel && !place) { const d = BUILD[sel.type]; footprint(c, sel, d.size, 'rgba(255,255,255,.45)', '#fff'); if (d.range) { const [x, y] = iso(sel.x + d.size / 2, sel.y + d.size / 2); c.beginPath(); el(c, x, y, d.range * TW * .707, d.range * TH * .707); c.fillStyle = 'rgba(255,255,255,.16)'; c.fill(); c.lineWidth = 4; c.setLineDash([16, 12]); c.strokeStyle = '#fff'; c.stroke(); c.setLineDash([]); } }
  const E = TREES.map(t => ({ d: t.x + t.y, f: () => put(c, sprite('tr' + t.k + foe, 110, 130, 55, 108, c => tree(c, t.k, foe)), ...iso(t.x, t.y), t.s, t.s) }));
  for (const b of list) { if (place?.b == b) continue; const h = BUILD[b.type].size / 2; E.push({ d: b.x + b.y + 2 * h, f: () => drawB(c, b, foe, list) }); }
  for (const u of bt ? bt.u : chars) E.push({ d: u.x + u.y + (u.d.fly ? 6 : 0), f: () => drawU(c, u) });
  E.sort((a, b) => a.d - b.d).forEach(e => e.f());
  if (place) { const n = BUILD[place.b.type].size, ok = fits(place.b); footprint(c, place.b, n, ok ? 'rgba(126,235,80,.75)' : 'rgba(255,70,70,.75)', '#fff'); c.save(); c.globalAlpha = .82; const [x, y] = iso(place.b.x + n / 2, place.b.y + n / 2); put(c, bSprite(place.b.type, Math.max(1, place.b.lv)), x, y - 6); c.restore(); }
  if (bt) for (const s of bt.shots) drawShot(c, s);
  for (const f of fx) drawFx(c, f);
  if (mode == 'home') for (const b of G.b) {
    const d = BUILD[b.type], [x, y] = iso(b.x + d.size / 2, b.y + d.size / 2);
    if (b.end) { const tot = d.time[b.lv] * 1e3 || 1; hpbar(c, x, y - (b.type == 'hall' ? 150 : 100), 70, 1 - Math.max(0, b.end - now()) / tot, '#49b7e8'); word(c, x, y - (b.type == 'hall' ? 166 : 116), dur((b.end - now()) / 1e3), 20, '#fff', 0); }
    else if (stored(b) >= 15) { const k = Math.sin(clock * 3 + b.id) * 4, r = d.makes; c.beginPath(); el(c, x, y - 104 + k, 25); c.fillStyle = G[r] >= capOf(r) ? '#ffb3aa' : '#fff'; c.fill(); c.lineWidth = 3.4; c.strokeStyle = INK; c.stroke(); put(c, sprite('ic' + r, 60, 60, 30, 30, c => { c.lineJoin = c.lineCap = 'round'; ICON[r](c); }), x, y - 104 + k, .75, .75); }
  }
}

// ---------- 村民 ----------
function crew() {
  const want = [...Array(smiths()).fill('smith')], arm = []; for (const k of TROOPS) for (let i = 0; i < Math.min(5, G.army[k] || 0); i++) arm.push(k);
  want.push(...G.team, ...arm.slice(0, 16)); const sig = want.join() + G.b.filter(b => b.type == 'camp').map(b => b.x + ',' + b.y);
  if (chars.sig == sig) return; chars.sig = sig; chars.length = 0; const camps = G.b.filter(b => b.type == 'camp' && b.lv);
  want.forEach((k, i) => { const camp = camps[i % camps.length], h = G.b.find(b => b.type == 'hut'); const d = TROOP[k] || { speed: 1.5, room: 1, range: .7, every: 1 }, a = i * 2.4; const p = d.hero ? [15.5 + i % 2 * .6, 10.5 + i * 1.1] : k == 'smith' ? [h.x + 2.2, h.y + 1 + i * .5] : [camp.x + 2 + Math.cos(a) * 1.55, camp.y + 2 + Math.sin(a) * 1.55]; chars.push({ type: k, d, x: p[0], y: p[1], hp: 1, max: 1, hit: 9, walk: i, face: i % 2 ? 1 : -1, wait: Math.random() * 3, home: k != 'smith' && !d.hero, say: 0 }); });
}
function live(dt) {
  crew(); nav ??= new Battle(G.b); const jobs = G.b.filter(b => b.end); let si = 0;
  for (const u of chars) {
    u.hit += dt; u.say -= dt; if (u.home) { if (u.d.fly) u.walk += dt * 4; if (Math.random() < dt * .012) { u.say = 2.5; u.line = SAY[Math.random() * SAY.length | 0]; } continue; }
    const job = u.d.hero ? null : jobs[si++]; u.moving = false;
    const goTo = t => { const p = nav.route(u, t); return p.some(i => nav.grid[i] >= 0 && nav.grid[i] != t.id) ? [] : p; };
    if (job && u.job != job.id) { u.job = job.id; u.path = goTo({ x: job.x, y: job.y, size: BUILD[job.type].size, id: nav.grid[job.y * N + job.x] }); } if (!job) u.job = 0;
    if (u.path?.length) { const i = u.path[0], gx = i % N + .5, gy = (i / N | 0) + .5, dx = gx - u.x, dy = gy - u.y, l = Math.hypot(dx, dy); if (l < .1) { u.path.shift(); continue; } const v = Math.min(l, dt * (job ? 3 : 1.5)); u.x += dx / l * v; u.y += dy / l * v; u.walk += dt * 8; u.moving = true; if (Math.abs(dx - dy) > .05) u.face = dx > dy ? 1 : -1; continue; }
    if (job) { if (u.hit > .8) u.hit = 0; const s = BUILD[job.type].size / 2; u.face = (job.x + s - job.y - s) > u.x - u.y ? 1 : -1; continue; }
    u.wait -= dt; if (u.wait < 0) { u.wait = 1 + Math.random() * 4; if (Math.random() < .35) { u.say = 2.5; const q = HSAY[u.type] || SAY; u.line = q[Math.random() * q.length | 0]; } else u.path = goTo({ x: 3 + Math.random() * 20 | 0, y: 3 + Math.random() * 20 | 0, size: .5, id: -9 }); }
  }
}

// ---------- 建造 ----------
const fits = b => { const n = BUILD[b.type].size; return b.x >= 1 && b.y >= 1 && b.x + n <= N - 1 && b.y + n <= N - 1 && !G.b.some(o => o.id != b.id && o.x < b.x + n && o.x + BUILD[o.type].size > b.x && o.y < b.y + n && o.y + BUILD[o.type].size > b.y); };
function startPlace(type, near) {
  const n = BUILD[type].size, b = { id: 0, type, lv: 0, x: 0, y: 0 }, [cx, cy] = near || toCell(VW / 2, VH / 2); let best = null, bd = 1e9;
  for (let x = 1; x < N - n; x++) for (let y = 1; y < N - n; y++) { const d = Math.hypot(x + n / 2 - cx, y + n / 2 - cy); if (d < bd && fits({ ...b, x, y })) { bd = d; best = [x, y]; } }
  if (!best) return toast('城里放不下了'); [b.x, b.y] = best; place = { b, isNew: true }; sel = null; closeModal(); dock();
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
  const d = BUILD[b.type]; if (b.type != 'hall' && b.lv >= hall()) { toast('要先升级王城'); return sfx.no(); }
  if (d.time[b.lv] && busy() >= smiths()) { toast('工匠都在忙，等一等吧'); return sfx.no(); } if (!pay(d.res, d.cost[b.lv])) return;
  if (d.time[b.lv]) { b.end = now() + d.time[b.lv] * 1e3; sfx.tap(); } else { b.lv++; sfx.ok(); fx.push({ k: 'word', text: '升级！', x: b.x + .5, y: b.y + .5, t: 0, dur: 1 }); } save(); dock();
}
function collect(b) { const d = BUILD[b.type], n = stored(b), room = capOf(d.makes) - G[d.makes]; if (room <= 0) { toast(`${RES[d.makes]}装满了，先花掉一些或升级${d.makes == 'gold' ? '金库' : '魔晶塔'}`); return sfx.no(); } const got = Math.min(n, Math.floor(room)); G[d.makes] += got; b.last = now() - (n - got) / d.rate[b.lv - 1] * 60e3; stat('collect'); sfx.coin(); fx.push({ k: 'word', text: '+' + got, x: b.x + 1.5, y: b.y + 1.5, t: 0, dur: 1, col: d.makes == 'gold' ? '#ffe45c' : '#ff9fc0' }); save(); }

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
    else { if (b.lv < d.max) btn = `<button class="g" data-a="up">升级 ${cost(d.res, d.cost[b.lv])}${d.time[b.lv] ? ' ' + dur(d.time[b.lv]) : ''}</button>`; if (d.rate) btn += `<button class="y" data-a="collect">收取 ${stored(b)}</button>`; if (b.type == 'barracks' || b.type == 'camp') btn += `<button class="y" data-a="train">训练士兵</button>`; }
    setHTML(el, `<div class="card"><button class="x r" data-a="unsel" aria-label="关闭">✕</button><div class="sel">${ic('b:' + b.type + ':' + Math.max(1, b.lv), 62)}<div style="flex:1"><h3>${d.name} ${d.max > 1 ? (b.lv || '建造中') + (b.lv ? ' 级' : '') : ''}</h3><p>${b.end ? '施工中，还要' + dur(left) : info(b) || d.desc}</p></div></div><div class="row">${btn}<button data-a="move">移动</button></div></div>`); return;
  }
  const n = Object.values(G.army).reduce((a, b) => a + b, 0);
  const nx = Math.min(cleared(), STAGES.length - 1);
  setHTML(el, `<div class="next">${ic(nx % 5 == 4 ? 'u:ogre' : 'u:imp', 34)}<span>${cleared() >= STAGES.length ? '全部通关，继续挑战随机据点' : `下一战　第${nx + 1}关 ${STAGES[nx]}`}</span></div><div class="nav"><button class="g" data-a="shop">${ic('shop', 38)}建造</button><button class="y" data-a="train">${ic('u:sword', 40)}训练<span class="tag">${armyRoom(G.army)}/${rooms()}</span></button><button class="r" data-a="map">${ic('attack', 58)}出征</button><button class="p" data-a="hero">${ic('u:' + G.team[0], 42)}英雄${dots4.hero() ? '<i class="dot"></i>' : ''}</button><button class="b" data-a="raid">${ic('shield', 38)}守城</button></div>`);
}
function topBar() {
  const el = $('#top'), q = $('#quest'), sd = $('#side'), lobby = mode == 'home' && !sel && !place; sd.style.display = lobby ? '' : 'none';
  if (mode != 'home') { q.style.display = 'none'; return warTop(); }
  if (G.daily.d != today()) migrate();
  setHTML(sd, [['daily', '任务', 'u:smith'], ['sign', '签到', 'candy'], ['ach', '成就', 'star'], ['codex', '图鉴', 'u:mage']].map(([a, t, i]) => `<button data-a="${a}">${ic(i, 36)}${t}${dots4[a]?.() ? '<i class="dot"></i>' : ''}</button>`).join(''));
  const r = k => `<div class="res" title="${RES[k]}"><i style="width:${Math.min(100, G[k] / capOf(k) * 100)}%;background:${k == 'gold' ? '#e0a02a' : '#3f8fe8'}"></i>${ic(k, 28)}<span>${Math.floor(G[k])}</span></div>`, L = lord();
  setHTML(el, `<div class="lord"><button class="ava" data-a="hero" aria-label="英雄殿" style="--c:${HERO[G.team[0]].col}">${ic('u:' + G.team[0], 50)}</button><div class="who"><b>领主 ${L.lv} 级</b><div class="bar"><i style="width:${L.k * 100}%"></i></div></div><div class="pow"><small>战力</small>${power()}</div><button class="sq" data-a="menu">设置</button></div><div class="ress">${r('gold') + r('juice')}<div class="res c">${ic('candy', 26)}<span>${G.candy}</span></div><div class="res c">${ic('smith', 28)}<span>${Math.max(0, smiths() - busy())}/${smiths()}</span></div></div>`);
  const Q = QUESTS[G.q]; q.style.display = Q && !place ? '' : 'none'; if (!Q) return; const v = Math.min(Q.n, questVal(Q)), done = v >= Q.n; q.className = done ? 'done' : '';
  setHTML(q, `${ic('u:smith:happy', 40)}<span>${done ? '完成啦！点我领奖' : Q.t}${Q.n > 1 && !done ? ` ${v}/${Q.n}` : ''}</span>`);
}
$('#quest').onclick = () => { const Q = QUESTS[G.q]; if (!Q) return; if (questVal(Q) >= Q.n) { gain(Q.r); G.q++; sfx.ok(); toast('获得 ' + Object.entries(Q.r).map(([k, n]) => RES[k] + n).join('，')); save(); topBar(); dock(); } else toast(Q.t); };
let modalTick = null;
const openModal = (title, html, live) => { const m = $('#modal'); m.hidden = false; m._h = null; setHTML(m, `<div class="sheet" role="dialog" aria-label="${title}">${title ? `<h2>${title}</h2><button class="x r" data-a="close" aria-label="关闭">✕</button>` : ''}<div class="in">${html}</div></div>`); modalTick = live; };
const closeModal = () => { $('#modal').hidden = true; modalTick = null; };
const body = h => { const e = $('#modal .in'), y = e.scrollTop; setHTML(e, h); e.scrollTop = y; };
const shopHTML = () => Object.entries(SHOP).map(([g, l]) => `<h3>${g}</h3><div class="grid">${l.map(t => { const d = BUILD[t], c = count(t), m = d.cap[hall() - 1], full = c >= m, nx = d.cap.findIndex(v => v > c) + 1; return `<button class="it ${full ? 'lock' : ''}" data-a="buy:${t}">${ic('b:' + t + ':1', 78)}${d.name} ${c}/${m}<small>${full ? (nx ? `王城 ${nx} 级可再建` : '已经建满') : d.desc}</small>${full ? '' : cost(d.res, d.cost[0])}</button>`; }).join('')}</div>`).join('');
const trainHTML = () => {
  const lv = level('barracks'), left = trainLeft(), q = {}; G.queue.forEach(k => q[k] = (q[k] || 0) + 1);
  const p = (k, n, x = '') => `<span class="pill">${ic('u:' + k, 36)}${n}${x}</span>`, need = refill();
  return `<h3>待命的部队 ${armyRoom(G.army)}/${rooms()}</h3><div class="army">${TROOPS.filter(k => G.army[k]).map(k => p(k, G.army[k])).join('') || '军营空空的，快招些士兵'}</div>` +
    (G.queue.length ? `<h3>训练中，还要 ${dur(left)}</h3><div class="army">${Object.entries(q).map(([k, n]) => p(k, n)).join('')}</div><div class="row"><button class="b" data-a="rushTrain">立刻练完 ${cost('candy', rush(left))}</button></div>` : '') +
    (need.length ? `<div class="row"><button class="y" data-a="refill">补齐上次阵容 ${cost('juice', need.reduce((s, k) => s + TROOP[k].cost, 0))}</button></div>` : '') +
    `<h3>选择兵种</h3><div class="grid">${TROOPS.map(k => { const d = TROOP[k], ok = lv >= d.need; return `<button class="it ${ok ? '' : 'lock'}" data-a="tr:${k}">${ic('u:' + k, 72)}${d.name}<small>${ok ? d.desc + ` 占 ${d.room} 格` : `兵营 ${d.need} 级解锁`}</small>${ok ? cost('juice', d.cost) : ''}</button>`; }).join('')}</div>`;
};
const refill = () => { const out = [], q = {}; let room = rooms() - usedRoom(); G.queue.forEach(k => q[k] = (q[k] || 0) + 1); for (const k of TROOPS) for (let n = (G.last[k] || 0) - (G.army[k] || 0) - (q[k] || 0); n > 0 && room >= TROOP[k].room; n--) { out.push(k); room -= TROOP[k].room; } return out; };
const starRow = (n, s = 24) => `<span class="stars">${[1, 2, 3].map(i => ic(i <= n ? 'star' : 'nostar', s)).join('')}</span>`;
const mapHTML = () => { const c = cleared(); return `<div class="st">${CHAPTERS.map((C, h) => `<h3 class="ch ch${h}">第${'一二三四'[h]}章　${C.name}<span>${sumStars() && G.stars.slice(h * 5, h * 5 + 5).reduce((a, b) => a + (b || 0), 0)}/15 星</span></h3>` + STAGES.slice(h * 5, h * 5 + 5).map((n, j) => { const i = h * 5 + j, lock = i > c, e = lock ? null : enemyBase(stageP(i), SEED[i]), H = HEROES.find(k => HERO[k].need == i + 1 && !G.heroes[k]); return `<button data-a="go:${i}" ${lock ? 'disabled' : ''}>${ic(j == 4 ? 'u:ogre' : 'u:imp', 44)}<span>${i + 1}. ${n}<small>${H ? `首次通关：${HERO[H].name}加入` : lock ? '先通过上一关' : `可夺金币和魔晶各 ${stageLoot(i, e)}`}</small></span>${H ? ic('u:' + H, 44) : ''}${lock ? '' : starRow(G.stars[i] || 0, 20)}</button>`; }).join('')).join('')}<button class="y" data-a="go:-1" ${c < 3 ? 'disabled' : ''}>${ic('attack', 44)}<span>随机据点<small>${c < 3 ? '通过第 3 关后开放' : '每次都不一样，夺取资源的好地方'}</small></span></button></div>`; };
const stageLoot = (i, e) => Math.round(e.loot.gold * (G.stars[i] == 3 ? .5 : 1));

// ---------- 出征与守城 ----------
function startAttack(i) {
  if (!Object.values(G.army).some(n => n > 0) && i != 0) { toast('还没有兵，先去训练吧'); sfx.no(); closeModal(); return openTrain(); }
  const ch = i < 0 ? 0 : i / 5 | 0; if (i >= 0 && i % 5 == 0 && !G.story.includes(ch)) { G.story.push(ch); return story(ch, i); }
  const p = i < 0 ? Math.min(14, Math.max(2, cleared() * .85 + Math.random())) : stageP(i), e = enemyBase(p, i < 0 ? 100 + Math.random() * 1e6 | 0 : SEED[i]), loot = i < 0 ? e.loot.gold : stageLoot(i, e);
  closeModal(); sel = null; fx = []; bt = new Battle(e.list, { mult: mult(), def: i < 0 ? 1 + p * .03 : stageDef(i), hpX: i < 0 ? 1 : stageHp(i) }); mode = 'atk'; war = { i, theme: i < 0 ? 1 + Math.random() * 4 | 0 : ch + 1, heroes: [...G.team], units: {}, name: i < 0 ? '随机据点' : STAGES[i], loot, army: { ...G.army }, used: 0, pick: G.team[0], speed: 1, red: .5, started: false, cells: [] };
  G.last = { ...G.army }; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!bt.canDrop(x + .5, y + .5)) war.cells.push(y * N + x);
  frameCam(1); $('#dock')._h = null; topBar(); dock(); toast('点空地放兵，按住可以连放');
}
function startRaid() {
  const w = G.raidAt - now(); if (w > 0) { toast(`魔军正在重整，${dur(w / 1e3)}后再来`); return sfx.no(); }
  const h = hall(); closeModal(); sel = null; fx = []; bt = new Battle(G.b.filter(b => b.lv), { mult: raidMult(h), time: 100, def: RAID_DEF }); mode = 'raid'; war = { raid: true, speed: 1, red: 0, started: true, cells: [], waves: [] };
  war.waves = raidWaves(h);
  frameCam(1); $('#dock')._h = null; topBar(); dock(); toast('魔军来袭！王城就靠你的防御塔了');
}
const looted = () => { const w = t => t == 'hall' ? 4 : ['mine', 'press', 'vault', 'jar'].includes(t) ? 2 : 0; let a = 0, s = 0; for (const b of bt.b) { a += w(b.type); if (b.hp <= 0) s += w(b.type); } return Math.round(war.loot * s / a); };
function warTop() {
  const left = Math.ceil(Math.max(0, bt.time - bt.t)), t = `${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`;
  setHTML($('#top'), war.raid ? `<div class="score"><span>守住王城！</span><span>损毁 ${bt.pct}%</span><span>${t}</span></div>` : `<div class="score"><span>${war.name}<br>${bt.pct}%</span>${starRow(bt.stars, 28)}<span class="cost">${ic('gold', 22)}${looted()}</span><span>${war.started ? t : '准备'}</span></div>`);
}
function warDock() {
  const sp = `<button data-a="speed">${war.speed == 1 ? '加速 ×2' : '恢复 ×1'}</button>`;
  setHTML($('#dock'), war.raid ? `<div class="hud"><button data-a="quit">收兵</button>${sp}</div>` : `<div class="hud"><button data-a="quit">${war.started ? '结束战斗' : '回城'}</button>${sp}</div><div class="war">${war.heroes.map(k => { const u = war.units[k], dead = u && u.hp <= 0, cd = u && !dead ? Math.max(0, Math.ceil(u.sk)) : 0; return `<button data-a="${u ? 'skill' : 'pick'}:${k}" class="h ${!u && war.pick == k ? 'on' : ''} ${u && !dead && !cd ? 'ready' : ''}" style="--c:${HERO[k].col}" ${dead ? 'disabled' : ''} aria-label="${HERO[k].name}">${ic('u:' + k, 50)}${dead ? '倒下' : u ? cd ? cd + '秒' : HERO[k].skill : HERO[k].name}</button>`; }).join('')}${TROOPS.filter(k => war.army[k]).map(k => `<button data-a="pick:${k}" class="${war.pick == k ? 'on' : ''}" ${G.army[k] ? '' : 'disabled'} aria-label="${TROOP[k].name}">${ic('u:' + k, 50)}×${G.army[k] || 0}</button>`).join('')}</div>`);
}
function dropAt(sx, sy) {
  const [x, y] = toCell(sx, sy), k = war.pick, H = HERO[k]; if (!k || (H ? war.units[k] : !G.army[k])) return;
  if (!bt.canDrop(x, y)) { if (war.red <= 0) sfx.no(); war.red = .6; if (!war.warn || now() - war.warn > 2000) { war.warn = now(); toast('太近了，放到红色区域外面'); } return; }
  const next = () => war.heroes.find(t => !war.units[t]) || TROOPS.find(t => G.army[t]);
  if (H) { war.started = true; bt.drop(k, x, y, heroMult(G.heroes[k])); const u = war.units[k] = bt.u.at(-1); u.say = 1.6; u.line = HSAY[k][0]; sfx.ok(); war.pick = next(); return dock(); }
  G.army[k]--; war.used++; if (!war.started) war.started = true; bt.drop(k, x + (Math.random() - .5) * .3, y + (Math.random() - .5) * .3); const u = bt.u.at(-1); if (Math.random() < .25) { u.say = 1.4; u.line = CHEER[Math.random() * 4 | 0]; }
  sfx.tap(); if (!G.army[k]) war.pick = next(); dock();
}
function endWar(quit) {
  if (war.done) return; war.done = true; const pct = bt.pct;
  if (war.raid) {
    const win = !quit && pct < 50 && !bt.hallDown, h = hall(), r = win ? { gold: 200 * h, juice: 200 * h, candy: 2 } : { gold: 50 * h }; gain(r); stat('raids'); if (win) stat('defended'); G.raidAt = now() + 9e4; win ? sfx.win() : sfx.lose();
    result(win, win ? '守住了！' : quit ? '先撤了' : '城破了', `城池损毁 ${pct}%。${win ? '魔军溃败而逃。' : '建筑会自动修好。试试多造几座防御塔，再用城墙围起来。'}`, r, -1);
  } else {
    if (!war.started) return goHome(); const s = bt.stars, l = looted(), old = G.stars[war.i] || 0, r = { gold: l, juice: l }; if (war.i >= 0 && s > old) { r.candy = (s - old) * 2; G.stars[war.i] = s; } else if (war.i < 0 && s) r.candy = 1; gain(r); if (s) stat('wins'); stat('razed', bt.b.filter(b => b.hp <= 0 && b.type != 'wall').length); s ? sfx.win() : sfx.lose();
    result(s > 0, ['再接再厉', '赢了！', '大胜！', '完胜！'][s], s ? `摧毁了 ${pct}% 的据点。` : `摧毁了 ${pct}%。达到 50% 或攻下敌方王城就能拿到星星。`, r, s);
  } save();
}
const result = (win, t, p, r, s) => openModal('', `<div class="end"><div class="stamp ${win ? '' : 'lose'}">${t}</div>${s >= 0 ? starRow(s, 64) : `<div style="display:grid;place-items:center">${ic(win ? 'u:' + G.team[0] + ':angry' : 'u:imp', 110)}</div>`}<p>${p}</p><div class="loot">${Object.entries(r).filter(e => e[1]).map(([k, n]) => `<span>${ic(k, 34)}+${n}</span>`).join('')}</div><div class="row"><button class="g" data-a="home">回城</button></div></div>`);
function goHome() { closeModal(); mode = 'home'; bt = war = null; sel = place = null; fx = []; nav = null; chars.sig = 0; frameCam(); $('#dock')._h = null; topBar(); dock(); checkHeroes(); }
const openTrain = () => openModal('训练士兵', trainHTML(), () => body(trainHTML()));

// ---------- 按钮 ----------
const ACT = {
  shop: () => openModal('建造', shopHTML(), () => body(shopHTML())), train: openTrain, map: () => openModal('选择据点', mapHTML()), raid: () => openModal('守城战', `<div class="end">${`<div style="display:flex;justify-content:center">${ic('u:imp', 80)}${ic('u:ogre', 110)}${ic('u:imp', 80)}</div>`}<p>三波魔军会从四面八方冲过来，由你的防御塔自动迎战。王城没倒、损毁不到 50% 就算守住。</p><p>输了也没关系，建筑会自动修好。</p><div class="loot"><span>${ic('gold', 30)}${200 * hall()}</span><span>${ic('juice', 30)}${200 * hall()}</span><span>${ic('candy', 30)}2</span></div><div class="row"><button class="r" data-a="goRaid">迎战！</button></div></div>`),
  goRaid: startRaid, close: closeModal, home: goHome, quit: () => endWar(true), speed: () => { war.speed = 3 - war.speed; dock(); }, unsel: () => { sel = null; dock(); },
  up: () => upgrade(sel), collect: () => { collect(sel); dock(); }, move: () => { place = { b: sel, from: { x: sel.x, y: sel.y } }; dock(); }, okPlace: confirmPlace, noPlace: cancelPlace,
  rush: () => { if (sel.end && pay('candy', rush((sel.end - now()) / 1e3))) { sel.end = now(); tick(); dock(); } }, rushTrain: () => { if (G.queue.length && pay('candy', rush(trainLeft()))) { for (const k of G.queue) { G.army[k] = (G.army[k] || 0) + 1; stat('trained'); } G.queue = []; sfx.ok(); modalTick?.(); } },
  refill: () => { for (const k of refill()) if (!train(k)) break; modalTick?.(); },
  menu: () => openModal('设置', `<div class="row"><button data-a="mute">声音：${G.mute ? '关' : '开'}</button><button data-a="intro">重看开场漫画</button></div><p>单指拖动地图，双指缩放。点建筑可以升级和移动。进度自动保存在这台设备的浏览器里，换设备或清除浏览数据后会重新开始。</p><div class="row"><button class="r" data-a="reset1">重新开始</button></div>`),
  mute: () => { G.mute = !G.mute; ACT.menu(); }, reset1: () => body('<p>城池、英雄和关卡进度都会清空，确定吗？</p><div class="row"><button data-a="close">不了</button><button class="r" data-a="reset2">确定清空</button></div>'), reset2: () => { G = fresh(); migrate(); save(); goHome(); intro(); },
  skill: k => { const u = war?.units[k]; if (u && bt.skill(u)) { stat('skills'); cutIn(k); dock(); } else sfx.no(); },
  start: () => { G.intro = true; closeModal(); sfx.ok(); save(); }, intro: () => intro(),
  buy: t => { const d = BUILD[t]; if (count(t) >= d.cap[hall() - 1]) { toast('要先升级王城'); return sfx.no(); } if (G[d.res] < d.cost[0]) return void pay(d.res, d.cost[0]); startPlace(t); },
  tr: k => { if (level('barracks') < TROOP[k].need) { toast(`兵营 ${TROOP[k].need} 级解锁`); return sfx.no(); } train(k); modalTick?.(); }, go: i => startAttack(+i), pick: k => { war.pick = k; dock(); },
};
Object.assign(ACT, LOBBY);
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const [a, v] = b.dataset.a.split(':'); if (!['up', 'tr', 'okPlace', 'refill', 'skill', 'heroUp', 'dget', 'aget', 'signGet'].includes(a)) sfx.tap(); ACT[a](v); topBar(); });
const intro = () => openModal('', manga(['魔军的号角响彻天际，边境陷落了。', '人类的时代，到此为止！', '拔剑！我们的战纪，从今天写起！'], ic('b:hall:2', 176) + ic('u:$gain:angry', 88), ic('u:ogre:angry', 140), ic('u:$ren:angry', 136), '竖起战旗', 'start', '英雄战纪'));

// ---------- 触控 ----------
const ptr = new Map(); let g = null;
const hitB = (sx, sy) => { const [x, y] = toCell(sx, sy), inB = (b, x, y) => { const s = BUILD[b.type].size; return x >= b.x && y >= b.y && x < b.x + s && y < b.y + s; }; const under = G.b.find(b => inB(b, x, y)); const tall = G.b.filter(b => BUILD[b.type].size > 1).sort((a, b) => b.x + b.y - a.x - a.y).find(b => { const n = BUILD[b.type].size, [cx, cy] = toScr(b.x + n / 2, b.y + n / 2), up = b.type == 'camp' ? 10 : stored(b) >= 15 ? 128 : 74; return Math.abs(sx - cx) < 26 * cam.z * (n / 3) + 6 && sy < cy && sy > cy - (b.type == 'hall' ? 130 : up) * cam.z; }); return tall && (!under || tall.x + tall.y > under.x + under.y) ? tall : under; };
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
    const spent = war.raid ? !war.waves.length && !bt.u.length : war.started && !bt.u.length && !bt.shots.length && !TROOPS.some(k => G.army[k]) && war.heroes.every(k => war.units[k]);
    if (bt.over || spent) { war.end = (war.end || 0) + dt; if (war.end > 1.1) endWar(); }
  }
  shake *= .86; for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.dur); render();
  if (t - uiT > 250) { uiT = t; topBar(); if (mode == 'atk' || (mode == 'home' && (sel || !place))) dock(); if (modalTick && !ptr.size) modalTick(); }
  requestAnimationFrame(frame);
}
document.fonts?.load('900 30px "Noto Sans SC"', '轰嘭哗啦砰啪咚锵哐咔！完工升级+0123456789分秒' + SAY.join('') + CHEER.join('') + Object.values(HSAY).flat().join('')).catch(() => {});
migrate(); frameCam(); tick(); topBar(); dock(); if (!G.intro) intro(); else checkHeroes(); requestAnimationFrame(frame);
