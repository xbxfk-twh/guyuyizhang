/* 双人房间重连只校准世界日历。在场的活动仍按模拟分钟结算。 */
const assert=require('node:assert/strict');
const {createEngine}=require('./helpers/engine');
let passed=0;
function setup() {
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
 const session={time:480,anchor:null,pending:false,active:()=>true,storage:()=>storage,worldMinute:()=>session.time,
  status:()=>({code:'C0FFEE18',pending:session.pending}),takeArrival:()=>{const x=session.anchor;session.anchor=null;return x;}};
 const {G,events}=createEngine({session});
 G.newGame('hunter','normal');
 const r=G.S(); r.tut=null;
 return {G,r,session,data,events};
}
function test(label,fn){fn(setup());console.log('OK',label);passed++;}
test('营地重连四天后没有死亡、腐坏、蜂蜜或田间产出',({G,r,session})=>{
 r.furniture.beehive=1;r.hiveHoney=2;r.crops=[{id:'wheat',remain:3}];
 r.pointUses={search:2};r.laochao.arrived=true;r.laochao.arrivedDay=1;
 const before=JSON.stringify([r.stats,r.tick,r.inv,r.crops,r.hiveHoney]);
 session.anchor=session.time=480+1440*4;
 for(let i=0;i<98;i++)G.advanceRoomClock();
 assert.equal(!!r.death,false);assert.equal(r.day,5);assert.equal(r.minute,480);
 assert.equal(JSON.stringify([r.stats,r.tick,r.inv,r.crops,r.hiveHoney]),before);
 assert.deepEqual(r.pointUses,{});assert.equal(r.laochao.arrived,false);
});
test('潜水重连不追扣，回房后的整点仍结算',({G,r,session})=>{
 r.scene='atlantis';r.zone='trench';G.addItem('diveSuit',1,true);r.equipment.cloth='diveSuit';r.toolDurs.diveSuit=[13];r.dur.diveSuit=13;
 const hp=r.stats.hp,tick=r.tick;
 session.anchor=session.time=4*1440+539;
 G.advanceRoomClock();assert.equal(r.stats.hp,hp);assert.equal(r.dur.diveSuit,13);
 session.time=4*1440+540;G.advanceRoomClock();assert.equal(r.tick,tick+1);assert.equal(r.dur.diveSuit,12);
 G.advanceRoomClock();assert.equal(r.dur.diveSuit,12);
});
test('在场推进跨夜只结算一次，旧响应不倒退',({G,r,session})=>{
 r.minute=1438;r.furniture.beehive=1;r.hiveHoney=1;
 session.time=1441;G.advanceRoomClock();assert.equal(r.day,2);assert.equal(r.hiveHoney,2);
 session.time=1439;G.advanceRoomClock();assert.equal(r.minute,1);assert.equal(r.hiveHoney,2);
});
test('存取待确认时不消费到达锚点，恢复后只算在线时间',({G,r,session})=>{
 const tick=r.tick;session.pending=true;session.anchor=490;session.time=496;
 G.advanceRoomClock();assert.equal(r.minute,480);assert.equal(session.anchor,490);
 session.pending=false;G.advanceRoomClock();assert.equal(r.minute,496);assert.equal(r.tick,tick+6);
});
test('战斗状态与伙伴伤势不随重连重置',({G,r,session})=>{
 r.combat={enemy:{id:'boar'},ehp:15,round:4};r.companion={id:'dog',hp:12,hunger:15};
 const before=JSON.stringify([r.combat,r.companion,r.stats,r.tick]);session.anchor=session.time=7*1440+390;
 G.advanceRoomClock();assert.equal(r.day,8);assert.equal(r.minute,390);
 assert.equal(JSON.stringify([r.combat,r.companion,r.stats,r.tick]),before);
});
console.log('通过 '+passed+' 项，失败 0 项\nRESULT:PASS');
