// 数值表：改平衡只需要改这个文件
const N = 26;                      // 地图格数
const HALL_MAX = 5;
const RES = { gold: '金币', juice: '魔晶', candy: '宝石' };

// cost/time/hp 都按等级 1..5 排列；cap = 王城每一级允许的数量
const GROW = [1, 2.5, 7, 16, 32], TGROW = [1, 3, 8, 18, 35];
const lv5 = (b, g) => g.map(m => Math.round(b * m));
const BUILD = {
  hall:   { name: '王城', size: 4, res: 'gold', cost: [0, 1200, 4000, 11000, 26000], time: [0, 30, 90, 240, 600], hp: [900, 1400, 2000, 2700, 3500], cap: [1,1,1,1,1], store: [1500, 3000, 6000, 12000, 20000], desc: '王国的心脏。升级后解锁新建筑，其他建筑等级不能超过它。' },
  mine:   { name: '金矿', size: 3, res: 'juice', cost: lv5(150, GROW), time: lv5(8, TGROW), hp: [300, 380, 480, 600, 740], cap: [1,2,2,3,3], rate: [60, 110, 180, 280, 400], makes: 'gold', desc: '矿工日夜开采金币，离线也在产出。' },
  press:  { name: '魔晶井', size: 3, res: 'gold', cost: lv5(150, GROW), time: lv5(8, TGROW), hp: [300, 380, 480, 600, 740], cap: [1,2,2,3,3], rate: [60, 110, 180, 280, 400], makes: 'juice', desc: '从地脉中凝聚魔晶，训练士兵全靠它。' },
  vault:  { name: '金库', size: 3, res: 'juice', cost: lv5(280, GROW), time: lv5(10, TGROW), hp: [420, 540, 700, 900, 1150], cap: [1,1,2,2,3], store: [1500, 3500, 7000, 13000, 22000], keeps: 'gold', desc: '提高金币的存放上限。' },
  jar:    { name: '魔晶塔', size: 3, res: 'gold', cost: lv5(280, GROW), time: lv5(10, TGROW), hp: [420, 540, 700, 900, 1150], cap: [1,1,2,2,3], store: [1500, 3500, 7000, 13000, 22000], keeps: 'juice', desc: '提高魔晶的存放上限。' },
  barracks:{ name: '兵营', size: 3, res: 'juice', cost: lv5(220, GROW), time: lv5(12, TGROW), hp: [360, 460, 600, 760, 950], cap: [1,1,1,1,1], desc: '训练士兵。每升一级解锁新兵种，并让全军攻击和生命提高 15%。' },
  camp:   { name: '军营', size: 4, res: 'juice', cost: lv5(250, GROW), time: lv5(12, TGROW), hp: [350, 450, 580, 720, 900], cap: [1,1,2,2,3], room: [20, 25, 30, 35, 40], desc: '士兵在这里待命。军营越大，能带的兵越多。' },
  sling:  { name: '城防火炮', size: 3, res: 'gold', cost: lv5(220, GROW), time: lv5(8, TGROW), hp: [420, 520, 660, 820, 1000], cap: [2,2,3,3,4], dmg: [9, 12, 16, 21, 27], every: .8, range: 7, hits: '地面', desc: '发射铁弹，结实耐打，但打不到天上的敌人。' },
  tower:  { name: '箭塔', size: 3, res: 'gold', cost: lv5(350, GROW), time: lv5(12, TGROW), hp: [380, 470, 590, 740, 920], cap: [1,2,2,3,4], dmg: [6, 8.5, 11.5, 15, 19], every: .6, range: 8, hits: '地面和空中', desc: '射程远，地面和空中的敌人都能打。' },
  mortar: { name: '龙焰炮', size: 3, res: 'gold', cost: lv5(700, GROW), time: lv5(20, TGROW), hp: [400, 500, 630, 780, 960], cap: [0,0,1,2,2], dmg: [24, 34, 46, 60, 76], every: 4, range: 9.5, min: 3, splash: 1.6, hits: '地面群体', desc: '龙焰覆盖一片，专治扎堆。贴得太近就打不到了。' },
  wall:   { name: '城墙', size: 1, res: 'gold', cost: [20, 60, 200, 600, 1400], time: [0,0,0,0,0], hp: [220, 380, 620, 950, 1400], cap: [24,44,64,84,104], desc: '挡住地面敌人的脚步，让防御塔多打一会儿。' },
  hut:    { name: '工匠铺', size: 2, res: 'gold', cost: [800, 0, 0, 0, 0], time: [10], hp: [250], cap: [2,2,3,3,4], max: 1, desc: '每间住一位小工匠，工匠越多，能同时开工的建筑越多。' },
  lantern:{ name: '英雄战旗', size: 1, res: 'gold', cost: [100], time: [0], hp: [50], cap: [6,8,10,12,14], max: 1, deco: true, desc: '没有战力，但能鼓舞士气。' },
};
for (const k in BUILD) BUILD[k].max ??= HALL_MAX;
const SHOP = { 资源: ['mine','press','vault','jar'], 军队: ['camp','barracks','hut'], 防御: ['sling','tower','mortar','wall'], 装饰: ['lantern'] };

