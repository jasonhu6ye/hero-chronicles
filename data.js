// 数值表：改平衡只需要改这个文件
const N = 26;                      // 地图格数
const HALL_MAX = 5;
const RES = { gold: '贝币', juice: '果浆', candy: '星糖' };

// cost/time/hp 都按等级 1..5 排列；cap = 部落大屋每一级允许的数量
const GROW = [1, 2.5, 7, 16, 32], TGROW = [1, 3, 8, 18, 35];
const lv5 = (b, g) => g.map(m => Math.round(b * m));
const BUILD = {
  hall:   { name: '部落大屋', size: 4, res: 'gold', cost: [0, 1200, 4000, 11000, 26000], time: [0, 30, 90, 240, 600], hp: [900, 1400, 2000, 2700, 3500], cap: [1,1,1,1,1], store: [1500, 3000, 6000, 12000, 20000], desc: '部落的心脏。升级后解锁新建筑，其他建筑等级不能超过它。' },
  mine:   { name: '贝壳井', size: 3, res: 'juice', cost: lv5(150, GROW), time: lv5(8, TGROW), hp: [300, 380, 480, 600, 740], cap: [1,2,2,3,3], rate: [60, 110, 180, 280, 400], makes: 'gold', desc: '井底的贝壳会自己冒上来，离线也在产出贝币。' },
  press:  { name: '果浆坊', size: 3, res: 'gold', cost: lv5(150, GROW), time: lv5(8, TGROW), hp: [300, 380, 480, 600, 740], cap: [1,2,2,3,3], rate: [60, 110, 180, 280, 400], makes: 'juice', desc: '把野莓榨成果浆，训练小兵全靠它。' },
  vault:  { name: '贝币罐', size: 3, res: 'juice', cost: lv5(280, GROW), time: lv5(10, TGROW), hp: [420, 540, 700, 900, 1150], cap: [1,1,2,2,3], store: [1500, 3500, 7000, 13000, 22000], keeps: 'gold', desc: '提高贝币的存放上限。' },
  jar:    { name: '果浆缸', size: 3, res: 'gold', cost: lv5(280, GROW), time: lv5(10, TGROW), hp: [420, 540, 700, 900, 1150], cap: [1,1,2,2,3], store: [1500, 3500, 7000, 13000, 22000], keeps: 'juice', desc: '提高果浆的存放上限。' },
  barracks:{ name: '练兵帐', size: 3, res: 'juice', cost: lv5(220, GROW), time: lv5(12, TGROW), hp: [360, 460, 600, 760, 950], cap: [1,1,1,1,1], desc: '训练小兵。每升一级解锁新兵种，并让全军攻击和生命提高 15%。' },
  camp:   { name: '篝火营地', size: 4, res: 'juice', cost: lv5(250, GROW), time: lv5(12, TGROW), hp: [350, 450, 580, 720, 900], cap: [1,1,2,2,3], room: [20, 25, 30, 35, 40], desc: '小兵们围着篝火待命。营地越大，能带的兵越多。' },
  sling:  { name: '弹弓塔', size: 3, res: 'gold', cost: lv5(220, GROW), time: lv5(8, TGROW), hp: [420, 520, 660, 820, 1000], cap: [2,2,3,3,4], dmg: [9, 12, 16, 21, 27], every: .8, range: 7, hits: '地面', desc: '发射大石子，结实耐打，但打不到天上的敌人。' },
  tower:  { name: '瞭望箭楼', size: 3, res: 'gold', cost: lv5(350, GROW), time: lv5(12, TGROW), hp: [380, 470, 590, 740, 920], cap: [1,2,2,3,4], dmg: [6, 8.5, 11.5, 15, 19], every: .6, range: 8, hits: '地面和空中', desc: '射程远，地面和空中的敌人都能打。' },
  mortar: { name: '爆竹炮', size: 3, res: 'gold', cost: lv5(700, GROW), time: lv5(20, TGROW), hp: [400, 500, 630, 780, 960], cap: [0,0,1,2,2], dmg: [24, 34, 46, 60, 76], every: 4, range: 9.5, min: 3, splash: 1.6, hits: '地面群体', desc: '一炮轰一片，专治扎堆。贴得太近就打不到了。' },
  wall:   { name: '石墩墙', size: 1, res: 'gold', cost: [20, 60, 200, 600, 1400], time: [0,0,0,0,0], hp: [220, 380, 620, 950, 1400], cap: [24,44,64,84,104], desc: '挡住地面敌人的脚步，让防御塔多打一会儿。' },
  hut:    { name: '工匠小屋', size: 2, res: 'gold', cost: [800, 0, 0, 0, 0], time: [10], hp: [250], cap: [2,2,3,3,4], max: 1, desc: '每间住一位小工匠，工匠越多，能同时开工的建筑越多。' },
  lantern:{ name: '团子灯笼', size: 1, res: 'gold', cost: [100], time: [0], hp: [50], cap: [6,8,10,12,14], max: 1, deco: true, desc: '没有用，但是很好看。' },
};
for (const k in BUILD) BUILD[k].max ??= HALL_MAX;
const SHOP = { 资源: ['mine','press','vault','jar'], 军队: ['camp','barracks','hut'], 防御: ['sling','tower','mortar','wall'], 装饰: ['lantern'] };

