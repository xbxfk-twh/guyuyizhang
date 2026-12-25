const assert=require('node:assert/strict');
const {createEngine}=require('./helpers/engine');
const run=(name,f)=>{
 const ctx=createEngine(),g=ctx.G;
 g.newGame('hunter','normal');
 Object.assign(g.S(),{tut:null,capacity:90,inv:{}});
 f(g,ctx);
 console.log('OK',name);
};
const harvest=(g,id)=>{
 const p=g.pointsOf().find(p=>p.id===id);assert.ok(p,id);
 g.doPoint(p);
 if(g.S().combat)g.endFight(true);
};
const sea=g=>Object.assign(g.S(),{scene:'atlantis',zone:'shipwreck',day:47,inv:{lightStrong:1,diveMask:1},atlantis:{unlocked:true}});
const tasks={
 fisher:'收鱼篓',hunter:'查看套索',trainer:'收起晾干的绳子',woodcutter:'收起晾干的木板',
 herbalist:'摘几片新叶捣成药膏',beekeeper:'从草蜂箱里取蜜',smith:'开窑取炭',linghui:'取下树梢上的布包'
};
for(const id of Object.keys(tasks)){
 run('第一次出门 · '+id,(g)=>{
  const s=g.S();s.identity=id;
  const river=['fisher','trainer','smith'].includes(id);s.scene=river?'river':'forest';
  assert.equal(g.fieldFind(),null);
  harvest(g,river?'river_water':'forest_berry');
  const site=g.fieldFind();assert.equal(site?.choices.length,2);
  const option=site.choices[1], cost=Object.keys(option.need)[0],n=option.need[cost];
  g.S().inv[cost]=n-1;
  assert.equal(g.fieldAction('role','tend').ok,false);
  g.S().inv[cost]=n;
  assert.equal(g.fieldAction('role','tend').ok,true);
  assert.equal(g.invCount(cost),0);
  assert.ok(g.load());
  const prepared=g.fieldFind();
  assert.equal(prepared.choices.length,0);
  assert.notEqual(prepared.title,site.title);
  assert.equal(prepared.due,g.S().day+2);
  assert.deepEqual(prepared.expected,option.gain);
  assert.match(prepared.label,/第 3 天/);
  assert.equal(prepared.ready,false);
  const collect='回'+(river?'河畔':'树林')+tasks[id]+'。';
  assert.equal(g.currentObjective(),'第 3 天'+collect);
  g.S().day++;assert.equal(g.fieldAction('role','collect').ok,false);
  g.S().day++;const prev={...g.S().inv};
  // 人还在现场时，给眼前能看到的变化。离开后才需要提醒回哪个地方。
  assert.equal(g.currentObjective(),g.fieldFind().text);
  const scene=g.S().scene;
  g.S().scene='camp';
  assert.equal(g.currentObjective(),collect);
  g.S().scene=scene;
  assert.match(g.fieldFind().label,/可取/);
  assert.equal(g.fieldFind().ready,true);
  assert.equal(g.fieldFind().title,prepared.title);
  assert.deepEqual(g.fieldFind().choices[0].gain,prepared.expected);
  assert.ok(g.fieldAction('role','collect').ok);
  for(const [item,q] of Object.entries(option.gain))assert.equal(g.invCount(item),(prev[item]||0)+q);
  assert.equal(g.fieldAction('role','take').ok,false);
  assert.equal(g.fieldFind(),null);
 });
}
run('当日取走、离开后旧按钮失效、落盘失败可再来',(g,c)=>{
 g.S().scene='forest';harvest(g,'forest_berry');
 const set=c.storage.setItem;c.storage.setItem=()=>{throw Error('write failed');};
 assert.ok(!g.fieldAction('role','take').ok);assert.equal(g.invCount('sinew'),0);
 c.storage.setItem=set;
 g.S().scene='camp';assert.ok(!g.fieldAction('role','take').ok);
 g.S().scene='forest';assert.ok(g.fieldAction('role','take').ok);
 assert.equal(g.invCount('sinew'),1);
 assert.equal(g.fieldFind(),null);
 assert.ok(g.load());assert.equal(g.fieldFind(),null);
});
run('小满按每种日常物资累计一成，读档不中断，货币和固定奖励不变',g=>{
  const s=g.S();s.scene='river';s.day=12;s.weather='sun';
  const river=g.pointsOf().find(p=>p.id==='river_water');
  const gather=(options={})=>{
    g.doPoint({...river,time:1,energy:1,daily:0,yields:['water','berry','wood','beibi'].map(id=>({id,min:1,max:1})),...options},true,true);
    if(g.S().combat)g.endFight(true);
  };
  const amounts=()=>['water','berry','wood','beibi'].map(id=>g.invCount(id));
  gather();
  assert.deepEqual(amounts(),[1,1,1,1]);
  s.flags.xiaoman=1;
  for(let i=0;i<4;i++)gather();
  assert.deepEqual(amounts(),[5,5,5,5]);
  assert.ok(g.save().ok&&g.load());
  gather();
  assert.deepEqual(amounts(),[7,7,7,6]);
  for(let i=0;i<5;i++)gather();
  assert.deepEqual(amounts(),[12,12,12,11]);
  const once={id:'oneoff',once:true,yields:[{id:'wood',min:10,max:10},{id:'stone',min:10,max:10}]};
  gather(once);
  const onceWood=g.invCount('wood')-12;
  delete g.S().flags.xiaoman;
  gather({...once,id:'control'});
  assert.equal(g.invCount('wood')-12,2*onceWood);
  g.S().flags.xiaoman=1;
  gather({id:'fixed',yields:[{id:'water',min:10,fixed:true}]});
  assert.equal(g.invCount('water'),22);
});
for(const first of ['log','pry']){
 run('沉船救物 · '+first,(g,c)=>{
  const s=sea(g);s.equipment.cloth='diveSuit';
  assert.equal(g.fieldFind(),null);
  harvest(g,'atl_wreck');assert.equal(g.fieldFind()?.key,'wreck');
  const target=g.pointsOf().find(p=>p.id==='atl_cabin'),cost=g.pointEnergy(target);
  delete g.S().inv.diveMask;
  assert.equal(g.diveWarn().o2,false);
  g.S().toolkit=[null,null,null];
  assert.equal(g.fieldAction('wreck',first).ok,false);
  g.S().inv.diveMask=1;
  delete g.S().inv.lightStrong;assert.equal(g.fieldAction('wreck',first).ok,false);
  g.S().inv.lightStrong=1;
  assert.ok(g.fieldAction('wreck',first).ok);
  assert.equal(g.pointEnergy(target),cost-(first==='pry'?4:0));
  const second=first==='pry'?'log':'pry';
  assert.ok(!g.fieldAction('wreck',first).ok);
  g.S().zone='trench';assert.equal(g.fieldFind(),null);
  g.S().zone='shipwreck';g.S().inv.shipwood=2;
  assert.ok(!g.fieldAction('wreck',second).ok);
  assert.equal(g.invCount('shipwood'),2);
  g.S().inv.rope=1;
  assert.ok(!g.fieldAction('wreck',second,'{}').ok);
  assert.equal(g.invCount('shipwood'),2);assert.equal(g.invCount('rope'),1);
  assert.ok(g.fieldAction('wreck',second).ok);
  assert.equal(g.invCount('shipwood'),0);assert.equal(g.invCount('rope'),0);
  assert.equal(g.fieldFind(),null);
  assert.ok(g.load());
  assert.equal(g.pointEnergy(target),cost-4);
  g.S().zone='ch3Lantern';g.S().chapter3={patrolPack:true};
  assert.equal(g.fieldFind(),null);
  g.S().flags.storyClue_patrol=1;
  assert.equal(g.fieldFind().key,'cache');
  assert.ok(g.fieldAction('cache','cache').ok);
  assert.equal(g.fieldFind(),null);
  assert.equal(g.invCount('refugeGasket'),1);
 });
}
for(const priority of ['homes','pumps']){
 run('供能 · '+priority,(g)=>{
  const s=sea(g);s.zone='ch3Liang';s.chapter3={plans:true,patrolPack:true};s.flags.storyClue_patrol=1;
  const before=g.sleepForecast('sleep'),nap=g.sleepForecast('nap');
  assert.ok(before);assert.equal(g.refugeWater('ch3Pumps'),'黑雾');
  s.zone='ch3Lane';
  assert.equal(typeof g.storyDiary().next,'string');
  assert.match(g.storyDiary().next,/居民巷的备用电闸.*住户.*泵房/);
  assert.ok(g.fieldAction('feed',priority).ok);
  assert.doesNotMatch(g.storyDiary().next,/备用电闸/);
  assert.ok(!g.fieldAction('feed',priority==='homes'?'pumps':'homes').ok);
  assert.equal(g.refugeWater('ch3Pumps'),priority==='homes'?'黑雾':'浅水');
  assert.ok(g.load());
  g.S().zone='ch3Liang';
  assert.equal(g.sleepForecast('sleep').hp,before.hp+(priority==='homes'?8:0));
  assert.equal(g.sleepForecast('nap').hp,nap.hp);
  g.S().chapter3.lanternGate=true;
  assert.equal(g.sleepForecast('sleep').hp,before.hp+8);
  assert.equal(g.refugeWater('ch3Pumps'),'浅水');
  g.S().chapter3.pumpGate=true;
  assert.equal(g.refugeWater('ch3Pumps'),'干爽');
 });
}
for(const difficulty of ['normal','hard','legend']){
 run('先修闸或从旧档回来 · '+difficulty,g=>{
  const s=sea(g);s.zone='ch3Liang';s.difficulty=difficulty;
  s.chapter3={plans:true,lanternGate:true,patrolPack:true};s.flags.storyClue_patrol=1;
  assert.ok(g.refugeBed().heated);assert.equal(g.refugeWater('ch3Pumps'),'浅水');
  assert.ok(g.save().ok);assert.ok(g.load());
  assert.ok(g.refugeBed().heated);assert.equal(g.refugeWater('ch3Pumps'),'浅水');
  g.S().zone='ch3Lane';assert.equal(g.fieldFind(),null);
 });
}

