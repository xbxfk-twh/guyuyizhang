const assert = require('node:assert/strict');
const {createEngine} = require('./helpers/engine');
let passes=0;
function check(title, fn) {fn();passes++;console.log('OK '+title);}
function fixture() {
  const engine=createEngine();
  const {G}=engine;
  const overlays=[];
  G.bind({onOverlay:cfg=>overlays.push(cfg)});
  G.newGame('hunter','normal');
  const state=G.S();
  state.scene='atlantis';state.zone='shipwreck';state.tut=null;
  const choose=(index=0)=>overlays.at(-1).choices[index].ok?.();
  const interact=(id,index=0)=>{assert.ok(G.storyInteract(id),id);return choose(index);};
  const go=zone=>{
    G.setZone(zone);
    assert.equal(G.S().zone,zone);
    if(G.S().combat) {assert.equal(G.S().combat.enemy.id,'refugeEel');G.endFight(true);}
  };
  const point=id=>{const p=G.pointsOf().find(p=>p.id===id);assert.ok(p,id);G.doPoint(p);};
  return {...engine,overlays,interact,choose,go,point};
}
function viaLight(e, bridge) {
  const {G,choose}=e;
  G.S().zone='sanctum';
  G.S().killCount.sunkenKing=1;
  assert.ok(G.doEnding('endS').ok);
  choose();
  choose(bridge?1:0);
  assert.equal(G.S().combat.enemies.length,bridge?2:1);
  G.endFight(true);
  choose();
  assert.equal(G.S().zone,'ch3Camp');
}

check('石桥胜利即写入背包和配方，收尾漫画未点确认也能继承',()=>{
 const {G,choose}=fixture();G.S().zone='sanctum';G.S().killCount.sunkenKing=1;
 assert.ok(G.doEnding('endS').ok);choose();choose(1);G.endFight(true);
 assert.ok(G.storyKnown('patrol'));assert.ok(G.storyKnown('westChannel'));assert.equal(G.invCount('refugePatrolPack'),1);
 assert.ok(G.load());assert.ok(G.storyKnown('patrol'));assert.ok(G.storyKnown('refugePatrolPack'));assert.equal(G.invCount('refugePatrolPack'),1);
 G.S().zone='habitat';assert.ok(G.storyInteract('refugeEnter'));
 assert.equal(G.S().zone,'ch3Camp');assert.equal(G.invCount('refugePatrolPack'),1);
});
check('两单支持逆序、存读、事务回滚。序幕与正式进村分开',()=>{
  const e=fixture(), {G,storage,interact}=e;
  assert.equal(G.refugeOffers().length,2);
  assert.equal(G.refugeDeliver('pumpSupplies').ok,false);
  G.addItem('ironpart',1,true);G.addItem('cloth',1,true);G.addItem('glowCrystal',2,true);
  const write=storage.setItem;
  let failOne=true;
  storage.setItem=(key,value)=>{
    if (key==='guyuyizhang_save' && failOne) {failOne=false;throw Error('test quota');}
    return write(key,value);
  };
  assert.equal(G.refugeDeliver('pumpSupplies').ok,false);
  storage.setItem=write;
  assert.equal(G.invCount('ironpart'),1);
  assert.equal(G.refugeOffers().find(x=>x.id==='pumpSupplies').done,false);
  assert.ok(G.refugeDeliver('pumpSupplies').ok);
  assert.equal(G.refugeDeliver('pumpSupplies').ok,false);
  assert.ok(G.refugeDeliver('lanternSupplies').ok);
  assert.ok(G.load());
  assert.equal(G.storyKnown('refugeEarlyDoor'),true);
  assert.equal(G.storyKnown('refugeOpen'),false);
  G.S().zone='habitat';
  assert.equal(G.storyInteract('refugeEnter'),false);
  interact('refugeOuterDoor');
  assert.equal(G.S().zone,'habitat');
  assert.equal(G.S().chapter3.outerSeen,true);
  assert.equal(G.storyKnown('refuge'),false);
  G.S().zone='sanctum';G.S().killCount.sunkenKing=1;
  assert.ok(G.doEnding('endS2').ok);
  assert.equal(G.storyKnown('refugeEarlyDoor'),false);
  assert.equal(G.storyKnown('refugeOpen'),false);
});

