require('../../回归测试/helpers/test-temp').enterProbe();
/* Real independent Chrome checks: challenge selection, soul workshop and boss. */
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'回归测试/_out'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'guyu-mobile-')),port=9642;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const json=url=>new Promise((res,rej)=>http.get(url,r=>{let s='';r.on('data',x=>s+=x);r.on('end',()=>{try{res(JSON.parse(s));}catch(e){rej(e);}});}).on('error',rej));
let passed=0,fail=0,ws,ch;const errors=[];
(async()=>{try{
 ch=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--allow-file-access-from-files','--remote-debugging-port='+port,'--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 let tab;for(let i=0;i<80&&!tab;i++){await sleep(200);try{tab=(await json('http://127.0.0.1:'+port+'/json/list')).find(t=>t.type==='page');}catch{}}
 assert.ok(tab);ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 let seq=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
 const send=(method,params={})=>new Promise((r,j)=>{const id=++seq;pending.set(id,m=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));ws.send(JSON.stringify({id,method,params}));});
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};
 const waitRoomLayout=async()=>{let last='',stable=0;for(let i=0;i<40;i++){const state=await ev(`(()=>{const imgs=[...document.querySelectorAll('.room-stage img')],sprites=[...document.querySelectorAll('.room-sprite')];if(!imgs.length||sprites.length<=10||imgs.some(e=>!e.complete||!e.naturalWidth))return '';return JSON.stringify(sprites.map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];}));})()`);stable=state&&state===last?stable+1:0;last=state;if(stable>=2)return;await sleep(100);}throw Error('房间图片或布局未稳定');};
 const check=async(name,expr)=>{const ok=await ev(expr);if(!ok){await shot('mobile-ui-failure.png');console.error(await ev(`JSON.stringify([...document.querySelectorAll('[data-separate], .room-sprite')].map(e=>({name:e.getAttribute('aria-label')||e.title,rect:e.getBoundingClientRect().toJSON(),hit:document.elementFromPoint(e.getBoundingClientRect().x+e.offsetWidth/2,e.getBoundingClientRect().y+e.offsetHeight/2)?.outerHTML.slice(0,180)})))`));}assert.ok(ok,name);passed++;console.log('OK '+name);};
 const shot=async(name)=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,name),Buffer.from(r.data,'base64'));};
 await send('Runtime.enable');await send('Page.enable');
 await send('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('guyuyizhang_bottom_nav','0');"});


 for(const [w,h]of [[568,320],[667,375],[844,390],[1366,768]]){
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<1000});await send('Emulation.setTouchEmulationEnabled',{enabled:w<1000,maxTouchPoints:1});await send('Page.navigate',{url:require('url').pathToFileURL(path.join(root,'孤屿遗章-游戏 - 发布/index.html')).href});await sleep(4500);
  await ev(`Game.newGame('fisher','normal');Game.S().tut=null;Game.S().capacity=999;Game.S().inv={};Game.S().warehouse={items:[]};for(const id of ['wood','stone','water','berry','axeStone','ironSword','flint','branch','herb','thatch','hide','vine'])Game.addItem(id,ITEMS[id].stack===1?1:8,true);Game.S().warehouse.items=[{id:'wood',qty:8},{id:'water',qty:20},{id:'honey',qty:3,expiry:99999},{id:'stone',qty:20}];UI.begin();document.querySelector('#modal .modal-x')?.click();`);await sleep(3000);
  const tap=async selector=>{
    await require('../../回归测试/helpers/browser').revealNav(ev,selector,tap);
    await sleep(380);await ev(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'nearest'})`);await sleep(70);const r=await ev(`document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect().toJSON()`),x=r.x+r.width/2,y=r.y+r.height/2;assert.ok(x>0&&y>0&&x<w&&y<h,selector+' visible');if(w<1000){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}else{await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});}await sleep(380);};
  await tap('[data-nav="inv"]');
  await check('标题缩短且移除冗余入口 '+w,`document.querySelector('.work-head').getBoundingClientRect().height<=36&&!document.querySelector('.pack-picker,[data-loot-open],[data-invequip],[data-store-all]')`);
  await check('页签、整理和快捷入口完整可点，罗盘收起 '+w,`(()=>{
    const pane=document.querySelector('.inventory-modal');
    const hudBottom=document.querySelector('#topbar').getBoundingClientRect().bottom;
    const nav=document.querySelector('#nav');
    const controls=[...pane.querySelectorAll('.player-panel-tabs button, .panel-links button, .modal-x')];
    return controls.length===7&&getComputedStyle(nav).display==='none'&&pane.getBoundingClientRect().bottom<=innerHeight-5&&controls.every(button=>{
      const {top,left,width,height}=button.getBoundingClientRect();
      const style=getComputedStyle(button);
      return top>=hudBottom&&height>=32&&width>=32&&button.contains(document.elementFromPoint(left+width/2,top+height/2))&&parseFloat(style.borderTopWidth)>0&&style.borderTopStyle==='solid';
    });
  })()`);
  await check('分类标签居中 '+w,`[...document.querySelectorAll('.inventory-categories .tab')].every(b=>getComputedStyle(b).textAlign==='center')`);
  await check('普通背包图标放大且无横向溢出 '+w,`document.querySelector('.inv-item .item-icon').getBoundingClientRect().width>=34&&document.querySelector('.inv-item').getBoundingClientRect().height>=86&&document.querySelector('.work-scroll').scrollWidth<=document.querySelector('.work-scroll').clientWidth`);await check('分类完整显示 '+w,`[...document.querySelectorAll('.inventory-side .tab')].every(b=>b.scrollWidth<=b.clientWidth)`);await shot('compact-bag-'+w+'.png');
  await check('物品名称叠在图面且数量和两种进度条可见 '+w,`(()=>{
    const berry=document.querySelector('[data-item="berry"]');
    const art=berry.querySelector('.item-icon').getBoundingClientRect();
    const label=berry.querySelector('.inv-name'), count=berry.querySelector('.inv-qty');
    const fresh=berry.querySelector('.inv-dur .fresh');
    const durability=document.querySelector('[data-item="ironSword"] .inv-dur i');
    return label.getBoundingClientRect().top<art.bottom&&label.scrollWidth<=label.clientWidth&&
      getComputedStyle(label).color===getComputedStyle(count).color&&count.textContent==='8'&&
      fresh.getBoundingClientRect().width>0&&durability.getBoundingClientRect().width>0&&
      getComputedStyle(fresh).backgroundColor!==getComputedStyle(durability).backgroundColor;
  })()`);
  if(w===844){
    await check('面板内获得物品时飞入可见背包页签',`(async()=>{
      Game.addItem('branch',96,true);
      await new Promise(requestAnimationFrame);
      const flight=document.querySelector('.item-gain-flight')?.getAnimations()[0];
      if(!flight)return false;
      flight.finish();
      const target=document.querySelector('[data-player-panel="inv"]').getBoundingClientRect();
      const rect=flight.effect.target.getBoundingClientRect();
      return Math.abs(rect.x+rect.width/2-target.x-target.width/2)<2&&Math.abs(rect.y+rect.height/2-target.y-target.height/2)<2;
    })()`);
    await tap('.panel-links [data-sort-inv]');
    await check('整理后数量保留，百份与个位数物品边框相同',`(()=>{
      const big=document.querySelector('[data-item="branch"]'),small=document.querySelector('[data-item="wood"]');
      return document.querySelector('[data-sort-inv]').getAttribute('aria-pressed')==='true'&&
        big.querySelector('.inv-qty').textContent==='104'&&getComputedStyle(big).borderColor===getComputedStyle(small).borderColor;
    })()`);
    await tap('.panel-links [data-sort-inv]');
  }
  await tap('#modal .modal-x');await tap('[data-hotspot=warehouse]');
  await check('仓库保持紧凑并显示分类全文 '+w,`document.querySelector('.inv-item').getBoundingClientRect().height<80&&[...document.querySelectorAll('.inventory-side .tab')].every(b=>b.scrollWidth<=b.clientWidth)`);
  await check('两侧背包仓库均显示且各自有分类 '+w,`document.querySelectorAll('.inventory-pane').length===2&&!!document.querySelector('[data-item="wood"]')&&!!document.querySelector('[data-warehouse-item="wood"]')&&document.querySelectorAll('[data-invcat="all"]').length===2`);
  await check('自动存入在右侧且完整可点 '+w,`(()=>{const b=document.querySelector('[data-warehouse-auto]'),r=b.getBoundingClientRect();return b.closest('.inventory-pane')===document.querySelectorAll('.inventory-pane')[1]&&r.right<=innerWidth&&r.bottom<=innerHeight&&b.scrollWidth<=b.clientWidth;})()`);await shot('compact-warehouse-'+w+'.png');
  await tap('[data-auto-help]');await check('问号打开明确说明 '+w,`['仓库满了，余下的留在背包里','岛上和海底各用各的仓库'].every(t=>document.querySelector('#modal').textContent.includes(t))`);await tap('[data-warehouse-open]');
  await tap('.inventory-pane:first-child [data-invcat="mat"]');await tap('.inventory-pane:last-child [data-invcat="food"]');await check('分类互不串扰 '+w,`!!document.querySelector('[data-item="wood"]')&&!document.querySelector('[data-item="berry"]')&&!document.querySelector('[data-warehouse-item="wood"]')&&!!document.querySelector('[data-warehouse-item="honey"]')`);

  await tap('.inventory-pane:last-child [data-invcat="all"]');await tap('[data-item="wood"]');await check('左侧轻点直接存1份且无详情 '+w,`Game.invCount('wood')===7&&Game.warehouseState().inv.wood===9&&document.querySelectorAll('.inventory-pane').length===2&&!document.querySelector('.item-detail-modal')`);
  await tap('[data-warehouse-item="wood"]');await check('右侧轻点直接取1份 '+w,`Game.invCount('wood')===8&&Game.warehouseState().inv.wood===8&&document.querySelectorAll('.inventory-pane').length===2`);
  await tap('[data-transfer-help]');await check('背包标题存取说明可打开 '+w,`['长按物品','左右拖动选数量','翻页'].every(t=>document.querySelector('#modal').textContent.includes(t))&&/搬(1|一)份/.test(document.querySelector('#modal').textContent)`);await tap('[data-warehouse-open]');
  await sleep(400);const rr=await ev(`document.querySelector('[data-item="wood"]').getBoundingClientRect().toJSON()`),xx=rr.x+rr.width/2,yy=rr.y+rr.height/2;
  if(w<1000)await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:xx,y:yy,id:1}]});else await send('Input.dispatchMouseEvent',{type:'mousePressed',x:xx,y:yy,button:'left',clickCount:1});await sleep(620);
  const range=await ev(`document.querySelector('#batchn-n').getBoundingClientRect().toJSON()`),rx=range.x+range.width*.55,ry=range.y+range.height/2;
  if(w<1000){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:rx,y:ry,id:1}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}else{await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:rx,y:ry,buttons:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:rx,y:ry,button:'left',clickCount:1});}await sleep(400);
  await check('长按拖动选择批量存入数量 '+w,`+document.querySelector('#batchn-n').value>1&&document.querySelector('#modal').textContent.includes('存入')`);
  await ev(`window.batchQty=+document.querySelector('#batchn-n').value`);await tap('#batchn-do');await check('批量存入实际数量并返回双栏 '+w,`Game.invCount('wood')===8-batchQty&&Game.warehouseState().inv.wood===8+batchQty&&document.querySelectorAll('.inventory-pane').length===2`);
  await tap('[data-warehouse-auto]');await check('手机自动存入设置能打开 '+w,`!!document.querySelector('[data-auto-item="wood"]')`);await tap('[data-auto-item="wood"]');await tap('[data-store-now]');await check('自动存入立即执行仍有效 '+w,`Game.invCount('wood')===0&&Game.warehouseState().inv.wood===16`);
  await ev(`document.querySelector('#modal .modal-x')?.click();Game.S().capacity=15;Game.S().backpack=null;Game.S().inv={ironSword:18};UI.render();`);await tap('[data-nav="inv"]');await check('超载容量和惩罚说明可见 '+w,`document.querySelector('.inventory-view-tabs').textContent.includes('18/15')&&document.querySelector('.inventory-overload').textContent.includes('30%')`);
 }
 assert.deepEqual(errors,[]);passed++;console.log('OK 无脚本异常');
}catch(e){fail++;console.error(e.stack);console.error(JSON.stringify(errors));if(ws){try{ws.send(JSON.stringify({id:9999,method:'Page.captureScreenshot',params:{format:'png'}}));}catch{}}}finally{ws?.close();ch?.kill();console.log('通过 '+passed+' 项，失败 '+fail+' 项\nRESULT:'+(fail?'FAIL':'PASS'));process.exitCode=fail?1:0;}})();
