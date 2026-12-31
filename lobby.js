// 主页外围内容：英雄、每日任务、签到、成就、图鉴
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function migrate() { // 老存档补齐新字段
  G.heroes ??= {}; G.team ??= ['$ren']; G.sign ??= { n: 0, d: '' }; G.ach ??= {}; G.story ??= []; G.heroes.$ren ??= 1; G.fresh ??= [];
  if (G.daily?.d != today()) G.daily = { d: today(), base: { ...G.stat }, got: [] };
if (G.ver == null && G.intro) G.q = [0, 1, 2, 3, 5, 7, 8, 9, 10, 11, 12][G.q] ?? 12; // 任务表扩充后，对齐老存档的进度
  G.ver ??= 2;
}
const newHeroes = () => HEROES.filter(k => !G.heroes[k] && cleared() >= HERO[k].need);
function checkHeroes() { const k = newHeroes()[0]; if (!k) return false; G.heroes[k] = 1; if (G.team.length < TEAM_MAX) G.team.push(k); chars.sig = 0; save(); sfx.win(); const h = HERO[k];
  openModal('', `<div class="end"><div class="reveal" style="--c:${h.col}">${ic('u:' + k + ':angry', 190)}</div><div class="stamp">${h.title}·${h.name}</div><p>${h.desc}</p><p><b>${h.skill}</b>　${h.info}</p><div class="row"><button class="r" data-a="welcome">并肩作战！</button></div></div>`); return true; }
const teamPower = () => G.team.reduce((s, k) => s + Math.round((HERO[k].hp + HERO[k].dmg * 12) * heroMult(G.heroes[k]) / 4), 0);
const power = () => G.b.reduce((s, b) => s + b.lv * (b.type == 'hall' ? 120 : b.type == 'wall' ? 3 : 25), 0) + Math.round(armyRoom(G.army) * 12 * mult()) + teamPower();
const sumStars = () => G.stars.reduce((a, b) => a + (b || 0), 0), levels = () => G.b.reduce((s, b) => s + (b.type == 'wall' ? 0 : b.lv), 0);
const lord = () => { const x = levels() * 12 + sumStars() * 25 + Object.values(G.heroes).reduce((a, b) => a + b, 0) * 15, l = Math.floor(Math.sqrt(x / 22)); return { lv: l, k: (x - l * l * 22) / ((l + 1) ** 2 * 22 - l * l * 22) }; };
const achVal = k => ({ stars: sumStars, levels, heroLv: () => Object.values(G.heroes).reduce((a, b) => a + b, 0) })[k]?.() ?? (G.stat[k] || 0);
const dayVal = t => (G.stat[t.key] || 0) - (G.daily.base[t.key] || 0);
const achReady = a => (G.ach[a.key] || 0) < a.n.length && achVal(a.key) >= a.n[G.ach[a.key] || 0];
const canHero = k => { const l = G.heroes[k]; return l && l < Math.min(HERO_MAX, hall() * 4) && G.gold >= heroCost(l) && G.juice >= heroCost(l); };
const dots4 = { daily: () => DAILY.some((t, i) => dayVal(t) >= t.n && !G.daily.got.includes(i)), sign: () => G.sign.d != today(), ach: () => ACHIEVE.some(achReady), hero: () => G.team.some(canHero) };
const prize = (r, s = 22) => Object.entries(r).map(([k, n]) => `<span class="cost">${ic(k, s)}${n}</span>`).join(' ');
const grab = r => { gain(r); sfx.coin(); toast('获得 ' + Object.entries(r).map(([k, n]) => RES[k] + n).join('，')); save(); };