// need = 兵营等级；prefer: any 就近 / def 防御优先 / wall 围墙优先
const TROOP = {
  sword:  { name: '王国剑士', need: 1, room: 1, cost: 10, time: 2, hp: 48, dmg: 9, every: 1, range: .7, speed: 2.1, prefer: 'any', desc: '王国的中坚力量，见什么砍什么。' },
  archer: { name: '游侠弓手', need: 1, room: 1, cost: 16, time: 3, hp: 24, dmg: 8, every: 1, range: 3.6, speed: 2.3, prefer: 'any', shot: 'arrow', desc: '隔着墙也能射，但是很怕挨打。' },
  giant:  { name: '重甲巨卫', need: 2, room: 5, cost: 80, time: 8, hp: 360, dmg: 24, every: 2, range: .9, speed: 1.3, prefer: 'def', desc: '一身重甲，扛着伤害去拆防御塔。' },
  bomber: { name: '矮人爆破手', need: 3, room: 2, cost: 45, time: 5, hp: 30, dmg: 42, every: 1, range: .8, speed: 2.7, prefer: 'wall', splash: 1.7, wallX: 14, desc: '抱着火药桶冲向城墙，一声巨响炸开缺口。' },
  mage:   { name: '大法师', need: 4, room: 4, cost: 95, time: 9, hp: 85, dmg: 44, every: 1.5, range: 3.2, speed: 1.8, prefer: 'any', splash: 1, shot: 'orb', desc: '法球落地炸一圈，火力惊人，身子骨脆。' },
  puffer: { name: '烈焰飞龙', need: 5, room: 5, cost: 130, time: 12, hp: 190, dmg: 62, every: 2.2, range: .5, speed: 1.4, prefer: 'def', splash: 1.2, fly: true, shot: 'bomb', desc: '从天上喷吐龙焰，城防火炮和龙焰炮打不到它。' },
  // 魔军：敌方来袭时使用
  imp:    { name: '骷髅兵', foe: true, room: 1, hp: 36, dmg: 7, every: 1, range: .7, speed: 2, prefer: 'any' },
  ogre:   { name: '魔将', foe: true, room: 5, hp: 210, dmg: 20, every: 2, range: .9, speed: 1.2, prefer: 'def' },
};
// 英雄：need = 通过第几关解锁；不占军营位置，阵亡后战斗结束会恢复
const HERO = {
  $ren:  { name: '雷恩', title: '炎刃', need: 0, hp: 300, dmg: 24, every: 1, range: .8, speed: 2.2, prefer: 'any', col: '#e8452f', skill: '烈焰斩', info: '挥出火焰巨剑，重创周围所有建筑。', desc: '王国最年轻的剑圣，脾气和他的剑一样烫。' },
  $eve:  { name: '伊芙', title: '霜月', need: 3, hp: 180, dmg: 24, every: 1, range: 4.2, speed: 2, prefer: 'any', shot: 'orb', col: '#3f9fe8', skill: '绝对零度', info: '冻结附近的防御塔，让它们 5 秒不能开火。', desc: '来自极北雪原的冰之巫女，话少，出手快。' },
  $gain: { name: '盖恩', title: '圣盾', need: 6, hp: 620, dmg: 20, every: 1.2, range: .8, speed: 1.8, prefer: 'def', col: '#e8a92e', skill: '圣光守护', info: '为全军恢复 45% 生命。', desc: '守护王城三十年的老骑士，从没退过一步。' },
  $yu:   { name: '夜莺', title: '影舞', need: 10, hp: 260, dmg: 30, every: .7, range: .8, speed: 3, prefer: 'def', col: '#8a4fd6', skill: '瞬影杀', info: '闪现到最近的防御塔旁，打出致命一击。', desc: '没人见过夜莺的真面目，见过的都倒下了。' },
  $balu: { name: '巴鲁', title: '雷霆', need: 15, hp: 540, dmg: 52, every: 1.4, range: .9, speed: 1.9, prefer: 'any', splash: 1.1, col: '#2f8fe8', skill: '万雷天降', info: '召来落雷，轰击最近的 5 座建筑。', desc: '山民的首领，据说他的锤子是从雷云里拔出来的。' },
};
for (const k in HERO) TROOP[k] = Object.assign(HERO[k], { hero: true, room: 0 });
const HEROES = Object.keys(HERO), HERO_MAX = 20, TEAM_MAX = 3, SKILL_CD = 14;
const heroMult = lv => 1 + .13 * (lv - 1), heroCost = lv => Math.round(180 * lv ** 1.55 / 10) * 10;

