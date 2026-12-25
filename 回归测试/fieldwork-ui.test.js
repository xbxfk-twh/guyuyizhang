const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('./helpers/browser');
(async()=>{
 const b=await openBrowser({width:1280,height:720,init:require('./helpers/tap-overlay').hostInit}),{ev,send,shot,sleep}=b;
 const pc=await ev("window.GUYU_CHANNEL==='steam'"), tag=pc?'pc':'tap';
 const click=async sel=>{await pressElement(send,ev,sel,{touch:!pc});await sleep(400);};
 const act=async expr=>{await ev('(()=>{'+expr+';return true})()');await sleep(450);};
 const checkPanel=async()=>{
  const result=await ev(`(()=>{
   const p=document.querySelector('.field-dialog'),s=p?.querySelector('.field-story'),r=s?.getBoundingClientRect();
   return [p?.scrollWidth-p?.clientWidth,s?.scrollWidth-s?.clientWidth,
    r?.bottom<=innerHeight&&r?.top>=0,
    [...s.querySelectorAll('[data-find-act]')].every(n=>n.offsetHeight>=42&&!n.disabled)];
  })()`);
  assert.deepEqual(result,[0,0,true,true]);
  assert.ok(await ev(`(()=>{
    const p=document.querySelector('.field-dialog');
    return p.clientWidth>innerWidth*.77&&getComputedStyle(document.querySelector('#hud-bottomright')).visibility==='hidden'&&
      getComputedStyle(document.querySelector('#scene-img')).visibility==='visible';
  })()`));
 };
 try{
  if(!pc)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  for(const [width,height] of pc?[[1440,900],[1024,600]]:[[844,390],[568,320]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:!pc,deviceScaleFactor:1});
   await act("Game.newGame('hunter','normal');Game.markBatchTipSeen();Object.assign(Game.S(),{day:10,tut:null,scene:'forest',inv:{vine:2,berry:2},fieldwork:{role:{kind:'hunter'}}});UI.begin()");
   await act("document.querySelector('#modal.open .modal-x')?.click()");
   await shot(tag+'-hunter-field-'+width+'.png');
   await click('[data-hotspot=field-role]');
   await checkPanel();
   await shot(tag+'-fieldwork-'+width+'.png');
   await click('[data-find-act=tend]');
   assert.equal(await ev("Game.S().fieldwork.role.due===12&&Game.invCount('vine')===0"),true);
   const siteLabel=()=>ev("document.querySelector('[data-hotspot=field-role] .hot-label').innerText");
   assert.match(await siteLabel(),/套索.*第 12 天/);
   await click('[data-hotspot=field-role]');
   await checkPanel();
   assert.equal(await ev("document.querySelectorAll('.field-forecast .field-item').length"),2);
   assert.equal(await ev("document.querySelectorAll('[data-find-act]').length"),0);
   await shot(tag+'-snare-wait-'+width+'.png');
   await click('.field-dialog .modal-x');
   await act("Object.assign(Game.S(),{day:12});UI.render()");
   assert.match(await siteLabel(),/套索.*可取/);
   await shot(tag+'-snare-ready-'+width+'.png');
   await click('[data-nav=map]');
   assert.ok(await ev("document.querySelector('.map-arrow.field-ready')?.dataset.scene==='forest'"));
   await shot(tag+'-ready-'+width+'.png');
   await click('[data-nav=map]');
   await click('[data-hotspot=field-role]');
   await click('[data-find-act=collect]');
   assert.ok(await ev("Game.invCount('meat')===1&&Game.invCount('hide')===1&&!Game.fieldFind()"));
   await act("const s=Game.S();Object.assign(s,{scene:'atlantis',zone:'shipwreck',day:48,atlantis:{unlocked:true},inv:{lightStrong:1,diveMask:1,shipwood:2,rope:1},fieldwork:{hold:true}});s.equipment.cloth='diveSuit';UI.render()");
   await click('[data-hotspot=field-wreck]');
   await checkPanel();
   await shot(tag+'-wreck-'+width+'.png');
   await click('[data-find-act=log]');
   await click('[data-hotspot=field-wreck]');
   await click('[data-find-act=pry]');
   assert.ok(await ev("Game.S().fieldwork.log&&Game.S().fieldwork.pry&&!Game.invCount('shipwood')"));
   await act("Game.S().flags.storyClue_patrol=1;Object.assign(Game.S(),{chapter3:{plans:true,patrolPack:true},zone:'ch3Lane'});UI.render()");
   await click('[data-hotspot=field-feed]');
   await checkPanel();
   await shot(tag+'-power-'+width+'.png');
   await click('[data-find-act=pumps]');
   assert.ok(await ev("Game.refugeWater('ch3Pumps')==='浅水'&&!Game.fieldFind()"));
   await act("Object.assign(Game.S(),{zone:'ch3Pumps'});UI.render()");
   assert.equal(await ev("document.querySelector('#scene-wrap').dataset.refugeWater"),'浅水');
   await act("Object.assign(Game.S(),{zone:'ch3Lane'});UI.render()");
   assert.equal(await ev("document.querySelector('#hotspots').dataset.houseLight"),'');
   await sleep(920);await shot(tag+'-lane-dark-'+width+'.png');
   await act("Game.S().chapter3.lanternGate=true;UI.render()");
   assert.equal(await ev("document.querySelector('#hotspots').dataset.houseLight"),'ch3Lane');
   await sleep(950);await shot(tag+'-lane-lit-'+width+'.png');
   for(const home of ['ch3Keeper','ch3Liang']){
    await act("Game.S().zone='"+home+"';UI.render()");
    assert.ok(await ev("Game.refugeBed()?.heated && document.querySelector('#hotspots').dataset.houseLight===Game.S().zone && document.querySelector('#hotspots').innerText.includes('已供暖')"));
    await sleep(810);await shot(tag+'-lit-'+home+'-'+width+'.png');
   }
   console.log('OK',tag,width);
  }
  assert.deepEqual(b.errors,[]);
  console.log('RESULT:PASS');
 }catch(e){console.error(b.errors);await shot(tag+'-field-error.png');throw e;}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
