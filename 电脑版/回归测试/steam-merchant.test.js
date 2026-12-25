const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('./helpers/browser');
async function run(){
  const b=await openBrowser({strictFiles:true,width:1280,height:720});
  const {send,ev,sleep,shot}=b;
  const check=async(name,expr)=>{assert.ok(await ev(expr),name);console.log('OK '+name);};
  const click=async selector=>{await pressElement(send,ev,selector,{touch:false});await sleep(280);};
  const key=async(key,modifiers=0)=>{for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,modifiers});await sleep(310);};
  const setQty=async n=>ev("(()=>{const input=document.querySelector('.pc-trade-count'); input.value='"+n+"';input.dispatchEvent(new Event('input',{bubbles:true}));return true;})()");
  const state="JSON.stringify([Game.tradeFunds(),Game.invCount('coin'),Game.S().inv])";
  try{
    await ev("Game.newGame('fisher','normal'); Game.S().tut=null;Game.markBatchTipSeen();Game.S().inv.beibi=9000;Game.S().inv.coin=30;Game.S().inv.honey=300;Game.S().capacity=999;UI.begin(); true");
    await sleep(950);
    await ev("document.querySelector('#modal .modal-x')?.click();Game.S().minute=480;Game.S().laochao.arrived=true;UI.render();[...document.querySelectorAll('.action-btn')].find(x=>x.textContent.includes('老潮'))?.click();true");
    await sleep(440);
    await check('常规货摊有键鼠提示且不重复',"document.querySelectorAll('.pc-trade-hint').length===1");
    await shot('steam-merchant.png');
    const first=await ev("(()=>{const btn=[...document.querySelectorAll('[data-buy]:enabled')].find(b=>ITEMS[b.dataset.buy].cat!=='bp' && b.dataset.currency==='beibi');btn.scrollIntoView({block:'center'});const r=btn.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,id:btn.dataset.buy};})()");
    const old=await ev(state);
    await ev("document.querySelector('[data-buy]:enabled').focus()");
    await key('ArrowRight');
    await check('方向键浏览不成交',"document.activeElement===document.querySelectorAll('[data-buy]:enabled')[1]");
    assert.equal(await ev(state),old);
    const {x,y,id}=first;
    for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,x,y,button:'right',buttons:type==='mousePressed'?2:0,clickCount:1});
    await sleep(380);
    await check('右键选数量默认 1 件',"document.querySelector('.pc-trade-count')?.value==='1'");
    assert.equal(await ev(state),old);
    await setQty(0);await check('0 件禁止确定',"document.querySelector('#batchn-do').disabled");
    await setQty(10000);await check('超出购买限额禁止确定',"document.querySelector('#batchn-do').disabled");
    await setQty(2);
    await check('购买数量和滑块同步',"document.querySelector('#batchn-n').value==='2'&&!document.querySelector('#batchn-do').disabled");
    await shot('steam-merchant-order.png');
    await key('Escape');assert.equal(await ev(state),old);
    const focus="document.querySelector('[data-buy="+JSON.stringify(id)+"]').focus()";
    await ev(focus);await key('Enter',8);
    await check('Shift+Enter 打开数量框',"!!document.querySelector('.pc-trade-count')");
    await setQty(2);
    const total=await ev("Number(document.querySelector('#batchn-total').textContent)");
    const funds=await ev('Game.tradeFunds()'),num=await ev("Game.invCount('"+id+"')");
    assert.equal(await ev("parseInt(document.querySelector('.pc-trade-total').textContent.match(/\\d+/)[0])"),funds-total);
    await click('#batchn-do');
    assert.equal(await ev('Game.tradeFunds()'),funds-total);
    assert.equal(await ev("Game.invCount('"+id+"')"),num+2);
    console.log('OK 买入 2 件实扣等于预览总价');
    await click('[data-ttab=sell]');
    const sale=await ev("(()=>{const b=document.querySelector('[data-sell]:enabled');b.focus();return b.dataset.sell})()");
    const before=await ev('Game.tradeFunds()');
    await key('Enter',8);
    await check('卖出总收入可见',"document.querySelector('.pc-trade-total').textContent.includes('合计收入')");
    const gain=await ev("parseInt(document.querySelector('.pc-trade-total').textContent.match(/\\d+/)[0])");
    await click('#batchn-do');assert.equal(await ev('Game.tradeFunds()'),before+gain);
    console.log('OK 出售 '+sale+' 实收等于预览总价');
    const prior=await ev(state);
    await ev("document.querySelector('[data-exgold]').focus()");await key('Enter',8);
    await setQty(3);await key('Escape');assert.equal(await ev(state),prior);
    console.log('OK 取消换币无损耗');
    for(const [width,height] of [[1024,600],[1920,1080],[2560,1440]]){
      await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await sleep(250);
      await check(width+' 货架无横向溢出',"document.querySelector('.merchant-goods').scrollWidth<=document.querySelector('.merchant-goods').clientWidth+1");
    }
    assert.deepEqual(b.errors,[]);console.log('RESULT:PASS');
  }catch(e){console.error(b.errors);await shot('steam-merchant-failure.png');throw e;}finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
