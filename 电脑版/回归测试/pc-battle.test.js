const assert=require('node:assert/strict');
const {withRoom,examineCrab}=require('./helpers/room');
withRoom(async(a,b,url)=>{
 const both=fn=>Promise.all([a,b].map(fn));
 const shared='CombatField.open(Game.S().combat).shared';
 const key=async(p,key)=>{
  for(const type of ['keyDown','keyUp'])await p.send('Input.dispatchKeyEvent',{type,key});
  await p.sleep(300);
 };
 const join=async()=>{
  await b.wait("CoopSession.canJoinBattle()");
  await b.click('#room-scene-status .mini-btn');
  await both(p=>p.wait('!!Game.S().combat && Object.keys('+shared+'?.actors||{}).length===2'));
 };
 await examineCrab(a);
 await a.click('[data-hotspot="sharedShelter"]');await a.click('[data-errand=wood]');
 await a.click('#modal .modal-x');
 await a.click('[data-nav="map"]');
 await a.click('#map-arrows .camp-errand[data-scene="forest"]');
 await a.ev('window.originalRoll=Math.random;Math.random=()=>.05;true');
 await a.click('[data-choice="0"]');
 await a.wait('Game.S().scene==="forest"&&!document.querySelector(".travel-layer")',50000);
 await a.ev('Math.random=window.originalRoll;true');
 assert.equal(await a.ev('!!document.querySelector("#modal.open")'),false,'冒险家首次白天进树林不被蜂群拦住');
 await a.wait('document.querySelector("[data-hotspot=forest_tree]")?.classList.contains("camp-errand")');
 await a.ev('Game.S().flags.firstRaidDone=1;Game.startFight([ENEMIES.wolf,ENEMIES.wolf],true);true');
 await b.wait('!!document.querySelector("#room-scene-status .room-route:not([hidden])")');
 assert.equal(await b.ev("CoopSession.canJoinBattle()"),false);
 const cost=await b.ev("Game.travelCost('forest')");
 const badge=await b.ev("document.querySelector('.peer-badge').textContent");
 assert.ok(badge.includes('树林')&&badge.includes(cost.energy+' 体力')&&badge.includes(cost.time+' 分钟'),badge);
 await b.shot('pc-room-call.png');
 await b.click('.room-route');
 // Reproduce a late map image load while the travel confirmation is open.
 await b.wait('!!document.querySelector("#map-img")?.complete');
 assert.ok(await b.ev('document.getElementById("map-img").dispatchEvent(new Event("load"));!!document.querySelector(".friend-in-fight[data-scene=forest]")'));
 await b.wait('!!document.querySelector(".friend-in-fight[data-scene=forest]")');
 await b.wait('!!document.querySelector("[data-choice]")');
 assert.equal(await b.ev('Game.S().scene'), 'camp');
 await b.click('[data-choice="1"]');
 assert.equal(await b.ev('Game.S().scene'), 'camp');
 await b.click('.room-route');
 // 另一席已采集过一次。同样的随机数应触发到达事件，事件结束后才允许加入合战。
 assert.equal(await b.ev('Game.S().difficulty'), 'normal');
 await b.ev('Game.S().gatherCount=1;true');
 await b.ev('window.originalRoll=Math.random;Math.random=()=>.05;true');
 await b.click('[data-choice="0"]');
 await b.wait('Game.S().scene==="forest"&&!document.querySelector(".travel-layer")',50000);
 await b.ev('Math.random=window.originalRoll;true');
 await b.wait("document.querySelector('#modal.open')?.innerText.includes('树洞里嗡声大作')");
 assert.equal(await b.ev('!!Game.S().combat'),false);
 assert.match(await b.ev(`document.querySelector('[data-choice="1"]').textContent`), /抱头逃跑/);
 await b.click('[data-choice="1"]');
 await b.wait('!document.querySelector("#modal.open")');
 await join();
 await both(async p=>{
  assert.equal(await p.ev("Game.S().combat.enemies.length"),2);
  assert.ok(await p.ev(`(()=>{
    const cell=document.querySelector('.board-arena').getBoundingClientRect().width/3;
    const units=[...document.querySelectorAll('.board-player,.board-enemy')];
    return units.length===4&&units.every(u=>{
      const r=u.getBoundingClientRect();
      const badge=u.querySelector('.board-intent')?.getBoundingClientRect();
      return Math.abs(r.width-r.height)<1&&r.width>=cell*.66&&r.width<=cell*.85&&
        (!badge || (badge.right<r.x+(r.width+cell)/2 && badge.bottom<r.y+(r.height+cell)/2));
    });
  })()`),'双人棋盘头像保持圆形、占格宽三分之二以上，意图留在本格');
  assert.equal(await p.ev('new Set([...'+shared+'.units,...Object.values('+shared+'.actors)].map(e=>e.lane+":"+e.depth)).size'),4);
 });
 await a.shot("pc-room-hunt.png");
 await key(b,'2');
 assert.equal(await b.ev('document.querySelector(".board-enemy[aria-pressed=true]").dataset.eid'),'2');
 await key(b,'j');
 await b.wait('Game.S().combat.round>1');
 console.log('GUARD joined/attacked');
 const received=await a.ev("(()=>{const s=Game.S();s.stats.hp=Game.hpMax();Game.takeCombatEvents(s.combat);Game.takeRoomStrike({unit:1,seq:41,target:1});return Game.takeCombatEvents(s.combat).map(e=>e.attacker?.roomIndex)})()");
 assert.deepEqual(received,[1]);
 await a.ev("Game.S().stats.hp=1;Game.takeRoomStrike({unit:1,seq:42,target:1});true");
 await a.wait('Game.S().combat.roomDown===true');
 await b.wait("document.querySelector('.battle-assist')?.offsetWidth>0");
 assert.equal(await a.ev("document.querySelectorAll('.target-action:enabled').length"),0);
 await b.shot('pc-room-rescue.png');
 await b.sleep(1200);
 await key(b,'r');
 await a.wait('!Game.S().combat.roomDown&&Game.S().combat.roomRescued');
 assert.equal(await a.ev('Game.S().stats.hp'),await a.ev('Math.round(Game.hpMax()*.25)'));
 assert.ok(await a.ev("Game.S().combat.log.every(t=>!String(t).includes('海盗头目'))"));
 assert.equal(await a.ev(shared+'.events.at(-1).target'),2);
 console.log('GUARD revived');
 await a.ev("Game.S().stats.hp=Game.hpMax();true");
 const take=async(index)=>{
  await b.wait('!CoopSession.hitPending()');
  await b.ev('(()=>{const c=Game.S().combat, before=c.enemies.map(e=>[e,e.ehp]);c.enemies.find(e=>e.roomIndex==='+index+').ehp=0;CoopSession.reportHit(c,before);return true})()');
 };
 await take(0);
 await both(p=>p.wait('Game.S().combat.enemies.length===1&&Game.S().combat.enemies[0].roomIndex===1'));
 await both(p=>p.wait('document.querySelector(".board-enemy[aria-pressed=true]")?.dataset.eid==="2"'));
 assert.equal(await b.ev('Game.saveAndFlush().then(x=>x.ok&&x.remote?.ok)'),true);
 await b.navigate(url);await b.click('#btn-coop');await b.click('[data-room-open=resume]');
 await b.wait('Game.S()?.combat?.enemies?.length===1&&!!document.querySelector(".battle-board")');
 await b.wait('document.querySelector(".board-enemy[aria-pressed=true]")?.dataset.eid==="2"');
 assert.equal(await b.ev('Game.S().combat.enemies[0].roomIndex'),1);
 await take(1);
 await both(p=>p.wait('!Game.S().combat'));
 assert.equal(await a.ev('Game.S().killCount.wolf'),1);
 assert.equal(await b.ev('Game.S().killCount.wolf||0'),0);
 await a.sleep(2100);
 await both(p=>p.ev("Game.S().equipment.weapon2='woodShield';Game.S().stats.hp=Game.hpMax();true"));
 await a.ev("Game.startFight(ENEMIES.pirateBoss,true);true");
 await join();
 const defend=async p=>{
  await p.click('[data-fact=skills]');
  await p.click('[data-fact=defend]');
 };
 for(let n=0;n<6 && !await a.ev(shared+'.aimedSeat');n++){
  await a.sleep(1130);
  await defend(a);
 }
 await both(p=>p.wait(shared+'.aimedSeat && !!document.querySelector("#battle-summary.crew-alert")'));
 await b.shot('pc-room-volley.png');
 const ally=3-await a.ev(shared+'.aimedSeat');
 await a.sleep(1900);
 await defend(ally===1?a:b);
 await both(p=>p.wait(shared+'.events.some(e=>e.volley&&e.target==='+ally+'&&e.guard)'));
 assert.equal(await a.ev(shared+'.aimedSeat'),null);
 console.log('GUARD captain intercepted');
 console.log('RESULT:PASS');
}).catch(e=>{console.error(e);process.exitCode=1});
