/* Steam 双栏仓库。隔离浏览器中仅使用模拟旅程。 */
const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('./helpers/browser');
async function run(){
  const b=await openBrowser({strictFiles:true,width:1280,height:720,init:"localStorage.steam_pc_text_size='130';"});
  const {ev,send,sleep,shot}=b;
  const tile='[data-panel=warehouse] [data-item=wood]';
  const stored='[data-panel=warehouse] [data-warehouse-item=wood]';
  const check=async(label,expr)=>{assert.ok(await ev(expr),label);console.log('OK',label);};
  const count=async n=>check('共 20 份木材，仓库 '+n+' 份','Game.invCount("wood")==='+(20-n)+'&&(Game.warehouseState().inv.wood||0)==='+n);
  const click=async sel=>{await pressElement(send,ev,sel,{touch:false});await sleep(300);};
  const key=async(key,modifiers=0)=>{
    for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,modifiers});
    await sleep(250);
  };
  const focus=sel=>ev('document.querySelector('+JSON.stringify(sel)+').focus()');
  const right=async sel=>{
    const pos=await ev('(()=>{const r=document.querySelector('+JSON.stringify(sel)+').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,...pos,button:'right',buttons:type==='mousePressed'?2:0,clickCount:1});
    await sleep(360);
  };
  try{
    await ev("Game.newGame('fisher','normal');Game.S().tut=null;Game.markBatchTipSeen();Game.S().capacity=999;Game.S().inv={};Game.S().warehouse={items:[]};for(const id of ['wood','water','berry','stone'])Game.addItem(id,id==='wood'?20:2,true);UI.begin();document.querySelector('#modal .modal-x')?.click();true");
    await sleep(750);
    await ev("[...document.querySelectorAll('#hotspots .hotspot')].find(e=>e.textContent.includes('仓库')).click()");
    await sleep(550);
    await check('双栏仓库已打开',"document.querySelectorAll('.inventory-pane').length===2&&!!document.querySelector('.pc-transfer')");
    await count(0);
    await right(tile);
    await check('右键仅打开存取数量面板',"document.querySelector('#batchn-n')?.value==='1'&&!document.querySelector('.discard-danger')");
    await count(0);
    await key('Escape');await count(0);
    await click(tile);await count(1);
    await focus(tile);await key('Enter');await count(2);
    await focus(stored);await key('Enter',8);
    await check('Shift + 回车聚焦数量条',"document.activeElement.id==='batchn-n'&&document.activeElement.max==='2'");
    await key('Enter');await count(1);
    await right(stored);
    await click('[data-bset=all]');await click('#batchn-do');await count(0);
    await focus(tile);await key('Enter',8);await click('[data-bset=half]');await click('#batchn-do');await count(10);
    await focus(stored);await key('ArrowLeft');
    await check('方向键只移动焦点到左栏',"document.activeElement.hasAttribute('data-item')");
    await key('ArrowRight');await check('方向键返回右栏',"document.activeElement.hasAttribute('data-warehouse-item')");
    await count(10);
    for(const [width,height] of [[1024,600],[1280,720],[1920,1080],[2560,1440]]){
      await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
      await sleep(450);
      await check(width+' 双栏不横向溢出，按键说明和仓库动作可见',"[...document.querySelectorAll('.inventory-pane,.pc-transfer,.inventory-actions .tab,.inventory-dual-head')].every(e=>e.clientWidth>0&&e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().bottom<=innerHeight+1)");
      if(width===1024||width===1280)await shot('steam-warehouse-'+width+'.png');
    }
    await ev("Game.S().warehouse.items.push({id:'stone',qty:100000});true");
    await check('仓库已满',"Game.warehouseTransferMax('water',true)===0");
    const oldWater=await ev("Game.invCount('water')");
    await right('[data-item=water]');
    await check('满仓反馈明确且仍在双栏页',"!!document.querySelector('#center-toast.show')&&!!document.querySelector('.inventory-dual')&&!document.querySelector('#batchn-do')");
    assert.equal(await ev("Game.invCount('water')"),oldWater);
    assert.deepEqual(b.errors,[]);console.log('RESULT:PASS');
  }catch(e){console.log(b.errors);await shot('steam-warehouse-failure.png');throw e;}finally{await b.close();}
}
run().catch(err=>{console.error(err);process.exitCode=1;});
