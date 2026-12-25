/* 首周不靠接任务推进。每例只使用隔离引擎、种子和内存存储。 */
'use strict';
const assert=require('node:assert/strict');
const {createEngine}=require('./helpers/engine');
let passed=0;
function check(name,fn){fn();console.log('OK',name);passed++;}
function fresh(id='fisher',diff='normal',seed=3){
  const ctx=createEngine({seed}),g=ctx.G;
  g.metaState().identityUnlocks={[id]:1};
  g.metaState().challengeUnlocked=true;
  const result=g.newGame(id,diff);
  assert.ok(result.ok,result.reason);
  return ctx;
}
function point(g,id){
  const p=g.pointsOf().find(v=>v.id===id);
  assert.ok(p,id);assert.equal(g.pointStatus(p),'ok',id);
  g.doPoint(p);
}
function daybreak(g,day=2){
  const s=g.S();s.day=day-1;s.minute=21*60+20;
  s.stats.hunger=s.stats.thirst=100;
  g.sleep('normal');assert.equal(g.S().day,day);
}
function ok(r){assert.ok(r.ok,r.reason);}
function readAgain(ctx){
  const copy=createEngine({initial:Object.fromEntries(ctx.data)});
  assert.ok(copy.G.load());return copy.G;
}
check('只有无旅程、无救援和无残留的空设备可以略过备份选择',()=>{
  const {G:g,storage}=createEngine();assert.equal(g.emptyJourney(),true);
  for(const key of ['save','save_bak','save_corrupt','meta_corrupt','rescue','write_journal','alternate_save','rev','savedAt']){
    const name='guyuyizhang_'+key;
    storage.setItem(name,'unreadable');assert.equal(g.emptyJourney(),false,name);
    storage.removeItem(name);
  }
  g.metaState().slots=[null,null,{day:1}];assert.equal(g.emptyJourney(),false);
  g.metaState().slots=[];
  for(const key of ['runs','soul','extraSlotUnlocked']){
    const meta=g.metaState(),v=meta[key];meta[key]=1;assert.equal(g.emptyJourney(),false,key);meta[key]=v;
  }
  assert.equal(g.emptyJourney(),true);
  storage.getItem=()=>{throw new Error('unavailable');};assert.equal(g.emptyJourney(),false);
});
const walks={
  fisher:['river','river_fish'],hunter:['forest','forest_vine'],trainer:['river','river_reeds'],
  woodcutter:['forest','forest_tree'],herbalist:['forest','forest_herb'],beekeeper:['forest','forest_berry'],
  smith:['river','river_stones'],linghui:['forest','forest_berry']
};
for(const [role,[scene,id]] of Object.entries(walks)){
  check('空档开局 → 实际赶路、采集和发现 · '+role,()=>{
    const {G:g,events,calls}=fresh(role),s=g.S();
    assert.equal(s.tut,null);assert.equal(g.emptyJourney(),false);
    const before=JSON.stringify(s),count=calls(),a=g.shoreLead();
    assert.deepEqual([a.key,a.scene,a.nav],[id,scene,'map']);
    for(let i=0;i<6;i++)assert.deepEqual(g.shoreLead(),a);
    assert.equal(calls(),count);assert.equal(JSON.stringify(s),before);
    g.travel(scene);assert.equal(g.S().scene,scene);
    assert.equal(g.shoreLead()?.spot,id);
    point(g,id);
    assert.ok(!g.S().combat);
    assert.equal(g.fieldFind().key,'role');
    assert.equal(g.shoreLead()?.spot,'field-role');
    assert.ok(!events.some(e=>e[0]==='overlay'));
    const card=g.fieldFind(),initial=card.choices.find(o=>o.id==='take');
    const prior={...g.S().inv};ok(g.fieldAction('role','take'));
    for(const [key,n] of Object.entries(initial.gain))assert.equal(g.invCount(key),(prior[key]||0)+n);
    assert.equal(g.shoreLead()?.scene,'camp');
    assert.equal(g.fieldAction('role','take').ok,false);
  });
}
check('补好鱼篓，第三天回访，隔离重读不会提前或重复领鱼',()=>{
  const ctx=fresh(),{G:g}=ctx;
  g.travel('river');point(g,'river_fish');
  const count=g.invCount('fish');
  ok(g.fieldAction('role','tend'));assert.equal(g.invCount('fish'),count);
  assert.equal(g.S().fieldwork.role.due,3);assert.equal(g.shoreLead().key,'wait');
  const again=readAgain(ctx);assert.equal(again.fieldAction('role','collect').ok,false);
  again.travel('camp');assert.equal(again.shoreLead().recipe.id,'r_roastfish');
  daybreak(again);assert.equal(again.shoreLead().key,'shore');
  daybreak(again,3);const s=again.S();s.minute=480;s.weather='sun';
  assert.equal(again.shoreLead().key,'role');
  again.travel('river');assert.equal(again.shoreLead().spot,'field-role');
  const qty=again.invCount('fish');ok(again.fieldAction('role','collect'));
  assert.ok(again.load());assert.equal(again.invCount('fish'),qty+5);
  assert.equal(again.fieldAction('role','collect').ok,false);
});
check('捡枯木不用斧子，开局当天两次封顶，不按难度加倍',()=>{
  const {G:g}=fresh('fisher','easy',3);
  g.travel('forest');
  const wood=g.invCount('wood'),branch=g.invCount('branch'),tick=g.S().tick;
  for(let n=1;n<=2;n++){
    point(g,'forest_deadwood');assert.equal(g.invCount('wood'),wood+2*n);
    assert.equal(g.invCount('branch'),branch+2*n);
  }
  assert.equal(g.S().tick-tick,90);
  const p=g.pointsOf().find(p=>p.id==='forest_deadwood');
  assert.notEqual(g.pointStatus(p),'ok');g.doPoint(p);
  assert.equal(g.invCount('wood'),wood+4);
});
check('第一次进树林先看清地方。处理过的蜂群当天不再拦人，读档也一样',()=>{
  for(const [diff,seed] of [['easy',17],['normal',7]]){
    const {G:g,events}=fresh('woodcutter',diff,seed);
    g.travel('forest');
    assert.equal(g.S().scene,'forest');
    assert.ok(!events.some(e=>e[0]==='overlay'&&e[2]==='遭遇'),diff);
  }
  const ctx=fresh('woodcutter','hard',7),g=ctx.G;
  let options;g.bind({onOverlay:c=>{options=c.choices;}});
  g.travel('forest');
  if(!options)point(g,'forest_deadwood');
  const bee=z=>z.randomEventPool('forest').some(e=>e.id==='re_hive');
  assert.ok(bee(g));const flee=options?.find(c=>c.label==='抱头逃跑');assert.ok(flee);
  const turn=g.S().minute;flee.ok();assert.equal(g.S().minute,turn+10);assert.ok(!bee(g));
  flee.ok();assert.equal(g.S().minute,turn+10);
  g.save();const again=readAgain(ctx);assert.ok(!bee(again));
  again.S().day++;assert.ok(bee(again));
});
check('兔子跑掉后，拾过的枯木还在。没有击杀奖励，也不多收时间，读档不重复结算',()=>{
  const {G:g}=fresh('fisher','legend',4);
  g.travel('forest');point(g,'forest_deadwood');point(g,'forest_deadwood');
  const s=g.S(),c=s.combat;
  assert.equal(c?.enemy.id,'rabbit');assert.equal(c?.harvest?.stage,'paid');
  const cost=[s.minute,s.stats.stamina,s.pointUses.forest_deadwood],xp=s.exp.combat;
  for(let n=0;n<8 && s.combat;n++){g.fightAction('attack',0);g.takeCombatEvents();}
  assert.equal(c.enemyFled,true);assert.equal(s.combat,null);
  assert.equal(g.invCount('wood'),4);assert.equal(g.invCount('branch'),4);
  assert.equal(g.invCount('meat'),0);assert.equal(s.exp.combat,xp);
  assert.deepEqual([s.minute,s.stats.stamina,s.pointUses.forest_deadwood],cost);
  assert.ok(g.load());assert.equal(g.S().combat,null);assert.equal(g.invCount('wood'),4);
  assert.equal(g.S().pointUses.forest_deadwood,2);assert.equal(g.S().gatherCount,2);
});
check('传奇只拿职业物品，能在首日用枯木和芦苇搭帐篷',()=>{
  const {G:g}=fresh('fisher','legend',3);
  assert.equal(g.S().buildings.house,-1);assert.equal(g.invCount('wood'),0);
  assert.equal(g.shoreLead().key,'forest_deadwood');
  const work=id=>{point(g,id);if(g.S().combat)g.endFight(true);};
  g.travel('forest');work('forest_deadwood');work('forest_deadwood');
  g.travel('river');for(let i=0;i<3&&g.invCount('thatch')<6;i++)work('river_reeds');
  g.travel('camp');assert.equal(g.shoreLead()?.key,'pitch');
  g.buildChain('house');assert.equal(g.S().buildings.house,0);
  assert.equal(g.S().day,1);assert.ok(g.S().minute<18*60);
});
check('拆船板立即取材、满包拒绝；留在海边的板子可过几天再取',()=>{
  const ctx=fresh(),{G:g}=ctx;assert.equal(g.fieldFind(),null);
  daybreak(g);assert.equal(g.fieldFind().key,'shore');
  assert.equal(g.fieldAction('shore','rig').ok,false);
  const s=g.S();s.day=9;delete s.inv.wood;s.backpack=null;s.capacity=g.capUsed();assert.equal(g.capUsed(),g.capacity());
  assert.equal(g.fieldAction('shore','split').ok,false);
  assert.equal(g.S().fieldwork.shore.phase,'stranded');
  s.capacity=50;ok(g.fieldAction('shore','split'));assert.equal(g.invCount('wood'),4);
  const next=readAgain(ctx);assert.equal(next.fieldFind(),null);
  assert.equal(next.fieldAction('shore','split').ok,false);assert.equal(next.invCount('wood'),4);
});
check('扎排耗两根藤，隔两天取一次，离开十天也只攒一批',()=>{
  const ctx=fresh(),{G:g}=ctx;daybreak(g);
  g.addItem('vine',2,true);const wood=g.invCount('wood');
  ok(g.fieldAction('shore','rig'));assert.equal(g.invCount('vine'),0);
  assert.equal(g.invCount('wood'),wood);assert.equal(g.fieldFind().due,4);
  g.S().day=3;assert.equal(g.fieldAction('shore','haul').ok,false);
  g.S().day=4;assert.equal(g.shoreLead()?.key,'haul');ok(g.fieldAction('shore','haul'));
  const h=readAgain(ctx);assert.equal(h.invCount('wood'),wood+3);assert.equal(h.fieldFind().due,6);
  assert.equal(h.fieldAction('shore','haul').ok,false);
  h.S().day=14;ok(h.fieldAction('shore','haul'));assert.equal(h.invCount('wood'),wood+6);assert.equal(h.fieldFind().due,16);
});
check('写入失败时保留船板、藤蔓和选择',()=>{
  const {G:g,storage}=fresh();daybreak(g);g.addItem('vine',2,true);
  ok(g.save());const before=JSON.stringify(g.S().fieldwork);
  storage.setItem=()=>{throw Error('full');};
  assert.equal(g.fieldAction('shore','rig').ok,false);
  assert.equal(JSON.stringify(g.S().fieldwork),before);assert.equal(g.invCount('vine'),2);
});
check('同样的普通采集，保护有次数，高难度从第一次起就可能开战',()=>{
  for(const [diff,n,seed] of [['hard',1,9],['normal',2,8],['easy',3,2]]){
    const {G:g}=fresh('hunter',diff,seed);g.travel('forest');
    const ids=['forest_vine','forest_berry','forest_herb'];
    for(let i=0;i<n;i++){
      point(g,ids[i]);
      assert.equal(!!g.S().combat,i===n-1,diff+' '+i);
    }
  }
});
check('关掉提示后存读有效，发现与奖励仍在，第八天自动让出画面',()=>{
  const ctx=fresh(),{G:g}=ctx;g.skipTutorial();ok(g.save());
  const h=readAgain(ctx);assert.equal(h.shoreLead(),null);
  h.travel('river');point(h,'river_fish');assert.equal(h.fieldFind().key,'role');
  assert.equal(h.shoreLead(),null);h.setShoreHints(true);assert.equal(h.shoreLead().spot,'field-role');
  h.S().day=8;assert.equal(h.shoreLead(),null);
  delete h.S().settings.shoreHints;h.S().day=1;h.S().tut=0;h.S().toolkit=[null,null,null];
  assert.equal(h.shoreLead(),null);h.tutorialBagViewed();assert.equal(h.S().tut,2);
});
check('风雨退船，隔两天再来。真正见到老潮才会谈起船板，没有额外弹窗',()=>{
  const {G:g,events}=fresh('fisher','normal',1);daybreak(g,5);
  let s=g.S();assert.equal(s.laochao.arrived,false);
  assert.equal(s.laochao.nextVisit,7);assert.ok(!s.flags.story_e_laochao);
  assert.equal(g.shoreLead()?.key,'delay');daybreak(g,7);s=g.S();s.minute=420;
  assert.equal(s.laochao.arrived,true);assert.equal(s.laochao.firstDock,7);
  assert.equal(g.shoreLead()?.spot,'trade');assert.ok(!events.some(e=>e[0]==='overlay'));
  const count=()=>s.diary.filter(note=>note.line.includes('我问起船板')).length;
  assert.equal(count(),0);g.visitedTrader();g.visitedTrader();assert.equal(count(),1);
  assert.notEqual(g.shoreLead()?.spot,'trade');assert.ok(!s.flags.firstTrade);
  s.minute=1320;assert.equal(g.laochaoAvailable(),false);
});
check('晴天照常停靠，信号发过不重复扣，坏天气延迟后信号仍有效',()=>{
  const a=fresh('fisher','normal',2).G;daybreak(a,5);
  assert.equal(a.S().laochao.arrived,true);assert.equal(a.S().laochao.firstDock,5);
  const g=fresh('fisher','normal',1).G;g.S().furniture.flag=true;
  g.addItem('wood',8,true);const initial=g.invCount('wood');
  g.signalFlag();g.signalFlag();assert.equal(g.invCount('wood'),initial-5);
  daybreak(g,2);assert.equal(g.S().flags.flagSignal,1);assert.equal(g.S().laochao.nextVisit,4);
  daybreak(g,4);assert.equal(g.S().laochao.arrived,true);assert.equal(g.S().flags.flagSignal,0);
});
check('时间从零起算，过期的鱼不再计入材料或接螃蟹的提示',()=>{
  const {G:g}=fresh(),s=g.S();
  assert.equal(s.tick,0);assert.equal(g.addItem('roastFish',1,true),true);
  s.foodBatches.roastFish=[{qty:1,exp:60}];s.foodExp.roastFish=60;
  assert.equal(g.materialCount('roastFish'),1);
  s.scene='river';s.day=4;s.companions={crab:{helped:true,built:3}};s.tick=60;
  assert.equal(g.materialCount('roastFish'),0);
  assert.notEqual(g.shoreLead()?.key,'welcome');
  assert.equal(g.companions.transact('join','crab').ok,false);
});
check('河边出现小脚印后第三天能救蟹，新窝要过一晚才接回',()=>{
  const {G:g}=fresh();const s=g.S();s.flags.cupTracks=true;s.day=2;s.scene='river';s.tick=1440;
  assert.equal(g.companions.info('crab').wild,false);s.day++;s.tick+=1440;
  assert.equal(g.shoreLead()?.key,'crab');ok(g.companions.transact('help','crab'));
  assert.equal(g.shoreLead()?.key,'river_clay');g.addItem('clay',4,true);
  g.S().scene='camp';assert.equal(g.shoreLead()?.key,'nest');
  ok(g.companions.transact('build','crab'));g.addItem('roastFish',1,true);
  g.S().scene='river';assert.equal(g.companions.transact('join','crab').ok,false);
  g.S().day=4;g.S().tick+=1440;assert.equal(g.shoreLead()?.key,'welcome');ok(g.companions.transact('join','crab'));
  assert.ok(g.S().companions.crab.joined);assert.notEqual(g.shoreLead()?.key,'welcome');
});
check('没有鱼竿也能接回借壳蟹，超重时也按采集规则收鱼，读档不能重复领',()=>{
  const ctx=fresh('hunter','normal',3),{G:g}=ctx;
  const s=g.S();s.flags.cupTracks=true;s.scene='river';s.day=3;s.tick=2880;
  assert.equal(g.invCount('rod'),0);g.removeItem('fish',g.invCount('fish'));
  ok(g.companions.transact('help','crab'));g.addItem('clay',4,true);
  g.S().scene='camp';ok(g.companions.transact('build','crab'));
  const r=g.S();r.day=4;r.tick+=1440;
  assert.equal(g.shoreLead()?.key,'river_stones');
  r.scene='river';assert.equal(g.shoreLead()?.spot,'river_stones');
  const turn=engine=>{point(engine,'river_stones');if(engine.S().combat)engine.endFight(true);};
  r.capacity=1;r.backpack=null;
  turn(g);assert.ok(g.capUsed()>g.capacity());
  g.S().capacity=24;
  assert.equal(g.invCount('fish'),1);assert.ok(g.S().flags.cupPoolFished);assert.equal(g.shoreLead()?.scene,'camp');
  g.S().scene='camp';const todo=g.shoreLead();assert.equal(todo?.key,'r_roastfish');
  g.craft(todo.recipe);assert.equal(g.invCount('roastFish'),1);ok(g.save());
  const h=readAgain(ctx);h.S().scene='river';h.S().day=5;
  assert.equal(h.shoreLead()?.key,'welcome');turn(h);
  assert.equal(h.invCount('fish'),0);
  ok(h.companions.transact('join','crab'));assert.equal(h.invCount('roastFish'),0);
});
check('临时改道、天气、体力和工具都按实际条件，点开地图不算完成',()=>{
  const {G:g}=fresh('woodcutter');const s=g.S();
  assert.equal(s.toolkit[0],'axeStone');
  g.unequipTool('axeStone');assert.notEqual(g.shoreLead()?.key,'forest_tree');
  s.stats.stamina=0;assert.notEqual(g.shoreLead()?.nav,'map');
  s.stats.stamina=130;s.scene='forest';s.minute=1250;
  assert.equal(g.shoreLead()?.scene,'camp');
  s.scene='camp';s.minute=930;s.day=6;
  assert.equal(g.shoreLead()?.recipe.id,'r_plank');
  s.day=7;s.inv.plank=8;s.inv.pole=8;s.inv.vine=4;
  assert.equal(g.shoreLead()?.key,'lookout');
});

