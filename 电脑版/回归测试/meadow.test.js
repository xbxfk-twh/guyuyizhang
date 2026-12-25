// 仅用隔离内存模拟一趟草地往返。一次点击只在实际使用后扣费。
const assert=require('node:assert/strict');
const {createEngine}=require('./helpers/engine');
function visit(seed){
 const {G:g}=createEngine({seed});g.newGame('fisher','normal');const s=g.S();
 s.scene='grassland';s.day=16;s.minute=470;s.weather='sun';s.tut=null;s.capacity=500;
 const horse=g.pointsOf().find(p=>p.id==='grass_horse'),trap=g.pointsOf().find(p=>p.id==='grass_trap');
 let prompt;g.bind({onOverlay:o=>{prompt=o;}});
 const tryHorse=()=>{prompt=null;g.doPoint(horse);return prompt?.choices;};
 return {g,s,horse,trap,tryHorse};
}
let win=false,fail=false;
for(let i=11;i<83&&!(win&&fail);i++){
 const {g,s,horse,tryHorse}=visit(i);
 const counts=()=>[s.minute,s.stats.stamina,s.stats.thirst,g.invCount('thatch'),s.pointUses.grass_horse||0];
 if(g.invCount('thatch'))g.removeItem('thatch',g.invCount('thatch'));
 const start=counts();const c=tryHorse();c[1].ok();c[0].ok();assert.deepEqual(counts(),start);
 tryHorse()[0].ok();assert.deepEqual(counts(),start);
 g.addItem('thatch',14,true);
 const action=tryHorse()[0],duration=g.pointMinutes(horse);
 action.ok();const result=counts();action.ok();assert.deepEqual(counts(),result);
 assert.equal(result[0],start[0]+duration);assert.equal(result[3],9);assert.equal(result[4],1);
 assert.ok(!g.pointAvailable(horse));s.pointUses={};s.day++;
 if(s.flags.horse){win=true;assert.ok(!g.pointAvailable(horse));}
 else{fail=true;assert.ok(g.pointAvailable(horse));}
}
assert.ok(win&&fail);
{
 const {g,s,trap}=visit(30);
 s.dailyReport={day:s.day,trap:{placed:1,caught:true}};s.traps={placed:1,day:s.day-1};
 g.addItem('trap',1,true);g.doPoint(trap);
 assert.equal(s.traps.placed,2);assert.ok(s.dailyReport.trap.caught);
 assert.equal(g.claimDailyTrap('pen').ok,false);assert.equal(s.traps.placed,2);
 s.day++;g.collectDailyReport();assert.ok(s.dailyReport.trap.caught);
 s.furniture.pen=1;assert.equal(g.claimDailyTrap('pen').ok,true);assert.equal(s.traps.placed,1);
 assert.equal(g.claimDailyTrap('kill').ok,false);assert.equal(g.liveInfo('pen').count,1);
}
console.log('OK 草地 · 取消 / 缺草 / 再试 / 驯服 / 陷阱收获保留与只领一次');
console.log('RESULT:PASS');
