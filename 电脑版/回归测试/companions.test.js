const assert=require('node:assert/strict');
const {createEngine}=require('./helpers/engine');
function fresh(){
  const ctx=createEngine();
  ctx.G.newGame('hunter','normal');
  ctx.G.S().tut=null;
  return ctx;
}
function ok(result){assert.ok(result.ok,result.reason);}
function at(g,scene,zone=''){Object.assign(g.S(),{scene,zone});}
function give(g,items){for(const [id,n] of Object.entries(items))assert.ok(g.addItem(id,n,true),id);}
function check(name,test){test(fresh());console.log('OK '+name);}
check('第 3、10、30、50 天首遇，旧档救过的伙伴保留接回条件',({G:g,CompanionRules:rules})=>{
  for(const [id,day,scene,zone] of [['crab',3,'river',''],['dog',10,'forest',''],['cuttle',30,'atlantis','coral'],['shrew',50,'atlantis','ch3Garden']]){
    const r=g.S(), c=g.companions;
    at(g,scene,zone);r.day=day-1;r.flags.cupTracks=true;
    const info=c.info(id);
    const place=zone||scene;
    assert.equal(rules.trail(r,place),null);
    give(g,info.animal.help||info.animal.tools);
    const stock=JSON.stringify(r.inv);
    assert.equal(!!rules.encounter(r,id),false,id);
    assert.equal(c.info(id).action,'',id);
    assert.equal(c.transact('help',id).ok,false,id);
    assert.equal(JSON.stringify(g.S().inv),stock);
    r.day=day;
    assert.equal(!!rules.encounter(r,id),true,id);
    assert.equal(c.info(id).action,'help');
    assert.deepEqual(rules.trail(r,place),{id,step:'help'});
    if(id==='crab'){r.flags.cupTracks=false;assert.equal(!!rules.encounter(r,id),false);r.flags.cupTracks=true;}
    r.companions||={};
    r.companions[id]={helped:true};
    assert.equal(rules.trail(r,place),null);
    assert.deepEqual(rules.trail(r,rules.home(r,id)),{id,step:'build'});
    r.companions[id].built=day;
    assert.equal(rules.trail(r,place),null);
    r.companions[id]={helped:true,built:1};r.day=2;
    assert.deepEqual(rules.trail(r,place),{id,step:'join'});
    assert.equal(!!rules.encounter(r,id),true);
    assert.equal(c.info(id).action,'join');
    r.companions[id].joined=true;
    assert.equal(rules.trail(r,place),null);
    assert.equal(!!rules.encounter(r,id),false);
  }
});
check('河畔采集、工具保留、隔日接回、背包已满和探缝次数',({G:g})=>{
  const c=g.companions;
  at(g,'river');g.S().day=3;
  give(g,{flint:1});
  assert.equal(c.transact('help','crab').ok,false);
  g.doPoint(g.pointsOf().find(p=>p.id==='river_reeds'));
  const flint=g.invCount('flint');
  ok(c.transact('help','crab'));
  assert.equal(g.invCount('flint'),flint);
  assert.equal(c.transact('build','crab').ok,false);
  at(g,'camp');
  assert.equal(c.transact('build','crab').ok,false);
  give(g,c.info('crab').animal.build);
  ok(c.transact('build','crab'));
  assert.equal(c.transact('build','crab').ok,false);
  at(g,'river');give(g,{roastFish:1});
  assert.equal(c.transact('join','crab').ok,false);
  g.S().day++;
  ok(c.transact('join','crab'));
  assert.equal(g.invCount('roastFish'),0);
  assert.equal(c.find().item,'clay');
  const inv=g.S().inv;
  inv.stone=5000;
  assert.equal(c.transact('search','crab','river').ok,false);
  delete inv.stone;
  ok(c.transact('search','crab','river'));
  assert.equal(c.find(),null);
  assert.equal(c.transact('search','crab','river').ok,false);
  ok(g.save());g.load();
  assert.equal(c.find(),null);
  at(g,'bamboo');
  ok(c.transact('search','crab','bamboo'));
  assert.equal(c.info('crab').known,true);
  at(g,'atlantis','ch3West');g.S().chapter3={lanternGate:true,pumpGate:true};
  assert.equal(c.find(),null);
  g.S().day++;
  at(g,'river');assert.equal(c.find().item,'clay');
  assert.equal(c.transact('mode','crab',true).ok,false);
  at(g,'camp');ok(c.transact('mode','crab',true));
  at(g,'river');assert.ok(c.find().text);
  assert.equal(c.transact('search','crab','river').ok,false);
});
check('四种栖位和单只随行，切换地点不丢伙伴',({G:g,CompanionRules:rules})=>{
  const c=g.companions;
  for (const [id,field,home] of [
    ['dog',['forest'],['camp']],['cuttle',['atlantis','coral'],['atlantis','habitat']],
    ['shrew',['atlantis','ch3Garden'],['atlantis','ch3Camp']]
  ]) {
    const a=c.info(id).animal;
    g.S().day=a.firstDay;
    at(g,...field);give(g,a.help);
    ok(c.transact('help',id));
    assert.equal(c.transact('help',id).ok,false);
    at(g,...home);give(g,a.build);
    ok(c.transact('build',id));
    g.S().day++;g.S().tick+=1440;at(g,...field);give(g,a.meal);
    ok(c.transact('join',id));
    assert.equal(g.S().companions.active,'dog');
    assert.equal(c.transact('follow',id).ok,false);
  }
  at(g,'atlantis','coral');assert.equal(rules.following(g.S()),null);
  at(g,'atlantis','habitat');ok(c.transact('follow','cuttle'));
  for (const z of ['coral','city']){at(g,'atlantis',z);rules.visit(g.S());}
  assert.equal(c.info('cuttle').known,false);
  g.S().companions.cuttle.blocked=true;
  assert.equal(c.info('cuttle').known,true);
  at(g,'atlantis','ch3Camp');ok(c.transact('follow','shrew'));
  assert.equal(c.transact('mode','shrew',true).ok,false);
  for(const item of ['refugeMoss','refugeGasket']){
    ok(c.transact('scent','shrew',item));assert.equal(rules.scent(g.S()),item);
    rules.onGather(g.S(),{id:'test'},item);
  }
  g.S().chapter3={garden:true};
  ok(c.transact('mode','shrew',true));
  at(g,'atlantis','ch3Garden');ok(c.transact('search','shrew','ch3Garden'));
  at(g,'atlantis','ch3Lantern');assert.equal(c.find(),null);
  g.S().chapter3.arrived=true;
  at(g,'shore','saltTown');assert.equal(c.info('shrew').atHome,true);
  ok(c.transact('rest','shrew'));assert.equal(rules.following(g.S()),null);
});
check('收藏跨档，备份导入保留已购权益及其扣款，陈设和旅伴留在本局',({G:g})=>{
  g.metaState().adWallet={test:{coins:20}};g.metaState().soul=100;
  const before=g.exportCode(), mails=g.metaState().mailbox.length;
  assert.equal(g.unlockSkin('shadowLamp').ok,false);
  assert.equal(g.companions.transact('lamp',null,true).ok,false);
  ok(g.buyStarItem('shadowLamp'));ok(g.unlockSkin('card'));
  assert.equal(g.buyStarItem('shadowLamp').ok,false);
  assert.equal(g.metaState().mailbox.length,mails);
  ok(g.companions.transact('lamp',null,true));
  ok(g.backupSlot(0));
  g.newGame('hunter','normal');
  assert.ok(g.skinOwned('shadowLamp')&&g.skinOwned('card'));
  assert.ok(!g.S().companions?.lamp);
  ok(g.loadSlot(0));assert.equal(g.S().companions.lamp,true);
  ok(g.importCode(before));ok(g.importCode(before));
  assert.ok(g.skinOwned('shadowLamp')&&g.skinOwned('card'));
  assert.ok(!g.S().companions?.lamp);
  assert.equal(g.starShopState().coins,11);
  assert.equal(g.metaState().soul,50);
});
check('旧备份同时保留遗章和皮肤时只付一次魂点',({G:g})=>{
  g.metaState().soul=200;
  const code=g.exportCode();
  ok(g.metaBuy('vital'));ok(g.unlockSkin('card'));
  assert.equal(g.metaState().soul,130);
  for(let i=0;i<2;i++){
    ok(g.importCode(code));
    assert.equal(g.metaState().soul,130);
    assert.equal(g.metaState().nodes.vital,1);
    assert.ok(g.skinOwned('card'));
  }
});
check('存储失败不扣物资和货币，不解锁收藏',({G:g,storage})=>{
  at(g,'forest');g.S().day=10;give(g,{bandage:1});g.metaState().adWallet={test:{coins:20}};
  g.metaState().soul=100;ok(g.save());
  storage.setItem=()=>{throw Error('disk full');};
  assert.equal(g.companions.transact('help','dog').ok,false);
  assert.equal(g.invCount('bandage'),1);assert.ok(!g.S().companions?.dog);
  assert.equal(g.buyStarItem('shadowLamp').ok,false);
  assert.equal(g.unlockSkin('card').ok,false);
  assert.ok(!g.skinOwned('shadowLamp')&&!g.skinOwned('card'));
  assert.equal(g.metaState().soul,100);assert.equal(g.starShopState().coins,20);
});
function fight({G:g,CombatField:f,ENEMIES},id,alt=false) {
  const water=id==='cuttle',r=g.S();
  if(water)at(g,'atlantis','trench');
  r.companions={active:id,[id]:{joined:true,helped:true,built:1,alt}};
  g.startFight([{...(water?ENEMIES.atlSentry:ENEMIES.boar),spd:12,hp:300}],true);
  const c=r.combat,field=f.open(c,r.equipment);
  field.player.depth=water?2:1;
  return {c,field,r,e:c.enemies[0]};
}
check('拦截、战斗存档、两轮冷却和次数限制',ctx=>{
  const {G:g,CompanionAid:a}=ctx;
  const {r,c,e,field}=fight(ctx,'dog');
  field.pet.depth=1;
  assert.equal(a.automatic(r,e),null);
  r.companions.dog.stance='guard';
  assert.equal(a.automatic(r,e),'block');
  g.fightAction('attack',0);
  assert.equal(c.aid.used,1);
  assert.equal(c.aid.ready-c.round,2);
  assert.equal(a.automatic(r,e),null);
  assert.ok(r.companions.dog.blocked);
  ok(g.save());g.load();
  const restored=g.S().combat;
  assert.deepEqual(restored.aid,{used:1,ready:4});
  restored.round=4;
  ctx.CombatField.open(restored).player.depth=1;
  ctx.CombatField.open(restored).pet.depth=1;
  assert.equal(a.automatic(g.S(),restored.enemies[0]),'block');
  g.fightAction('attack',0);
  assert.equal(restored.aid.used,2);
  restored.round=12;
  assert.equal(a.automatic(g.S(),restored.enemies[0]),null);
  restored.fled=true;g.endFight(false);
  assert.equal(g.companions.info('dog').known,true);
});
check('喷墨挡下射击，借流须有落点，首领不受影响',ctx=>{
  const {G:g,CompanionAid:a}=ctx;
  const {r,c,e,field}=fight(ctx,'cuttle');
  const hp=r.stats.hp;
  r.companions.cuttle.stance='guard';
  g.fightAction('attack',0);
  assert.equal(r.stats.hp,hp);assert.ok(r.companions.cuttle.blocked);
  c.round=4;r.companions.cuttle.alt=true;
  field.player.depth=3;
  assert.equal(a.automatic(r,e),null);
  field.enemies.get(e).depth=4;
  e.isBoss=1;assert.equal(a.automatic(r,e),null);e.isBoss=0;
  assert.equal(a.automatic(r,e),'push');
  g.fightAction('attack',0);
  assert.equal(field.enemies.get(e).depth,5);
  assert.equal(c.aid.used,2);
});
check('切回进攻和超出距离均不消耗次数，护退限定撤离区',ctx=>{
  const {G:g,CompanionAid:a}=ctx;
  const {r,c,e,field}=fight(ctx,'dog');
  field.pet.depth=1;r.companions.dog.stance='guard';
  assert.equal(a.automatic(r,e),'block');
  ctx.CompanionBattle.toggle(r);assert.equal(a.automatic(r,e),null);
  ctx.CompanionBattle.toggle(r);field.player.depth=0;
  assert.equal(a.automatic(r,e),null);
  g.fightAction('attack',0);assert.ok(!c.aid);
  r.companions.dog.alt=true;field.player.depth=1;
  assert.equal(a.automatic(r,e),null);field.player.depth=0;
  field.enemies.set(e,{lane:0,depth:1});
  field.pet={lane:2,depth:0};
  assert.equal(a.automatic(r,e),'guard');
  g.fightAction('attack',0);
  assert.equal(c.aid.used,1);
});
check('伙伴旧档按健康初值读取，照料随世界时钟和小睡推进，跨档不串状态',({G:g})=>{
  const r=g.S(),c=g.companions;
  r.companions={active:'dog',dog:{joined:true,helped:true},crab:{joined:true}};
  const status=()=>c.info('dog').care;
  assert.equal(status().hp,64);
  assert.equal(status().vigor,80);
  assert.equal(status().deploy,true);
  g.timePass(59);
  assert.equal(status().hunger,90);
  g.timePass(1);
  assert.equal(status().hunger,88);
  g.sleep('nap');
  assert.equal(status().hunger,84);
  assert.equal(status().vigor,83);
  assert.equal(c.info('crab').care.hunger,90);
  ok(g.save());g.load();
  assert.equal(status().hunger,84);
  Object.assign(g.S().companions.dog,{hunger:19,vigor:55});
  g.timePass(300);
  assert.equal(status().vigor,55);
  g.timePass(60);
  assert.equal(status().vigor,53);
  give(g,{roastMeat:1});
  const before=g.invCount('roastMeat');
  ok(c.transact('feed','dog','roastMeat'));
  assert.equal(status().hunger,67);
  assert.equal(g.invCount('roastMeat'),before-1);
  g.timePass(60);
  assert.equal(status().vigor,54);
  Object.assign(g.S().companions.dog,{wounded:true,hp:30,health:83});
  g.timePass(360);
  assert.equal(status().health,82);
  assert.equal(status().vigor,52);
  assert.equal(status().hp,30);
  give(g,{bandage:1});
  ok(c.transact('treat','dog','bandage'));
  assert.equal(status().health,100);
  assert.equal(status().hp,50);
  assert.equal(status().wounded,false);
  ok(c.transact('deploy','dog',false));g.load();
  assert.equal(status().deploy,false);
  assert.equal(g.S().companions.active,'dog');
  g.newGame('hunter','normal');
  assert.equal(c.info('dog').care,null);
});
check('照料不扣过期食物、满值不浪费，失败回滚且不能隔空治疗',({G:g,storage})=>{
  const r=g.S(),c=g.companions;
  r.companions={active:'dog',dog:{joined:true,hunger:100},crab:{joined:true,hp:2}};
  give(g,{roastMeat:1,bandage:1});
  const count=g.invCount('roastMeat');
  assert.equal(c.transact('feed','dog','roastMeat').ok,false);
  assert.equal(c.transact('treat','dog','bandage').ok,false);
  at(g,'forest');
  assert.equal(c.transact('treat','crab','bandage').ok,false);
  assert.equal(c.transact('deploy','crab',true).ok,false);
  r.companions.dog.hunger=18;
  assert.equal(c.transact('feed','dog','berry').ok,false);
  r.tick+=999999;
  assert.equal(c.transact('feed','dog','roastMeat').ok,false);
  assert.equal(g.invCount('roastMeat'),count);
  r.tick-=999999;
  ok(g.save());
  storage.setItem=()=>{throw Error('disk full');};
  assert.equal(c.transact('feed','dog','roastMeat').ok,false);
  assert.equal(g.invCount('roastMeat'),count);
  assert.equal(c.info('dog').care.hunger,18);
});
check('四种伙伴独立出击，有距离、间隔、特技和生命；保存再读不重置',ctx=>{
  const {G:g}=ctx;
  for(const [id,first,hp] of [['crab',4,30],['dog',14,64],['shrew',6,22],['cuttle',8,46]]) {
    const {c,e,r,field}=fight(ctx,id);
    Object.assign(e,{ehp:140,emax:320,def:id==='cuttle'?4:0,atk:8,traits:[]});
    c.enemy.spd=1;
    field.player.depth=2;
    field.enemies.get(e).depth=id==='cuttle'?5:3;
    if(id==='cuttle')field.pet={lane:0,depth:3};
    const care=g.companions.info(id).care;
    assert.equal(care.maxHp,hp);
    assert.equal(g.companions.transact('deploy',id,false).ok,false);
    g.fightAction('attack',0);
    const strike=g.takeCombatEvents(c).find(f=>f.pet===id);
    assert.equal(strike?.value,first,id);
    ok(g.save());g.load();
    const next=g.S().combat;
    assert.equal(next.petTurn.next,1+care.period);
    g.fightAction('attack',0);
    assert.ok(!g.takeCombatEvents(next).some(f=>f.pet),id);
    g.S().combat=null;
  }
});
check('出战开关与活力限制援护，伙伴保留随行能力',ctx=>{
  const {G:g,CompanionAid:a}=ctx;
  const {c,e,r,field}=fight(ctx,'dog');
  field.player.depth=2;
  r.companions.dog.deploy=false;
  r.companions.dog.stance='guard';
  assert.equal(a.automatic(r,e),null);
  r.companions.dog.stance='attack';
  g.fightAction('attack',0);
  assert.equal(c.petTurn,undefined);
  Object.assign(r.companions.dog,{deploy:true,vigor:19});
  g.fightAction('attack',0);
  assert.equal(c.petTurn,undefined);
  r.companions.dog.vigor=20;
  g.fightAction('attack',0);
  assert.equal(c.petTurn.hits,1);
  r.combat=null;
  at(g,'river');r.companions={active:'crab',crab:{joined:true,deploy:false}};
  assert.equal(g.companions.find().item,'clay');
});
check('反击只命中本次出战的伙伴，倒下退出战斗，绷带可救回',ctx=>{
  const {G:g}=ctx;
  const {c,e,r,field}=fight(ctx,'crab');
  field.player.depth=2;
  c.enemy.spd=1;
  field.enemies.set(e,{lane:0,depth:3});
  Object.assign(field.player,{lane:2,depth:2});
  Object.assign(field.pet,{lane:0,depth:2});
  Object.assign(e,{petTarget:'crab',atk:20,traits:[],intent:null,ehp:255});
  const before=r.stats.hp;
  g.takeRoomStrike({seq:1});
  assert.equal(e.petTarget,'crab');
  c.accE=1;
  g.fightAction('attack',0);
  assert.equal(r.stats.hp,before);
  assert.equal(g.companions.info('crab').care.hp,23);
  assert.equal(e.petTarget,undefined);
  c.accE=1;
  Object.assign(field.player,{lane:2,depth:2});
  Object.assign(e,{petTarget:'crab',atk:120,intent:null});
  g.fightAction('move','back');
  assert.equal(g.companions.info('crab').care.hp,0);
  assert.ok(g.companions.info('crab').care.reason);
  assert.equal(r.death||null,null);
  r.combat=null;
  at(g,'river');
  assert.equal(g.companions.find(),null);
  give(g,{bandage:1});
  ok(g.companions.transact('treat','crab','bandage'));
  assert.equal(g.companions.info('crab').care.hp,20);
  assert.equal(g.companions.info('crab').care.reason,'');
  assert.equal(g.companions.find().item,'clay');
});
check('多敌集火时，先倒下的一方不能再发动援护或被追击',ctx=>{
  const {G:g,CompanionAid:a}=ctx;
  for (const victim of ['dog','neither','player']) {
    const {r,c,e,field}=fight(ctx,'dog',true);
    r.companions.dog.stance='guard';
    field.player.depth=0;
    field.player.lane=2;
    field.pet={lane:0,depth:0};
    field.enemies.set(e,{lane:victim==='dog'?0:2,depth:1});
    Object.assign(e,{traits:[],atk:20,ehp:300,intent:null});
    const second={...e};
    c.enemies.push(second);
    field.enemies.set(second,{lane:victim==='player'?0:2,depth:victim==='neither'?2:1});
    c.enemy.traits=['first'];
    c.enemy.spd=1;
    c.accE=1;
    r.stats.hp=victim==='player'?1:100;
    r.companions.dog.hp=1;
    if (victim==='player') second.petTarget='dog';
    else {
      e.petTarget='dog';
      assert.equal(a.automatic(r,victim==='dog'?second:e),'guard');
    }
    g.fightAction('attack',0);
    if (victim==='dog') {
      assert.equal(r.companions.dog.hp,0);
      assert.equal(c.aid,undefined);
    } else if (victim==='player') {
      assert.equal(r.stats.hp,0);
      assert.equal(r.companions.dog.hp,1);
      break;
    } else {
      assert.equal(c.aid.used,1);
      assert.equal(r.companions.dog.hp,1);
    }
    r.combat=null;
  }
});
check('攻守切换不占回合，守在后排，换位、追击和存档各自保留',ctx=>{
  const {G:g,CombatField:f,CompanionBattle:b}=ctx;
  const {r,c,e,field}=fight(ctx,'dog');
  Object.assign(field.player,{depth:2,lane:1});
  Object.assign(field.pet,{depth:2,lane:0});
  c.enemy.spd=1;
  b.toggle(r);
  assert.equal(c.round,1);
  assert.equal(b.guard(r,{id:'dog'}),true);
  g.fightAction('attack',0);
  assert.deepEqual(field.pet,{lane:0,depth:1});
  assert.equal(c.petTurn,undefined);
  assert.ok(e.ehp>0);
  ok(g.save());g.load();
  const saved=g.S().combat,board=f.open(saved);
  assert.deepEqual(board.pet,{lane:0,depth:1});
  assert.ok(b.guard(g.S(),{id:'dog'}));
  b.toggle(g.S());
  g.fightAction('attack',0);
  assert.equal(board.pet.depth,2);
  assert.equal(saved.petTurn,undefined);
  g.fightAction('attack',0);
  assert.equal(saved.petTurn.hits,1);
  const old={...board.player};
  g.fightAction('move','left');
  assert.deepEqual(board.pet,old);
  assert.equal(board.player.lane,0);
});
check('背闸巨蟹探钳可打伙伴，预告合钳仍按原列判定；总井阀门不被伙伴遮住',ctx=>{
  const {G:g,CombatField:f,ENEMIES}=ctx,r=g.S();
  r.companions={active:'dog',dog:{joined:true}};
  g.startFight([{...ENEMIES.westgateCrab,range:0,spd:8}],true);
  const c=r.combat,field=f.open(c),e=c.enemies[0],hp=r.stats.hp;
  c.accE=1;
  g.fightAction('move','back');
  assert.equal(r.stats.hp,hp);
  assert.ok(r.companions.dog.hp<64);
  assert.equal(e.crabIntent.lane,1);
  const dogHp=r.companions.dog.hp;
  g.fightAction('move','right');
  assert.equal(e.crabIntent,undefined);
  assert.equal(r.companions.dog.hp,dogHp);
  assert.equal(r.stats.hp,hp);
  const loaded={enemy:{id:'refugeBoss'},enemies:[],battleGrid:{player:{lane:1,depth:3},pet:{lane:0,depth:3}}};
  assert.equal(f.petCell(loaded,true).depth,2);
});
check('攻击范围优先，同距离最后命中者权重三倍，远程按距离衰减',ctx=>{
  const {CompanionBattle:b}=ctx;
  const {r,c,e,field}=fight(ctx,'dog');
  field.player.depth=2;
  const chance=reach=>{
    let seen;
    const result=b.targetPet(r,e,reach,p=>{seen=p;return false;});
    return seen??result;
  };
  assert.equal(chance(1),.5);
  e.lastAttacker='dog';assert.equal(chance(1),.75);
  e.lastAttacker='player';assert.equal(chance(1),.25);
  field.player.depth=0;assert.equal(chance(1),true);
  field.pet.depth=1;
  assert.equal(chance(1),false);
  delete e.lastAttacker;
  field.player.depth=2;
  assert.equal(chance(3),.25);
  field.pet.depth=0;
  assert.equal(chance(3),false);
  assert.equal(c.round,1);
});
check('混合贝壳结算优先随身、岛仓、海底仓。批量、兑换和持久化失败都核对余额',({G:g,storage})=>{
  const r=g.S();
  r.buildings.storage=1;
  r.warehouse={items:[{id:'beibi',qty:6},{id:'beibi',qty:20},{id:'coin',qty:18}]};
  r.atlantis={camp:{furniture:{seaStorage1:true},buildings:{},warehouse:{items:[{id:'beibi',qty:580}]}}};
  r.inv.beibi=14;r.inv.coin=1;
  assert.equal(g.tradeFunds(),620);
  assert.equal(g.tradeFunds('coin'),1);
  ok(g.exchangeShells(2));
  assert.equal(g.tradeFunds(),520);
  assert.equal(g.invCount('beibi'),0);
  assert.equal(g.storedCoins('island').beibi,0);
  assert.equal(g.storedCoins('sea').beibi,520);
  assert.equal(g.invCount('coin'),3);
  at(g,'atlantis','city');
  ok(g.save());
  const write=storage.setItem;
  storage.setItem=()=>{throw Error('full')};
  assert.equal(g.buyVendorDevice().ok,false);
  assert.equal(g.tradeFunds(),520);
  assert.equal(g.invCount('anctDevice'),0);
  storage.setItem=write;
  ok(g.buyVendorDevice());
  assert.equal(g.tradeFunds(),160);
  assert.equal(g.invCount('anctDevice'),1);
  assert.equal(g.buyVendorDevice().ok,false);
  assert.equal(g.exchangeShells(50).amount,3);
  assert.equal(g.tradeFunds(),10);
  assert.equal(g.exchangeShells(1).ok,false);
  assert.equal(g.tradeFunds(),10);
});
console.log('RESULT:PASS');