check('王前两单换邀请，徽章随存档，王前对白与两种灯塔结局各自独立',()=>{
  for (const ending of ['endS','endS2']) {
    const {G,ENEMIES,interact,choose,overlays}=fixture();
    G.addItem('ironpart',1,true);G.addItem('cloth',1,true);G.addItem('glowCrystal',2,true);
    for (const id of ['pumpSupplies','lanternSupplies']) assert.ok(G.refugeDeliver(id).ok);
    G.S().zone='habitat';
    interact('refugeOuterDoor',1);choose();G.endFight(true);choose();
    assert.equal(G.S().zone,'ch3Camp');
    interact('refugePrincess');
    assert.ok(G.save().ok && G.load());
    assert.equal(G.storyKnown('royalBadge'),true);
    G.S().zone='sanctum';
    G.startFight(ENEMIES.sunkenKing);
    assert.match(overlays.at(-1).cinematic.frames.at(-1).caption.zh,/徽章/);
    choose();G.endFight(true);
    assert.equal(G.storyDiary().next,'去深水圣殿，选「重启灯塔」或「封存灯塔」。');
    assert.ok(G.doEnding(ending).ok);
    if (ending==='endS') {choose();assert.equal(G.S().zone,'ch3Camp');}
    assert.equal(G.invCount('refugePatrolPack'),1);
    assert.equal(G.doEnding(ending==='endS'?'endS2':'endS').ok,false);
  }
});

check('绕侧渠胜后有正常入口，已进村的封存旧档可以直达长桌',()=>{
  const e=fixture();
  viaLight(e,false);
  const {G}=e;
  assert.equal(G.storyKnown('westChannel'),false);
  G.S().flags.ended_S2=1;delete G.S().flags.ended_S;
  G.S().zone='habitat';
  assert.ok(G.save().ok&&G.load());
  assert.ok(G.storyInteract('refugeEnter'));
  assert.equal(G.S().zone,'ch3Camp');
  assert.equal(G.refugeWorkstation(),true);
});

check('救援奖励满包照收，容量加35格，配方随存档且不重复送包',()=>{
  const e=fixture(), {G,RECIPES}=e;
  assert.ok(G.addItem('wood',480,true,true));
  viaLight(e,false);
  const recipe=RECIPES.find(r=>r.id==='r_refugePatrolPack');
  assert.equal(G.invCount('refugePatrolPack'),1);
  assert.equal(G.S().backpack,'refugePatrolPack');
  assert.equal(G.capacity(),50);
  for (const [id,n] of Object.entries(recipe.in)) G.addItem(id,n,true);
  assert.ok(G.canCraft(recipe).ok);
  assert.ok(G.save().ok&&G.load());
  G.S().zone='habitat';
  assert.ok(G.storyInteract('refugeEnter'));
  assert.equal(G.invCount('refugePatrolPack'),1);
  G.craft(recipe);
  assert.equal(G.invCount('refugePatrolPack'),2);
});

check('首次入村失写后仍在石门外，重试成功并保留随身仓库',()=>{
  const e=fixture(), {G,RECIPES,storage}=e;
  G.S().zone='habitat';
  G.S().flags.storyClue_patrol=true;
  G.addItem('divineSuperPack',1,true);
  G.equipBackpack('divineSuperPack');
  const recipe=RECIPES.find(r=>r.id==='r_refugePatrolPack');
  assert.equal(G.canCraft(recipe).ok,false);
  const write=storage.setItem;
  let failOne=true;
  storage.setItem=(key,value)=>{
    if (key==='guyuyizhang_save' && failOne) {failOne=false;throw Error('test quota');}
    return write(key,value);
  };
  assert.equal(G.storyInteract('refugeEnter'),false);
  storage.setItem=write;
  assert.equal(G.S().zone,'habitat');
  assert.equal(G.invCount('refugePatrolPack'),0);
  assert.equal(G.storyKnown('refugePatrolPack'),false);
  assert.ok(G.storyInteract('refugeEnter'));
  assert.equal(G.S().zone,'ch3Camp');
  assert.equal(G.storyKnown('refugePatrolPack'),true);
  assert.equal(G.invCount('refugePatrolPack'),1);
  assert.equal(G.S().backpack,'divineSuperPack');
});

