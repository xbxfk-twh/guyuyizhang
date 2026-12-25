/* 兼容仍在 1.18 背包教学中的存档。新旅程实际点击见 shore-week-ui.test.js。 */
const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('./helpers/browser');
const pc=false,{hostInit,behindCapsule}=require('./helpers/tap-overlay');
(async()=>{
 for(const [width,height,role,en] of pc?[[1280,720,'hunter',false],[1024,600,'fisher',true]]:[[844,390,'hunter',false],[568,320,'fisher',true],[667,375,'woodcutter',false]]){
  const b=await openBrowser({width,height,strictFiles:true,init:hostInit});
  const {ev,send,sleep,shot}=b, tag=(pc?'pc':'tap')+'-guide-'+width;
  const press=async s=>{await pressElement(send,ev,s,{touch:!pc});await sleep(340)};
  const open=pc?'#tut [data-pc-open]':'#tut [data-tut-open]';
  const visible=async()=>ev("!!document.querySelector('#tut')?.getClientRects().length&&getComputedStyle(document.querySelector('#tut')).visibility==='visible'");
  try{
   if(!pc)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
   if(en)await ev("Locale.set('en')");
   await ev("Game.newGame('"+role+"','normal');delete Game.S().settings.shoreHints;Game.S().tut=0;Game.S().toolkit=[null,null,null];UI.begin();document.querySelector('#modal .modal-x')?.click();true");
   await sleep(620);
   await shot(tag+'-scene.png');
   assert.ok(await visible());
   assert.ok(await ev(`(()=>{
     const q=s=>document.querySelector(s), box=s=>q(s).getBoundingClientRect(), tut=box('#tut');
     return tut.top>=box('#topbar').bottom-1&&tut.bottom<=box('#nav').top+1
       && (${pc}||tut.bottom<=box('#main').top+1)
       && [...q('#tut').querySelectorAll('button')].every(n=>{
        const r=n.getBoundingClientRect();
        return !(${behindCapsule})(r)&&r.x>=0&&r.right<=innerWidth&&n.scrollWidth<=n.clientWidth+1&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
       });
   })()`),'引导不能遮状态栏、宿主胶囊、操作按钮');
   await press(open);
   assert.equal(await visible(),false);
   assert.equal(await ev('Game.S().tut'),role==='hunter'?1:2);
   await shot(tag+'-bag.png');
   if(role==='hunter'){
     await press('[data-player-panel=craft]');
     await sleep(260);
     await shot(tag+'-craft.png');
     assert.ok(await ev(`(()=>{
       const p=document.querySelector('.modal-content[data-panel=craft]'),n=document.querySelector('#floating-notice.show[data-batch-for=craft]');
       return p&&n&&n.getBoundingClientRect().top>=p.getBoundingClientRect().bottom-1&&n.getBoundingClientRect().bottom<=innerHeight&&n.scrollWidth<=n.clientWidth+1;
     })()`),'批量操作提示不得盖住制造窗口');
     await press('[data-recipe=r_pickstone]');
     for(let i=0;i<90&&!await ev('Game.S().tut===2&&!document.querySelector("#busy.open")');i++)await sleep(100);
     assert.equal(await ev('Game.invCount("pickStone")'),1);
   }
   await press('#modal.open .modal-x');
   assert.ok(await visible());
   const tool={hunter:'pickStone',fisher:'rod',woodcutter:'axeStone'}[role];
   assert.ok(await ev("document.querySelector('#tut').textContent.includes(Locale.text(ITEMS."+tool+".name))"),'应引导装备实际持有的工具');
   await shot(tag+'-equip.png');
   await press(open);
   await press('[data-eqpick=tool]');
   await press('[data-equiptool='+tool+']');
   assert.ok(await ev("Game.S().toolkit.includes('"+tool+"')&&Game.S().tut==null&&!document.querySelector('#tut')"));
   assert.deepEqual(b.errors,[]);
   console.log('OK',tag,role,tool);
  }catch(e){await shot(tag+'-error.png');throw e;}finally{await b.close();}
 }
 console.log('RESULT:PASS');
})().catch(e=>{console.error(e);process.exitCode=1;});
