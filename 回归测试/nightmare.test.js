/* Nightmare progression, real encounters, boss skills and transactional rewards; memory storage only. */
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const source=require('./helpers/runtime.js').logicFiles.map(f=>fs.readFileSync(path.join(__dirname,'../孤屿遗章-游戏 - 发布/js',f),'utf8')).join('\n');
let passed=0,failed=0;
function engine(store={}){
 const control={random:.99,fail:false,ending:null},math=Object.create(Math);math.random=()=>typeof control.random==='function'?control.random():control.random;
 const ls={getItem:k=>store[k]??null,setItem:(k,v)=>{if(control.fail && k==='guyuyizhang_meta'){control.fail=false;throw Error('quota');}store[k]=String(v);},removeItem:k=>delete store[k]};
 const e=new Function('localStorage','window','document','console','Math','setTimeout','clearTimeout',source+'\nreturn {G:Game,ENEMIES,SCENES,ITEMS};')(ls,{}, {cookie:''},{log(){},warn(){}},math,()=>1,()=>{});
 e.G.bind({onChange(){},onLog(){},onFight:(type,c)=>{if(type==='start'){control.starts=(control.starts||0)+1;control.storedFight=JSON.parse(store.guyuyizhang_save||'{}').combat?.enemy?.id;}},onOverlay:x=>control.overlay=x,onEnding:id=>control.ending=id,onSaveFail(){}});
 return {...e,control,store};
}
function fresh(){const e=engine();e.G.metaState().challengeUnlocked=true;e.G.newGame('fisher','nightmare');e.G.S().tut=null;e.G.S().capacity=999;return e;}
function check(name,fn){try{fn();passed++;console.log('OK '+name);}catch(e){failed++;console.error('FAIL '+name+'\n'+e.stack);}}
function win(e){const s=e.G.S();s.stats.hp=100;s.stats.stamina=999;e.G.addItem('steelSword',1,true);e.G.equip('steelSword');s.combat.dist=0;s.combat.round=1;s.combat.nightStun=0;s.combat.enemies.forEach(x=>{x.ehp=1;x.atk=0;x.spd=1;});e.control.random=0;e.G.fightAction('attack');}
check('新账号锁定两难度且拒绝开局不覆盖现有进度',()=>{const {G}=engine();assert.equal(G.difficultyUnlocked('legend'),false);assert.equal(G.difficultyUnlocked('nightmare'),false);G.newGame('fisher','normal');const s=G.S();assert.equal(G.newGame('fisher','nightmare').ok,false);assert.equal(G.S(),s);});
check('困难死亡与祭坛章节不解锁，完成真实结局解锁并保存',()=>{const e=engine(),g=e.G;g.newGame('fisher','hard');g.S().flags.ended_C=1;assert.equal(g.difficultyUnlocked('nightmare'),false);g.S().ending='D';assert.equal(g.difficultyUnlocked('nightmare'),false);g.S().ending=null;g.doEnding('endA');assert.equal(g.metaState().challengeUnlocked,true);g.metaReload();assert.equal(g.difficultyUnlocked('legend'),true);});
check('旧困难通关存档资格保留，旧传奇存档仍能载入',()=>{const e=engine();e.G.newGame('fisher','hard');e.G.S().flags.ended_B=1;e.G.save();const f=engine(e.store);assert.equal(f.G.difficultyUnlocked('nightmare'),true);f.G.newGame('fisher','legend');f.G.save();f.G.metaState().challengeUnlocked=false;f.store.guyuyizhang_meta=JSON.stringify(f.G.metaState());assert.equal(f.G.load(),true);assert.equal(f.G.S().difficulty,'legend');});
check('噩梦享受遗章且开局有正常三件套和资源',()=>{const e=engine(),g=e.G;g.metaState().challengeUnlocked=true;g.metaState().nodes={vital:3,pack:3,startG:3};g.newGame('fisher','nightmare');assert.equal(g.metaBonus().stamina,15);assert.equal(g.S().stats.stamina,g.maxStam());assert.equal(g.S().exp.gather,100);assert.equal(g.S().buildings.house,0);assert.equal(g.invCount('wood'),6);});
check('解锁天数、遭遇率边界和200天只选五六阶',()=>{const e=fresh();for(const [day,tier]of [[1,1],[19,1],[20,2],[40,3],[60,4],[80,5],[100,5],[119,5],[120,6],[200,6],[500,6]]){e.G.S().day=day;const n=e.G.nightmareInfo();assert.equal(n.maxTier,tier);assert.equal(n.moveChance,.05+Math.min(10,Math.floor(day/20))*.02);assert.equal(n.gatherChance,.03+Math.min(10,Math.floor(day/20))*.01);if(day>=200)assert.deepEqual(n.tiers,[5,6]);}});
check('不会抽出未解锁阶数，后期高阶权重增加',()=>{const e=fresh();e.G.S().scene='forest';for(const day of [1,20,60,100,120,200]){e.G.S().day=day;for(const r of [0,.02,.049]){e.control.random=r;assert.equal(e.G.nightmareEncounter('move'),true);assert.ok(e.G.S().combat.enemy.nightmare<=e.G.nightmareInfo().maxTier);if(day>=200)assert.ok(e.G.S().combat.enemy.nightmare>=5);e.G.S().combat=null;}}e.G.S().day=120;const a=e.G.nightmareInfo();e.G.S().day=180;const b=e.G.nightmareInfo();assert.ok(b.weights[5]/b.weights[0]>a.weights[5]/a.weights[0]);});
check('实际移动成功抵达并遭遇，不受普通拦路开关影响',()=>{const e=fresh(),g=e.G;g.S()._testNoAmbush=true;g.S().stats.stamina=999;e.control.random=0;g.travel('forest');assert.equal(g.S().scene,'forest');assert.ok(g.S().combat.enemy.nightmare);});
check('实际采集先战斗，胜后只结算一次采集并掉落魂魄',()=>{const e=fresh(),g=e.G;g.S().scene='forest';g.S().stats.stamina=999;g.addItem('axeStone',1,true);g.S().toolkit=['axeStone',null,null];const p=g.pointsOf().find(p=>p.type==='gather' && (!p.need || p.need.tool==='axe'));assert.ok(p);e.control.random=0;g.doPoint(p);assert.ok(g.S().combat.enemy.nightmare);const before=g.invCount('wood');win(e);assert.equal(g.S().combat,null);assert.ok(g.invCount('nightmareSoul')>=1 && g.invCount('nightmareSoul')<=4);assert.ok(g.invCount('wood')>before);});
check('解魂器模式限制及真实建造',()=>{const e=engine(),g=e.G;g.newGame('fisher','normal');for(const [id,n]of Object.entries({wood:8,stone:6,ironpart:2}))g.addItem(id,n,true);g.buildFurniture('soulSeparator');assert.equal(g.S().furniture.soulSeparator,undefined);g.metaState().challengeUnlocked=true;g.newGame('fisher','nightmare');for(const [id,n]of Object.entries({wood:8,stone:6,ironpart:2}))g.addItem(id,n,true);g.buildFurniture('soulSeparator');assert.equal(g.S().furniture.soulSeparator,true);});
check('分解批次概率与高级物资、独立钱包奖励',()=>{const e=fresh(),g=e.G;g.S().furniture.soulSeparator=true;g.addItem('nightmareSoul',3000,true);let soul=0,coins=0,rare=0;for(let i=0;i<30;i++){const r=g.separateSouls(100);assert.equal(r.ok,true);soul+=r.soul;coins+=r.coins;rare+=['ironingot','steelingot','mithrilingot','crystal'].reduce((n,id)=>n+(r.rewards[id] || 0),0);}assert.ok(soul>450&&soul<750);assert.ok(coins>45&&coins<140);assert.equal(rare,0);assert.equal(g.metaState().soul,soul);assert.equal(g.adCoinBalance(),coins);assert.equal(g.invCount('nightmareSoul'),0);});
check('分解满包物资直接超载，写盘失败整次回滚，非法数量不扣',()=>{const e=fresh(),g=e.G;g.S().furniture.soulSeparator=true;g.S().inv={nightmareSoul:100,ironSword:20};g.S().capacity=20;const old=g.exportCode();e.control.fail=true;assert.equal(g.separateSouls(10).ok,false);assert.equal(g.invCount('nightmareSoul'),100);assert.equal(g.adCoinBalance(),0);e.control.fail=false;assert.equal(g.separateSouls(0).ok,false);assert.equal(g.separateSouls(10).ok,true);assert.ok(g.capUsed()>g.capacity());assert.deepEqual(g.S().furnPending,{});assert.equal(g.importCode(old).ok,true);assert.equal(g.invCount('nightmareSoul'),90);});
check('首领入口需击败沉没之王，限深水圣殿且不限天数，兼容旧击杀记录',()=>{const e=fresh(),g=e.G,s=g.S();s.day=500;s.scene='atlantis';s.zone='sanctum';assert.equal(g.nightmareInfo().bossReady,false);assert.equal(g.challengeNightmareBoss().ok,false);s.flags.boss_sunkenKing=1;s.day=1;assert.equal(g.nightmareInfo().bossReady,true);s.scene='peak';assert.equal(g.challengeNightmareBoss().ok,false);s.scene='atlantis';s.zone='city';assert.equal(g.challengeNightmareBoss().ok,false);s.zone='sanctum';assert.equal(g.challengeNightmareBoss().ok,true);delete s.flags.boss_sunkenKing;s.killCount.sunkenKing=1;assert.equal(g.nightmareInfo().bossReady,true);g.save();assert.equal(g.load(),true);assert.equal(g.challengeNightmareBoss().ok,true);g.S().flags.ended_N=1;assert.equal(g.challengeNightmareBoss().ok,false);});
check('实际击败沉没之王后解锁噩梦首领入口',()=>{const e=fresh(),g=e.G,s=g.S();s.day=1;s.scene='atlantis';s.zone='sanctum';g.startFight(e.ENEMIES.sunkenKing,true);win(e);assert.equal(g.nightmareInfo().bossReady,true);assert.equal(g.challengeNightmareBoss().ok,true);});
check('用弓入场，源头还在逼近时不预告近身招式，贴身后恢复预告',()=>{
 const e=fresh(),g=e.G,s=g.S();s.scene='atlantis';s.zone='sanctum';
 g.addItem('bow',1,true);g.addItem('arrow',10,true);g.equip('bow');
 e.control.random=.25;g.startFight(e.ENEMIES.nightmareBoss,true);
 const c=s.combat;
 assert.equal(c.battleGrid.player.depth,0);
 g.fightAction('attack');assert.equal(c.round,2);
 assert.ok(!c.log.some(t=>t.includes('当心它的恐吓！')));
 assert.ok(c.log.some(t=>t.includes('你拉弓射箭，命中噩梦之源')));
 g.fightAction('attack');assert.equal(c.round,3);
 assert.ok(c.log.some(t=>t.includes('当心它的晕眩！')));
});
check('首领恐吓晕眩可防御，分裂上限',()=>{const e=fresh(),g=e.G,s=g.S();s.scene='atlantis';s.zone='sanctum';s.flags.boss_sunkenKing=1;g.addItem('woodShield',1,true);g.equip('woodShield');g.startFight(e.ENEMIES.nightmareBoss,true);s.stats.stamina=999;const c=s.combat;c.dist=0;const b=c.enemies[0];b.atk=0;b.spd=10;s.stats.spirit=100;c.round=2;g.fightAction('defend');assert.equal(s.stats.spirit,100);c.round=3;g.fightAction('defend');assert.equal(c.nightStun||0,0);c.round=4;g.fightAction('defend');assert.equal(c.enemies.length,2);c.round=8;g.fightAction('defend');assert.equal(c.enemies.length,3);c.round=12;g.fightAction('defend');assert.equal(c.enemies.length,3);});
check('首领恐吓和晕眩真正生效，胜利结算唯一噩梦结局',()=>{const e=fresh(),g=e.G,s=g.S();s.day=120;s.scene='peak';g.addItem('woodShield',1,true);g.equip('woodShield');g.startFight(e.ENEMIES.nightmareBoss,true);s.stats.stamina=999;g.S().combat.dist=0;const b=s.combat.enemies[0];b.atk=0;b.spd=10;s.combat.round=2;g.fightAction('defend');s.combat.round=2;b._nightSkillRound=null;g.fightAction('attack');assert.ok(s.statuses.fear>0);s.combat.round=3;g.fightAction('attack');assert.equal(s.combat.nightStun,1);win(e);assert.equal(g.S().ending,'N');assert.equal(e.control.ending,'N');assert.equal(g.metaState().runs,1);assert.equal(g.nightmareInfo().active,false);});
check('读旧码不会重新锁定已经通关解锁的挑战',()=>{const e=engine(),g=e.G;g.newGame('fisher','normal');const old=g.exportCode();g.newGame('fisher','hard');g.doEnding('endA');assert.equal(g.importCode(old).ok,true);assert.equal(g.difficultyUnlocked('nightmare'),true);g.newGame('fisher','nightmare');assert.equal(g.S().difficulty,'nightmare');});
check('采集梦魇中途保存重载后仍可完成一次采集',()=>{const e=fresh(),g=e.G;g.S().scene='forest';g.S().stats.stamina=999;g.addItem('axeStone',1,true);g.S().toolkit=['axeStone',null,null];const p=g.pointsOf().find(p=>p.type==='gather'&&p.need?.tool==='axe');e.control.random=0;g.doPoint(p);assert.ok(g.S().combat);g.save();assert.equal(g.load(),true);const before=g.invCount('wood');win(e);assert.equal(g.S().combat,null);assert.ok(g.invCount('wood')>before);assert.equal(g.S().nightmareHarvest,null);});
check('山顶玄铁连续遇到梦魇和鹰，读档后不追加雪豹，只收一次料磨一次镐',()=>{
  const e=fresh(),g=e.G,s=g.S();
  s.scene='peak';s.day=10;s.minute=600;s.stats.stamina=170;s.weather='sun';
  g.addItem('pickSteel',1,true);s.toolkit=['pickSteel',null,null];e.control.random=0;
  const p=g.pointsOf().find(p=>p.id==='peak_blackiron'),due=s.minute+g.pointMinutes(p),wear=g.durOf('pickSteel');
  g.doPoint(p);assert.ok(s.combat.enemy.nightmare);win(e);assert.equal(s.combat.enemy.id,'eagle');
  assert.equal(g.durOf('pickSteel'),wear);assert.equal(g.invCount('blackiron'),0);assert.equal(s.minute,600);
  assert.ok(g.save().ok);assert.ok(g.load());win(e);
  const settled=()=>{
    assert.ok(!g.S().combat);assert.equal(g.S().minute,due);
    assert.equal(g.durOf('pickSteel'),wear-1);assert.equal(g.invCount('blackiron'),1);
    assert.equal(g.S().pointUses.peak_blackiron,1);
  };
  settled();assert.ok(g.load());settled();
});
check('采集先遇梦魇再遇守卫，胜利后不会在两者之间反复切换',()=>{
  const e=fresh(),g=e.G,s=g.S();
  s.scene='atlantis';s.zone='shipwreck';s.day=7;s.minute=600;s.stats.stamina=125;
  g.addItem('lightStrong',1,true);e.control.random=0;
  g.doPoint(g.pointsOf().find(p=>p.id==='atl_cabin'));
  assert.ok(s.combat.enemy.nightmare);
  win(e);assert.equal(s.combat.enemy.id,'deepGuard');
  assert.equal(s.pointUses.atl_cabin,undefined);
  assert.ok(g.save().ok);assert.ok(g.load());
  win(e);
  assert.equal(g.S().combat?.enemy?.id,undefined);
  assert.equal(g.S().pointUses.atl_cabin,1);
  assert.equal(g.invCount('anctDevice'),1);
});
check('旧档的梦魇采集只在对应梦魇战胜利后结算，不得串到普通战斗',()=>{
  for(const id of ['nightmare1','boar']){
    const e=fresh(),g=e.G,s=g.S();
    s.scene='forest';s.zone=null;s.stats.stamina=120;
    g.addItem('axeStone',1,true);s.toolkit=['axeStone',null,null];
    g.startFight(e.ENEMIES[id],true);
    s.nightmareHarvest={id:'forest_tree',scene:'forest',zone:null};
    assert.ok(g.save().ok);
    const restored=engine(e.store);
    assert.ok(restored.G.load());
    const before=restored.G.invCount('wood');
    win(restored);
    const current=restored.G.S();
    assert.equal(current.nightmareHarvest,null);
    assert.equal(restored.G.invCount('wood')>before,id==='nightmare1');
    assert.equal(current.pointUses.forest_tree||0,id==='nightmare1'?1:0);
  }
});
check('同阶噩梦和普通敌人固定困难1.3倍，不叠加天数倍率',()=>{const e=fresh(),g=e.G;for(const day of [1,20,120,200,500]){g.S().day=day;for(const id of ['nightmare1','nightmare6','nightmareBoss','wolf']){const en=e.ENEMIES[id];g.startFight(en,true);assert.equal(g.S().combat.enemies[0].emax,Math.round(en.hp*1.3));assert.equal(g.S().combat.enemies[0].atk,Math.round(en.atk*1.3));}}});
check('首领不生成通用意图，残像仍能掩护，旧首领意图清除',()=>{const e=fresh(),g=e.G;g.addItem('woodShield',1,true);g.equip('woodShield');g.startFight(e.ENEMIES.nightmareBoss,true);const c=g.S().combat,b=c.enemies[0];c.dist=0;g.S().stats.hp=10000;g.S().stats.stamina=10000;b.atk=0;const m={...b,id:'nightmareEcho',name:'残像',isBoss:false,ehp:100,emax:100,traits:[],intent:'cover',cover:0,heavy:0,charged:0};c.enemies.push(m);e.control.random=.25;for(const intent of ['cover','charge','heavy']){b.intent=intent;b.charged=1;b.cover=1;c.round=1;g.fightAction('defend');assert.equal(b.intent,null);assert.equal(b.cover,0);assert.equal(b.charged,0);assert.equal(m.intent,'cover');assert.equal(m.cover,1);}});
check('三级魂魄按梦魇阶数掉落，保持旧一阶ID',()=>{const e=fresh();for(let i=1;i<=6;i++)assert.equal(e.ENEMIES['nightmare'+i].drops[0].id,i<=2?'nightmareSoul':i<=4?'nightmareSoul2':'nightmareSoul3');assert.ok(e.ITEMS.nightmareSoul);});
check('汲取限制与六次封顶、重复方向、精确加成',()=>{const e=fresh(),g=e.G;assert.equal(g.infuseNightmare('nightmareSoul','hard').ok,false);g.S().furniture.nightmareExtractor=true;assert.equal(g.infuseNightmare('nightmareSoul','hard').ok,false);for(const id of ['nightmareSoul','nightmareSoul2','nightmareSoul3'])g.addItem(id,90,true);for(const [id,choice]of [['nightmareSoul','hard'],['nightmareSoul2','blade'],['nightmareSoul3','agile']]){for(let i=0;i<2;i++)assert.equal(g.infuseNightmare(id,choice).ok,true);assert.equal(g.invCount(id),30);assert.equal(g.infuseNightmare(id,'blade').ok,false);assert.equal(g.invCount(id),30);}assert.deepEqual(g.nightmareInfusionBonus(),{def:2,atk:4,dodge:.1});assert.equal(g.infuseNightmare('wood','hard').ok,false);assert.equal(g.infuseNightmare('nightmareSoul','unknown').ok,false);g.S().scene='forest';assert.equal(g.infuseNightmare('nightmareSoul','hard').ok,false);});
check('强化写盘失败回滚，保存重载保留，回档允许撤销',()=>{const e=fresh(),g=e.G;g.S().furniture.nightmareExtractor=true;g.addItem('nightmareSoul',60,true);const old=g.exportCode();e.control.fail=true;assert.equal(g.infuseNightmare('nightmareSoul','blade').ok,false);assert.equal(g.invCount('nightmareSoul'),60);assert.equal(g.nightmareInfusionBonus().atk,0);assert.equal(g.infuseNightmare('nightmareSoul','blade').ok,true);assert.equal(g.load(),true);assert.equal(g.nightmareInfusionBonus().atk,2);assert.equal(g.importCode(old).ok,true);assert.equal(g.nightmareInfusionBonus().atk,0);assert.equal(g.invCount('nightmareSoul'),60);});