// need = 练兵帐等级；prefer: any 就近 / def 防御优先 / wall 围墙优先
const TROOP = {
  sword:  { name: '团子兵', need: 1, room: 1, cost: 10, time: 2, hp: 48, dmg: 9, every: 1, range: .7, speed: 2.1, prefer: 'any', desc: '便宜大碗的糯米勇士，见什么打什么。' },
  archer: { name: '竹箭手', need: 1, room: 1, cost: 16, time: 3, hp: 24, dmg: 8, every: 1, range: 3.6, speed: 2.3, prefer: 'any', shot: 'arrow', desc: '隔着墙也能射，但是很怕挨打。' },
  giant:  { name: '石墩墩', need: 2, room: 5, cost: 80, time: 8, hp: 360, dmg: 24, every: 2, range: .9, speed: 1.3, prefer: 'def', desc: '皮糙肉厚的大块头，专门去拆防御塔。' },
  bomber: { name: '爆爆仔', need: 3, room: 2, cost: 45, time: 5, hp: 30, dmg: 42, every: 1, range: .8, speed: 2.7, prefer: 'wall', splash: 1.7, wallX: 14, desc: '抱着爆竹冲向围墙，一声巨响炸开缺口。' },
  mage:   { name: '葫芦仙', need: 4, room: 4, cost: 95, time: 9, hp: 85, dmg: 44, every: 1.5, range: 3.2, speed: 1.8, prefer: 'any', splash: 1, shot: 'orb', desc: '法球落地炸一圈，火力惊人，身子骨脆。' },
  puffer: { name: '飞天河豚', need: 5, room: 5, cost: 130, time: 12, hp: 190, dmg: 62, every: 2.2, range: .5, speed: 1.4, prefer: 'def', splash: 1.2, fly: true, shot: 'bomb', desc: '飘在天上投弹，弹弓塔和爆竹炮拿它没办法。' },
  // 墨墨怪：敌方来袭时使用
  imp:    { name: '小墨怪', foe: true, room: 1, hp: 36, dmg: 7, every: 1, range: .7, speed: 2, prefer: 'any' },
  ogre:   { name: '大墨怪', foe: true, room: 5, hp: 210, dmg: 20, every: 2, range: .9, speed: 1.2, prefer: 'def' },
};
const TROOPS = Object.keys(TROOP).filter(k => !TROOP[k].foe);

const STAGES = ['小墨点浅滩','歪脖子营地','酱油湾','毛笔林','砚台山口','黑芝麻堡','卷轴古寨','墨鱼港','乌云城寨','墨大王的宫殿'];

const SEED = [1, 2, 3, 4, 5, 6, 7, 18, 9, 10]; // 每关的地图种子
const BOSS_DEF = 1.4;                          // 第 10 关防御塔加成

const QUESTS = [
  { t: '点一下贝壳井或果浆坊，收取资源', key: 'collect', n: 1, r: { gold: 200, juice: 200 } },
  { t: '在商店造一座瞭望箭楼', key: 'built_tower', n: 1, r: { gold: 200, candy: 2 } },
  { t: '训练 10 个小兵', key: 'trained', n: 10, r: { juice: 300 } },
  { t: '出征打赢第 1 关「小墨点浅滩」', key: 'stage', n: 1, r: { gold: 500, candy: 3 } },
  { t: '把部落大屋升到 2 级', key: 'hall', n: 2, r: { juice: 800, candy: 3 } },
  { t: '把练兵帐升到 2 级，解锁石墩墩', key: 'barracks', n: 2, r: { juice: 600 } },
  { t: '在守村战中守住一次', key: 'defended', n: 1, r: { gold: 800, candy: 4 } },
  { t: '打赢第 4 关「毛笔林」', key: 'stage', n: 4, r: { gold: 1500, juice: 1500, candy: 5 } },
  { t: '把部落大屋升到 3 级，解锁爆竹炮', key: 'hall', n: 3, r: { gold: 2000, juice: 2000 } },
  { t: '打败墨大王，通过第 10 关', key: 'stage', n: 10, r: { candy: 50 } },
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

// 守村战的来敌：h = 大屋等级。守村时防御塔有主场加成 RAID_DEF
const RAID_DEF = 1.6, raidMult = h => 1 + .15 * (h - 1);
function raidWaves(h) {
  const out = [], side = () => { const s = Math.random() * 4 | 0, k = 6 + Math.random() * 14; return [[k, .5], [k, N - .5], [.5, k], [N - .5, k]][s]; };
  for (let i = 0; i < 3; i++) { const [x, y] = side(); for (let j = 0; j < 2 + h * 2 + i; j++) out.push({ t: 1 + i * 11 + j * .4, k: 'imp', x, y }); if (h > 1 && i) for (let j = 0; j < Math.ceil(h / 2); j++) out.push({ t: 2 + i * 11 + j, k: 'ogre', x, y }); }
  return out.sort((a, b) => a.t - b.t);
}
