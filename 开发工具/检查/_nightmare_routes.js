/* 可选平衡推演。按需运行，仅读取游戏源码，存档全在内存。node 开发工具/检查/_nightmare_routes.js [--json] */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../孤屿遗章-游戏 - 发布');
const {logicFiles}=require('../../回归测试/helpers/runtime.js');
const source=logicFiles.map(f=>fs.readFileSync(path.join(root,'js',f),'utf8')).join('\n');
const version=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/window\.BUILD_VER\s*=\s*['"]([^'"]+)/)[1];
function rng(seed){
  let state=seed*977;
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}
const noop=()=>{};
let roll=()=>.8, store={};
const math=Object.create(Math);math.random=()=>roll();
const ls={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
const {G,N,S,F,enemies}=new Function('localStorage','window','document','console','Math','setTimeout','clearTimeout','CoopSession',
  source+'\nreturn {G:Game,N:NightWatch,S:NightStrike,F:CombatField,enemies:ENEMIES};'
)(ls,{},{cookie:''},{log:noop,warn:noop},math,()=>1,noop,undefined);
G.bind({onChange:noop,onLog:noop,onFight:noop,onOverlay:noop,onEnding:noop});
function start(){
  roll=()=>.8;store={};G.metaState().challengeUnlocked=true;
  G.newGame('fisher','nightmare');
  const s=G.S();s.tut=null;s.capacity=990;
  assert.equal(s.difficulty,'nightmare');return s;
}
const route=[['river','','river_water','river_fish','river_reeds'],['forest','','forest_tree','forest_vine','forest_berry'],
  ['bamboo','','bamboo_cut','bamboo_fiber','bamboo_shoot']].flatMap(([scene,...ids])=>ids.map(id=>({scene,id})));
const base=start();
function travel(day,mode){
  const ready=mode==='prepared',tired=mode==='tired',runs=320,counts=Array(route.length+1).fill(0);
  let fights=0,heat=0;
  for(let i=1;i<=runs;i++){
    const pick=rng(i*1301),s=JSON.parse(JSON.stringify(base));
    s._runId='playtest-'+i;s.day=day+i%6;s.weather=i%3?'sun':'rain';
    s.stats.spirit=tired?51:86;s.stats.hunger=tired?36:73;
    if(ready)N.write(s,{...N.read(s),quiet:2});
    let last=-3,hits=0;
    for(const [idx,{scene,id}] of route.entries()){
      s.minute=(tired?1140:500)+24*idx;s.scene=scene;
      const kind=id?'gather':'move',f=N.forecast(s,kind,{scene,id,lantern:ready});
      assert(f.active&&!f.protectedSite&&f.chance>=0&&f.chance<=1);
      const hit=pick()<f.chance;
      N.step(s,f,kind,id,noop);
      // 只比较行程风险。每次都按战胜普通梦魇处理，忽略战斗耗时及补给消耗。
      if(hit){
        assert(idx-last>2,'战斗后的两次行动又被打断');last=idx;hits++;
        N.result(s,enemies.nightmare1,true,noop,noop);
      }
    }
    counts[hits]++;fights+=hits;heat+=N.read(s).heat;
  }
  return {day,mode,runs,counts,mean:+(fights/runs).toFixed(2),heat:+(heat/runs).toFixed(1)};
}
function rotation(){
  const orders=new Set(),edges=new Set(),sequences=new Set();
  for(let k=1;k<=1000;k++){
    const s={...base,_runId:'e'+k},row=[];let last=-1;
    for(let cycle=0;cycle<40;cycle++){
      const block=[];
      for(let j=1;j<=6;j++){
        s.day=cycle*6+j;
        const omen=N.info(s).omen;
        assert.notEqual(omen,last);
        if(last>=0)edges.add(last+'-'+omen);
        last=omen;block.push(omen);
      }
      assert.equal(new Set(block).size,6);orders.add(block.join(''));row.push(block.join(''));
    }
    sequences.add(row.join('.'));
  }
  return {orders:orders.size,edges:edges.size,sequences:sequences.size};
}
function snapshot(tier,weapon,prepared){
  const p=start();p.scene='forest';p.day={5:80,6:120,7:150}[tier];
  const gear=weapon==='sword'?['blackGreatSword']:['sourceSpear','steelShield'];
  for(const id of [...gear,'sourceArmor','pearlNeck']){G.addItem(id,1,true);G.equip(id)}
  assert.equal(p.equipment.weapon,gear[0]);
  if(weapon==='shield')assert.equal(p.equipment.weapon2,'steelShield');
  if(prepared){
    p.nightmareInfusions={nightmareSoul:['hard','blade'],nightmareSoul2:['hard','blade'],nightmareSoul3:['hard','blade']};
    p.killCount.refugeBoss=1;p.nightmare={watch:{ward:true,notes:7}};
  }
  p.permUsed={tideVitalPill:5};p.stats.hp=G.charStats().maxhp;
  assert.equal(p.stats.hp,120);G.addItem('bandage',2,true);
  G.save();return {...store};
}
function action(c,tier,policy,blockedPhase){
  if(policy==='basic')return ['attack',0];
  const sign=S.current(c);
  if(sign&&(policy==='guard'||(['mixed','clear'].includes(policy)&&blockedPhase!==(c.nightPhase||0)))&&G.combatActionInfo('defend').available)return ['defend',0];
  if(sign&&(['dodge','mixed','clear'].includes(policy))){
    const safe=Object.keys(F.directions).filter(d=>{const p=F.availableStep(c,d);return p&&!S.inside(sign,p)});
    assert(safe.length,'没有可用的安全格');
    return ['move',safe.find(d=>d!=='back')||safe[0]];
  }
  if(tier===7&&[2,3].includes(c.round%4)&&G.combatActionInfo('defend').available&&
      c.enemies.some(e=>e.id==='nightmareBoss'))return ['defend',0];
  // 只改变普通攻击的目标。站到底排且有紧邻的残像时，先给自己腾出路。
  if(policy==='clear'&&c.enemies.length>=2&&F.open(c).player.depth===0){
    const near=c.enemies.findIndex(e=>e.id==='nightmareEcho'&&F.range(c,e)===1);
    if(near>=0)return ['attack',near];
  }
  if(c.enemies.length>=2&&G.sweepInfo()?.usable&&!G.combatActionInfo('sweep').approaching)return ['sweep',0];
  return ['attack',0];
}
function combat(tier,weapon,prepared){
  const prior=snapshot(tier,weapon,prepared),runs=100;
  const fight=(seed,policy)=>{
    store={...prior};roll=rng(seed*11+tier);
    assert(G.load());const s=G.S();assert(s.stats.hp===120&&!s.combat&&!s.death&&!s.ending);
    G.startFight(enemies['nightmare'+(tier===7?'Boss':tier)],true);
    const c=s.combat;
    let rounds=0,moves=0,blocks=0,echoAttacks=0,blockedPhase=-1;
    while(s.combat?.enemies.length&&s.stats.hp>0){
      // 连续举盾会少很多次反击，记录超过 88 轮的慢局，同时检查每回合推进。
      if(++rounds>(['guard','mixed','clear'].includes(policy)?320:88))throw Error('战斗长时间未结束 '+[tier,weapon,prepared,seed,policy].join('/'));
      if(policy!=='basic'&&s.stats.hp<=93&&c.usedItems<2)assert(G.useItemInFight('bandage'));
      const [op,target]=action(c,tier,policy,blockedPhase);
      if(op==='move')moves++;
      if(op==='attack'&&target>0)echoAttacks++;
      if(op==='defend'&&S.current(c)){blocks++;blockedPhase=c.nightPhase||0;}
      const turn=c.round;
      G.fightAction(op,target);
      assert(!s.combat||s.combat.round>turn||s.stats.hp<=0,'战斗没有按回合推进');
    }
    const win=s.stats.hp>0&&!c.enemies.length;
    assert(win||s.death||s.ending,'未正常结算');
    return {win,hp:win?s.stats.hp:0,rounds,moves,blocks,echoAttacks,items:c.usedItems};
  };
  const results={};
  for(const mode of ['basic','stand','dodge',...(weapon==='shield'?['guard','mixed',...(tier===7?['clear']:[])]:[])]){
    const rows=Array.from({length:runs},(_,i)=>fight(i+1,mode));
    const wins=rows.filter(r=>r.win);
    const mean=(key,set=rows)=>set.length?+(set.reduce((a,r)=>a+r[key],0)/set.length).toFixed(2):null;
    results[mode]={wins:wins.length,long:rows.filter(r=>r.rounds>88).length,peak:Math.max(...rows.map(r=>r.rounds)),hp:mean('hp',wins),rounds:mean('rounds'),bandages:mean('items'),moves:mean('moves'),blocks:mean('blocks'),echoAttacks:mean('echoAttacks'),
      outcome:rows.map(r=>r.win?'1':'0').join('')};
  }
  const pairs={both:0,dodge:0,stand:0,neither:0};
  for(let i=0;i<runs;i++){
    const d=results.dodge.outcome[i]==='1',s=results.stand.outcome[i]==='1';
    pairs[d?(s?'both':'dodge'):(s?'stand':'neither')]++;
  }
  return {tier,weapon,prepared,runs,results,pairs};
}
const travelRows=[1,25,65,125,205].flatMap(day=>['daylight','prepared','tired'].map(mode=>travel(day,mode)));
const cycles=rotation(),battles=[];
for(const tier of [5,6,7])for(const weapon of ['sword','shield'])for(const prepared of [false,true]){
  battles.push(combat(tier,weapon,prepared));
}
if(process.argv.includes('--json'))console.log(JSON.stringify({version,travel:travelRows,cycles,battles}));
else{
  console.table(travelRows.map(({day,mode,mean,counts})=>({day,mode,mean,zero:counts[0],threePlus:counts.slice(3).reduce((a,n)=>a+n,0)})));
  console.log(cycles);
  console.table(battles.map(({tier,weapon,prepared,results:r,pairs:p})=>({tier,weapon,prepared,
    basic:r.basic.wins,stand:r.stand.wins,dodge:r.dodge.wins,guard:r.guard?.wins??'-',mixed:r.mixed?.wins??'-',clear:r.clear?.wins??'-',dodgeOnly:p.dodge,standOnly:p.stand,winHP:r.dodge.hp})));
}