let hSel = '$ren';
function heroHTML() {
  const k = hSel, h = HERO[k], l = G.heroes[k], m = heroMult(l || 1), n = l < HERO_MAX ? heroMult(l + 1) : 0, cap = Math.min(HERO_MAX, hall() * 4), inT = G.team.includes(k), a = v => Math.round(v * m) + (n ? ` → ${Math.round(v * n)}` : '');
  return `<div class="reveal" style="--c:${h.col}">${ic('u:' + k + (l ? ':angry' : ''), 178).replace('<canvas', `<canvas class="${l ? 'idle' : 'dark'}"`)}<div class="nm"><small>${h.title}</small>${h.name}</div>${l ? `<div class="lv">${l} 级</div>` : ''}${inT ? '<div class="on">上阵中</div>' : ''}</div>
  <p>${h.desc}</p><div class="sk"><b>技能　${h.skill}</b>${h.info}</div>` + (l ? `<div class="stats"><span>生命<b>${a(h.hp)}</b></span><span>攻击<b>${a(h.dmg)}</b></span><span>${h.range > 2 ? '远程' : '近战'}<b>${h.prefer == 'def' ? '先拆防御' : '就近攻击'}</b></span></div>
  <div class="row"><button data-a="team">${inT ? '下阵' : `上阵 ${G.team.length}/${TEAM_MAX}`}</button><button class="g" data-a="heroUp" ${l >= HERO_MAX ? 'disabled' : ''}>${l >= HERO_MAX ? '已满级' : l >= cap ? `王城 ${hall() + 1} 级可继续升` : `升级 ${cost('gold', heroCost(l))}${cost('juice', heroCost(l))}`}</button></div>` : `<div class="row"><button disabled>通过第 ${h.need} 关后加入</button></div>`) +
  `<div class="thumbs">${HEROES.map(x => `<button data-a="hsel:${x}" class="${x == k ? 'on' : ''}" aria-label="${HERO[x].name}">${ic('u:' + x, 54).replace('<canvas', `<canvas class="${G.heroes[x] ? '' : 'dark'}"`)}${G.heroes[x] ? HERO[x].name : `${HERO[x].need} 关`}</button>`).join('')}</div>`;
}
const li = (ico, t, sub, v, n, r, btn) => `<div class="li">${ico}<span>${t}<small>${sub}</small><div class="bar"><i style="width:${Math.min(100, v / n * 100)}%"></i></div></span><div class="rt">${prize(r)}${btn}</div></div>`;
const dailyHTML = () => `<div class="st">${DAILY.map((t, i) => { const v = Math.min(t.n, dayVal(t)), got = G.daily.got.includes(i); return li('', t.t, `${v}/${t.n}`, v, t.n, t.r, `<button class="${got ? '' : 'y'}" data-a="dget:${i}" ${got || v < t.n ? 'disabled' : ''}>${got ? '已领' : '领取'}</button>`); }).join('')}</div><p>每天零点刷新。</p>`;
const achR = i => ({ candy: [3, 5, 8, 12, 20][i], gold: [300, 1000, 3000, 6000, 12000][i] });
const achHTML = () => `<div class="st">${ACHIEVE.map((a, i) => { const s = G.ach[a.key] || 0, full = s >= a.n.length, n = a.n[Math.min(s, a.n.length - 1)], v = Math.min(n, achVal(a.key)); return li(ic(s ? 'star' : 'nostar', 34), `${a.name} ${full ? '满阶' : s + 1 + ' 阶'}`, `${a.t} ${v}/${n}`, v, n, full ? {} : achR(s), `<button class="${full ? '' : 'y'}" data-a="aget:${i}" ${achReady(a) ? '' : 'disabled'}>${full ? '完成' : '领取'}</button>`); }).join('')}</div>`;
const signHTML = () => { const done = G.sign.d == today(), c = G.sign.n % 7, at = done ? (c || 7) - 1 : c; return `<div class="days">${SIGN.map((r, i) => `<div class="${i < at || (done && i == at) ? 'got' : i == at ? 'now' : ''}"><b>第 ${i + 1} 天</b>${prize(r, 26)}</div>`).join('')}</div><div class="row"><button class="r" data-a="signGet" ${done ? 'disabled' : ''}>${done ? '明天再来' : '领取今日补给'}</button></div>`; };
const codexHTML = () => { const card = (i, n, d) => `<div class="it">${ic(i, 76)}${n}<small>${d}</small></div>`; return `<h3>王国兵种</h3><div class="grid">${TROOPS.map(k => { const d = TROOP[k]; return card('u:' + k, d.name, `${d.desc} 生命 ${d.hp}，攻击 ${d.dmg}`); }).join('')}</div><h3>魔军</h3><div class="grid">${card('u:imp', '骷髅兵', '数量众多的亡者步兵，成群冲向最近的建筑。')}${card('u:ogre', '魔将', '挥舞巨斧的恶魔统领，专挑防御塔下手。')}</div><h3>建筑</h3><div class="grid">${Object.entries(BUILD).map(([k, d]) => card('b:' + k + ':' + Math.min(d.max, 3), d.name, d.desc)).join('')}</div>`; };