function prepareGates(e, first) {
  const {G,go,point,interact,RECIPES}=e;
  const recipe=id=>RECIPES.find(r=>r.id==='r_'+id);
  assert.equal(G.canCraft(recipe('refugeKit')).ok,false);
  point('rp_cloth');
  point('rp_pot_water');
  go('ch3Lantern');
  point('rp_gaskets');
  point('rp_fittings');
  const normal=G.zoneSwimCost('ch3Lantern','ch3Camp');
  G.addItem('refugeBoots',1,true);G.equip('refugeBoots');
  assert.ok(normal.time>G.zoneSwimCost('ch3Lantern','ch3Camp').time);
  go('ch3West');point('rp_outer_gasket');
  const health=G.S().stats.health,spirit=G.S().stats.spirit;
  G.timePass(30);
  assert.equal(G.S().stats.health,health-2);
  assert.equal(G.S().stats.spirit,spirit-3);
  assert.match(G.pointStatus(G.pointsOf().find(p=>p.id==='rp_shell')),/黑雾/);
  go('ch3Lantern');
  go('ch3Pumps');interact('refugeFindZhou');
  assert.equal(G.storyKnown('refugePlans'),true);
  G.setZone('ch3Well');
  assert.equal(G.S().zone,'ch3Pumps');
  go('ch3Lantern');go('ch3Camp');go('ch3Garden');point('rp_moss');go('ch3Camp');
  G.craft(recipe('refugeFilter'));
  assert.ok(G.invCount('refugeFilter'));
  G.equip('refugeFilter');
  G.craft(recipe('refugeKit'));
  G.craft(recipe('refugeKit'));
  assert.equal(G.invCount('refugeKit'),2);
  const zones={lanternGate:'ch3Lantern',pumpGate:'ch3Pumps'};
  const order=first==='lanternGate'?[first,'pumpGate']:[first,'lanternGate'];
  go('ch3Lantern');
  for (const gate of order) {
    if (G.S().zone!==zones[gate]) go(zones[gate]);
    interact(gate);
    assert.match(G.S().combat.enemy.id,/Guard$/);
    G.endFight(true);
    interact(gate);
    assert.equal(G.S().chapter3[gate],true);
    assert.equal(G.refugeWater(zones[gate]),'干爽');
    if (gate===first) assert.equal(G.storyKnown('refugeBoth'),false);
  }
  assert.equal(G.invCount('refugeKit'),0);
  assert.equal(G.storyKnown('refugeBoth'),true);
  assert.equal(G.storyKnown('refugeGarden'),false);
  if(G.S().zone!=='ch3Pumps')go('ch3Pumps');
  go('ch3Well');
}

