'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// 仅传入本机受信任的 Tap 工程目录。两边都使用内存储存，无需帐号或浏览器。
if(process.argv.length!==3)throw new Error('请提供 Tap 工程根目录');
const pc=path.resolve(__dirname,'../..'),tap=path.resolve(process.argv[2]);
assert.notEqual(fs.realpathSync(pc),fs.realpathSync(tap));
assert.ok(fs.existsSync(path.join(pc,'孤屿遗章-游戏 - 发布/js/ui/steam-controls.js')));
assert.ok(fs.existsSync(path.join(tap,'孤屿遗章-游戏 - 发布/js/ads.js')));
const read=(p,file)=>fs.readFileSync(path.join(p,'孤屿遗章-游戏 - 发布','js',file),'utf8');
const data=p=>new Function('window',read(p,'data.js')+';return {ITEMS,IDENTITIES,DIFFICULTIES,SCENES,RECIPES,CROPS,BUILDING_CHAINS,FURNITURE,ATLANTIS_FURNITURE,ATLANTIS_HOTSPOTS,ATLANTIS_MAP_ARROWS,ATLANTIS_SWIM_ENCOUNTERS,ENEMIES,WEATHER,MAP_ARROWS,CAMP_HOTSPOTS,SCENE_HOTSPOTS,STORY_EVENTS,RANDOM_EVENTS,SKILL_TREES,META_NODES,RELICS,ENDINGS,ACHIEVEMENTS,MERCHANTS,SEASONAL_COMMISSIONS,TOWN,BLACKMARKET,LAOCHAO,SEASONS}')({GUYU_PUBLIC_ENTRY_POINTS:false});
const a=data(pc),b=data(tap);
for(const k in a)assert.deepEqual(a[k],b[k],k);
console.log('Data match:',Object.keys(a).length,'tables',Object.keys(a.ITEMS).length,'items',a.RECIPES.length,'recipes',Object.keys(a.ENEMIES).length,'enemies');
const start=(p,seed=20261114)=>{const h=require(path.join(p,'回归测试/helpers/engine')).createEngine({seed});h.G.newGame('hunter','normal');return h;};
let count=0;
for(const [source,dest,mult] of [[pc,tap,2],[tap,pc,1]]){
 for(const [id,scene,zone,first] of [['crab','river','',3],['dog','forest','',10],['cuttle','atlantis','coral',30],['shrew','atlantis','ch3Garden',50]]){
  for(const d of [first-1,first]){
   const {G:x}=start(source), st=x.S();st.tut=null;
   st.flags.cupTracks=true;Object.assign(st,{scene,zone,day:d,fieldwork:{role:{kind:'hunter',due:d+1}}});
   assert.ok(x.trackRecipe('r_plank').ok);
   const old=x.exportCode();assert.ok(x.claimDailyGift().ok);const code=x.exportCode();
   const {G:y,CompanionRules:rules}=start(dest);
   for(const payload of [code,old,old,code,old]){
    const result=y.importCode(payload);assert.equal(result.ok,true,JSON.stringify(result).slice(0,120));count++;
    assert.equal(y.S().day,d);assert.equal(y.S().scene,scene);assert.equal(y.S().recipeGoal,'r_plank');
    assert.deepEqual(y.S().fieldwork,st.fieldwork);
    assert.equal(!!rules.encounter(y.S(),id),d===first);
    assert.equal(y.claimDailyGift().ok,false);assert.equal(y.dailySign().ok,false);
    assert.equal(y.metaState().soul,10*mult);assert.equal(y.backupPoints(),3+mult);
   }
   const {G:z,CompanionRules:home}=start(source);assert.ok(z.importCode(y.exportCode()).ok);count++;
   assert.equal(z.S().day,d);assert.equal(z.S().scene,scene);assert.equal(z.S().recipeGoal,'r_plank');
   assert.equal(!!home.encounter(z.S(),id),d===first);
   assert.equal(z.claimDailyGift().ok,false);assert.equal(z.backupPoints(),3+mult);
  }
 }
}
console.log('Roundtrip: '+count+' imports, both directions, day gates, role choice, pinned recipe and reward receipts OK');
for(const p of [pc,tap]){
 const x=start(pc).G,y=start(tap,6111112).G;
 const old=x.exportCode();
 assert.ok(x.claimDailyGift().ok);assert.ok(y.claimDailyGift().ok);
 const pcSave=x.exportCode(),tapSave=y.exportCode();
 for(const order of [[pcSave,tapSave],[tapSave,pcSave]]){
  const z=start(p).G;
  for(const code of order.concat(old,order,old)){assert.ok(z.importCode(code).ok);assert.equal(z.claimDailyGift().ok,false)}
  assert.equal(z.metaState().soul,20);assert.equal(z.backupPoints(),5);
  assert.equal(Object.values(z.metaState().adWallet).reduce((n,v)=>n+v.coins,0),10);
 }
}
console.log('RESULT:PASS');
