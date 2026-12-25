const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=require('./helpers/runtime').logicFiles.map(f=>fs.readFileSync(path.join(__dirname,'../孤屿遗章-游戏 - 发布/js',f),'utf8')).join('\n');
let failWrites=false;
const data={},storage={getItem:k=>data[k]||null,setItem:(k,v)=>{if(failWrites)throw Error('disk full');data[k]=String(v);},removeItem:k=>delete data[k]},win={GUYU_CHANNEL:'taptap'};
const {Game:G,NotificationRules:N}=new Function('localStorage','window','document',source+';return {Game,NotificationRules};')(storage,win,{});
G.bind({onChange(){},onLog(){},onFight(){},onEnding(){},onOverlay(){}});
let count=0;const test=(n,f)=>{f();count++;console.log('OK '+n);};
test('新通知不在查询时写盘，活动只读一次',()=>{const before=JSON.stringify(data);assert.ok(G.noticeState().event);G.noticeState();assert.equal(JSON.stringify(data),before);assert.ok(G.markNoticeRead('event').ok);assert.equal(G.noticeState().event,false);});
test('日记累计十条提醒、打开清零、再累积十条再提醒',()=>{G.newGame('fisher','normal');G.S().tut=null;G.markNoticeRead('diary');for(let i=0;i<9;i++)G.diaryAdd('test');assert.equal(G.noticeState().diary,false);G.diaryAdd('test');assert.ok(G.noticeState().diary);G.markNoticeRead('diary');assert.equal(G.noticeState().diary,false);for(let i=0;i<10;i++)G.diaryAdd('test');assert.ok(G.noticeState().diary);});
test('图鉴按现存页签传播，物品读完后工具页仍能提醒',()=>{for(const tab of ['tool','items','mon','boss','ach'])G.markNoticeRead('collection',tab);G.S().seen.wood=1;delete G.metaState().noticeRead.collection.items;G.metaState().noticeRead.collection.res=[];assert.ok(G.noticeState().items&&G.noticeState().collection&&G.noticeState().menu);assert.equal(G.noticeState().tool,false);G.markNoticeRead('collection','items');assert.equal(G.noticeState().collection,false);G.S().seen.ironSword=1;assert.ok(G.noticeState().items&&G.noticeState().tool);G.markNoticeRead('collection','items');assert.equal(G.noticeState().items,false);assert.ok(G.noticeState().tool&&G.noticeState().collection);G.markNoticeRead('collection','tool');assert.equal(G.noticeState().collection,false);});
test('旧账号已知物品作为已读起点，不依赖退役资源页',()=>{const m={seenItems:{wood:1},seenMon:{rabbit:1},ach:{}};N.migrate(m);assert.ok(m.noticeRead.collection.items.includes('wood'));assert.ok(m.noticeRead.collection.mon.includes('rabbit'));assert.equal(m.noticeRead.apkDownload,undefined);});
test('普通每日赠礼加一点、重复点击和导入旧档不能再领',()=>{const old=G.exportCode(),random=Math.random;Math.random=()=>0.9;try{const before=G.adCoinBalance(),r=G.claimDailyGift();assert.ok(r.ok);assert.equal(r.amount,1);assert.equal(r.msg,'星之点 +1 · 魂点 +10 · 备份点 +1');assert.equal(G.noticeState().sign,false);assert.equal(G.adCoinBalance(),before+1);assert.equal(G.claimDailyGift().ok,false);assert.ok(G.importCode(old).ok);assert.equal(G.dailyGiftState().canClaim,false);}finally{Math.random=random;}});
test('三成区间命中时为总计五点，独立版沿用星之点',()=>{const today=G.dailyGiftState().today;delete G.metaState().adWallet['shop-daily:'+today];const random=Math.random;Math.random=()=>0.2;win.GUYU_CHANNEL='standalone';try{const r=G.claimDailyGift();assert.ok(r.ok);assert.equal(r.amount,5);assert.equal(r.msg,'运气不错！星之点 +5');}finally{Math.random=random;win.GUYU_CHANNEL='taptap';}});
test('旧档已领商城币仍可补领签到，且不重复发币',()=>{
 const meta=G.metaState();meta.lastSign='2000-01-01';
 // 模拟只有商城币、没有签到凭据的旧档。
 delete meta.adWallet['sign-daily:'+G.dailyGiftState().today];
 const coins=G.adCoinBalance(),soul=meta.soul,backups=meta.backupPoints;
 assert.ok(G.noticeState().adshop);
 const result=G.claimDailyGift();
 assert.ok(result.ok);
 assert.equal(result.amount,0);
 assert.equal(G.adCoinBalance(),coins);
 assert.equal(G.metaState().soul,soul+10);
 assert.equal(G.metaState().backupPoints,backups+1);
 assert.equal(G.noticeState().adshop,false);
});
test('本地写满时仍能得到稳定应急迁移身份，不要求整档保存',()=>{delete G.metaState().transferOwner;delete data.guyuyizhang_transfer_owner;failWrites=true;try{const id=G.transferOwner();assert.match(id,/^[a-f0-9]{32}$/);assert.equal(G.transferOwner(),id);}finally{failWrites=false;}});
test('赠礼写入失败不加余额、不消除红点，重试不重新抽奖',()=>{const today=G.dailyGiftState().today;delete G.metaState().adWallet['shop-daily:'+today];storage.setItem('guyuyizhang_meta',JSON.stringify(G.metaState()));const before=G.adCoinBalance(),random=Math.random;Math.random=()=>0.9;failWrites=true;try{assert.equal(G.claimDailyGift().ok,false);assert.equal(G.adCoinBalance(),before);assert.ok(G.noticeState().adshop);}finally{failWrites=false;Math.random=()=>0;}try{const r=G.claimDailyGift();assert.ok(r.ok);assert.equal(r.amount,1);assert.equal(G.adCoinBalance(),before+1);}finally{Math.random=random;}});
test('恢复签到前的备份，保留实领点数，跨端同日按凭据补差不叠加',()=>{
 const fresh=()=>{
  const {G}=require('./helpers/engine').createEngine();
  G.newGame('hunter','normal');
  return G;
 };
 const day=fresh().dailyGiftState().today,sign='sign-daily:'+day,gift='shop-daily:'+day;
 const fixture=(tier,coins)=>{
  const g=fresh(),m=g.metaState();
  m.soul=10*tier;m.backupPoints=3+tier;m.lastSign=day;
  m.adWallet={[sign]:{coins:0,soul:10*tier,backups:tier},[gift]:{coins,soul:0}};
  return g.exportCode();
 };
 const old=fresh().exportCode(),mobile=fixture(1,5),desktop=fixture(2,2);
 for (const order of [[mobile,desktop],[desktop,mobile]]) {
  const g=fresh();
  for (const code of [...order,old,...order,old]) {
   assert.ok(g.importCode(code).ok);
   assert.equal(g.dailySign().ok,false);
   assert.equal(g.claimDailyGift().ok,false);
   assert.equal(g.dailyGiftState().canClaim,false);
   const m=g.metaState();
   assert.equal(m.soul,m.adWallet[sign].soul);
   assert.equal(m.backupPoints,3+m.adWallet[sign].backups);
  }
  const m=g.metaState();
  assert.equal(m.soul,20);assert.equal(m.backupPoints,5);
  assert.equal(m.adWallet[gift].coins,5);
 }
 // 恢复消费后的存档时不能把整笔签到再发一次。
 const g=fresh();assert.ok(g.importCode(desktop).ok);
 g.metaState().soul-=8;g.metaState().backupPoints--;
 const spent=g.exportCode();assert.ok(g.importCode(spent).ok);
 assert.equal(g.metaState().soul,12);assert.equal(g.metaState().backupPoints,4);
});
console.log(`通过 ${count} 项，失败 0 项\nRESULT:PASS`);