function boss(e, ranged) {
  const {G,interact,choose}=e;
  const weapon=ranged?'divineBow':'blackSword';
  G.addItem(weapon,1,true);
  G.equip(weapon);
  if(ranged)G.addItem('arrow',60,true);
  G.addItem('sourceArmor',1,true);
  G.equip('sourceArmor');
  G.S().stats.hp=G.hpMax();
  G.S().stats.stamina=150;
  interact('refugeConfront');
  if (!ranged) {
    const retreat=G.S().combat;
    retreat.smoke=true;
    for (let n=0;retreat.battleGrid.player.depth>0&&n<6;n++)G.fightAction('move','back');
    G.fightAction('flee');
    assert.equal(G.S().combat,null);
    assert.ok(G.storyKnown('refugeBoth'));
    interact('refugeConfront');
    assert.equal(G.S().combat.refugeValves,undefined);
  }
  let combat=G.S().combat;
  assert.equal(combat.enemy.id,'refugeBoss');
  assert.equal(combat.battleGrid.player.depth,ranged?0:2);
  assert.equal(G.combatActionInfo('valve','left').available,false);
  const first=combat.round;
  G.fightAction('valve','left');
  assert.equal(combat.round,first);
  G.endFight(true);
  assert.equal(G.S().combat,combat);
  if(ranged) {G.fightAction('move','forward');G.fightAction('move','forward');}
  G.fightAction('move','left');
  G.fightAction('valve','left');
  assert.equal(combat.refugeValves.left,true);
  assert.ok(G.load());
  combat=G.S().combat;
  assert.equal(combat.refugeValves.left,true);
  assert.equal(G.combatActionInfo('valve','left').available,false);
  assert.equal(G.S().combat.battleGrid.player.lane,0);
  const beforeHeal=combat.enemies[0].ehp;
  combat.enemies[0].ehp=100;
  combat.enemies[0].refugeIntent={kind:'draw'};
  G.fightAction('move','right');
  assert.equal(combat.enemies[0].ehp,100+Math.round(combat.enemies[0].emax*.08));
  // 还剩一只阀时，流血最多扣到 1。中毒不能再扣，日志只解释一次。
  combat.enemies[0].ehp=3;
  combat.enemies[0].bleed=1;
  combat.enemies[0].poison=1;
  combat.enemies[0].refugeIntent={kind:'wave',lane:0};
  G.fightAction('move','right');
  assert.equal(combat.enemies[0].ehp,1);
  const line=combat.log.at(-1);
  assert.match(line,/还在流血（-2）/);
  assert.doesNotMatch(line,/毒发了|中毒（-4）/);
  assert.equal(line.split('先关掉两侧的阀门').length,2);
  G.fightAction('valve','right');
  assert.equal(combat.refugeValves.right,true);
  assert.equal(combat.enemies[0].def,3);
  combat.enemies[0].ehp=beforeHeal;
  let actions=0, splitWaves=0;
  while(actions<60&&G.S().combat) {
    const c=G.S().combat, player=c.battleGrid.player, intent=c.enemies[0].refugeIntent;
    if(intent?.fork!=null){
      const safe=3-intent.lane-intent.fork;
      assert.ok([0,1,2].includes(safe)&&Math.abs(safe-player.lane)===1);
      assert.notEqual(intent.fork,intent.lane);
      if(++splitWaves===1){
        const expected=JSON.stringify(intent);
        assert.ok(G.save().ok && G.load());
        assert.equal(JSON.stringify(G.S().combat.enemies[0].refugeIntent),expected);
      }
      const hp=G.S().stats.hp;
      G.fightAction('move',safe>player.lane?'right':'left');
      assert.equal(G.S().stats.hp,hp);
    } else if(intent?.kind==='wave'&&intent.lane===player.lane) G.fightAction('move',player.lane>0?'left':'right');
    else G.fightAction(ranged?'ranged':'attack');
    actions++;
  }
  assert.equal(G.S().combat,null);
  assert.ok(G.S().stats.hp>0);
  console.log((ranged?'神弓':'玄铁剑')+'：关闭两阀后 '+actions+' 次行动，生命 '+G.S().stats.hp);
  assert.ok(splitWaves>0);
  assert.equal(G.S().killCount.refugeBoss,1);
  assert.equal(G.achState().refugeWell,'unlocked');
  assert.equal(G.achUnlocked('refugeStay'),false);
  assert.equal(G.achUnlocked('refugeLeave'),false);
  choose();
}

check('拿图纸后能在周砚工坊拆铁件，不能在同一天无限领',()=>{
  const e=fixture(); viaLight(e,false);
  const {G,point,go}=e;
  go('ch3Lane');go('ch3Zhou');
  const scrap=()=>G.pointsOf().find(p=>p.id==='rp_zhou_parts');
  assert.ok(!scrap()||!G.pointAvailable(scrap()));
  G.S().chapter3.plans=true;
  const before=G.invCount('ironpart');
  point('rp_zhou_parts');
  assert.equal(G.invCount('ironpart'),before+1);
  assert.ok(!G.pointAvailable(scrap()));
});

