/* Nightmare progression, real encounters, boss skills and transactional rewards; memory storage only. */
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const source=require('./helpers/runtime.js').logicFiles.map(f=>fs.readFileSync(path.join(__dirname,'../孤屿遗章-游戏 - 发布/js',f),'utf8')).join('\n');
let passed=0,failed=0;
function engine(store={}){
 const control={random:.99,fail:false,ending:null},math=Object.create(Math);math.random=()=>control.random;
 const ls={getItem:k=>store[k]??null,setItem:(k,v)=>{if(control.fail && k==='guyuyizhang_meta'){control.fail=false;throw Error('quota');}store[k]=String(v);},removeItem:k=>delete store[k]};
 const e=new Function('localStorage','window','document','console','Math','setTimeout','clearTimeout',source.replace('healthValue, pendingLootInfo','endFight, healthValue, pendingLootInfo')+'\nreturn {G:Game,ENEMIES,SCENES,ITEMS};')(ls,{}, {cookie:''},{log(){},warn(){}},math,()=>1,()=>{});
 e.G.bind({onChange(){},onLog(){},onFight(){},onOverlay(){},onEnding:id=>control.ending=id,onSaveFail(){}});
 return {...e,control,store};
}

function fresh(){const e=engine();e.G.newGame('fisher','normal');const s=e.G.S();s.tut=null;s.day=11;s.minute=14*60;s.scene='forest';s.buildings.watch=3;s.capacity=999;s.stats.hp=31;s.stats.hunger=28;s.stats.thirst=80;s.stats.stamina=100;e.control.random=0;e.overlays=[];e.G.bind({onOverlay:cfg=>e.overlays.push(cfg)});return e;}
function check(name,fn){try{fn();passed++;console.log('OK '+name);}catch(e){failed++;console.error('FAIL '+name+'\n'+e.stack);}}
function begin(e){const g=e.G,cost=g.travelCost('quarry'),before=g.S().stats.stamina;g.travel('quarry');assert.equal(g.S().scene,'forest');assert.equal(g.S().stats.stamina,before-cost.energy);const cfg=e.overlays.find(x=>x.title==='路被狼拦住了');assert.ok(cfg);cfg.choices[0].ok();return {cost,before};}
function finish(e){const g=e.G,c=g.S().combat;c.dist=0;c.enemies[0].ehp=1;c.enemies[0].atk=10;c.enemy.spd=c.enemies[0].spd=g.combatSpeed()+1;g.fightAction('attack');}
check('赶路遇狼、低生命警告和抵达事件并发，胜利后抵达一次',()=>{const e=fresh(),{cost,before}=begin(e);finish(e);assert.equal(e.G.S().scene,'quarry');assert.ok(e.G.S().stats.hp>0&&e.G.S().stats.hp<30);assert.equal(e.G.S()._roadAmbush,null);assert.equal(e.G.S().combat,null);assert.equal(e.G.S().log.filter(x=>x.text.includes('路通了')).length,1);assert.equal(e.G.S().stats.stamina,before-cost.energy);assert.ok(e.overlays.some(x=>x.kind==='danger'));});
check('战斗中存档重载，从战斗的赶路数据恢复一次抵达',()=>{const e=fresh();begin(e);e.G.save();const f=engine(e.store);assert.equal(f.G.load(),true);assert.equal(f.G.S()._onFightWin,undefined);f.control.random=0;finish(f);assert.equal(f.G.S().scene,'quarry');assert.equal(f.G.S()._roadAmbush,null);assert.equal(f.G.S().log.filter(x=>x.text.includes('路通了')).length,1);f.G.save();assert.equal(f.G.load(),true);assert.equal(f.G.S().scene,'quarry');assert.equal(f.G.S()._roadAmbush,null);});
check('玩家逃跑留在出发地，清除待续程记录',()=>{const e=fresh();begin(e);e.G.S().combat.smoke=true;e.G.fightAction('flee');assert.equal(e.G.S().scene,'forest');assert.equal(e.G.S().combat,null);assert.equal(e.G.S()._roadAmbush,null);assert.equal(e.G.S()._onFightWin,null);});
check('退回不误抵达，之后普通战斗不续旧程',()=>{const e=fresh();e.G.travel('quarry');e.overlays.find(x=>x.title==='路被狼拦住了').choices[1].ok();assert.equal(e.G.S().scene,'forest');assert.equal(e.G.S()._roadAmbush,null);e.G.S().stats.hp=80;e.G.startFight(e.ENEMIES.wolf,true);finish(e);assert.equal(e.G.S().scene,'forest');});
check('没有抵达记录的旧战斗照常结算，不推测目的地',()=>{const e=fresh();e.G.startFight(e.ENEMIES.wolf,true);delete e.G.S()._roadAmbush;e.G.save();assert.equal(e.G.load(),true);finish(e);assert.equal(e.G.S().scene,'forest');assert.equal(e.G.S().combat,null);});
check('败亡不能抵达，清空旧回调及赶路记录',()=>{const e=fresh();begin(e);const c=e.G.S().combat;e.G.S().stats.hp=1;c.enemies[0].atk=100;c.enemy.spd=c.enemies[0].spd=e.G.combatSpeed()+1;e.G.fightAction('attack');assert.ok(e.G.S().death);assert.equal(e.G.S().scene,'forest');assert.equal(e.G.S()._roadAmbush,null);assert.equal(e.G.S()._onFightWin,null);});
check('旧档正在打拦路狼时保留目的地，旧档未迎战的记录不串到普通狼战',()=>{
 for(const kind of ['choice','ambush','ordinary']){
  const e=fresh();
  if(kind==='ambush')begin(e);
  else if(kind==='choice')e.G.travel('quarry');
  else e.G.startFight(e.ENEMIES.wolf,true);
  assert.ok(e.G.save().ok);
  const legacy=JSON.parse(e.store.guyuyizhang_save);legacy._roadAmbush={enemy:'wolf',id:'quarry'};
  if(legacy.combat)delete legacy.combat.roadDestination;
  e.store.guyuyizhang_save=JSON.stringify(legacy);
  const f=engine(e.store);assert.ok(f.G.load());assert.equal(f.G.S()._roadAmbush,null);
  if(kind==='choice')f.G.startFight(f.ENEMIES.wolf,true);
  f.control.random=0;finish(f);
  assert.equal(f.G.S().scene,kind==='ambush'?'quarry':'forest');
 }
});
check('拦路弹窗未选择时保存，存档中没有悬空的目的地',()=>{
 const e=fresh();e.G.travel('quarry');
 assert.equal(e.G.S()._roadAmbush.id,'quarry');assert.ok(e.G.save().ok);
 const saved=JSON.parse(e.store.guyuyizhang_save);
 assert.equal(saved._roadAmbush,null);assert.equal(saved.combat,null);
});
check('普通战斗胜利即时写入战利品与击杀，重新开页面不会再滚一次',()=>{
 const e=fresh(),g=e.G;g.S().stats.hp=80;g.startFight(e.ENEMIES.wolf,true);
 assert.ok(g.save().ok);const before=g.invCount('hide');finish(e);
 assert.equal(g.S().killCount.wolf,1);
 const f=engine(e.store);assert.ok(f.G.load());assert.equal(f.G.S().killCount.wolf,1);
 assert.equal(f.G.S().combat,null);assert.ok(g.invCount('hide')>before);assert.equal(f.G.invCount('hide'),g.invCount('hide'));
 assert.deepEqual(f.G.S().inv,g.S().inv);
});
function campNight({day=17,minute=0,wall=0,dog,story=false}={}) {
 const e=fresh(),s=e.G.S();
 Object.assign(s,{day,minute,scene:'camp'});s.stats.hp=80;s.stats.hunger=90;
 s.buildings.wall=wall;s.flags.firstRaidDone=!story;s.flags.wolfRaidPending=story;
 if(dog)s.companions={active:null,dog:{joined:true,...dog}};
 e.raids=()=>e.overlays.filter(x=>x.title==='夜 袭');
 return e;
}
check('营地实睡：四级墙、守营与冬季共用睡前概率，概率边界只判一次',()=>{
 for(const [wall,base] of [15,12,9,6].entries())for(const day of [17,46])for(const dog of [null,{}]){
  const p=(base-(dog?2:0))*(day===46?2:1)/100;
  for(const hit of [true,false]){
   const e=campNight({day,wall,dog});
   assert.equal(e.G.sleepForecast('normal').raid.raid,p);
   const seq=[hit?p-0.00001:p,.98];
   Object.defineProperty(e.control,'random',{get:()=>seq.shift()??.99});
   e.G.sleep('normal');assert.equal(e.raids().length,Number(hit));
  }
 }
});
check('剧情必发只触发一次，保护期和白天不抽随机夜袭，跨季按凌晨算',()=>{
 const e=campNight({story:true});e.control.random=0;e.G.sleep('normal');
 assert.equal(e.raids().length,1);assert.equal(e.G.S().flags.wolfRaidPending,0);
 for(const cfg of [{day:4},{minute:600}]){
  const f=campNight(cfg);f.G.S().flags.firstRaidDone=0;
  assert.equal(f.G.sleepForecast('normal').raid,null);
  f.control.random=0;f.G.sleep('normal');assert.equal(f.raids().length,0);
 }
 const f=campNight({day:45,minute:22*60});
 assert.equal(f.G.sleepForecast('normal').raid.raid,.30);
 assert.equal(f.G.sleepForecast('nap').raid,null);
 f.G.S().minute+=30;assert.equal(f.G.sleepForecast('nap').raid.raid,.30);
 f.G.S().minute=360;assert.equal(f.G.sleepForecast('normal').raid,null);
 for(const dog of [{wounded:true},{hp:0},{health:19},{hunger:19},{vigor:19},{joined:false}]){
  assert.equal(campNight({dog}).G.sleepForecast('normal').raid.raid,.15);
 }
});
check('守夜挡住已预警的狼群，醒后小睡不会补袭',()=>{
 const e=campNight({story:true,minute:20*60});e.control.random=.99;e.G.sleep('watch');
 assert.equal(e.G.S().flags.wolfRaidPending,0);assert.equal(e.G.S().flags.firstRaidDone,1);
 e.control.random=0;e.G.sleep('nap');assert.equal(e.raids().length,0);
});
check('凌晨连续小睡与重载不能反复抽夜袭，次日恢复',()=>{
 const e=campNight();e.control.random=.99;e.G.sleep('nap');assert.equal(e.raids().length,0);
 e.G.save();const f=engine(e.store);assert.ok(f.G.load());f.control.random=0;
 const raids=[];f.G.bind({onOverlay:x=>{if(x.title==='夜 袭')raids.push(x)}});
 assert.equal(f.G.sleepForecast('nap').raid,null);f.G.sleep('nap');assert.equal(raids.length,0);
 f.G.S().day++;f.G.sleep('nap');assert.equal(raids.length,1);
});
check('夜袭战败读档保留犬只守营，损失逐项可查，不扣货币',()=>{
 for(const dog of [null,{}]){
  const e=campNight({wall:2,dog,story:true}),s=e.G.S();
  s.inv={coin:30,beibi:5,wood:10,stone:6};e.G.sleep('normal');e.raids()[0].choices[0].ok();
  const f=engine(e.store);assert.ok(f.G.load());f.control.random=0;f.G.endFight(false);
  const r=f.G.S(),line=r.diary.find(x=>x.line.includes('昨晚没守住营地。')).line;
  assert.equal(r.inv.wood,8);assert.equal(r.inv.stone,dog?6:4);assert.equal(r.inv.coin,30);assert.equal(r.inv.beibi,5);
  assert.match(line,/木材 ×2/);assert.equal(line.includes('石头 ×2'),!dog);
  assert.match(line,/木墙 → 栅栏/);assert.match(line,/生命 −20/);
  assert.ok(r.log.some(x=>x.text.includes('木材 ×2')));
 }
});
check('夜袭迎战会立即保存；重载后战败按原规则扣围墙、生命及物资',()=>{
 for(const legacy of [false,true]){
  const e=fresh(),g=e.G,s=g.S();s.scene='camp';s.minute=12*60;s.stats.hp=80;s.buildings.wall=2;s.flags.wolfRaidPending=1;
  g.sleep('rest');const cfg=e.overlays.find(x=>x.title==='夜 袭');assert.ok(cfg);cfg.choices[0].ok();
  const raw=JSON.parse(e.store.guyuyizhang_save);assert.ok(raw.combat.raid&&raw.combat.raidContext);
  if(legacy){delete raw.combat.raidContext;raw._raid={};e.store.guyuyizhang_save=JSON.stringify(raw);}
  const f=engine(e.store);assert.ok(f.G.load());f.control.random=0;
  const {hp}=f.G.S().stats,before=Object.values(f.G.S().inv).reduce((sum,n)=>sum+n,0);
  f.G.endFight(false);
  const after=JSON.parse(f.store.guyuyizhang_save);
  assert.equal(after.combat,null);assert.equal(after.buildings.wall,1);assert.equal(after.stats.hp,hp-20);
  assert.ok(Object.values(after.inv).reduce((sum,n)=>sum+n,0)<before);
  assert.ok(after.diary.some(entry=>entry.line.includes('昨晚没守住营地。')));
  const committed=f.store.guyuyizhang_save;f.G.endFight(false);assert.equal(f.store.guyuyizhang_save,committed);
 }
});
console.log(`通过 ${passed} 项，失败 ${failed} 项`);console.log('RESULT:'+(failed?'FAIL':'PASS'));process.exitCode=failed?1:0;