check('只推荐没坏的安全食物，生肉先烤，仓库有水时不催人出门',()=>{
  const {G:g}=fresh('fisher','hard'),r=g.S();
  r.stats.hunger=14;r.inv={};r.warehouse={items:[]};r.foodExp={};r.foodBatches={};
  g.addItem('mushroom',1,true);assert.notEqual(g.shoreLead()?.key,'eat');
  g.addItem('meat',1,true);g.addItem('wood',2,true);
  assert.equal(g.shoreLead()?.recipe?.id,'r_roastmeat');
  for(const id of ['cactusfruit','wildveg','bambooShoot','berry','vegSoup']){
    g.addItem(id,1,true);const hint=g.shoreLead();assert.equal(hint?.key,'eat',id);
    assert.equal(hint.nav,'inv');g.consume(id);r.stats.hunger=14;
  }
  r.warehouse.items=[{id:'berry',qty:1,expiry:r.tick+7}];
  assert.equal(g.shoreLead()?.key,'storedFood');
  r.tick+=7;assert.equal(g.shoreLead()?.key,'r_roastmeat');
  r.stats.thirst=12;r.warehouse.items.push({id:'water',qty:2});
  assert.equal(g.shoreLead()?.key,'storedWater');
  assert.equal(g.shoreLead()?.spot,'warehouse');
});
check('风雨天挖光河泥时约好明天来，次日恢复指路，体力不足不说采完',()=>{
  const {G:g}=fresh('fisher','normal',39),s=g.S();
  s.flags.cupTracks=true;s.scene='river';s.day=3;s.weather='storm';s.tick=2880;
  ok(g.companions.transact('help','crab'));
  const r=g.S();g.addItem('clay',3,true);
  r.stats.stamina=g.travelCost('camp').energy;
  assert.doesNotMatch(g.shoreLead()?.text||'',/挖完了/);
  r.stats.stamina=130;r.pointUses.river_clay=2;
  assert.equal(g.shoreLead()?.scene,'camp');assert.match(g.shoreLead().text,/明天再来/);
  assert.match(g.shoreLead(true).text,/tomorrow/);
  g.travel('camp');assert.notEqual(g.shoreLead()?.key,'river_clay');
  daybreak(g,4);g.S().minute=510;
  assert.equal(g.shoreLead()?.key,'river_clay');assert.equal(g.shoreLead()?.scene,'river');
});
check('缺水时先看现成的补给。有滤雨器就回屋取水，撑不到天亮不建议直接睡觉',()=>{
  const {G:g}=fresh('fisher','hard'),s=g.S();s.stats.thirst=5;
  s.inv={};s.foodBatches={};s.foodExp={};s.warehouse={items:[]};s.minute=19*60;
  assert.ok(g.sleepForecast('normal').starveRisk);
  assert.equal(g.shoreLead()?.key,'river_water');
  s.minute=22*60;
  assert.equal(g.shoreLead(),null);
  g.addItem('cactusfruit',1,true);assert.equal(g.shoreLead()?.key,'juicy');
  g.addItem('snow',2,true);g.addItem('wood',1,true);assert.equal(g.shoreLead()?.recipe?.id,'r_meltwater');
  s.furniture.rainfilter=true;s.rainWater=3;
  assert.equal(g.shoreLead()?.key,'rainwater');assert.equal(g.shoreLead()?.spot,'room');assert.equal(s.rainWater,3);
  g.addItem('honeyWater',1,true);assert.equal(g.shoreLead()?.key,'drink');
  s.warehouse.items=[{id:'water',qty:1}];assert.equal(g.shoreLead()?.key,'storedWater');
});
check('提示算上往返，不把只够赶路和挥一次竿的人送去河边',()=>{
  const {G:g}=fresh(),s=g.S();
  const p=g.sceneOf('river').points.find(v=>v.id==='river_fish');
  const fare=g.travelCost('river').energy;
  s.stats.stamina=fare+g.pointEnergy(p);
  assert.notEqual(g.shoreLead()?.key,'river_fish');
  s.stats.stamina+=fare;
  assert.equal(g.shoreLead()?.key,'river_fish');
});
for(const [diff,raid] of Object.entries({easy:14, normal:12, hard:10, legend:7, nightmare:7})){
  check(diff+' 第 '+raid+' 天才出现爪印，点开睡眠前不打断，守到半夜才算数',()=>{
    const {G:g,events}=fresh('hunter',diff,4);
    daybreak(g,raid-1);
    assert.equal(g.raidDay(),raid);
    assert.ok(!g.S().flags.wolfRaidPending);
    events.length=0;
    daybreak(g,raid);
    const s=g.S();s.minute=480;
    assert.equal(s.flags.wolfRaidPending,1);
    assert.ok(s.diary.some(e=>e.line.includes('爪印')));
    assert.equal(events.some(e=>e[0]==='overlay'),false);
    if(raid===10)assert.ok(s.diary.some(e=>e.line.includes('山洞里有铁矿')));
    assert.equal(g.sleepForecast('nap').raid.story,true);
    if(raid===7)assert.equal(g.shoreLead().key,'tracks');
    assert.equal(g.sleepForecast('watch').coversNight,false);
    s.minute=960;assert.equal(g.sleepForecast('watch').coversNight,false);
    s.minute=1260;assert.equal(g.sleepForecast('watch').coversNight,true);
    if(raid===7)assert.equal(g.shoreLead().key,'watch');
    g.sleep('watch');assert.equal(g.S().flags.wolfRaidPending,0);
    assert.equal(g.S().flags.firstRaidDone,1);
    assert.ok(!g.S().combat);
  });
}
console.log('通过 '+passed+' 项，失败 0 项\nRESULT:PASS');