const LOBBY = {
  hero: k => { if (k) hSel = k; openModal('英雄殿', heroHTML(), () => body(heroHTML())); }, hsel: k => { hSel = k; body(heroHTML()); }, welcome: () => { if (!checkHeroes()) closeModal(); },
  heroUp: () => { const l = G.heroes[hSel], c = heroCost(l); if (l >= hall() * 4) { toast('要先升级王城'); return sfx.no(); } if (G.juice < c) return void pay('juice', c); if (!pay('gold', c)) return; G.juice -= c; G.heroes[hSel]++; sfx.ok(); toast(`${HERO[hSel].name}升到 ${l + 1} 级！`); save(); body(heroHTML()); },
  team: () => { const i = G.team.indexOf(hSel); if (i >= 0) { if (G.team.length < 2) { toast('至少留一位英雄上阵'); return sfx.no(); } G.team.splice(i, 1); } else if (G.team.length >= TEAM_MAX) { toast(`最多上阵 ${TEAM_MAX} 位，先换下一位`); return sfx.no(); } else G.team.push(hSel); chars.sig = 0; save(); body(heroHTML()); },
  daily: () => openModal('每日任务', dailyHTML()), dget: i => { const t = DAILY[i]; if (dayVal(t) < t.n || G.daily.got.includes(+i)) return; G.daily.got.push(+i); grab(t.r); body(dailyHTML()); },
  ach: () => openModal('成就', achHTML()), aget: i => { const a = ACHIEVE[i]; if (!achReady(a)) return; const s = G.ach[a.key] || 0; G.ach[a.key] = s + 1; grab(achR(s)); body(achHTML()); },
  sign: () => openModal('每日签到', signHTML()), signGet: () => { if (G.sign.d == today()) return; const r = SIGN[G.sign.n % 7]; G.sign = { n: G.sign.n + 1, d: today() }; grab(r); body(signHTML()); },
  codex: () => openModal('图鉴', codexHTML()),
};
const manga = (say, a, b, c, btn, act, title = '') => `${title ? `<div class="logo ${title.length > 5 ? 's' : ''}">${title}</div>` : ''}<div class="manga"><div>${a}<p class="say">${say[0]}</p></div><div class="p2">${b}<p class="say">${say[1]}</p></div><div class="p3">${c}<p class="say">${say[2]}</p></div></div><div class="row"><button class="r" style="font-size:24px" data-a="${act}">${btn}</button></div>`;
const story = (ch, i) => { const C = CHAPTERS[ch]; openModal('', manga(C.say, ic('b:hall:' + (ch + 2), 170).replace('<canvas', '<canvas data-foe="1"') + ic('u:imp:angry', 84), ic('u:ogre:angry', 140), ic('u:' + C.hero + ':angry', 132), '进军！', 'go:' + i, `第${'一二三四'[ch]}章 ${C.name}`)); };
let cutT; const cutIn = k => { const e = $('#cut'), h = HERO[k]; e._h = null; e.style.setProperty('--c', h.col); setHTML(e, `${ic('u:' + k + ':angry', 150)}<b>${h.skill}！</b>`); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); clearTimeout(cutT); cutT = setTimeout(() => e.classList.remove('go'), 950); tone(160, .3, 'sawtooth', .07, 900); };