check('灯闸优先，远程实战关阀与存读，守住后从长桌完成回访',()=>{
  const e=fixture();viaLight(e,true);
  prepareGates(e,'lanternGate');boss(e,true);
  const {G,go,interact}=e;
  assert.equal(G.storyInteract('refugeDecide'),false);
  assert.equal(G.refugeWater('ch3Well'),'干爽');
  go('ch3Pumps');go('ch3Lantern');go('ch3Camp');
  interact('refugeDecide');
  assert.equal(G.S().chapter3.outcome,'stay');
  assert.equal(G.achUnlocked('refugeStay'),false);
  interact('refugeEpilogue');
  assert.equal(G.S().chapter3.epilogue,true);
  assert.equal(G.achState().refugeStay,'unlocked');
  assert.equal(G.achUnlocked('refugeLeave'),false);
  const soulBefore = G.metaState().soul;
  assert.equal(G.achClaim('refugeWell').reward,50);
  assert.equal(G.achClaim('refugeStay').reward,200);
  assert.ok(G.load());
  assert.equal(G.achState().refugeStay,'claimed');
  assert.equal(G.achClaim('refugeStay').ok,false);
  assert.equal(G.metaState().soul,soulBefore+250);
  assert.equal(G.refugeWorkstation(),true);
  assert.ok(G.refugeAreas().some(a=>a.id==='ch3Pumps'&&a.link));
  G.addItem('beibi',4,true);
  const coinsBefore=G.invCount('beibi'), tickBefore=G.S().tick;
  interact('refugePorridge');
  assert.equal(G.S().tick,tickBefore);
  G.timePass(30);
  interact('refugePorridge');
  const freshness=Array.from(G.foodFreshness('refugePorridge'),x=>x.minutes);
  assert.equal(G.invCount('refugePorridge'),2);
  assert.equal(G.invCount('beibi'),coinsBefore-4);
  assert.deepEqual(freshness,[48*60-30,48*60]);
  const beforeMeal=G.S().tick;
  Object.assign(G.S().stats,{stamina:45,hunger:50,thirst:50});
  G.consume('refugePorridge');
  assert.equal(G.S().stats.stamina,53);
  assert.equal(G.S().stats.hunger,80);
  assert.equal(G.S().stats.thirst,62);
  assert.equal(G.S().tick-beforeMeal,5);
  assert.equal(G.invCount('refugePorridge'),1);
  go('ch3Garden');G.addItem('refugeValve',1,true);G.addItem('refugeMoss',2,true);
  interact('refugeSpring');
  assert.equal(G.refugeWater('ch3Garden'),'干爽');
  assert.ok(G.pointsOf().some(p=>p.id==='rp_water'));
});