function prepareShield(level,offhand) {
  const e=fresh(),g=e.G,s=g.S();
  s.exp.combat=5000;s.skill.combat=4;s.skillPicks.combat=['atk','atk','atk','atk'];
  g.addItem('steelShield',2,true);g.addItem('ironDagger',2,true);
  for(let i=0;i<level;i++)assert.ok(g.skillNodeLearn('combat','f_shield').ok);
  if(offhand!==null)assert.ok(g.equipToSlot('ironDagger','weapon',0).ok);
  if(offhand)assert.ok(g.equipToSlot(offhand,'weapon2',1).ok);
  return e;
}
function firstStrike(e,roll) {
  const g=e.G,s=g.S();
  g.startFight(e.ENEMIES.nightmare1,true);
  const c=s.combat;c.dist=0;c.round=1;c.accE=1;c.enemies[0].intent=null;
  c.enemies[0].ehp=c.enemies[0].emax=999;
  s.stats.hp=100;s.stats.stamina=999;e.control.random=roll;
  g.fightAction('attack');
  return g.takeCombatEvents(c).map(evt=>evt.type);
}
check('双匕首吸血按实际伤害的 25% / 35% 结算，读档保留等级，持盾不吸血',()=>{
  for(const [lv,off,rate] of [[0,'ironDagger',0],[1,'ironDagger',.25],[2,'ironDagger',.35],[2,'steelShield',0]]){
    const e=prepareShield(0,off),g=e.G;
    for(let i=0;i<lv;i++)assert.ok(g.skillNodeLearn('combat','f_vamp').ok);
    assert.ok(g.save().ok);assert.ok(g.load());
    const s=g.S();
    g.startFight(e.ENEMIES.nightmare1,true);
    const c=s.combat;c.dist=0;c.round=1;c.accE=1;c.enemies[0].intent=null;
    c.enemies[0].ehp=c.enemies[0].emax=999;
    s.stats.hp=50;s.stats.stamina=999;e.control.random=.32;
    g.fightAction('attack');
    const damage=999-c.enemies[0].ehp;
    const events=g.takeCombatEvents(c);
    const taken=events.filter(v=>v.type==='taken').reduce((total,hit)=>total+hit.value,0);
    assert.ok(damage>0 && taken>0,JSON.stringify(events));
    assert.equal(s.stats.hp,50+Math.round(damage*rate)-taken);
    const heals=c.log.filter(line=>line.includes('【嗜血狂刀】'));
    assert.equal(heals.length,rate>0?1:0);
    if(rate>0)assert.ok(heals[0].includes('回复 '+Math.round(damage*rate)+' 点生命'));
  }
});
check('嗜血狂刀二级不改变复仇上限，攒满三层后读档，下一击只结算一次',()=>{
  const e=prepareShield(0,'ironDagger'),g=e.G;
  for(const id of ['f_vamp','f_vamp','f_revenge'])assert.ok(g.skillNodeLearn('combat',id).ok);
  firstStrike(e,.99);
  let c=g.S().combat;
  for(let i=1;i<=5;i++){
    assert.equal(c.revenge,Math.min(i,3));
    if(i===5)break;
    c.accE=1;c.round=1;c.enemies[0].intent=null;g.S().stats.hp=100;
    g.fightAction('attack');g.takeCombatEvents(c);
  }
  assert.ok(g.save().ok);assert.ok(g.load());c=g.S().combat;
  assert.equal(c.revenge,3);
  const before=c.enemies[0].ehp;
  c.accE=1;c.round=1;c.enemies[0].intent=null;g.S().stats.hp=100;e.control.random=.32;
  g.fightAction('attack');
  const types=g.takeCombatEvents(c).map(evt=>evt.type);
  assert.ok(types.includes('hit'));
  assert.equal(before-c.enemies[0].ehp,Math.round(15*(1+.2*3)));
  assert.equal(c.revenge,types.filter(t=>t==='taken').length);
});
check('盾留在包里时，空手、双匕首和换下盾牌都不能靠盾墙格挡',()=>{
  for(const hand of [null,'ironDagger','steelShield']){
    const e=prepareShield(hand==='ironDagger'?1:2,hand),g=e.G;
    if(hand==='steelShield')assert.ok(g.equipToSlot('ironDagger','weapon2',1).ok);
    assert.equal(g.charStats().block,0);
    const hits=firstStrike(e,.01);
    assert.ok(!hits.includes('guard') && hits.includes('taken'),String(hand)+' '+JSON.stringify(hits));
    assert.deepEqual(g.S().toolDurs.steelShield,[110,110]);
  }
});
check('装备钢盾时，面板和实战都按 30%、45%、50% 结算，读档不叠加',()=>{
  for(const [lv,percent] of [[0,30],[1,45],[2,50]]){
    for(const [offset,expected] of [[-.001,'guard'],[.001,'taken']]){
      const e=prepareShield(lv,'steelShield'),g=e.G;
      assert.ok(g.save().ok);assert.ok(g.load());
      assert.equal(g.charStats().block,percent);
      const hits=firstStrike(e,percent/100+offset);
      assert.ok(hits.includes(expected),lv+' '+JSON.stringify(hits));
    }
  }
});
check('受击只磨损拿在手里的盾和穿在身上的甲，备用件不动',()=>{
  const e=prepareShield(0,'steelShield'),s=e.G.S();
  e.G.addItem('grassArmor',2,true);assert.ok(e.G.equipToSlot('grassArmor','armor',1).ok);
  s.toolDurs.steelShield[0]=7;s.toolDurs.grassArmor[0]=4;
  assert.ok(firstStrike(e,.99).includes('taken'));
  assert.deepEqual(s.toolDurs.steelShield,[7,109]);assert.deepEqual(s.toolDurs.grassArmor,[4,39]);
});
check('副手盾破损会卸下，不自动拿备用盾或把主手武器重复装进副手',()=>{
  const e=prepareShield(2,'steelShield'),s=e.G.S();
  s.toolDurs.steelShield[1]=1;
  assert.ok(firstStrike(e,.99).includes('taken'));
  assert.deepEqual(s.toolDurs.steelShield,[110]);assert.equal(s.equipment.weapon2,null);
  assert.equal(e.G.charStats().block,0);
});
check('格挡先于所有闪避，格挡成功不抽闪避随机数',()=>{const e=fresh(),g=e.G;g.addItem('steelShield',1,true);g.equip('steelShield');g.S().nightmareInfusions={nightmareSoul:['agile','agile']};g.startFight(e.ENEMIES.nightmare1,true);g.S().combat.dist=0;g.S().combat.round=1;g.S().combat.accE=1;g.S().combat.enemies[0].intent=null;g.S().stats.hp=100;g.S().stats.stamina=999;e.control.random=0;g.fightAction('defend');assert.equal(g.S().stats.hp,100);const ev=g.takeCombatEvents(g.S().combat);assert.ok(ev.some(x=>x.type==='guard'));assert.ok(!ev.some(x=>x.type==='dodge'));});
check('汲取强化接入实际攻击防御与未格挡闪避',()=>{const e=fresh(),g=e.G;g.addItem('steelSword',1,true);g.equip('steelSword');const before=g.charStats();g.S().nightmareInfusions={nightmareSoul:['blade','hard'],nightmareSoul2:['agile','agile']};const after=g.charStats();assert.equal(after.c-before.c,2);assert.equal(after.def-before.def,1);g.addItem('steelShield',1,true);g.equip('steelShield');g.startFight(e.ENEMIES.nightmare1,true);const c=g.S().combat;c.dist=0;c.accE=1;c.enemies[0].intent=null;g.S().stats.hp=100;g.S().stats.stamina=999;let rolls=0;e.control.random=()=>++rolls===1?.99:0;g.fightAction('defend');const events=g.takeCombatEvents(c);assert.ok(!events.some(x=>x.type==='guard'));assert.ok(events.some(x=>x.type==='dodge'));assert.equal(g.S().stats.hp,100);});
check('汲取仪实际建造扣昂贵材料，占位并保留长行动确认',()=>{const e=fresh(),g=e.G,s=g.S();s.buildings.house=3;const mats={plank:16,steelingot:12,mithrilingot:6,energyCrystal:4,anctDevice:4};for(const [id,n]of Object.entries(mats))g.addItem(id,n,true);const used=g.furnitureUsed();g.buildFurniture('nightmareExtractor');assert.equal(s.furniture.nightmareExtractor,undefined);assert.ok(e.control.overlay);e.control.overlay.choices[0].ok();assert.equal(g.S().furniture.nightmareExtractor,true);assert.equal(g.furnitureUsed(),used+1);for(const id of Object.keys(mats))assert.equal(g.invCount(id),0);});