// 每日任务、签到、成就
const DAILY = [
  { t: '收取 5 次资源', key: 'collect', n: 5, r: { gold: 300, juice: 300 } }, { t: '训练 15 名士兵', key: 'trained', n: 15, r: { juice: 500 } },
  { t: '出征获胜 2 次', key: 'wins', n: 2, r: { gold: 600, candy: 2 } }, { t: '参加 1 次守城战', key: 'raids', n: 1, r: { gold: 400, candy: 1 } }, { t: '施放 5 次英雄技能', key: 'skills', n: 5, r: { candy: 2 } },
];
const SIGN = [{ gold: 500 }, { juice: 500 }, { candy: 5 }, { gold: 1500 }, { juice: 1500 }, { candy: 8 }, { gold: 3000, juice: 3000, candy: 10 }];
const ACHIEVE = [
  { name: '初露锋芒', t: '累计获得星星', key: 'stars', n: [5, 15, 30, 45, 60] }, { name: '练兵千日', t: '累计训练士兵', key: 'trained', n: [30, 100, 300, 800, 2000] },
  { name: '城池营造', t: '全部建筑等级之和', key: 'levels', n: [15, 40, 80, 140, 220] }, { name: '固若金汤', t: '守城成功次数', key: 'defended', n: [1, 5, 15, 40, 100] },
  { name: '英雄之路', t: '全部英雄等级之和', key: 'heroLv', n: [3, 10, 25, 50, 90] }, { name: '攻城专家', t: '累计摧毁建筑', key: 'razed', n: [20, 100, 300, 800, 2000] },
];
const TROOPS = Object.keys(TROOP).filter(k => !TROOP[k].foe && !TROOP[k].hero);

// 章节：每章 5 关，theme 对应 main.js 里的地貌配色
const CHAPTERS = [
  { name: '边境烽火', foe: 'imp', say: ['魔军越过边境，烽火一夜燃起。', '活人的王国，到此为止！', '只要还有一人握剑，就轮不到你们！'], hero: '$ren' },
  { name: '荒骨之地', foe: 'ogre', say: ['荒原上的骸骨，全都站了起来。', '你们也会成为我的士兵。', '那就先问问我手里的盾！'], hero: '$gain' },
  { name: '熔岩要塞', foe: 'ogre', say: ['群山裂开，熔岩里升起要塞。', '烈火会吞掉你们的王城！', '影子可不怕火。'], hero: '$yu' },
  { name: '魔王之城', foe: 'ogre', say: ['最后的城门，就在眼前。', '跪下吧，英雄们！', '这一锤，替所有人还给你！'], hero: '$balu' },
];
const STAGES = ['边境哨站','焦土村落','断桥关口','黑松林','骸骨领主','荒骨平原','白骨祭坛','蝎尾峡谷','亡者船坞','骨龙巢穴','熔岩裂谷','黑铁矿坑','焚风栈道','炎魔熔炉','赤焰要塞','暗影门廊','堕落圣殿','血月高塔','王座前庭','魔王之城'];
const SEED = [1, 2, 3, 4, 5, 6, 7, 18, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]; // 每关的地图种子
const stageP = i => i < 10 ? i + 1 : 10 + (i - 9) * .3;                 // 难度：决定建筑数量
const stageDef = i => i < 5 ? 1.1 : i < 10 ? 1.25 : 1.35 + (i - 9) * .11;  // 敌方防御塔攻击加成
const stageHp = i => i < 10 ? 1 : 1 + (i - 9) * .07;                    // 敌方建筑生命加成

