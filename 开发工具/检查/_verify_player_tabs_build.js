require('../../回归测试/helpers/test-temp').enterProbe();
/* Real independent Chrome checks: challenge selection, soul workshop and boss. */
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'回归测试/_out'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'guyu-mobile-')),port=9659;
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
 await send('Runtime.enable');await send('Page.enable');await send('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('guyuyizhang_bottom_nav','0');localStorage.setItem('guyuyizhang_logw','tiny');localStorage.setItem('guyuyizhang_language','zh');"});


 for(const [w,h]of [[667,375],[1366,768]]){
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<1000});await send('Emulation.setTouchEmulationEnabled',{enabled:w<1000,maxTouchPoints:1});await send('Page.navigate',{url:require('url').pathToFileURL(path.join(root,'孤屿遗章-游戏 - 发布/index.html')).href});await sleep(4500);
  await ev(`Game.newGame('fisher','normal');Game.S().tut=null;Game.S().capacity=999;Game.S().inv={};Game.S().warehouse={items:[]};for(const id of ['wood','stone','water','berry','axeStone','ironSword','flint','branch','herb','thatch','hide','vine'])Game.addItem(id,ITEMS[id].stack===1?1:8,true);Game.S().warehouse.items=[{id:'wood',qty:8},{id:'water',qty:20},{id:'honey',qty:3,expiry:99999},{id:'stone',qty:20}];UI.begin();document.querySelector('#modal .modal-x')?.click();`);await sleep(3000);
  const tap=async selector=>{
    await require('../../回归测试/helpers/browser').revealNav(ev,selector,tap);
    await sleep(380);await ev(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'nearest'})`);await sleep(70);const r=await ev(`document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect().toJSON()`),x=r.x+r.width/2,y=r.y+r.height/2;assert.ok(x>0&&y>0&&x<w&&y<h,selector+' visible');if(w<1000){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}else{await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});}await sleep(380);};

  await tap('[data-nav="inv"]');
  await check('随身三页签与导航顺序 '+w,`[...document.querySelectorAll('[data-player-panel]')].map(b=>b.dataset.playerPanel).join(',')==='inv,equip,craft'&&[...document.querySelectorAll('#nav [data-nav]')].map(b=>b.dataset.nav).join(',')==='map,craft,equip,inv,save'&&!document.querySelector('[data-warehouse-open]')`);
  await check('随身面板留出两侧场景，底图可见且不截取触摸 '+w,`(()=>{
    const pane=document.querySelector('.player-panel-modal').getBoundingClientRect();
    const art=document.querySelector('#scene-img'),style=getComputedStyle(art);
    return pane.left>=innerWidth*.035&&innerWidth-pane.right>=innerWidth*.035&&
      style.visibility==='visible'&&style.pointerEvents==='none'&&art.naturalWidth>0&&
      document.elementFromPoint(pane.left/2,pane.y+pane.height/2).id==='modal';
  })()`);
  await ev(`window.tabSize=()=>JSON.stringify({head:document.querySelector('.work-head').getBoundingClientRect().height,tabs:[...document.querySelectorAll('[data-player-panel]')].map(b=>{const c=getComputedStyle(b),r=b.getBoundingClientRect();return {width:r.width,height:r.height,font:c.fontSize,line:c.lineHeight,padding:c.padding,gap:getComputedStyle(b.parentElement).gap};})});window.bagTabSize=tabSize()`);
  await tap('[data-player-panel="equip"]');await check('切换装备内容与选中态 '+w,`!!document.querySelector('[data-equiptab]')&&document.querySelector('[data-player-panel="equip"]').classList.contains('active')`);
  await check('装备页签与背包尺寸完全一致 '+w,`tabSize()===bagTabSize`);await shot('player-tabs-equip-'+w+'.png');
  await tap('[data-player-panel="craft"]');await check('切换制造内容与选中态 '+w,`!!document.querySelector('[data-station]')&&document.querySelector('[data-player-panel="craft"]').classList.contains('active')`);await shot('player-tabs-craft-'+w+'.png');
  await check('分类横置于配方上方，图标和制作按钮完整显示 '+w,`(()=>{
    const nav=document.querySelector('.work-groups'),row=document.querySelector('.recipe');
    const icon=row.querySelector('.recipe-artwork').getBoundingClientRect(),button=row.querySelector('[data-recipe]').getBoundingClientRect();
    return getComputedStyle(nav).flexDirection==='row'&&nav.getBoundingClientRect().bottom<=icon.top&&
      icon.width>=40&&button.height>=44&&button.right<=row.getBoundingClientRect().right+1;
  })()`);
  await check('制作页签与背包尺寸完全一致 '+w,`tabSize()===bagTabSize`);
  await tap('#modal .modal-x');
  await tap('#nav-toggle');
  await check('场景导航保留完整点击范围 '+w,`[...document.querySelectorAll('#nav button')].every(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.width>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})`);
  await tap('[data-nav="equip"]');await check('罗盘进入装备页签 '+w,`document.querySelector('[data-player-panel="equip"]').classList.contains('active')`);
  await tap('[data-panel-jump="save"]');await check('随身页打开菜单 '+w,`!!document.querySelector('#modal.open [data-savemenu="settings"]')`);
  await tap('#modal .modal-x');
  await check('菜单关闭后回到装备 '+w,`!!document.querySelector('#modal.open [data-player-panel="equip"].active')`);
  await tap('[data-player-panel="inv"]');
  await tap('[data-panel-jump="map"]');
  await check('随身页直达地图 '+w,`document.body.classList.contains('on-map')&&!document.querySelector('#modal.open')`);
  await tap('[data-nav="map"]');
  await tap('[data-nav="inv"]');await shot('player-tabs-bag-'+w+'.png');await tap('#modal .modal-x');
  await ev(`[...document.querySelectorAll('#hotspots .hotspot')].find(b=>b.textContent.includes('营地建造')).click();`);
  await check('八项建造固定两行四列且不预先展开 '+w,`(()=>{const bs=[...document.querySelectorAll('[data-building-detail]')],rs=bs.map(b=>b.getBoundingClientRect());return bs.length===8&&new Set(rs.map(r=>Math.round(r.y))).size===2&&new Set(rs.map(r=>Math.round(r.x))).size===4&&!document.querySelector('[data-chain],[data-hsext],[data-stext]');})()`);await shot('camp-build-buttons-'+w+'.png');
  await tap('[data-building-detail="house"]');await check('住所详情含升级扩建材料和介绍 '+w,`!!document.querySelector('[data-chain="house"]')&&!!document.querySelector('[data-hsext]')&&document.querySelector('#modal').textContent.includes('木板')&&!!document.querySelector('.camp-building-detail p')`);await shot('camp-build-detail-'+w+'.png');
  await ev(`Game.S().inv={};Game.S().warehouse.items=[];`);await tap('[data-camp-back]');await check('材料不足边框浅色 '+w,`!document.querySelector('[data-building-detail="house"]').classList.contains('materials-ready')`);
  await ev(`Game.S().inv={plank:300,thatch:300,vine:300,wood:300,stone:300,flint:300,nail:300};document.querySelector('[data-building-detail="house"]').click();`);await tap('[data-camp-back]');await check('材料足够边框加深 '+w,`document.querySelector('[data-building-detail="house"]').classList.contains('materials-ready')`);
 }
 assert.deepEqual(errors,[]);passed++;console.log('OK 无脚本异常');
}catch(e){fail++;console.error(e.stack);console.error(JSON.stringify(errors));if(ws){try{ws.send(JSON.stringify({id:9999,method:'Page.captureScreenshot',params:{format:'png'}}));}catch{}}}finally{ws?.close();ch?.kill();console.log('通过 '+passed+' 项，失败 '+fail+' 项\nRESULT:'+(fail?'FAIL':'PASS'));process.exitCode=fail?1:0;}})();
