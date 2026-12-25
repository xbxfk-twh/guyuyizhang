/* Compare a populated kit and the river discovery at the same resolution. */
const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('./helpers/browser');
(async()=>{
 const baseline=process.argv.includes('--before'), tag=baseline?'before':'after';
 const b=await openBrowser({width:1440,height:900,strictFiles:true});
 const {send,ev,sleep,shot}=b;
 const key=async key=>{for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key});await sleep(340);};
 const shotReady=async file=>{await ev("Promise.all(Array.from(document.images,i=>i.decode().catch(()=>null))).then(()=>true)");await sleep(380);await shot(file+'.png');};
 const click=async selector=>{await pressElement(send,ev,selector,{touch:false});await sleep(350);};
 try{
  await sleep(420);
  await ev(`Game.newGame('hunter','normal');Game.markBatchTipSeen();Game.S().tut=null;
   for(const id of ['reedPack','ironSword','woodShield','leatherArmor','grassCloth','axeStone','pickStone','spear']) Game.addItem(id,1,true);
   Object.assign(Game.S(),{day:12,backpack:'reedPack',toolkit:['axeStone','pickStone'],relics:['satchel'],relicSlots:2,relicEquip:['satchel']});
   Object.assign(Game.S().equipment,{weapon:'ironSword',weapon2:'woodShield',armor:'leatherArmor',cloth:'grassCloth'});
   UI.begin();document.querySelector('#modal .modal-x')?.click();true`);
  await sleep(500);await key('e');
  await shotReady('pc-kit-'+tag);
  const metrics=async()=>ev(`[...document.querySelectorAll('.loadout-slot,.loadout-pick')].map(b=>{const i=b.querySelector('.item-icon');const m=b.getBoundingClientRect(),s=i?.getBoundingClientRect();return [b.dataset.eqpick, Math.round(m.width),Math.round(m.height),Math.round(s?.width||0),b.scrollWidth-b.clientWidth,b.scrollHeight-b.clientHeight,b.textContent.trim().slice(0,20)];})`);
  console.log('1440',await metrics());
  await key('Escape');
  await ev(`Object.assign(Game.S(),{scene:'river',zone:'',companions:{crab:{helped:true}}});Object.assign(Game.S().inv,{clay:5,thatch:11,stone:3});UI.render();true`);
  await sleep(650);await click('[data-hotspot="companion-crab"]');await shotReady('pc-crab-'+tag);
  console.log(await ev("document.querySelector('#modal .modal-content')?.innerText"));
  if(!baseline){
   assert.ok(await ev("document.querySelector('#modal .modal-content')?.textContent.includes('伙伴窝')"));
   const dialog=await ev(`(()=>{
    const pane=document.querySelector('.companion-dialog'),body=pane.querySelector('section');
    return [pane.offsetWidth,pane.offsetHeight,body.scrollWidth-body.clientWidth,body.scrollHeight-body.clientHeight,
      getComputedStyle(document.querySelector('#scene-img')).visibility,getComputedStyle(document.querySelector('#hud-bottomright')).visibility];
   })()`);
   assert.ok(dialog[0]>=1100&&dialog[1]>=575,JSON.stringify(dialog));
   assert.deepEqual(dialog.slice(2),[0,0,'visible','hidden']);
   await key('Escape');await key('e');
   for(const [width,height] of [[1440,900],[1024,600],[1280,720],[1920,1080]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1});await sleep(340);
    const m=await metrics();assert.equal(m.length,12);assert.ok(m.every(v=>v[4]<=1&&v[5]<=1),JSON.stringify(m));
    assert.ok(await ev("[...document.querySelectorAll('.loadout-row')].every(x=>(getComputedStyle(x).borderStyle==='dashed')===!!x.querySelector('.slot-empty-icon'))"));
    assert.ok(m[8][3]>=Math.min(44,width*.035),JSON.stringify(m[8]));
    await shotReady('pc-kit-'+width);
   }
   await click('[data-eqpick="pack"]');
   assert.ok(await ev("!!document.querySelector('[data-pack=reedPack]')"));
   await key('Escape');
   assert.ok(await ev('Locale.set("en")'));
   await ev("document.documentElement.style.setProperty('--pc-text','1.3');UI.render();true");
   for(const [width,height] of [[1024,600],[1280,720],[1920,1080]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1});await sleep(460);
    const m=await metrics();
    assert.equal(m.length,12);
    assert.ok(m.every(v=>v[4]<=1&&v[5]<=1),JSON.stringify(m));
    await shotReady('pc-kit-en-'+width);
   }
   console.log('通过 12 项，失败 0 项\nRESULT:PASS');
  }
  assert.deepEqual(b.errors,[]);
 }catch(err){await shot('kit-failure.png');throw err;}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
