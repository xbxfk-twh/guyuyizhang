require('../../回归测试/helpers/test-temp').enterProbe();
/* Real independent Chrome checks: challenge selection, soul workshop and boss. */
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'回归测试/_out'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'guyu-mobile-')),port=9660;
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
 await send('Runtime.enable');await send('Page.enable');await send('Page.addScriptToEvaluateOnNewDocument',{source:"window.GUYU_CHANNEL='web';localStorage.removeItem('guyuyizhang_language');"});


 for(const [w,h]of [[667,375],[1366,768]]){
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<1000});await send('Emulation.setTouchEmulationEnabled',{enabled:w<1000,maxTouchPoints:1});await send('Page.navigate',{url:require('url').pathToFileURL(path.join(root,'孤屿遗章-游戏 - 发布/index.html')).href});await sleep(4500);
  await check('主页右上角语言控件可见 '+w,`(()=>{const e=document.querySelector('.title-language [data-language-toggle]');if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.right<=innerWidth&&r.top>=0&&r.bottom<90;})()`);await shot('language-title-en-'+w+'.png');
  await ev(`document.querySelector('.title-language [data-language-toggle]').click();`);await check('主页选择中文实际生效 '+w,`Locale.current()==='zh'&&document.querySelector('#btn-new').textContent==='新的旅程'`);
  await ev(`document.querySelector('.title-language [data-language-toggle]').click();`);
  await ev(`Game.newGame('fisher','normal');Game.S().tut=null;Game.S().capacity=999;Game.S().inv={};Game.S().warehouse={items:[]};for(const id of ['wood','stone','water','berry','axeStone','ironSword','flint','branch','herb','thatch','hide','vine'])Game.addItem(id,ITEMS[id].stack===1?1:8,true);Game.S().warehouse.items=[{id:'wood',qty:8},{id:'water',qty:20},{id:'honey',qty:3,expiry:99999},{id:'stone',qty:20}];UI.begin();document.querySelector('#modal .modal-x')?.click();`);await sleep(3000);
  const tap=async selector=>{
    await require('../../回归测试/helpers/browser').revealNav(ev,selector,tap);
    await sleep(380);await ev(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'nearest'})`);await sleep(70);const r=await ev(`document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect().toJSON()`),x=r.x+r.width/2,y=r.y+r.height/2;assert.ok(x>0&&y>0&&x<w&&y<h,selector+' visible');if(w<1000){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}else{await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});}await sleep(380);};

  await check('普通网页首次默认英文 '+w,`Locale.current()==='en'&&document.documentElement.lang==='en'`);
  await check('英文夜袭与守夜提示完整 '+w,`(()=>{
    const html=RestView.create({S:Game.S}).sleepModal();
    const text=Locale.text(html);
    const line=Locale.text('睡眠方式 · 夜袭 8% · 豁耳犬守营 · 冬季翻倍');
    const watch=Locale.text('守夜 · 防备夜袭');
    return !/[一-鿿]/.test(text+line+watch)&&line.includes('8%')&&/raid/i.test(line)&&/guard/i.test(watch);
  })()`);
  await check('动态物品名称翻译且背包字段仍为原ID '+w,`document.querySelector('[data-nav="inv"]').textContent.includes('Backpack')&&Game.invCount('wood')===8`);await tap('[data-nav="inv"]');await shot('language-backpack-en-'+w+'.png');
  await check('三页签英文且无中文物品名 '+w,`document.querySelector('[data-player-panel="craft"]').textContent==='Crafting'&&!/[\u3400-\u9fff]/.test([...document.querySelectorAll('.inv-name')].map(b=>b.textContent).join(''))`);
  await ev(`window.originalState=JSON.stringify(Game.S());Locale.set('zh');`);await check('中文切换恢复原文字且不改存档 '+w,`document.querySelector('[data-player-panel="craft"]').textContent==='制作'&&JSON.stringify(Game.S())===originalState`);
  await ev(`Locale.set('en');`);await check('恢复英文且记住选择 '+w,`localStorage.getItem('guyuyizhang_language')==='en'&&JSON.stringify(Game.S())===originalState`);
  await tap('#modal .modal-x');await tap('[data-nav="save"]');await ev(`document.querySelector('[data-savemenu="settings"]').click();`);
  await check('设置提供语言控件 '+w,`!!document.querySelector('#modal [data-language-toggle]')`);await ev(`document.querySelector('#modal [data-language-toggle]').scrollIntoView({block:'center'});`);await shot('language-settings-en-'+w+'.png');await ev(`document.querySelector('#modal [data-language-toggle]').click();`);await check('设置选中文实际生效 '+w,`Locale.current()==='zh'&&document.querySelector('#modal').textContent.includes('声音')`);
 }
 await send('Page.addScriptToEvaluateOnNewDocument',{source:
  "window.__i18nRequests=0;const append=Element.prototype.append;Element.prototype.append=function(...nodes){window.__i18nRequests+=nodes.filter(n=>n?.tagName==='SCRIPT'&&n.src.includes('/js/i18n.js')).length;return append.apply(this,nodes)};"});
 await send('Page.addScriptToEvaluateOnNewDocument',{source:"window.GUYU_CHANNEL='taptap';const pref=sessionStorage.getItem('tap-test-language');if(pref)localStorage.setItem('guyuyizhang_language',pref);else localStorage.removeItem('guyuyizhang_language');"});
 await send('Page.navigate',{url:require('url').pathToFileURL(path.join(root,'孤屿遗章-游戏 - 发布/index.html')).href});await sleep(2800);
 await check('中文冷启动未请求英文词库',`window.__i18nRequests===0`);
 await check('Tap首次进入默认中文',`Locale.current()==='zh'&&document.documentElement.lang==='zh-CN'&&document.querySelector('#btn-new').textContent==='新的旅程'`);await shot('tap-default-zh.png');
 await ev(`Locale.set('en')`);
 await check('第一次切换请求英文词库并翻译当前页',`Locale.current()==='en'&&document.querySelector('#btn-new').textContent==='New Journey'&&window.__i18nRequests===1`);
 await ev(`sessionStorage.setItem('tap-test-language','en')`);await send('Page.reload');await sleep(2800);await check('Tap保留玩家主动选择的英文',`Locale.current()==='en'`);
 await send('Page.addScriptToEvaluateOnNewDocument',{source:"window.GUYU_CHANNEL='standalone';localStorage.removeItem('guyuyizhang_language');"});await send('Page.reload');await sleep(2800);await check('独立渠道仍保持默认英文',`Locale.current()==='en'`);
 assert.deepEqual(errors,[]);passed++;console.log('OK 无脚本异常');
}catch(e){fail++;console.error(e.stack);console.error(JSON.stringify(errors));if(ws){try{ws.send(JSON.stringify({id:9999,method:'Page.captureScreenshot',params:{format:'png'}}));}catch{}}}finally{ws?.close();ch?.kill();console.log('通过 '+passed+' 项，失败 '+fail+' 项\nRESULT:'+(fail?'FAIL':'PASS'));process.exitCode=fail?1:0;}})();
