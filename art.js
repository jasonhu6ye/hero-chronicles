// 全部美术都是代码画的：粗墨线 + 平涂 + 网点阴影
const INK = '#33203a', TW = 60, TH = 34;
const el = (c, x, y, rx, ry = rx, r = 0) => { c.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); c.ellipse(x, y, rx, ry, r, 0, 7); };
const poly = (c, ...p) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
const rr = (c, x, y, w, h, r) => { c.moveTo(x + r, y); c.roundRect(x, y, w, h, r); };
let dotPat;
function dots(c) {
  if (!dotPat) { const k = document.createElement('canvas'); k.width = k.height = 10; const g = k.getContext('2d'); g.fillStyle = 'rgba(51,32,90,.30)'; for (const [x, y] of [[2.5, 2.5], [7.5, 7.5]]) { g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill(); } dotPat = k; }
  const p = c.createPattern(dotPat, 'repeat'); p.setTransform(new DOMMatrix().scale(.42)); return p;
}
// 一个形状：平涂、右下网点阴影、左上高光、墨线
function S(c, fill, fn, { lw = 3, sh = 5, hi = 0 } = {}) {
  c.beginPath(); fn(c); c.fillStyle = fill; c.fill();
  if (sh) {
    c.save(); c.clip(); c.beginPath(); c.rect(-400, -400, 800, 800); c.save(); c.translate(-sh, -sh * .8); fn(c); c.restore();
    c.fillStyle = 'rgba(70,30,110,.13)'; c.fill('evenodd'); c.fillStyle = dots(c); c.fill('evenodd');
    if (hi) { c.beginPath(); c.rect(-400, -400, 800, 800); c.save(); c.translate(hi, hi); fn(c); c.restore(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill('evenodd'); }
    c.restore();
  }
  if (lw) { c.beginPath(); fn(c); c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
const L = (c, w, col, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
const LL = (c, w, col, ...p) => { L(c, w + 5, INK, ...p); L(c, w, col, ...p); };

function face(c, x, y, { s = 1, mood = 'ok', eye = INK } = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(255,110,120,.55)'; c.beginPath(); el(c, -9, 6, 4, 2.6); el(c, 10, 6, 4, 2.6); c.fill();
  for (const ex of [-5.5, 6.5]) {
    if (mood == 'happy') { c.beginPath(); c.arc(ex, 1.5, 3.4, Math.PI, 0); c.lineWidth = 2.2; c.strokeStyle = eye; c.stroke(); continue; }
    c.fillStyle = eye; c.beginPath(); el(c, ex, 0, 3.1, 4.8); c.fill(); c.fillStyle = '#fff'; c.beginPath(); el(c, ex - .9, -2, 1.4, 1.8); el(c, ex + 1.1, 2.2, .7); c.fill();
  }
  if (mood == 'angry') { L(c, 2.2, eye, -10, -7, -3, -4.5); L(c, 2.2, eye, 11, -7, 4, -4.5); }
  c.beginPath(); if (mood == 'happy' || mood == 'angry') { c.arc(.6, 5, 3.6, 0, Math.PI); c.closePath(); c.fillStyle = '#d8404c'; c.fill(); } else c.arc(.6, 5, 2.4, .2, Math.PI - .2);
  c.lineWidth = 1.7; c.strokeStyle = eye; c.stroke(); c.restore();
}

// 角色：原点在脚底，朝右。walk 0..1 步态，atk 0..1 攻击进度（-1 = 没在攻击）
function chibi(c, type, walk = 0, atk = -1, mood) {
  const w = Math.sin(walk * 6.283), bob = Math.abs(w) * 2.5, sw = atk < 0 ? 0 : Math.sin(Math.min(1, atk) * Math.PI);
  c.lineJoin = c.lineCap = 'round'; mood ??= atk >= 0 ? 'angry' : 'ok';
  const legs = (col, d = 6, s = 1) => { for (const k of [-1, 1]) S(c, col, c => el(c, k * d + w * k * 3, -3 - Math.max(0, w * k) * 3, 5 * s, 4 * s), { sh: 0, lw: 2.6 }); };
  const O = { lw: 2.8, sh: 4 };
  c.save();
  if (type == 'giant') {
    legs('#7f8795', 11, 1.7); c.translate(0, -bob);
    S(c, '#a9b2bd', c => el(c, -22, -26 - sw * 6, 9, 11), O);
    S(c, '#b9c2cc', c => { c.moveTo(-24, -14); c.bezierCurveTo(-34, -62, -14, -76, 2, -75); c.bezierCurveTo(26, -74, 32, -46, 25, -14); c.bezierCurveTo(12, -4, -12, -4, -24, -14); }, { ...O, sh: 7, hi: 3 });
    S(c, '#7cc653', c => { c.moveTo(-22, -58); c.bezierCurveTo(-14, -84, 20, -84, 26, -56); c.quadraticCurveTo(19, -50, 14, -59); c.quadraticCurveTo(7, -50, 1, -60); c.quadraticCurveTo(-6, -48, -12, -58); c.quadraticCurveTo(-17, -52, -22, -58); }, O);
    S(c, '#ff8fab', c => { for (let i = 0; i < 5; i++) { const a = i * 1.257; el(c, -6 + Math.cos(a) * 4.5, -78 + Math.sin(a) * 4.5, 3.4); } }, { lw: 2, sh: 0 }); S(c, '#ffd84a', c => el(c, -6, -78, 2.8), { lw: 0, sh: 0 });
    L(c, 2, 'rgba(51,32,58,.5)', -17, -28, -11, -23, -13, -17); face(c, 6, -42, { s: 1.25, mood });
    S(c, '#c6ced7', c => el(c, 25 + sw * 9, -24 - sw * 20, 11, 12), O);
  } else if (type == 'puffer') {
    c.translate(0, -30 + Math.sin(walk * 6.283) * 2); const f = 1 + sw * .08; c.scale(f, f);
    S(c, '#ff9f43', c => poly(c, -24, -4, -40, -16, -37, 0, -41, 12), O);
    for (let i = 0; i < 9; i++) { const a = i * .698 + .3; S(c, '#fff3c9', c => poly(c, Math.cos(a - .14) * 25, Math.sin(a - .14) * 23, Math.cos(a) * 34, Math.sin(a) * 31, Math.cos(a + .14) * 25, Math.sin(a + .14) * 23), { lw: 2.4, sh: 0 }); }
    S(c, '#ffd23f', c => el(c, 0, 0, 27, 25), { ...O, sh: 7, hi: 3 });
    c.save(); c.beginPath(); el(c, 0, 0, 25.5, 23.5); c.clip(); c.fillStyle = '#fffaf0'; c.beginPath(); el(c, 4, 19, 25, 15); c.fill(); c.restore();
    face(c, 9, -4, { s: 1.25, mood });
    S(c, '#ff9f43', c => el(c, -9, 6 + w * 2, 9, 5, -.5 + w * .4), O);
    S(c, INK, c => el(c, 2, 34, 7), { lw: 2, sh: 0 }); L(c, 2, INK, 2, 24, 2, 28);
  } else if (type == 'imp' || type == 'ogre') {
    const g = type == 'ogre' ? 1.75 : 1; c.scale(g, g); legs('#2a2038', 6); c.translate(0, -bob);
    for (const k of [-1, 1]) S(c, '#e9ddff', c => poly(c, k * 7 - 3, -35, k * 13, -47, k * 7 + 5, -33), { lw: 2.4, sh: 0 });
    S(c, '#4b3a6b', c => { c.moveTo(-17, -8); c.bezierCurveTo(-23, -34, -8, -42, 1, -41); c.bezierCurveTo(16, -40, 21, -26, 17, -8); c.quadraticCurveTo(12, -2, 7, -7); c.quadraticCurveTo(0, 0, -6, -6); c.quadraticCurveTo(-12, -2, -17, -8); }, { ...O, hi: 2 });
    c.fillStyle = '#fff'; c.beginPath(); el(c, -2, -24, 5, 6.5); el(c, 10, -24, 4.6, 6.5); c.fill(); c.fillStyle = '#e0314b'; c.beginPath(); el(c, 0, -23, 2.4, 3.4); el(c, 11, -23, 2.3, 3.4); c.fill();
    L(c, 2.6, INK, -8, -33, 2, -29); L(c, 2.6, INK, 16, -33, 8, -29);
    S(c, '#fff', c => poly(c, 0, -14, 9, -14, 7, -10, 4.5, -13, 2, -10), { lw: 1.6, sh: 0 });
    c.save(); c.translate(17, -16); c.rotate(.35 + sw * 1.1); LL(c, 5, '#8a5a3c', 0, 0, 0, -16); S(c, '#b87a4b', c => el(c, 0, -20, 6, 9), O); c.restore();
  } else {
    const st = { sword: ['#e2483d', '#fffaf0', '#7a4a2e'], archer: ['#4fae5a', '#ffdcc0', '#7a4a2e'], bomber: ['#ffb52e', '#ffdcc0', '#5b4470'], mage: ['#7a5cd6', '#ffe3cc', '#4b3a86'], smith: ['#3f8fd8', '#ffd9ba', '#7a4a2e'] }[type];
    const back = type == 'archer' || type == 'mage';
    if (type != 'mage') legs(st[2]); c.translate(0, -bob);
    if (type == 'archer') for (const k of [-1, 1]) S(c, '#f08a3c', c => el(c, k * 17 - 1, -25, 7, 9, k * -.3), O);
    if (type == 'mage') S(c, '#ff7f6b', c => { c.moveTo(-8, -16); c.quadraticCurveTo(-24 - w * 3, -10, -20 - w * 3, 0); c.lineTo(-6, -3); c.closePath(); }, O);
    S(c, st[0], c => { c.moveTo(-8, -20); c.lineTo(8, -20); c.quadraticCurveTo(13, -8, type == 'mage' ? 14 : 10, type == 'mage' ? 0 : -4); c.quadraticCurveTo(0, type == 'mage' ? 4 : 0, type == 'mage' ? -14 : -10, type == 'mage' ? 0 : -4); c.quadraticCurveTo(-13, -8, -8, -20); }, O);
    if (type == 'sword') L(c, 3, '#ffd23f', -10, -9, 10, -9);
    if (type == 'bomber') { L(c, 2.4, INK, -9, -12, 10, -12); }
    // 头
    S(c, st[1], c => { c.moveTo(-18, -30); c.bezierCurveTo(-19, -48, 19, -50, 19, -30); c.bezierCurveTo(19, -14, -17, -14, -18, -30); }, { ...O, sh: 5 });
    if (type == 'sword') {
      S(c, '#fffaf0', c => { c.moveTo(-6, -43); c.quadraticCurveTo(-5, -54, 1, -55); c.quadraticCurveTo(7, -53, 7, -43); }, O);
      S(c, '#e2483d', c => { c.moveTo(-19, -34); c.quadraticCurveTo(0, -43, 19, -34); c.lineTo(18, -39); c.quadraticCurveTo(0, -48, -17, -40); c.closePath(); }, { lw: 2.4, sh: 0 });
      S(c, '#e2483d', c => poly(c, -18, -38, -30 - w * 2, -42 + w * 3, -28, -35, -31, -29 + w * 2), { lw: 2.4, sh: 0 });
    }
    if (type == 'archer') {
      S(c, '#f08a3c', c => { c.moveTo(-18, -30); c.bezierCurveTo(-18, -50, 20, -50, 19, -31); c.quadraticCurveTo(14, -36, 11, -39); c.quadraticCurveTo(4, -32, -3, -38); c.quadraticCurveTo(-11, -30, -18, -30); }, { ...O, sh: 0 });
      S(c, '#7fd05a', c => { c.moveTo(-24, -40); c.quadraticCurveTo(0, -48, 25, -38); c.quadraticCurveTo(12, -60, 2, -60); c.quadraticCurveTo(-12, -58, -24, -40); }, O); L(c, 2, '#4f9a3b', 1, -58, 0, -44); L(c, 2.6, INK, 2, -60, 7, -66);
    }
    if (type == 'bomber') {
      S(c, '#e8333f', c => { c.moveTo(-17, -36); c.lineTo(-14, -58); c.quadraticCurveTo(0, -63, 14, -58); c.lineTo(18, -36); c.quadraticCurveTo(0, -44, -17, -36); }, { ...O, hi: 2 }); L(c, 3.4, '#ffd23f', -15, -53, 0, -57, 15, -53);
      L(c, 3, INK, 0, -60, 4, -67, 9, -68); S(c, '#ffd23f', c => { for (let i = 0; i < 10; i++) { const a = i * .628 + walk * 4, r = i % 2 ? 3 : 7.5; i ? c.lineTo(11 + Math.cos(a) * r, -69 + Math.sin(a) * r) : c.moveTo(11 + Math.cos(a) * r, -69 + Math.sin(a) * r); } c.closePath(); }, { lw: 2, sh: 0 });
    }
    if (type == 'mage') {
      S(c, '#38b8a6', c => { c.moveTo(-23, -36); c.quadraticCurveTo(0, -46, 24, -36); c.bezierCurveTo(20, -52, 10, -52, 9, -55); c.bezierCurveTo(16, -68, -12, -70, -8, -55); c.bezierCurveTo(-9, -51, -20, -52, -23, -36); }, { ...O, hi: 2 }); L(c, 3, '#ff6b5e', -8, -54, 9, -54); L(c, 3, INK, 0, -66, 3, -72, 8, -72);
      S(c, '#fff', c => { c.moveTo(-6, -20); c.quadraticCurveTo(2, -26, 12, -20); c.quadraticCurveTo(8, -6, 3, -5); c.quadraticCurveTo(-3, -9, -6, -20); }, { lw: 2.4, sh: 3 });
    }
    if (type == 'smith') { S(c, '#ffd23f', c => { c.moveTo(-20, -35); c.bezierCurveTo(-18, -58, 20, -58, 20, -35); c.quadraticCurveTo(0, -43, -20, -35); }, { ...O, hi: 2 }); S(c, '#fff', c => el(c, 3, -47, 4), { lw: 2, sh: 0 }); }
    face(c, 4, type == 'mage' ? -30 : -28, { mood });
    // 武器
    c.save(); c.translate(12, -13);
    if (type == 'sword') { c.rotate(.5 - .9 * (atk >= 0 ? 1 - atk : 0) + sw * 1.4); S(c, '#d9ec7c', c => rr(c, -3.5, -33, 7, 28, 3.5), { lw: 2.6, sh: 2 }); L(c, 1.6, '#6f9a34', -3, -20, 3, -20); LL(c, 2, '#8a5a3c', -6, -5, 6, -5); }
    if (type == 'smith') { c.rotate(.3 + sw * 1.5); LL(c, 2.5, '#b87a4b', 0, 0, 0, -18); S(c, '#aab4c0', c => rr(c, -9, -27, 18, 10, 3), { lw: 2.6, sh: 3 }); }
    if (type == 'archer') { c.translate(3 - sw * 2, -2); c.beginPath(); c.arc(-4, 0, 16, -1.2, 1.2); c.lineWidth = 6.5; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#b7dd5b'; c.stroke(); L(c, 1.4, INK, 2, -15, atk >= 0 ? -6 * (1 - atk) : 1, 0, 2, 15); }
    if (type == 'mage') { c.rotate(.15 + sw * .5); LL(c, 2.6, '#b87a4b', 0, 12, 0, -24); S(c, sw > .2 ? '#fff6b0' : '#8af0ff', c => el(c, 0, -29, 6.5 + sw * 2), { lw: 2.6, sh: 2 }); }
    if (type == 'bomber') { S(c, '#3a3148', c => el(c, 1, -1, 9), { lw: 2.6, sh: 0 }); S(c, '#fff', c => el(c, -2, -4, 2.2), { lw: 0, sh: 0 }); }
    S(c, st[1], c => el(c, 0, 0, 4.2), { lw: 2.4, sh: 0 }); c.restore();
  }
  c.restore();
}

// 建筑：原点在占地中心
const ROOF = ['#ff7a59', '#f2a93b', '#3fb6a8', '#4f8fe8', '#b565e0'];
function plate(c, n, top = '#e9cf9a', side = '#b98a55') {
  const w = n * TW / 2 - 4, h = n * TH / 2 - 3, q = .86, d = (c, y) => { c.moveTo(-w * q, y - h * (1 - q)); c.lineTo(-w * (1 - q), y - h * q); c.quadraticCurveTo(0, y - h * 1.03, w * (1 - q), y - h * q); c.lineTo(w * q, y - h * (1 - q)); c.quadraticCurveTo(w * 1.03, y, w * q, y + h * (1 - q)); c.lineTo(w * (1 - q), y + h * q); c.quadraticCurveTo(0, y + h * 1.03, -w * (1 - q), y + h * q); c.lineTo(-w * q, y + h * (1 - q)); c.quadraticCurveTo(-w * 1.03, y, -w * q, y - h * (1 - q)); };
  S(c, side, c => d(c, 3), { sh: 0 }); S(c, top, c => d(c, -3), { sh: 0, lw: 2.6 });
  if (n == 3) { c.translate(0, -3); c.scale(1.25, 1.25); } // 小建筑本体放大一点，把地基撑满
}
const cyl = (c, col, w, h, y = 0, bulge = 0, o) => S(c, col, c => { c.moveTo(-w, y - h); c.quadraticCurveTo(-w - bulge, y - h / 2, -w, y); c.quadraticCurveTo(0, y + w * .55, w, y); c.quadraticCurveTo(w + bulge, y - h / 2, w, y - h); c.closePath(); }, { sh: 8, ...o });
const roof = (c, col, w, y, h, o) => S(c, col, c => { c.moveTo(-w, y); c.quadraticCurveTo(-w * .32, y - h * .32, -w * .2, y - h); c.quadraticCurveTo(0, y - h * 1.12, w * .2, y - h); c.quadraticCurveTo(w * .32, y - h * .32, w, y); c.quadraticCurveTo(w * .95, y + 9, w * .72, y + 8); c.quadraticCurveTo(0, y + w * .42, -w * .72, y + 8); c.quadraticCurveTo(-w * .95, y + 9, -w, y); }, { sh: 9, hi: 4, ...o });
const ribs = (c, w, y, h) => { for (const k of [-.55, -.2, .2, .55]) { c.beginPath(); c.moveTo(k * w * .3, y - h * .95); c.quadraticCurveTo(k * w * .55, y - h * .2, k * w * 1.05, y + w * .2 * (1 - Math.abs(k)) + 6); c.lineWidth = 2; c.strokeStyle = 'rgba(51,32,58,.35)'; c.stroke(); } };
const shell = (c, x, y, s, col = '#ffd23f') => { c.save(); c.translate(x, y); c.scale(s, s); S(c, col, c => { c.moveTo(-3, 9); c.lineTo(-11, -1); c.bezierCurveTo(-13, -14, 13, -14, 11, -1); c.lineTo(3, 9); c.closePath(); }, { lw: 2.6 / Math.max(.7, s), sh: 3 }); for (const k of [-5, 0, 5]) L(c, 1.6, 'rgba(120,60,10,.6)', k * .3, 7, k, -7); c.restore(); };
const berry = (c, x, y, r, col = '#ff4f7b') => { S(c, col, c => el(c, x, y, r), { lw: 2.6, sh: r * .35 }); c.fillStyle = '#fff'; c.beginPath(); el(c, x - r * .35, y - r * .4, r * .22); c.fill(); };
const star = (c, x, y, r, col = '#ffd23f', o) => S(c, col, c => { for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.571, q = i % 2 ? r * .55 : r; i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }, { lw: 2.6, sh: r * .25, ...o });
const WALLC = [['#c98d52', '#8d5a33'], ['#b9c2cc', '#7f8795'], ['#8fd06a', '#4f8f48'], ['#ffcf4d', '#c98a1e'], ['#c79bff', '#7a56c9']];

function building(c, type, lv, foe) {
  c.lineJoin = c.lineCap = 'round';
  const R = foe ? ['#6d5a96', '#5b4a8a', '#7a4f8f', '#5a4470', '#8a3f6b'][lv - 1] : ROOF[lv - 1], W = foe ? '#d9cfe6' : '#fff3dc', wood = foe ? '#7b6590' : '#c98d52', P = foe ? '#a99bc0' : '#e9cf9a', PS = foe ? '#6b5a85' : '#b98a55';
  if (type == 'hall') {
    plate(c, 4, P, PS); const g = 1 + lv * .03; c.save(); c.scale(g, g);
    if (lv > 2) for (const k of [-1, 1]) { c.save(); c.translate(k * 62, 0); cyl(c, W, 15, 40, 8, 1); roof(c, R, 26, -28, 28); c.restore(); }
    cyl(c, W, 58, 54, 22, 8, { sh: 14 }); L(c, 6, wood, -56, 20, -30, 38, 0, 45, 30, 38, 56, 20);
    S(c, wood, c => { c.moveTo(-17, 50); c.lineTo(-17, 16); c.bezierCurveTo(-17, -6, 17, -6, 17, 16); c.lineTo(17, 50); c.quadraticCurveTo(0, 56, -17, 50); }); L(c, 2, INK, 0, 2, 0, 52); S(c, '#ffd23f', c => el(c, 6, 28, 2.6), { lw: 2, sh: 0 });
    for (const k of [-37, 37]) { S(c, foe ? '#ff6b5e' : '#ffe98a', c => el(c, k, 8, 10, 11), { sh: 3 }); L(c, 2.2, INK, k, -2, k, 18); L(c, 2.2, INK, k - 9, 8, k + 9, 8); }
    roof(c, R, 84, -20, 66); ribs(c, 84, -20, 66);
    if (foe) { for (const k of [-1, 1]) S(c, '#f3ebff', c => { c.moveTo(k * 10, -84); c.quadraticCurveTo(k * 34, -92, k * 34, -116); c.quadraticCurveTo(k * 18, -108, k * 4, -92); c.closePath(); }); c.fillStyle = '#fff'; c.beginPath(); el(c, -13, -50, 9, 11); el(c, 13, -50, 9, 11); c.fill(); c.fillStyle = '#e0314b'; c.beginPath(); el(c, -11, -48, 4, 6); el(c, 11, -48, 4, 6); c.fill(); L(c, 4, INK, -25, -64, -6, -56); L(c, 4, INK, 25, -64, 6, -56); }
    else { LL(c, 3.4, '#e6b877', 0, -80, 0, -138); [['#ff9fb8', -96], ['#fffaf0', -114], ['#9bd65a', -132]].forEach(([k, y]) => S(c, k, c => el(c, 0, y, 13, 11), { sh: 4, hi: 2 })); face(c, 0, -113, { s: .72, mood: 'happy' }); }
    if (lv > 3) for (const k of [-1, 1]) { L(c, 2.4, INK, k * 74, -16, k * 74, -4); S(c, '#ff5a4d', c => el(c, k * 74, 4, 8, 9), { sh: 3 }); }
    c.restore();
  } else if (type == 'mine') {
    plate(c, 3, P, PS); for (const [x, y, s] of [[-46, 12, .9], [46, 14, .9], [-34, 24, 1], [36, 26, 1.05]].slice(0, 1 + lv)) shell(c, x, y, s);
    LL(c, 6, wood, -26, 8, -26, -44); LL(c, 6, wood, 26, 8, 26, -44); cyl(c, foe ? '#8f86a8' : '#b9c2cc', 32, 24, 18, 3, { sh: 6 });
    for (const [x, y] of [[-18, 14], [2, 20], [18, 8], [-6, 6]]) L(c, 2, 'rgba(51,32,58,.4)', x - 5, y, x + 5, y);
    S(c, '#3b5a86', c => el(c, 0, -6, 32, 13), { sh: 0 }); S(c, '#59c7ea', c => el(c, 0, -3, 25, 8.5), { lw: 0, sh: 0 }); shell(c, -8, -8, .9); shell(c, 10, -7, 1);
    L(c, 2.4, INK, 0, -48, 0, -18); roof(c, R, 44, -42, 28);
  } else if (type == 'press') {
    plate(c, 3, P, PS); cyl(c, wood, 33, 42, 16, 7, { sh: 9 }); L(c, 4.5, '#ffd23f', -37, 4, -20, 15, 0, 19, 20, 15, 37, 4); L(c, 4.5, '#ffd23f', -37, -14, -20, -3, 0, 1, 20, -3, 37, -14);
    S(c, foe ? '#8b6fc4' : '#ff7fa3', c => el(c, 0, -27, 33, 13), { sh: 0 }); for (const [x, y, r] of [[-17, -31, 10], [15, -32, 11], [-1, -38, 12], [3, -26, 10]].slice(0, 2 + lv)) berry(c, x, y, r, foe ? '#8d5bd0' : lv > 2 && r > 10 ? '#b04be0' : '#ff4f7b');
    if (lv > 1) { LL(c, 5, wood, 0, -46, 0, -72); LL(c, 5, R, -22, -72, 22, -72); } LL(c, 4, '#aab4c0', 30, 4, 46, 8); S(c, '#ff4f7b', c => { c.moveTo(47, 12); c.quadraticCurveTo(54, 24, 47, 25); c.quadraticCurveTo(40, 24, 47, 12); }, { lw: 2.4, sh: 0 });
  } else if (type == 'vault') {
    plate(c, 3, P, PS); S(c, R, c => { c.moveTo(-26, -34); c.bezierCurveTo(-56, -18, -44, 22, -22, 26); c.quadraticCurveTo(0, 34, 22, 26); c.bezierCurveTo(44, 22, 56, -18, 26, -34); c.closePath(); }, { sh: 9, hi: 4 });
    S(c, INK, c => el(c, 0, -36, 28, 11), { sh: 0 }); for (const [x, y, s] of [[-14, -40, .95], [13, -40, .95], [0, -46, 1.1], [-7, -54, .9], [8, -56, .9]].slice(0, 2 + lv)) shell(c, x, y, s); S(c, '#fff3dc', c => el(c, 0, 0, 15), { sh: 0 }); shell(c, 0, 0, .95);
  } else if (type == 'jar') {
    plate(c, 3, P, PS); S(c, foe ? '#d9cff0' : '#e6fbff', c => rr(c, -36, -52, 72, 80, 24), { sh: 0 });
    c.save(); c.beginPath(); rr(c, -34, -50, 68, 76, 22); c.clip(); c.fillStyle = foe ? '#8d5bd0' : '#ff5f8c'; c.beginPath(); c.moveTo(-40, -14 - lv * 4); c.quadraticCurveTo(-18, -24 - lv * 4, 0, -14 - lv * 4); c.quadraticCurveTo(18, -4 - lv * 4, 40, -14 - lv * 4); c.lineTo(40, 40); c.lineTo(-40, 40); c.fill(); c.fillStyle = dots(c); c.beginPath(); c.rect(10, -60, 40, 100); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; for (const [x, y, r] of [[-14, 8, 4], [8, -2, 3], [-4, 16, 2.5]]) { c.beginPath(); el(c, x, y, r); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); rr(c, -28, -40, 7, 36, 3.5); c.fill(); c.restore();
    c.beginPath(); rr(c, -36, -52, 72, 80, 24); c.lineWidth = 3; c.stroke(); S(c, R, c => rr(c, -26, -64, 52, 15, 7), { sh: 4, hi: 2 }); berry(c, 0, -68, 7);
  } else if (type == 'barracks') {
    plate(c, 3, P, PS); for (const k of [-1, 1]) { c.save(); c.translate(k * 34, -34); c.rotate(k * .5); LL(c, 4, '#d9ec7c', 0, 10, 0, -26); c.restore(); }
    S(c, R, c => { c.moveTo(0, -62); c.quadraticCurveTo(-14, -20, -52, 8); c.quadraticCurveTo(-26, 26, 0, 30); c.quadraticCurveTo(26, 26, 52, 8); c.quadraticCurveTo(14, -20, 0, -62); }, { sh: 10, hi: 4 });
    for (const k of [-1, 1]) S(c, W, c => { c.moveTo(0, -60); c.quadraticCurveTo(k * 8, -18, k * 20, 25); c.lineTo(k * 36, 18); c.quadraticCurveTo(k * 13, -16, 0, -60); }, { lw: 2, sh: 0 });
    S(c, '#4a3350', c => { c.moveTo(0, -20); c.quadraticCurveTo(-6, 8, -13, 28); c.quadraticCurveTo(0, 32, 13, 28); c.quadraticCurveTo(6, 8, 0, -20); }, { sh: 0 });
    LL(c, 3, wood, 0, -60, 0, -84); S(c, '#ff5a4d', c => { c.moveTo(1, -84); c.quadraticCurveTo(14, -90, 26, -80); c.quadraticCurveTo(14, -74, 1, -70); c.closePath(); }, { sh: 0 }); for (let i = 0; i < lv; i++) star(c, -16 + i * 8 + (5 - lv) * 4, -4, 5, '#ffd23f', { lw: 1.8, sh: 0 });
  } else if (type == 'camp') {
    plate(c, 4, foe ? '#9c8fb5' : '#d8b87c', PS); c.fillStyle = 'rgba(120,70,30,.22)'; c.beginPath(); el(c, 0, 0, 74, 40); c.fill();
    for (const [x, y, a] of [[-66, -10, -.5], [66, -10, .5], [-60, 20, .5], [60, 20, -.5]]) { c.save(); c.translate(x, y); c.rotate(a); S(c, wood, c => rr(c, -20, -7, 40, 13, 6), { sh: 4 }); S(c, '#ffe0b0', c => el(c, 17, 0, 4.5, 6), { lw: 2, sh: 0 }); c.restore(); }
    for (let i = 0; i < 9; i++) { const a = i * .698; S(c, '#aab4c0', c => el(c, Math.cos(a) * 25, Math.sin(a) * 13 + 2, 7, 5), { lw: 2.4, sh: 2 }); }
    LL(c, 6, wood, -14, 6, 12, -5); LL(c, 6, wood, 14, 6, -12, -5);
  } else if (type == 'sling') {
    plate(c, 3, P, PS); cyl(c, foe ? '#8f86a8' : '#b9c2cc', 30, 20, 16, 2, { sh: 7 }); S(c, R, c => el(c, 0, -5, 30, 13), { sh: 0 });
    S(c, wood, c => { c.moveTo(-6, 0); c.lineTo(-7, -26); c.quadraticCurveTo(-24, -34, -27, -58); c.quadraticCurveTo(-21, -64, -15, -58); c.quadraticCurveTo(-12, -40, 0, -36); c.quadraticCurveTo(12, -40, 15, -58); c.quadraticCurveTo(21, -64, 27, -58); c.quadraticCurveTo(24, -34, 7, -26); c.lineTo(6, 0); c.quadraticCurveTo(0, 4, -6, 0); }, { sh: 5 });
    L(c, 7, INK, -21, -54, 0, -40, 21, -54); L(c, 3.4, '#ff5a4d', -21, -54, 0, -40, 21, -54); S(c, '#8b95a3', c => el(c, 0, -46, 9 + lv), { sh: 3, hi: 2 }); for (const [x, y] of [[-40, 14], [-31, 21], [42, 15]]) S(c, '#8b95a3', c => el(c, x, y, 7, 6), { sh: 2, lw: 2.6 });
  } else if (type == 'tower') {
    plate(c, 3, P, PS); const h = 58 + lv * 4; for (const [a, b] of [[-28, -20], [28, 20], [-10, -8], [10, 8]]) LL(c, 6, wood, a, 12 + (Math.abs(a) < 20 ? 8 : 0), b, -h); L(c, 4, INK, -26, -4, 24, -30); L(c, 4, INK, 26, -4, -24, -30);
    S(c, R, c => { c.moveTo(-32, -h); c.lineTo(-28, -h + 16); c.quadraticCurveTo(0, -h + 28, 28, -h + 16); c.lineTo(32, -h); c.quadraticCurveTo(0, -h + 14, -32, -h); }, { sh: 6 }); S(c, '#7a5236', c => el(c, 0, -h, 32, 12), { sh: 0 });
    c.save(); c.translate(0, -h + 4); c.scale(.86, .86); chibi(c, foe ? 'imp' : 'archer', 0, -1); c.restore();
    S(c, R, c => { c.moveTo(-32, -h); c.lineTo(-29, -h + 13); c.quadraticCurveTo(0, -h + 26, 29, -h + 13); c.lineTo(32, -h); c.quadraticCurveTo(0, -h + 14, -32, -h); }, { sh: 5 });
  } else if (type == 'mortar') {
    plate(c, 3, P, PS); for (let i = 0; i < 8; i++) { const a = i * .785 + .2; S(c, '#d8b87c', c => el(c, Math.cos(a) * 34, Math.sin(a) * 17 + 6, 13, 9), { sh: 3, lw: 2.6 }); }
    cyl(c, '#e8333f', 24, 46, 10, 2, { sh: 8, hi: 3 }); L(c, 5, '#ffd23f', -24, 2, -12, 9, 0, 11, 12, 9, 24, 2); L(c, 5, '#ffd23f', -24, -26, -12, -19, 0, -17, 12, -19, 24, -26); S(c, INK, c => el(c, 0, -36, 24, 10), { sh: 0 }); S(c, '#5a4470', c => el(c, 0, -35, 17, 6), { lw: 0, sh: 0 });
    star(c, 0, -5, 10, R); L(c, 3, INK, 22, 0, 34, -8, 38, -2);
  } else if (type == 'wall') {
    const [a, b] = foe ? ['#8b7bab', '#5a4a7a'] : WALLC[lv - 1]; S(c, b, c => el(c, 0, 4, 19, 11), { sh: 0, lw: 2.4 }); S(c, a, c => { c.moveTo(-15, 4); c.lineTo(-14, -20); c.quadraticCurveTo(0, -36, 14, -20); c.lineTo(15, 4); c.quadraticCurveTo(0, 14, -15, 4); }, { sh: 5, hi: 2.5, lw: 2.8 });
    if (lv > 2) star(c, 0, -10, 6, '#fff3dc', { lw: 1.8, sh: 0 });
  } else if (type == 'hut') {
    plate(c, 2, P, PS); cyl(c, W, 22, 24, 12, 5, { sh: 6 }); S(c, wood, c => { c.moveTo(-8, 23); c.lineTo(-8, 6); c.quadraticCurveTo(0, -4, 8, 6); c.lineTo(8, 23); c.quadraticCurveTo(0, 26, -8, 23); }, { lw: 2.4 });
    S(c, '#ff6b5e', c => { c.moveTo(-38, -8); c.bezierCurveTo(-34, -52, 34, -52, 38, -8); c.quadraticCurveTo(0, 12, -38, -8); }, { sh: 8, hi: 4 }); for (const [x, y, r] of [[-18, -22, 6], [6, -32, 7], [21, -14, 5], [-4, -10, 4.5]]) S(c, '#fffaf0', c => el(c, x, y, r, r * .85), { lw: 2, sh: 0 });
  } else if (type == 'lantern') {
    LL(c, 4, wood, -8, 6, -8, -44, 8, -44); L(c, 2, INK, 8, -44, 8, -38); S(c, '#ffe08a', c => el(c, 8, -26, 13, 12), { sh: 4, hi: 2 }); face(c, 8, -27, { s: .6, mood: 'happy' });
  }
}
function rubble(c, n) { const k = n * 9; c.fillStyle = 'rgba(60,40,70,.35)'; c.beginPath(); el(c, 0, 0, n * 20, n * 11); c.fill(); for (const [x, y, w] of [[-1, .1, 1], [.6, .4, .8], [.3, -.4, .9], [1.2, -.1, .6], [-.4, .6, .7]]) S(c, x > 0 ? '#a3937f' : '#8d7a92', c => poly(c, x * k - w * 8, y * k * .7 + 5, x * k - w * 3, y * k * .7 - w * 9, x * k + w * 8, y * k * .7 - 2, x * k + w * 6, y * k * .7 + 6), { lw: 2.4, sh: 3 }); }
function tree(c, k) {
  c.lineJoin = c.lineCap = 'round'; c.fillStyle = 'rgba(40,60,40,.25)'; c.beginPath(); el(c, 4, 2, 26, 10); c.fill();
  if (k == 2) { S(c, '#aab4c0', c => { c.moveTo(-20, 2); c.quadraticCurveTo(-20, -18, -4, -22); c.quadraticCurveTo(16, -22, 22, 0); c.quadraticCurveTo(0, 10, -20, 2); }, { sh: 6, hi: 3 }); return; }
  S(c, '#a8703f', c => { c.moveTo(-6, 2); c.lineTo(-4, -22); c.lineTo(5, -22); c.lineTo(8, 2); c.closePath(); }, { sh: 3 });
  const g = k ? '#ff9fc0' : '#5dbb55'; S(c, g, c => { c.moveTo(-22, -22); c.bezierCurveTo(-42, -40, -22, -58, -14, -56); c.bezierCurveTo(-8, -80, 22, -74, 20, -54); c.bezierCurveTo(40, -48, 32, -20, 18, -22); c.quadraticCurveTo(0, -12, -22, -22); }, { sh: 9, hi: 4 });
}
const ICON = {
  gold: c => shell(c, 0, 2, 1.7), juice: c => { S(c, '#ff4f7b', c => { c.moveTo(0, -20); c.bezierCurveTo(22, 4, 14, 19, 0, 19); c.bezierCurveTo(-14, 19, -22, 4, 0, -20); }, { sh: 5 }); c.fillStyle = '#fff'; c.beginPath(); el(c, -6, 4, 3, 5); c.fill(); }, candy: c => star(c, 0, 1, 21, '#8ce0ff'), star: c => star(c, 0, 1, 21), nostar: c => star(c, 0, 1, 21, '#cbb9a4'),
  smith: c => { c.translate(-2, 24); c.scale(.8, .8); chibi(c, 'smith', 0, -1); },
  shop: c => { c.rotate(.6); LL(c, 5, '#c98d52', 0, 18, 0, -10); S(c, '#aab4c0', c => rr(c, -14, -20, 28, 14, 4), { sh: 4 }); },
  attack: c => { for (const k of [-1, 1]) { c.save(); c.rotate(k * .75); S(c, '#d9ec7c', c => rr(c, -4, -24, 8, 34, 4), { sh: 2 }); LL(c, 3, '#8a5a3c', -8, 10, 8, 10); LL(c, 3, '#8a5a3c', 0, 11, 0, 19); c.restore(); } },
  shield: c => { S(c, '#4f8fe8', c => { c.moveTo(0, -21); c.quadraticCurveTo(10, -13, 19, -14); c.bezierCurveTo(20, 8, 8, 18, 0, 22); c.bezierCurveTo(-8, 18, -20, 8, -19, -14); c.quadraticCurveTo(-10, -13, 0, -21); }, { sh: 6 }); star(c, 0, 0, 9, '#ffd23f', { lw: 2 }); },
};
function paintIcon(cv) {
  const [k, a, b] = cv.dataset.ic.split(':'), s = +cv.dataset.s || 48, q = Math.min(3, devicePixelRatio || 1); cv.width = cv.height = s * q; cv.style.width = cv.style.height = s + 'px';
  const c = cv.getContext('2d'); c.scale(q, q); c.translate(s / 2, s / 2); c.lineJoin = c.lineCap = 'round';
  if (k == 'b') { const n = BUILD[a].size, z = s / ([0, 58, 100, 185, 270][n]); c.scale(z, z); c.translate(0, [0, 12, 12, 28, 36][n]); building(c, a, +b || 1, cv.dataset.foe == 1); }
  else if (k == 'u') { const z = s / ({ giant: 96, puffer: 92, ogre: 100 }[a] || 80); c.scale(z, z); c.translate(-2, { giant: 42, puffer: 30, ogre: 44 }[a] || 36); chibi(c, a, 0, -1, b || undefined); }
  else { c.scale(s / 52, s / 52); ICON[k](c); }
}
// 精灵缓存
const cache = new Map(), SC = 2;
function sprite(key, w, h, ox, oy, fn) { let s = cache.get(key); if (!s) { const k = document.createElement('canvas'); k.width = w * SC; k.height = h * SC; const c = k.getContext('2d'); c.scale(SC, SC); c.translate(ox, oy); fn(c); s = { k, w, h, ox, oy }; cache.set(key, s); } return s; }
const put = (c, s, x, y, fx = 1, fy = 1) => { c.save(); c.translate(x, y); c.scale(fx, fy); c.drawImage(s.k, -s.ox, -s.oy, s.w, s.h); c.restore(); };
const bSprite = (t, lv, foe) => { const n = BUILD[t].size, w = n * TW + 60, h = n * TH + 170; return sprite(`b${t}${lv}${foe ? 1 : 0}`, w, h, w / 2, h - n * TH / 2 - 12, c => building(c, t, lv, foe)); };
const uSprite = (t, walk, atk) => { const w = Math.floor((walk % 1 + 1) % 1 * 8), a = atk < 0 || atk >= 1 ? -1 : Math.floor(atk * 5); return sprite(`u${t}${a < 0 ? 'w' + w : 'a' + a}`, 200, 130, 100, 104, c => chibi(c, t, a < 0 ? w / 8 : 0, a < 0 ? -1 : a / 5)); };
