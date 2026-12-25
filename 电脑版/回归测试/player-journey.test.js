/* 玩家反馈专项。复用隔离引擎，不读写实际进度。 */
const assert=require('node:assert/strict');
const {createEngine}=require('./helpers/engine');
let passed=0;
function check(name,run){run();passed++;console.log('OK '+name);}
function setup(identity='fisher'){
  const {G,events}=createEngine();
  G.newGame(identity,'normal');
  const s=G.S();s.tut=null;s.scene='sea';s.zone='cove';s.day=25;s.weather='sun';s.minute=510;
  return {G,events,s};
}
function gear(G){G.addItem('seachart',1,true,true);G.addItem('diveMask',1,true,true);G.addItem('diveSuit',1,true,true);G.equipToSlot('diveSuit','cloth');}
check('缺海图、衣物或供氧装备时，海沟与地图共用同一条提示，不消耗体力和时间',()=>{
  const {G,events,s}=setup(),p=G.pointsOf().find(x=>x.id==='cove_atlantis');
  const before=[s.stats.stamina,s.minute];
  for(const [id,reason] of [['seachart','海图'],['diveSuit','潜水服'],['diveMask','氧气罩']]){
    assert.equal(G.pointReason(p),G.canTravel('atlantis').reason);
    assert.ok(G.pointReason(p).includes(reason));
    G.doPoint(p);assert.deepEqual([s.stats.stamina,s.minute],before);
    assert.ok(!s.pointUses[p.id]);assert.ok(!events.some(e=>e[1]==='atlAnim'));
    G.addItem(id,1,true,true);if(id==='diveSuit')G.equipToSlot(id,'cloth');
  }
  assert.equal(G.pointReason(p),null);
});
check('海沟出发只按赶路收费一次，差一体力先拦截，刚好够能到达',()=>{
  for(const weather of ['sun','fog']){
    const {G,s,events}=setup();gear(G);s.weather=weather;
    const p=G.pointsOf().find(p=>p.id==='cove_atlantis'),cost=G.travelCost('atlantis'),minute=s.minute;
    assert.equal(G.pointEnergy(p),cost.energy);assert.equal(G.pointMinutes(p),cost.time);
    s.stats.stamina=cost.energy-1;G.doPoint(p);assert.equal(s.stats.stamina,cost.energy-1);
    assert.equal(s.minute,minute);assert.ok(!events.some(e=>e[1]==='atlAnim'));
    s.stats.stamina=cost.energy;G.doPoint(p);
    assert.equal(events.filter(e=>e[1]==='atlAnim').length,1);
    assert.equal(s.stats.stamina,cost.energy);G.travel('atlantis');
    assert.equal(s.scene,'atlantis');assert.equal(s.minute,minute+cost.time);assert.equal(s.stats.stamina,0);
  }
});
check('海盗头目按真实日期和已用次数换日，高炉按建造需求推进',()=>{
  const {G,s}=setup();s.day=3;assert.match(G.currentObjective('pirate'),/20/);
  s.day=25;assert.match(G.currentObjective('pirate'),/今天/);s.pointUses.sea_pirate=1;assert.match(G.currentObjective('pirate'),/30/);
  s.day=26;s.pointUses={};assert.match(G.currentObjective('pirate'),/30/);
  s.scene='camp';assert.match(G.currentObjective('furnace'),/简易熔炉/);s.furniture.fr1=1;
  assert.match(G.currentObjective('furnace'),/砖熔炉/);s.furniture.fr2=1;assert.match(G.currentObjective('furnace'),/高炉/);
  s.difficulty='nightmare';s.flags.boss_sunkenKing=1;assert.match(G.currentObjective(),/噩梦之源/);
});
check('三片海域逐日轮换，特长加成只计第一次，读档不能重复领',()=>{
  for(const [i,identity] of ['fisher','smith','herbalist'].entries()){
    const {G,s}=setup(identity);gear(G);s.scene='atlantis';s.day=1+i;
    const t=G.tideInfo();s.zone=t.zone;
    assert.equal(t.qty,[3,2,2][i]);assert.equal(t.spent,false);
    const p=G.pointsOf().find(x=>x.id===t.point),before=G.invCount(t.item);
    G.doPoint(p);assert.ok(G.invCount(t.item)>=before+t.qty);assert.ok(G.tideInfo().spent);
    assert.ok(G.save().ok&&G.load());assert.ok(G.tideInfo().spent);
    if(i!==1){const n=G.invCount(t.item);G.doPoint(p);assert.equal(G.invCount(t.item),n);}
  }
});
check('馒头用灶台和陶罐，单份面粉可以制作，不吞陶罐',()=>{
  const {G,RECIPES}=createEngine();G.newGame('fisher','normal');
  G.S().furniture.stove=1;G.addItem('flour',1,true,true);G.addItem('water',1,true,true);
  const recipe=RECIPES.find(x=>x.id==='r_mantou');
  assert.equal(G.canCraft(recipe).ok,false);
  G.addItem('claypot',1,true,true);const water=G.invCount('water');
  assert.ok(G.canCraft(recipe).ok);G.craft(recipe);
  assert.equal(G.invCount('mantou'),1);assert.equal(G.invCount('claypot'),1);
  assert.equal(G.invCount('flour'),0);assert.equal(G.invCount('water'),water-1);
});
function interrupted(id){
  const {G:g,data}=createEngine({seed:1});g.newGame('fisher','normal');
  const s=g.S();s.tut=null;s.day=7;s.minute=600;s.stats.stamina=125;
  s.scene=id==='atl_cabin'?'atlantis':'forest';s.zone=id==='atl_cabin'?'shipwreck':null;
  g.addItem(id==='atl_cabin'?'lightStrong':'axeStone',1,true,true);
  g.doPoint(g.pointsOf().find(p=>p.id===id));assert.ok(s.combat);assert.ok(g.save().ok);
  const other=createEngine({initial:Object.fromEntries(data)}).G;
  assert.ok(other.load());
  return [g,other];
}
check('砍树遇袭战中重开，胜利后只收一次，体力时间和工具耐久均不重复扣',()=>{
  for(const g of interrupted('forest_tree')){
    const s=g.S(),paid=[s.stats.stamina,s.minute,s.pointUses.forest_tree],wood=g.invCount('wood'),dur=g.durOf('axeStone'),xp=s.exp.gather;
    assert.equal(s.combat.enemy.id,'boar');assert.equal(paid[2],1);
    s.combat.enemy.drops=[];g.endFight(true);
    assert.ok(g.invCount('wood')>wood);assert.ok(s.exp.gather>xp);
    assert.equal(g.durOf('axeStone'),dur-1);
    assert.deepEqual([s.stats.stamina,s.minute,s.pointUses.forest_tree],paid);
    const after=g.invCount('wood');assert.ok(g.load());assert.equal(g.S().combat,null);
    assert.equal(g.invCount('wood'),after);assert.equal(g.durOf('axeStone'),dur-1);
  }
});
check('船长室先遇守卫，战中重载后胜利才计次并取得首份装置',()=>{
  const [,g]=interrupted('atl_cabin'),s=g.S();
  assert.equal(s.combat.enemy.id,'deepGuard');assert.equal(s.pointUses.atl_cabin,undefined);
  s.combat.enemy.drops=[];g.endFight(true);
  assert.equal(s.pointUses.atl_cabin,1);assert.equal(g.invCount('anctDevice'),1);
  assert.ok(g.load());assert.equal(g.invCount('anctDevice'),1);assert.equal(g.S().pointUses.atl_cabin,1);
});
check('读档后逃跑、切换地点均不会在下一场战斗补发旧采集',()=>{
  for(const flee of [true,false]){
    const [,g]=interrupted('forest_tree'),s=g.S(),wood=g.invCount('wood'),dur=g.durOf('axeStone');
    const foe=s.combat.enemy;foe.drops=[];
    if(flee){s.combat.smoke=true;g.fightAction('flee');}else{s.scene='camp';g.endFight(true);}
    assert.equal(s.combat,null);s.scene='forest';g.startFight(foe,true);g.endFight(true);
    assert.equal(g.invCount('wood'),wood);assert.equal(g.durOf('axeStone'),dur);
  }
});
console.log('通过 '+passed+' 项，失败 0 项\nRESULT:PASS');
