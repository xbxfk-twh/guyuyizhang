/* Exercise actual touch and pointer controls. Test ink bounds as well as card bounds. */
const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('./helpers/browser');

function kitIssues(){
 const issues=[],many=selector=>Array.from(document.querySelectorAll(selector));
 function ink(el){
  const range=document.createRange();range.selectNodeContents(el);return range.getBoundingClientRect();
 }
 for(const el of many('[data-equiptab],.loadout-pick>b,.loadout-slot>b,.loadout-slot>small:not(:empty),.equip-txt,.equip-dur,[data-unequip-slot]')){
  const txt=el.textContent.trim(), b=el.getBoundingClientRect(),r=ink(el), button=el.closest('button'), box=button.getBoundingClientRect();
  const flag=label=>issues.push(label+' '+txt+' '+[b.width,r.width,b.height,r.height].map(Math.round).join('/'));
  if(!b.width||!r.height||!txt||el.scrollWidth>el.clientWidth+1||(['hidden','clip'].includes(getComputedStyle(el).overflowY)&&el.scrollHeight>el.clientHeight+1))flag('cut');
  if(r.top<box.top-1||r.left<box.left-1||r.bottom>box.bottom+1||r.right>box.right+1)flag('over');
  const secondary=el.closest('.loadout-row')?.querySelector('[data-unequip-slot]');
  if(secondary&&secondary!==el){
   const s=secondary.getBoundingClientRect();
   if(s.left<r.right&&s.top<r.bottom&&s.bottom>r.top&&s.right>r.left)flag('hit');
  }
 }
 if(many('[data-equiptab]').length!==3||many('.loadout-row').length!==5||many('.loadout-slot').length!==7)issues.push('incomplete');
 return issues;
}
(async()=>{
 const b=await openBrowser({width:1280,height:720,init:require('./helpers/tap-overlay').hostInit});
 const {ev,sleep,send,shot}=b;
 try{
  const pc=await ev('window.GUYU_CHANNEL==="steam"'), tag=pc?'pc':'tap', issues=[];
  const press=async sel=>{await pressElement(send,ev,sel,{touch:!pc});await sleep(380);};
  if(!pc)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  for(const lang of ['zh','en']){
   if(lang==='en')assert.ok(await ev("Locale.set('en')"));
   for(const [width,height] of pc?[[1024,600],[1280,720],[1920,1080]]:[[568,320],[667,375],[844,390],[1024,576]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:!pc,deviceScaleFactor:1});
    await ev(`Game.newGame('hunter','normal');Game.markBatchTipSeen();Game.S().tut=null;
     for(const id of ['reedPack','ironSword','woodShield','leatherArmor','grassCloth','axeStone','pickStone','spear'])Game.addItem(id,1,true);
     Object.assign(Game.S(),{day:12,backpack:'reedPack',toolkit:['axeStone','pickStone'],relics:['satchel'],relicSlots:2,relicEquip:['satchel']});
     Object.assign(Game.S().equipment,{weapon:'ironSword',weapon2:'woodShield',armor:'leatherArmor',cloth:'grassCloth'});
     UI.begin();document.querySelector('#modal .modal-x')?.click();
     if(window.GUYU_CHANNEL==='steam')document.documentElement.style.setProperty('--pc-text','1.3');true`);
    await sleep(480);await press('#nav [data-nav=equip]');
    await sleep(320);
    const name=tag+'-gear-'+lang+'-'+width;
    await shot(name+'.png');
    const errors=await ev('('+kitIssues.toString()+')()');
    if(errors.length)issues.push([name,errors]);
    await ev('document.querySelector(".loadout-slot.backpack-slot").scrollIntoView({block:"center"});true');await sleep(300);
    if(!pc)await shot(name+'-slots.png');
    await press('.loadout-slot.backpack-slot');
    assert.ok(await ev("!!document.querySelector('[data-pack=reedPack]')"),name);
    await press('#modal .modal-x');
   }
  }
  assert.deepEqual(issues,[],JSON.stringify(issues));assert.deepEqual(b.errors,[]);
  console.log('RESULT:PASS');
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