check('泵闸优先，近战实战输赢，在升降道撤退重试后搬到盐镇',()=>{
  const e=fixture();viaLight(e,true);
  prepareGates(e,'pumpGate');boss(e,false);
  const {G,go,interact,choose}=e;
  go('ch3Pumps');go('ch3Lantern');go('ch3Camp');
  interact('refugeDecide',1);
  assert.equal(G.S().chapter3.outcome,'leave');
  go('ch3Lift');
  interact('refugeLift');
  G.endFight(false);
  assert.equal(G.S().chapter3.arrived,undefined);
  interact('refugeLift');
  G.endFight(true);
  interact('refugeLift');
  assert.equal(G.S().scene,'shore');
  assert.equal(G.S().zone,'saltTown');
  assert.equal(G.refugeWorkstation(),true);
  assert.equal(G.achUnlocked('refugeLeave'),false);
  assert.ok(G.load());
  assert.equal(G.achUnlocked('refugeLeave'),false);
  interact('refugePrincess');
  assert.equal(G.S().chapter3.epilogue,true);
  assert.equal(G.achState().refugeLeave,'unlocked');
  assert.equal(G.achUnlocked('refugeStay'),false);
  assert.ok(G.storyInteract('refugeReturnSea'));
  assert.equal(G.S().zone,'ch3Camp');
  assert.equal(G.refugeWorkstation(),false);
});
check('已有的通关存档在读档时解锁对应成就，领取只记一次',()=>{
  for (const outcome of ['stay','leave']) {
    const {G}=fixture();
    G.S().killCount.refugeBoss=1;
    G.S().chapter3={lanternGate:true,pumpGate:true,outcome,arrived:outcome==='leave',epilogue:true};
    assert.ok(G.save().ok);
    assert.equal(G.achUnlocked('refugeWell'),false);
    const soul=G.metaState().soul;
    const route=outcome==='stay'?'refugeStay':'refugeLeave';
    const other=outcome==='stay'?'refugeLeave':'refugeStay';
    assert.ok(G.load());
    assert.equal(G.achState().refugeWell,'unlocked');
    assert.equal(G.achState()[route],'unlocked');
    assert.equal(G.achUnlocked(other),false);
    assert.equal(G.metaState().soul,soul);
    assert.equal(G.achClaim(route).reward,200);
    G.metaReload();
    assert.ok(G.load());
    assert.equal(G.achState()[route],'claimed');
    assert.equal(G.achClaim(route).ok,false);
    assert.equal(G.metaState().soul,soul+200);
  }
});
check('热粥每个游戏日限购三碗，回档保留次数，跨天补货',()=>{
  const e=fixture(), {G,storage,interact,overlays}=e;
  viaLight(e,true);
  G.addItem('beibi',12,true);
  const coins=G.invCount('beibi');
  assert.equal(G.S().chapter3.porridgePurchase,undefined);
  assert.ok(G.storyInteract('refugePorridge'));
  assert.match(overlays.at(-1).text,/今日剩余 3\/3/);
  const buy=overlays.at(-1).choices[0].ok;
  const write=storage.setItem;
  storage.setItem=(key,value)=>{
    if (key==='guyuyizhang_save') throw Error('test quota');
    return write(key,value);
  };
  try { buy(); } finally { storage.setItem=write; }
  assert.equal(G.invCount('beibi'),coins);
  assert.equal(G.invCount('refugePorridge'),0);

  for (let bowl=0;bowl<3;bowl++) buy();
  assert.equal(G.invCount('refugePorridge'),3);
  assert.equal(G.invCount('beibi'),coins-6);
  buy();
  assert.match(overlays.at(-1).text,/卖完了/);
  assert.ok(G.load());
  assert.equal(G.invCount('refugePorridge'),3);
  assert.ok(G.storyInteract('refugePorridge'));
  assert.equal(overlays.at(-1).choices[0].label,'知道了');
  assert.equal(G.invCount('beibi'),coins-6);

  const day=G.S().day;
  G.timePass(1440-G.S().minute);
  assert.equal(G.S().day,day+1);
  interact('refugePorridge');
  assert.match(overlays.at(-1).text,/今日剩余 3\/3/);
  assert.equal(G.invCount('refugePorridge'),4);
  assert.equal(G.invCount('beibi'),coins-8);
});

check('外围材料次日再生，回撤在体力不足时仍然可用',()=>{
  const e=fixture(), {G,go,point}=e;
  viaLight(e,false);
  go('ch3Lantern');point('rp_gaskets');
  const used=G.pointsOf().find(p=>p.id==='rp_gaskets');
  assert.match(G.pointStatus(used),/明天/);
  assert.ok(G.removeItem('refugeGasket',G.invCount('refugeGasket')));
  G.S().stats.stamina=0;
  assert.equal(G.zoneSwimCost('ch3Lantern','ch3Camp').energy,0);
  go('ch3Camp');
  G.timePass(24*60);
  G.S().stats.stamina=70;
  go('ch3Lantern');point('rp_gaskets');
  assert.equal(G.invCount('refugeGasket'),3);
});

