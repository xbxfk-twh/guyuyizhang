const assert=require('node:assert/strict');
const {withRoom,examineCrab}=require('./helpers/room');
withRoom(async(a,b,url)=>{
 const both=fn=>Promise.all([a,b].map(fn));
 // Exercise the quiet route here. pc-battle explicitly forces and resolves the forest encounter.
 await both(p=>p.ev('window.originalRoll=Math.random;Math.random=()=>.55;true'));
 const map=async(p,where)=>{
  await p.click('[data-nav="map"]');await p.click('#map-arrows [data-scene="'+where+'"]');
  await p.click('[data-choice="0"]');
  await p.wait('Game.S().scene==="'+where+'"&&!document.querySelector(".travel-layer")',50000);
 };
 await both(async p=>{
  const spot=p===a?'forest':'river', id=p===a?'vine':'thatch';
  const item=await p.ev("Game.invCount('"+id+"')");
  await map(p,spot);
  await p.click('[data-hotspot="'+(p===a?'forest_vine':'river_reeds')+'"]');
  await p.wait("Game.invCount('"+id+"')>"+item,30000);
  await p.wait("CoopSession.status().peer?.scene==='"+(p===a?'river':'forest')+"'");
  await p.shot('pc-room-'+spot+'.png');
 });
 console.log('独立采集完成');
 await examineCrab(b);
 await both(p=>map(p,'camp'));
 await both(p=>p.ev('Math.random=window.originalRoll;true'));
 await both(p=>p.wait("CoopSession.status().peer?.scene==='camp'"));
 await b.click('.peer-badge');await b.click('[data-roof=thatch]');
 await a.wait('CoopSession.status().shelter.left.thatch<CoopSession.status().shelter.cost.thatch');
 // Simulate a lost acknowledgement after a successful write. Keep playing, then reload.
 await a.ev(`(async()=>{
   await Game.saveAndFlush();
   const fetch0=window.fetch;
   window.fetch=async(url,options)=>{
    const r=await fetch0(url,options);
    if(JSON.parse(options.body||'{}').action==='write'){
     window.fetch=fetch0;window.probeAck=r.ok;
     throw Error('simulated response lost');
    }
    return r;
   };
   Game.S().flags.writtenBeforeDrop=1;
   await Game.saveAndFlush();
   Game.S().flags.playedAfterDrop=1;Game.save();return true;
 })()`);
 assert.equal(await a.ev("window.probeAck"),true);
 await a.navigate(url);await a.click('#btn-coop');await a.click('[data-room-open=resume]');
 await a.wait('Game.S()?.flags?.playedAfterDrop&&Game.S().flags.writtenBeforeDrop');
 assert.equal(await a.ev("Game.saveAndFlush().then(r=>r.remote?.ok)"),true);
 assert.equal(await a.ev("localStorage.getItem('guyuyizhang_save')"),null);
 console.log('RESULT:PASS');
}).catch(e=>{console.error(e);process.exitCode=1});
