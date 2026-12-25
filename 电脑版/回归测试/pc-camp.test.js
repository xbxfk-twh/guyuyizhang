const assert=require('node:assert/strict');
const {withRoom,examineCrab}=require('./helpers/room');
async function readInvitation(p) {
 await p.wait("document.querySelector('.peer-badge[data-invite]')?.innerText.includes('查看房间码')");
 assert.equal(await p.ev("document.querySelector('#room-scene-status').innerText.includes(CoopSession.status().code)"),false);
 await p.shot('pc-invite-camp.png');
 await p.click('.peer-badge');
 await p.wait("!!document.querySelector('#room-code')?.offsetWidth");
 const code=await p.ev("document.querySelector('#room-code').textContent");
 assert.match(code,/^[A-F0-9]{8}$/);
 assert.equal(code,await p.ev("CoopSession.status().code"));
 try{
  // 只观察本页选区，不读取或写入机器的真实剪贴板。
  await p.ev("window.__selected=[];document.execCommand=cmd=>{__selected.push([cmd,getSelection().toString()]);return __selected.length===2};true");
  await p.click('[data-room-copy]');
  assert.equal(await p.ev('getSelection().toString()'),code);
  await p.click('[data-room-copy]');
  assert.deepEqual(await p.ev('__selected'),[['copy',code],['copy',code]]);
  assert.equal(await p.ev('getSelection().toString()'),'');
 }finally{await p.ev("delete document.execCommand;delete window.__selected;true");}
 await p.click('#modal .modal-x');
 return code;
}
withRoom(async(a,b,url)=>{
 await a.wait("!!document.querySelector('.peer-badge:not([data-invite])')");
 const both=fn=>Promise.all([a,b].map(fn));
 const spot='[data-hotspot="sharedShelter"]';
 const site=(p,stage)=>p.wait(`document.querySelector('${spot}[data-stage="${stage}"] img')?.naturalWidth>0`);
 await both(async p=>{
  assert.ok(await p.ev("Game.S().day===1&&!CoopSession.status().shelter.unlocked&&!document.querySelector('[data-hotspot=sharedShelter]')"));
 });
 await b.click('.peer-badge');
 await b.wait("!!document.querySelector('[data-night=sleep]')?.offsetWidth");
 assert.ok(await b.ev("!!document.querySelector('[data-room-box]')?.offsetWidth&&!document.querySelector('[data-roof]')?.offsetWidth"));
 await b.shot('pc-room-day1.png');
 await examineCrab(a);
 await b.wait("!!document.querySelector('[data-roof]')?.offsetWidth");
 await b.click('#modal .modal-x');
 await both(p=>site(p,'site'));
 console.log('首日可共享、过夜，线索不解锁，首次查看后双方都能合建');
 async function inspectSite(p,name) {
  await p.click('#modal .modal-x');
  await p.wait("!document.querySelector('#modal.open')");
  await p.sleep(350);
  assert.equal(await p.ev(`[...document.querySelectorAll('#hotspots .hotspot')].every(h=>{
   const r=h.getBoundingClientRect();
   return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.hotspot')===h;
  })`),true,'camp control blocked '+name);
  await p.shot('pc-shelter-'+name+'.png');
  await p.click(spot);
  await p.wait("!!document.querySelector('.shared-camp')");
 }
 await both(async p=>{
  assert.equal(await p.ev("localStorage.getItem('guyuyizhang_save')"),null);
  await p.ev("Object.assign(Game.S().inv,{wood:16,thatch:6});Game.S().stats.stamina=24;Game.saveAndFlush().then(r=>r.ok)");
  await site(p,'site');
  await p.click(p===b?'.peer-badge':spot);
  await p.wait("!!document.querySelector('.shared-camp')");
 });
 await a.click('[data-errand=wood]');
 await b.wait("CoopSession.status()?.peer?.errand==='wood'");
 await b.click('[data-errand=thatch]');
 await a.wait("CoopSession.status()?.peer?.errand==='thatch'");
 await both(p=>p.wait("document.querySelector('.camp-update')?.hidden===true"));
 await a.shot('pc-room-shelter.png');
 await a.click('[data-errand=wood]');
 await b.wait('!CoopSession.status().peer.errand');
 await a.click('[data-errand=wood]');
 await a.click('[data-room-box]');await a.click('[data-room-qty="5"]');
 await a.click('[data-room-supply=wood][data-room-delta="-1"]');
 await b.wait('CoopSession.status().stock.wood===5');
 await a.wait("Game.invCount('wood')===11");
 await b.click('[data-room-box]');await b.click('[data-room-qty="200"]');
 await b.wait("document.querySelector('.camp-update')?.innerText.includes('队友存入共享箱')&&document.querySelector('.camp-update').innerText.includes('木材 ×5')");
 await b.shot('pc-room-stock.png');
 await b.click('[data-room-supply=wood][data-room-delta="1"]');
 await b.wait("Game.invCount('wood')===21");
 await a.wait("document.querySelector('.camp-update')?.innerText.includes('从共享箱取走')");
 await both(async p=>{
  await p.click('#modal .modal-x');await p.wait('!!document.querySelector(".shared-camp")');
 });
 await inspectSite(a,'site');
 await a.click('[data-roof=wood]');
 await both(p=>site(p,'frame'));
 await a.wait('!CoopSession.status().errand');
 await b.wait('!CoopSession.status().peer.errand');
 await inspectSite(b,'frame');
 await b.click('[data-roof=thatch]');
 await both(p=>site(p,'roof'));
 await b.wait('!CoopSession.status().errand');
 await inspectSite(a,'roof');
 await both(p=>p.wait('CoopSession.status().shelter.complete'));
 assert.equal(await a.ev("Game.invCount('wood')"),3);
 assert.equal(await b.ev("Game.invCount('thatch')"),0);
 await a.click('[data-night=sleep]');await b.wait("CoopSession.status().night.peer==='sleep'");
 await a.click('[data-night=cancel]');await b.wait('!CoopSession.status().night.peer');
 const start=await b.ev("CoopSession.worldMinute()");
 await b.click('[data-night=watch]');await a.wait("CoopSession.status().night.peer==='watch'");
 await a.wait("document.querySelector('.camp-update')?.innerText.includes('补好了雨棚')");
 await a.shot('pc-room-consent.png');
 await a.click('[data-night=sleep]');
 await both(p=>p.wait('Game.S().roomNight===1'));
 const now=await a.ev('CoopSession.worldMinute()');
 assert.ok(now-start>=480&&now-start<490);
 assert.ok(await a.ev("Game.S().stats.stamina>85&&Game.S().stats.hunger<=80"));
 assert.ok(await b.ev("Game.S().stats.spirit<=85"));
 const prev=await a.ev('Game.S().stats.stamina');
 await a.wait('!CoopSession.status().pending');await a.ev("Game.saveAndFlush().then(r=>r.remote.ok)");
 await a.click('[data-room-exit]');await a.click('#btn-coop');
 await b.click('[data-room-box]');await b.click('[data-room-qty="1"]');
 await b.click('[data-room-supply=wood][data-room-delta="-1"]');
 await b.wait("Game.invCount('wood')===20&&CoopSession.status().stock.wood===1");
 await a.click('[data-room-open=resume]');
 await a.wait('!!Game.S()&&!!document.querySelector("#top-day")');
 await a.sleep(1200);
 await site(a,'roof');
 assert.equal(await a.ev('Game.S().stats.stamina'),prev);
 assert.ok(await a.ev("Game.S().roomNight===1 && CoopSession.status().shelter.complete && !localStorage.getItem('guyuyizhang_save')"));
 await a.click(spot);
 await a.wait("document.querySelector('.camp-update')?.innerText.includes('木材 ×1')");
 await a.shot('pc-room-return.png');
 await b.click('#modal .modal-x');
 await b.wait("!!document.querySelector('.shared-camp')");
 await both(async p=>{
  await p.ev("document.documentElement.style.setProperty('--pc-text','1.3');Locale.set('en');true");
  await p.sleep(440);
  if(!await p.ev("!!document.querySelector('.shared-camp')"))await p.click(spot);
  await p.wait("document.querySelector('.camp-update')?.innerText.includes('Your partner')");
  assert.ok(await p.ev(`['.modal-content','.room-summary','.camp-update','.camp-cost','.night-choices'].every(k=>{
    const n=document.querySelector(k);return n.clientWidth>=1&&n.scrollWidth<=n.clientWidth+1;
  })`));
  await p.shot('pc-room-return-en-'+(p===a?'wide':'narrow')+'.png');
  const en=await p.ev("document.querySelector('#modal').innerText");
  assert.ok(!/[一-鿿]/.test(en)&&en.includes('Camp shelter')&&en.includes('Spend the night')&&en.includes('Room code'),en);
 });
 await a.click('[data-open=roomRules]');
 await b.click('[data-room-box]');
 await a.wait("!!document.querySelector('#room-rules-title')");
 await b.wait("!!document.querySelector('.camp-crates')");
 await both(async p=>{
   const msg=await p.ev("document.querySelector('#modal').innerText");
   assert.ok(!/[一-鿿]/.test(msg),msg);
   await p.shot(p===a?'pc-room-rules-en.png':'pc-room-box-en.png');
   await p.ev("Locale.set('zh');true");
   await p.wait(p===a?"document.querySelector('#modal').innerText.includes('分工')":"document.querySelector('#modal').innerText.includes('从箱子取出')");
 });
 console.log('RESULT:PASS');
},readInvitation).catch(e=>{console.error(e);process.exitCode=1});