run('四季拾遗 · 摘下这一页再读，背包、时间和采集次数不动',g=>{
  assert.deepEqual(Array.from(g.seasonMemories()),[]);
  for(const [id,scene,day,minute] of [['spring','river',2,490],['summer','grassland',18,1275],['autumn','forest',32,460],['winter','camp',46,1340]]){
    Object.assign(g.S(),{scene,day,minute,weather:'sun'});
    const first=g.seasonMoment();assert.equal(first?.id,id);
    const resources=()=>JSON.stringify([g.S().day,g.S().minute,g.S().inv,g.S().pointUses,g.S().gatherCount,g.S().fieldwork,g.S().buildings,g.S().hp,g.S().stamina]);
    const before=resources();
    assert.equal(g.discoverSeason('bad').ok,false);
    assert.equal(g.discoverSeason(id).ok,true);
    assert.equal(g.seasonMoment(),null);
    assert.equal(g.discoverSeason(id).ok,false);
    assert.equal(resources(),before);
    assert.ok(g.load());
    assert.equal(g.seasonMemories().at(-1)?.title,first.title);
    assert.equal(g.seasonMoment(),null);
    g.S().day+=60;assert.equal(g.seasonMoment(),null);
  }
  assert.equal(g.seasonMemories().length,4);
  g.newGame('hunter','normal');
  assert.equal(g.seasonMemories().length,0);
});
run('四季拾遗 · 只在夏夜无雨时追萤，鼠标按下后变天、战斗或走开也不误领',g=>{
  const s=g.S();Object.assign(s,{scene:'grassland',day:16,weather:'sun'});
  for(const [m,active] of [[0,true],[299,true],[300,false],[1079,false],[1080,true],[1439,true]]){
    s.minute=m;assert.equal(!!g.seasonMoment(),active);
  }
  for(const phase of [{day:31},{day:15},{weather:'rain'},{weather:'snow'},{weather:'storm'},{scene:'river'},{scene:'sea'},{combat:{}},{ending:'A'},{death:true}]){
    const base={...s};Object.assign(s,phase);
    assert.equal(g.discoverSeason('summer').ok,false);
    assert.equal(g.seasonMemories().length,0);
    Object.assign(s,base,{death:null,combat:null,ending:null});
  }
  assert.ok(g.seasonMoment());
});
run('四季拾遗 · 写入失败，彩蛋留在原处', (g,c)=>{
  Object.assign(g.S(),{scene:'river',day:12,minute:661});
  assert.ok(g.save().ok);
  const set=c.storage.setItem;c.storage.setItem=()=>{throw Error('write failed');};
  try{assert.equal(g.discoverSeason('spring').ok,false);}finally{c.storage.setItem=set;}
  assert.equal(g.seasonMemories().length,0);assert.equal(g.seasonMoment()?.id,'spring');
  assert.ok(g.load());assert.equal(g.seasonMoment()?.id,'spring');
  assert.ok(g.discoverSeason('spring').ok);
});
console.log('RESULT:PASS');