check('旧档不追扣。营地、居住区和修好的休息处始终安全，满值出门才遇敌',()=>{
 const e=fresh(),g=e.G,s=g.S();delete s.nightmare;
 for(let i=0;i<3;i++){assert.equal(g.nightmareInfo().heat,0);assert.equal(g.nightmareEncounter('move'),false);}
 assert.equal(s.nightmare,undefined);
 s.nightmare={consumed:3,watch:{heat:1000}};e.control.random=.999;
 for(const [scene,zone] of [['camp',null],['shore','saltTown'],['atlantis','habitat'],['atlantis','ch3Camp']]){
  Object.assign(s,{scene,zone});assert.equal(g.nightmareForecast('move').chance,0);assert.equal(g.nightmareEncounter('move'),false);
 }
 s.scene='forest';s.zone=null;
 assert.equal(g.nightmareForecast('gather').chance,1);assert.equal(g.nightmareEncounter('gather'),true);
 win(e);assert.equal(g.nightmareInfo().heat,0);assert.equal(g.nightmareInfo().found,1);assert.equal(s.nightmare.consumed,3);
 e.control.random=0;
 for(const n of [2,1]){assert.equal(g.nightmareInfo().grace,n);assert.equal(g.nightmareEncounter('move'),false);}
 assert.equal(g.nightmareEncounter('move'),true);
});
check('每日变化可重放，每六天遇齐六种，没有连续重复。受伤、饥饿和天气对预报有实际影响',()=>{
 const e=fresh(),g=e.G,s=g.S();s.scene='forest';s.weather='sun';s.minute=750;
 let last=-1,expect=0;
 for(let week=0;week<12;week++){
  const seen=new Set();
  for(let i=1;i<=6;i++){
   s.day=i+6*week;const n=g.nightmareInfo();
   assert.equal(n.omen,expect);assert.notEqual(n.omen,last);last=n.omen;expect=n.tomorrow;seen.add(n.omen);
   const a=g.nightmareForecast('move'),rain=g.nightmareForecast('move',{minute:1380});assert.ok(rain.delta>=a.delta);
   if(n.omen===3){
    s.stats.hunger=39;assert.ok(g.nightmareForecast('move').delta>a.delta);s.stats.hunger=90;
   }
  }assert.equal(seen.size,6);
 }
 assert.ok(g.save().ok);const h=engine(e.store).G;assert.ok(h.load());assert.equal(h.nightmareInfo().omen,last);
});
check('连续 240 天有多种排法，轮首不撞上一轮末日，不消耗玩法随机流',()=>{
 const e=fresh(),g=e.G,s=g.S();s._runId='island-years';e.control.random=()=>{throw Error('手记改变了玩法随机流')};
 const walks=new Set();let last=-1;
 for(let n=0;n<40;n++){
  const week=[];
  for(let i=0;i<6;i++){
   s.day=1+6*n+i;
   const entry=g.nightmareInfo();
   assert.notEqual(entry.omen,last);
   if(s.day===1)assert.equal(entry.omen,0);
   assert.equal(entry.omen,g.nightmareInfo().omen);
   week.push(entry.omen);last=entry.omen;
  }
  assert.equal(new Set(week).size,6);
  walks.add(week.join(''));
 }
 assert.ok(walks.size>30);
});
check('按日做一次准备。写盘失败不能扣料，读档不能重做，响片恰好挡两步',()=>{
 const e=fresh(),g=e.G;
 for(const [id,n] of Object.entries({branch:4,flint:2,herb:2,charcoal:1}))g.addItem(id,n,true);
 assert.equal(g.nightOption('bell').ok,true);
 const count=g.invCount('branch');e.control.fail=true;
 assert.equal(g.nightPrepare('bell').ok,false);assert.equal(g.invCount('branch'),count);assert.equal(g.nightmareInfo().quiet,0);
 assert.equal(g.nightPrepare('bell').ok,true);assert.equal(g.invCount('branch'),count-2);assert.equal(g.nightmareInfo().quiet,2);
 assert.ok(g.load());assert.equal(g.nightPrepare('ward').ok,false);
 assert.equal(g.nightmareEncounter('move'),false);assert.equal(g.nightmareInfo().quiet,2);
 g.S().scene='cave';e.control.random=0;
 assert.equal(g.nightmareEncounter('move'),false);assert.equal(g.nightmareEncounter('gather'),false);
 assert.equal(g.nightmareEncounter('move'),true);assert.equal(g.nightPrepare('bell').ok,false);
});
check('第 200 天后可用一份诱饵挑战早期梦魇，存档不会重复扣料或重开',()=>{
 const e=fresh(),g=e.G;g.addItem('fish',2,true);g.S().day=250;
 const before=g.invCount('fish');
 assert.equal(g.nightPrepare('bait',1).ok,false);
 g.S().scene='river';
 for(const tier of [0,7,'1',false,NaN])assert.equal(g.nightPrepare('bait',tier).ok,false);
 e.control.fail=true;
 assert.equal(g.nightPrepare('bait',1).ok,false);assert.equal(g.invCount('fish'),before);
 assert.ok(!g.S().combat&&!g.nightmareInfo().baitDay&&!e.control.starts);
 assert.equal(g.nightPrepare('bait',1).ok,true);assert.equal(g.invCount('fish'),before-1);
 assert.equal(e.control.starts,1);assert.equal(e.control.storedFight,'nightmare1');
 assert.equal(g.S().combat.enemy.id,'nightmare1');assert.ok(g.load());win(e);
 assert.equal(g.nightPrepare('bait',2).ok,false);assert.equal(g.invCount('fish'),before-1);
});
check('噩梦整夜失眠和添柴的实际恢复与预报一致，小睡不消耗余火',()=>{
 for(const fire of [false,true]){
  const e=fresh(),g=e.G;g.S().buildings.fire=1;g.S().nightmare={watch:{heat:84}};
  if(fire){g.addItem('wood',5,true);g.addItem('thatch',5,true);assert.equal(g.nightPrepare('fire').ok,true);}
  g.S().minute=18*60;g.S().stats.stamina=10;
  const nap=g.sleepForecast('nap');assert.equal(nap.night.relief,0);assert.equal(nap.night.useFire,false);
  const preview=g.sleepForecast('normal');assert.equal(preview.night.staminaLoss,fire?0:9);
  assert.equal(preview.night.relief,fire?54:20);
  g.sleep('normal');assert.equal(g.S().stats.stamina,10+preview.sta);
  assert.equal(g.nightmareInfo().heat,84-preview.night.relief);
  assert.equal(g.nightmareInfo().hearth,false);assert.equal(g.nightmareInfo().grace,fire?1:0);
 }
});
check('篝火从零级可用。拆掉篝火不允许添柴，也不会得到火边休息的收益',()=>{
 for(const level of [-1,0,1,2]){
  const e=fresh(),g=e.G,s=g.S();s.buildings.fire=level;s.minute=20*60;s.nightmare={watch:{heat:72}};
  for(const id of ['wood','thatch'])g.addItem(id,4,true);
  const n=g.invCount('wood');
  assert.equal(g.nightOption('fire').ok,level>=0,'fire '+level);
  assert.equal(g.sleepForecast('normal').night.relief,level<0?8:20);
  assert.equal(g.nightPrepare('fire').ok,level>=0);
  assert.equal(g.invCount('wood'),n-(level<0?0:2));
  assert.equal(g.sleepForecast('normal').night.relief,level<0?8:54);
 }
});
check('旧档深海守卫的击杀进度算入四阶，纯靠天数开高阶不会跳过深海故事',()=>{
 const e=fresh(),g=e.G,s=g.S();
 s.killCount.deepGuard=1;
 assert.equal(g.nightmareInfo().maxTier,4);
 delete s.killCount.deepGuard;s.day=201;
 assert.equal(g.nightmareInfo().atDepth,false);
 s.atlantis={visited:1};assert.equal(g.nightmareInfo().atDepth,true);
});
function marked(e,t){
 const g=e.G,s=g.S();s.scene='forest';s.stats.hp=100;s.stats.stamina=140;
 g.startFight(e.ENEMIES['nightmare'+t],true);
 s.combat.enemies[0].atk=0;
 g.fightAction('move','left');
 assert.equal(s.combat.nightSign.t,t);assert.equal(s.combat.round,2);
}
check('六种落点不同，读档不会重瞄。走出红格会反伤，硬扛只结算一次',()=>{
 const shapes=new Set();
 for(let i=1;i<=6;i++){
  const e=fresh(),g=e.G;marked(e,i);
  const a=g.S().combat.nightSign;shapes.add(a.cells.join());
  assert.ok(g.save().ok);const f=engine(e.store);assert.ok(f.G.load());
  assert.deepEqual(f.G.S().combat.nightSign,a);const s=f.G.S(),enemy=s.combat.enemies[0],before=enemy.ehp,hp=s.stats.hp;
  f.G.fightAction('move',i===3?'back':'right');
  assert.ok(enemy.ehp<before);assert.equal(s.stats.hp,hp);
  const ox=g.S().stats.hp;g.S().combat.accE=2;
  g.fightAction('attack');assert.equal(ox-g.S().stats.hp,[0,3,5,7,8,11,16][i]);assert.equal(g.S().combat.round,3);
 }
 assert.equal(shapes.size,6);
});
check('护符只在站在印记里挨打时消耗。首领跨相后可借三条见闻躲过一击',()=>{
 const e=fresh(),g=e.G;
 g.addItem('herb',3,true);g.addItem('charcoal',1,true);assert.equal(g.nightPrepare('ward').ok,true);
 marked(e,3);const hp=g.S().stats.hp;g.fightAction('attack');assert.equal(g.nightmareInfo().ward,false);assert.equal(g.S().stats.hp,hp);
 const f=fresh(),h=f.G,s=h.S();s.nightmare={watch:{notes:7}};
 h.startFight(f.ENEMIES.nightmareBoss,true);const c=s.combat,b=c.enemies[0];
 assert.equal(c.nightPhase,1);b.atk=0;b.ehp=Math.floor(b.emax*.55);
 h.fightAction('move','back');assert.equal(c.nightPhase,2);assert.equal(c.nightSign.t,2);
 b.ehp=Math.floor(b.emax*.28);h.fightAction('move','back');assert.equal(c.nightPhase,3);assert.equal(c.nightAids,1);assert.equal(c.nightSign.t,4);
});
check('普通难度没有惊惧，不可诱敌。提前击败国王能接到巡灯人的委托并保留圣殿决战入口',()=>{
 const e=engine(),g=e.G;g.newGame('fisher','normal');
 assert.equal(g.nightmareInfo().active,false);assert.equal(g.nightPrepare('bait',1).ok,false);
 assert.equal(g.nightmareForecast('move').active,false);assert.equal(g.sleepForecast('normal').night,null);
 const f=fresh(),h=f.G,s=h.S();s.scene='atlantis';s.zone='sanctum';
 assert.equal(!!h.storyKnown('villageInvitation'),false);s.killCount.sunkenKing=1;
 assert.equal(h.nightmareInfo().maxTier,5);assert.equal(h.storyKnown('villageInvitation'),true);
 assert.equal(h.nightmareInfo().bossReady,true);assert.equal(h.doEnding('endS').ok,false);
 assert.ok(h.storyInteract('escort'));assert.ok(f.control.overlay);
 f.control.overlay.choices[0].ok();f.control.overlay.choices[0].ok();
 assert.equal(h.S().combat.enemy.id,'lampEel');win(f);
 assert.ok(h.storyKnown('refugeOpen'));f.control.overlay.choices[0].ok();assert.equal(h.S().zone,'ch3Camp');
 h.S().zone='habitat';assert.ok(h.storyInteract('refugeEnter'));assert.equal(h.S().zone,'ch3Camp');
 h.S().killCount.refugeBoss=1;assert.equal(h.nightmareInfo().maxTier,6);
});