const QUESTS = [
  { t: '点一下金矿或魔晶井，收取资源', key: 'collect', n: 1, r: { gold: 200, juice: 200 } },
  { t: '在建造里造一座箭塔', key: 'built_tower', n: 1, r: { gold: 200, candy: 2 } },
  { t: '训练 10 名士兵', key: 'trained', n: 10, r: { juice: 300 } },
  { t: '出征，打赢第 1 关「边境哨站」', key: 'stage', n: 1, r: { gold: 500, candy: 3 } },
  { t: '把雷恩升到 2 级', key: 'ren', n: 2, r: { gold: 400, juice: 400 } },
  { t: '把王城升到 2 级', key: 'hall', n: 2, r: { juice: 800, candy: 3 } },
  { t: '打赢第 3 关，迎接冰之巫女伊芙', key: 'stage', n: 3, r: { gold: 800, candy: 3 } },
  { t: '把兵营升到 2 级，解锁重甲巨卫', key: 'barracks', n: 2, r: { juice: 600 } },
  { t: '在守城战中守住一次', key: 'defended', n: 1, r: { gold: 800, candy: 4 } },
  { t: '击败骸骨领主，通过第 5 关', key: 'stage', n: 5, r: { gold: 1500, juice: 1500, candy: 5 } },
  { t: '把王城升到 3 级，解锁龙焰炮', key: 'hall', n: 3, r: { gold: 2000, juice: 2000 } },
  { t: '通过第 10 关，影舞夜莺加入', key: 'stage', n: 10, r: { candy: 20 } },
  { t: '通过第 15 关，雷霆巴鲁加入', key: 'stage', n: 15, r: { candy: 30 } },
  { t: '攻破魔王之城，通过第 20 关', key: 'stage', n: 20, r: { candy: 100 } },
];

const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// 生成敌方据点，p = 难度 1..10+
function enemyBase(p, seed) {
  const r = rng(seed * 7919 + 13), L = Math.min(5, 1 + Math.floor((p - 1) / 2.2)), out = [];
  const put = (type, x, y, lv = L) => out.push({ type, x, y, lv: Math.min(lv, BUILD[type].max) });
  const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  put('hall', 11, 11);
  const inner = shuf([[8,8],[15,8],[8,15],[15,15],[11,8],[8,11],[15,12],[12,15]]);
  const outer = shuf([[3,6],[3,11],[3,16],[20,7],[20,12],[20,17],[6,3],[11,3],[16,3],[7,20],[12,20],[17,20]]);
  const def = [...Array(1 + Math.floor(p * .42)).fill('sling'), ...Array(Math.floor(p * .45)).fill('tower'), ...Array(p > 4 ? Math.floor((p - 2) / 3) : 0).fill('mortar')];
  const eco = ['mine','press','vault','jar', ...(p > 2 ? ['mine','press'] : []), ...(p > 5 ? ['vault','jar'] : []), 'barracks'];
  def.forEach((d, i) => { const s = (i % 3 == 2 ? outer : inner).pop() || outer.pop(); s && put(d, ...s); });
  eco.forEach((d, i) => { const s = (i % 3 == 0 ? inner : outer).pop() || outer.pop() || inner.pop(); s && put(d, ...s); });
  if (p > 2) {
    const gate = p < 5 ? 3 : p < 7 ? 1 : 0, ring = [];
    for (let i = 7; i <= 18; i++) { ring.push([i, 7], [i, 18]); if (i > 7 && i < 18) ring.push([7, i], [18, i]); }
    const g = Array.from({ length: gate }, () => ring[r() * ring.length | 0]);
    for (const [x, y] of ring) if (!g.some(q => Math.abs(q[0] - x) + Math.abs(q[1] - y) < 2)) put('wall', x, y, Math.max(1, L - 1));
  }
  const loot = Math.round(260 * p ** 1.45 / 10) * 10;
  return { list: out, loot: { gold: loot, juice: loot }, lv: L };
}

// 守城战的来敌：h = 大屋等级。守村时防御塔有主场加成 RAID_DEF
const RAID_DEF = 1.6, raidMult = h => 1 + .15 * (h - 1);
function raidWaves(h) {
  const out = [], side = () => { const s = Math.random() * 4 | 0, k = 6 + Math.random() * 14; return [[k, .5], [k, N - .5], [.5, k], [N - .5, k]][s]; };
  for (let i = 0; i < 3; i++) { const [x, y] = side(); for (let j = 0; j < 2 + h * 2 + i; j++) out.push({ t: 1 + i * 11 + j * .4, k: 'imp', x, y }); if (h > 1 && i) for (let j = 0; j < Math.ceil(h / 2); j++) out.push({ t: 2 + i * 11 + j, k: 'ogre', x, y }); }
  return out.sort((a, b) => a.t - b.t);
}
