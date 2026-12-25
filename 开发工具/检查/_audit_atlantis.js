/* 亚特兰蒂斯（第二章）资源链体检：
   逐个回答"这个材料/图纸到底拿不拿得到"，以及"点位门槛是否可满足"。
   只读，不改游戏文件。 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '孤屿遗章-游戏 - 发布');
const DATA = fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8');
const {ITEMS,RECIPES,SCENES,LAOCHAO,TOWN,ENEMIES} =
  new Function(DATA + '; return {ITEMS,RECIPES,SCENES,LAOCHAO,TOWN,ENEMIES};')();

const ATL = SCENES.find(s => s.id === 'atlantis');

// ---- 收集"能拿到的东西"：点位产出 / 敌人掉落 / 商店 / 鱼人 ----
const sources = {};   // itemId -> [来源描述]
const add = (id, why) => {
  if (!id) return;
  const entries = sources[id] ||= [];
  if (!entries.includes(why)) entries.push(why);
};

for (const zk of Object.keys(ATL.zones)) {
  const z = ATL.zones[zk];
  for (const p of (z.points || [])) {
    for (const y of (p.yields || [])) add(y.id, `点位「${z.name}·${p.name}」`);
    for (const e of (p.enemies || [])) {
      const en = ENEMIES[e];
      if (en) for (const d of (en.drops || [])) add(d.id, `敌人「${en.name}」掉落（${z.name}·${p.name}）`);
    }
    for (const key of [p.guard || []].flat()) for (const d of ENEMIES[key]?.drops || []) add(d.id, '守卫「'+ENEMIES[key].name+'」掉落（'+z.name+'·'+p.name+'）');
    if (p.firstYield) add(p.firstYield.id, '首次收获「'+p.name+'」');
    if (p.dailyFirstYield) add(p.dailyFirstYield.id, '每日首次收获「'+p.name+'」');
    for (const d of Object.values(p.huntDrops||{}).flat()) add(d.id,'狩猎「'+p.name+'」');
    if (p.reward) for (const k in (p.reward.items || {})) add(k, `点位奖励「${p.name}」`);
  }
}
// 第一章也扫一遍（有些材料跨章节）
for (const sc of SCENES.filter(sc=>sc!==ATL)) {
  for (const z of [sc,...Object.values(sc.zones||{})]) for(const p of z.points||[]) {
    for (const y of p.yields||[]) add(y.id, '点位「'+sc.name+'·'+p.name+'」');
    for (const key of p.enemies||[]) for (const d of ENEMIES[key]?.drops||[]) add(d.id,'敌人「'+ENEMIES[key].name+'」掉落');
  }
}
const {G}=require('../../回归测试/helpers/engine').createEngine();
G.newGame('fisher','normal');
const fishDeals=G.fishmanDeals();
for(const d of fishDeals) add(d.item||d.relic,'神秘鱼人兑换');
for(const entry of LAOCHAO.sell) add(entry.id,'老潮商船');
for(const npc of Object.values(TOWN)) for(const entry of npc.sell||[]) add(entry.id,npc.name);
const ui=fs.readFileSync(path.join(ROOT,'js','ui.js'),'utf8');
const shop=ui.match(/const ATL_BUY\s*=\s*\[([\s\S]*?)\];/);
if(!shop) throw Error('未找到交易机货架，请核对实际数据');
for(const [,key] of shop[1].matchAll(/id:\s*'(\w+)'/g)) add(key,'遗失的交易机');
if(G.vendorDevice().price>0) add('anctDevice','遗失的交易机');

// ---- 亚特兰蒂斯相关物品：哪些是"深海材料" ----
const ATL_MATS = ['deepCoral', 'pearlGranule', 'sourceOre', 'anctDevice', 'energyCrystal', 'tideSteel', 'shipPlate', 'glowCrystal', 'deepCore', 'atlantisCore', 'sourceBar', 'coralBlade', 'coralArmor', 'sourceSpear', 'sourceArmor', 'thruster', 'diveSuit', 'diveSuit2', 'diveMask', 'lightWeak', 'lightStrong', 'goggles'];

console.log('========== 一、亚特兰蒂斯材料/装备的来源 ==========');
for (const id of ATL_MATS) {
  const it = ITEMS[id];
  if (!it) { console.log(`  ✗ ${id} —— 物品不存在！`); continue; }
  const src = sources[id] || [];
  // 配方产出也算来源
  const made = RECIPES.filter(r => r.out && r.out[id]);
  const mark = src.length || made.length ? 'ok ' : '✗  ';
  console.log(`  ${mark}${(it.name + '（' + id + '）').padEnd(22)} ${src.length ? src.join(' / ') : ''}${made.length ? ' [配方:' + made.map(m => m.name).join(',') + ']' : ''}`);
  if (!src.length && !made.length) console.log(`      ⚠ 没有任何来源！`);
}

console.log('\n========== 二、神秘鱼人交易项 ==========');
for (const d of fishDeals) console.log('  '+d.name, d.need);
const needIds = fishDeals.flatMap(d=>Object.keys(d.need));
console.log('  交易所需材料：' + [...new Set(needIds)].map(k => `${ITEMS[k].name}${sources[k] || RECIPES.some(r => r.out && r.out[k]) ? '✓' : '✗无来源'}`).join('、'));

console.log('\n========== 三、区域门槛（照明 / 潜水 / 工具）==========');
for (const zk of Object.keys(ATL.zones)) {
  const z = ATL.zones[zk];
  console.log(`  【${z.name}】needLight=${z.needLight === undefined ? '-' : z.needLight} needSuit=${z.needSuit === undefined ? '-' : z.needSuit}`);
  for (const p of (z.points || [])) {
    const n = p.need || {};
    console.log(`     · ${p.name.padEnd(10)} type=${String(p.type).padEnd(8)} need=${JSON.stringify(n)} daily=${p.daily === undefined ? '-' : p.daily}${p.needLight ? ' 点位照明='+p.needLight : ''}${p.needSuit ? ' 点位潜水='+p.needSuit : ''}${p.once ? ' once' : ''}${p.guard ? ' 守卫:' + (Array.isArray(p.guard) ? p.guard.join('/') : p.guard) : ''}`);
  }
}

console.log('\n========== 四、关键图纸来源 ==========');
for (const id of Object.keys(ITEMS).filter(k => ITEMS[k].cat === 'bp')) {
  const nm = ITEMS[id].name;
  const src = sources[id] || [];
  if (ITEMS[id].retired) { console.log('  已退役 '+nm); continue; }
  console.log(`  ${src.length ? 'ok ' : '✗  '}${(nm + '（' + id + '）').padEnd(24)} ${src.join(' / ') || '（未核实来源）'}`);
}