check('退一步闪开横扫。读档后预览与实际追击一致，只有一次先手且不会多挨连击',()=>{
 const e=fresh(),g=e.G;marked(e,3);
 g.fightAction('move','back');assert.ok(g.save().ok);
 const f=engine(e.store);assert.ok(f.G.load());const h=f.G,s=h.S(),c=s.combat,v=c.enemies[0];
 assert.equal(c.nightOpening,c.round);
 const grid=JSON.stringify(c.battleGrid),info=h.combatActionInfo('attack',v);
 assert.equal(info.pursuit,true);assert.equal(info.approaching,false);assert.equal(JSON.stringify(c.battleGrid),grid);
 const hp=v.ehp,me=s.stats.hp;f.control.random=.3;c.accE=2;
 h.fightAction('attack');assert.ok(v.ehp<hp);assert.ok(s.stats.hp>=me-1);
 assert.equal(h.combatActionInfo('attack',v).pursuit,false);assert.ok(c.nightOpening<c.round);
});
check('裂渊先后三次变向，之后会停一拍。只剩一点血时不再无限出红格',()=>{
 const e=fresh(),g=e.G;marked(e,6);const s=g.S(),c=s.combat,v=c.enemies[0];s.stats.hp=100;
 for(const r of [2,4,6,8,9]){
   assert.equal(c.round,r);assert.equal(!!c.nightSign,r!==8);
   if(c.nightSign)g.fightAction('move',r===4?'left':'right');
   if(r===9)break;
   g.fightAction('attack');
 }
 assert.equal(c.round,10);v.ehp=1;g.fightAction('move','left');
 assert.equal(c.round,11);assert.equal(c.nightSign,undefined);
});
function echoes(){
 const e=fresh(),g=e.G,s=g.S();s.scene='atlantis';s.zone='sanctum';s.killCount.sunkenKing=1;
 g.addItem('woodShield',1,true);g.equip('woodShield');
 g.startFight(e.ENEMIES.nightmareBoss,true);const c=s.combat,b=c.enemies[0];
 b.atk=4;b.ehp=Math.round(.29*b.emax);c.round=4;
 g.fightAction('defend');assert.equal(c.enemies.length,2);assert.equal(c.nightSign.t,6);
 return e;
}
check('残像留在红纹里也吃反噬。走出红格只扣残像一段血',()=>{
 const e=echoes(),g=e.G,s=g.S(),c=s.combat,v=c.enemies[1];
 const p=c.battleGrid.enemies[1],marked=p.depth*3+p.lane;
 assert.equal(v.id,'nightmareEcho');assert.ok(c.nightSign.cells.includes(marked));
 const hp=v.ehp;g.fightAction('move','right');
 assert.equal(v.ehp,hp-Math.ceil(v.emax*.55));
});
check('本体倒下立即驱散残像。中毒和直接攻击都只给一次结局，读档不重复',()=>{
 for(const poison of [0,1]){
   const e=echoes(),g=e.G,s=g.S(),c=s.combat,b=c.enemies[0],v=c.enemies[1];
   b.ehp=1;b.poison=poison;b.def=0;e.control.random=.25;
   g.fightAction('attack',0);assert.equal(v.ehp,0);assert.equal(s.ending,'N');assert.equal(s.killCount.nightmareBoss,1);
   assert.equal(s.killCount.nightmareEcho,undefined);assert.equal(g.metaState().runs,1);
   const f=engine(e.store);assert.ok(f.G.load());assert.equal(f.G.metaState().runs,1);
 }
});
check('最后一击同归于尽不能以零血继续走，也不能额外结算结局',()=>{
 const e=fresh(),g=e.G,s=g.S();s.scene='forest';s.stats.hp=100;
 g.addItem('steelSword',1,true);g.equip('steelSword');
 e.control.random=.21;g.startFight({...e.ENEMIES.nightmare1,spd:21,traits:[]},true);
 const c=s.combat,b=c.enemies[0];c.round=3;b.atk=65;b.ehp=1;c.dist=0;c.accE=0;
 g.fightAction('attack');assert.equal(b.ehp,0);assert.ok(s.death);assert.equal(s.ending,'D');assert.equal(g.metaState().runs,1);
});

console.log(`通过 ${passed} 项，失败 ${failed} 项`);console.log('RESULT:'+(failed?'FAIL':'PASS'));process.exitCode=failed?1:0;