check('梁远和许遥的回响按旧线索触发，重载后不再重复',()=>{
  const e=fixture(), {G,go,overlays,interact}=e;
  viaLight(e,true);
  const s=G.S();
  s.killCount.refugeBoss=1;
  s.killCount.westgateCrab=1;
  Object.assign(s.flags,{storyClue_returned:true,storyClue_watch:true});
  s.chapter3={plans:true,lanternGate:true,pumpGate:true};
  interact('refugeDecide');
  interact('refugeEpilogue');
  assert.equal(overlays.at(-1).cinematic.frames.length,3);
  assert.ok(G.load());
  assert.equal(G.S().chapter3.names,true);
  assert.equal(G.S().chapter3.signed,true);
  assert.equal(G.storyInteract('refugeEpilogue'),false);
  assert.equal(G.storyInteract('refugeWestNames'),false);
});
check('住户和工坊须到场使用，借宿和高级制造分别真实结算',()=>{
  const e=fixture();
  viaLight(e,true);
  const {G,RECIPES}=e;
  const pick=RECIPES.find(r=>r.id==='r_pickblack');
  const s=G.S();
  const before=JSON.stringify(s.furniture);
  G.addItem('blackingot',2,true);G.addItem('wood',2,true);
  assert.equal(G.sleepForecast('normal'),null);
  assert.ok(G.storyInteract('refugeHousing'));
  assert.equal(s.zone,'ch3Lane');
  assert.equal(G.zoneSwimCost('ch3Camp','ch3Lane').energy,0);
  assert.ok(G.refugeAreas().some(a=>a.id==='ch3Lane'&&a.here));
  assert.ok(G.storyInteract('refugeLiangHome'));
  assert.equal(s.zone,'ch3Liang');
  assert.equal(G.refugeBed().name,'梁婶家');
  assert.equal(G.sleepForecast('watch'),null);
  Object.assign(s.stats,{stamina:15,hp:55,spirit:85,thirst:100,hunger:100});
  s.flags.wolfRaidPending=true;
  const minute=s.minute,tick=s.tick;
  const prognosis=G.sleepForecast('normal');
  G.sleep('watch');
  assert.equal(s.tick,tick);
  G.sleep('normal');
  assert.equal(s.tick,tick+8*60);
  assert.equal(s.minute,(minute+8*60)%1440);
  assert.equal(s.stats.stamina,15+prognosis.sta);
  assert.equal(s.combat,null);
  assert.equal(s.flags.wolfRaidPending,true);
  assert.ok(G.load());
  assert.equal(G.S().zone,'ch3Liang');
  assert.ok(G.storyInteract('refugeLeaveHouse'));
  assert.ok(G.storyInteract('refugeKeeperHome'));
  assert.equal(G.refugeBed().name,'守灯人家');
  assert.ok(G.storyInteract('refugeLeaveHouse'));
  assert.ok(G.storyInteract('refugeZhouShop'));
  assert.equal(G.sleepForecast('normal'),null);
  assert.match(G.canCraft(pick).reason,/图纸/);
  G.addItem('bpBlack',1,true);
  assert.ok(G.learnBlueprint('bpBlack').ok);
  assert.ok(G.refugeBorrowWorkshop('work3'));
  assert.deepEqual({...G.canCraft(pick)},{ok:true});
  const ore=G.invCount('blackingot');
  G.craft(pick);
  assert.equal(G.invCount('pickBlack'),1);
  assert.equal(G.invCount('blackingot'),ore-2);
  assert.equal(JSON.stringify(G.S().furniture),before);
  assert.ok(G.storyInteract('refugeLeaveHouse'));
  assert.equal(G.refugeBorrowWorkshop('work3'),false);
  G.addItem('blackingot',2,true);G.addItem('wood',2,true);
  assert.match(G.canCraft(pick).reason,/高级工具坊/);
});
console.log('通过 '+passes+' 项，失败 0 项\nRESULT:PASS');
