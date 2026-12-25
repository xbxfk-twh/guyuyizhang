const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('./helpers/browser');
(async()=>{
 const b=await openBrowser({width:1280,height:720,init:require('./helpers/tap-overlay').hostInit}),{ev,send,shot,sleep}=b;
 const pc=await ev("window.GUYU_CHANNEL==='steam'"), tag=pc?'pc':'tap';
 const click=async s=>{await pressElement(send,ev,s,{touch:!pc});await sleep(420);};
 const act=async expr=>{await ev(expr+';true');await sleep(540);};
 try{
  if(!pc)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  for(const [width,height] of pc?[[1440,900],[1024,600]]:[[844,390],[568,320]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:!pc,deviceScaleFactor:1});
   await act("Game.newGame('hunter','normal');Game.markBatchTipSeen();Object.assign(Game.S(),{tut:null,inv:{wood:1,branch:4,stone:1},warehouse:{items:[{id:'wood',qty:1}]}});Game.S().buildings.storage=0;UI.begin()");
   await act("document.querySelector('#modal.open .modal-x')?.click()");
   await click('#nav [data-nav=craft]');await click('[data-pin-recipe=r_axestone]');
   assert.ok(await ev("Game.craftGoal()?.missing.flint===2"));
   await shot(tag+'-recipes-'+width+'.png');
   await click('#modal .modal-x');
   assert.ok(await ev("!!document.querySelector('#objective [data-open-goal]')"));
   await shot(tag+'-pinned-'+width+'.png');
    const free=()=>ev('('+function(){
     const c=document.querySelector('#objective.recipe-goal'),r=c.getBoundingClientRect();
     return [...document.querySelectorAll('.map-arrow,.map-arrow .arrow-label,#hotspots .hotspot,#hotspots .hot-label,#hud-bottomright')].filter(n=>{
       const b=n.getBoundingClientRect();
       return b.width&&b.height&&r.x<b.right&&r.right>b.x&&r.y<b.bottom&&r.bottom>b.y;
     }).map(n=>n.textContent.trim());
    }.toString()+')()');
    assert.deepEqual(await free(),[],'追踪挡住了操作');
    await click('#nav [data-nav=map]');await sleep(340);
   console.log(width,await ev('[...document.querySelectorAll(".map-arrow.recipe-source")].map(e=>e.innerText)'));
   assert.ok(await ev("!!document.querySelector('.map-arrow.recipe-source.unlocked')"));
   await shot(tag+'-source-'+width+'.png');
   assert.deepEqual(await free(),[],'追踪挡住了目的地');
   await click('#objective [data-open-goal]');
   assert.ok(await ev("!!document.querySelector('[data-pin-recipe=r_axestone][aria-pressed=true]')"));
   await click('#modal .modal-x');await click('[data-clear-goal]');
   assert.ok(await ev("!Game.craftGoal() && !document.querySelector('.map-arrow.recipe-source')"));
   await click('#nav [data-nav=map]');await sleep(420);await click('[data-hotspot=warehouse]');
   await shot(tag+'-match-'+width+'.png');await click('[data-store-matching]');
   assert.ok(await ev("Game.invCount('wood')===0&&Game.invCount('branch')===4&&Game.warehouseState().inv.wood===2"));
   await click('#modal .modal-x');
  }
  assert.deepEqual(b.errors,[]);console.log('RESULT:PASS');
 }catch(e){console.log(b.errors,await ev('document.body.innerText.slice(0,330)'));await shot(tag+'-notes-fail.png');throw e;}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});