/* 隔离的浏览器测试驱动；不连接作者正在使用的Chrome/Edge或玩家存储。 */
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),testTemp=require('./test-temp');
const {pathToFileURL}=require('node:url');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const json=url=>new Promise((resolve,reject)=>http.get(url,r=>{let body='';r.on('data',x=>body+=x);r.on('end',()=>{try{resolve(JSON.parse(body));}catch(e){reject(e);}});}).on('error',reject));
async function waitForGame(ev,{timeout=15000,interval=100,previousDocument}={}){
 const deadline=Date.now()+timeout;
 const currentDocument=previousDocument===undefined?'true':`window.__guyuTestNavigation!==${JSON.stringify(previousDocument)}`;
 while(Date.now()<deadline){
  try{if(await ev(`document.readyState==='complete'&&typeof Game==='object'&&typeof UI==='object'&&typeof Locale==='object'&&(${currentDocument})`))return;}catch{}
  await sleep(interval);
 }
 let state;try{state=await ev("({ready:document.readyState,url:location.href,game:typeof Game,ui:typeof UI,locale:typeof Locale})");}catch(error){state=error.message;}
 throw Error('游戏初始化未在时限内完成：'+JSON.stringify(state));
}
async function navigateGame(send,ev,method,params={}){
 const previousDocument='nav-'+Date.now()+'-'+Math.random();
 await ev(`window.__guyuTestNavigation=${JSON.stringify(previousDocument)}`);
 await send(method,params);await waitForGame(ev,{previousDocument});
}
async function openBrowser({width=667,height=375,init='',entryFile,touch=false,chromeFlags=[],strictFiles=false}={}){
 const root=path.resolve(__dirname,'../..'),out=path.join(root,'回归测试/_out');fs.mkdirSync(out,{recursive:true});
 const temp=testTemp.parent();
 const profile=fs.mkdtempSync(path.join(temp,'guyu-refactor-'));
 const owner=fs.lstatSync(profile,{bigint:true});
 let ch,ws,closing;
 async function dispose(){
  // 先让本次隔离实例自行关闭，等字典等文件解除占用。只在无响应时终止该子进程。
  if(ch?.pid && ch.exitCode===null && ch.signalCode===null){
   const exited=once(ch,'close');
   const fallback=setTimeout(()=>{if(ch.exitCode===null&&ch.signalCode===null)ch.kill()},3000);
   try{
    if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({id:0,method:'Browser.close'}));
    else ch.kill();
    await exited;
   }finally{clearTimeout(fallback);}
  }
  ws?.close();
  // 每个实例只回收自己创建的临时目录。拒绝同名替换、目录联接和路径重定向。
  const current=fs.lstatSync(profile,{bigint:true});
  if(!current.isDirectory() || current.dev!==owner.dev || current.ino!==owner.ino ||
     path.dirname(profile)!==temp || fs.realpathSync(profile)!==profile)throw Error('隔离 Chrome 目录已变动，保留现场');
  await fs.promises.rm(profile,{recursive:true,maxRetries:9,retryDelay:200});
 }
 const close=()=>closing??=dispose();
 try{
  ch=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--disable-sync','--disable-background-networking',
    '--disable-component-update','--disable-default-apps','--disable-features=OptimizationHints','--no-first-run',...(strictFiles?[]:['--allow-file-access-from-files']),'--remote-debugging-port=0','--user-data-dir='+profile,...chromeFlags,'about:blank'],{stdio:'ignore',windowsHide:true,env:{...process.env,...testTemp.environment(profile)}});
  await once(ch,'spawn');
  let port;for(let i=0;i<80&&!port;i++){await sleep(100);try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]);}catch{}}
  if(!port)throw Error('隔离Chrome未启动');const tab=(await json(`http://127.0.0.1:${port}/json/list`)).find(t=>t.type==='page');
  ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map(),errors=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
  const send=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,m=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));ws.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};
  await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<1000});
  if(init)await send('Page.addScriptToEvaluateOnNewDocument',{source:init});
  const navigate=async url=>navigateGame(send,ev,'Page.navigate',{url});
  if(touch)await send('Emulation.setTouchEmulationEnabled',{enabled:true});
  await navigate(pathToFileURL(entryFile||path.join(root,'孤屿遗章-游戏 - 发布/index.html')).href);
  return {root,out,send,ev,errors,sleep,navigate,
   async tap(selector,{long=false,touch=width<1000,scroll=true}={}){await revealNav(ev,selector,sel=>pressElement(send,ev,sel,{touch}));await sleep(400);const p=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(${scroll})e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);if(touch)await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});else await send('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});if(long)await sleep(520);if(touch)await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await send('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});await sleep(120);},
   async shot(name){const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(out,name),Buffer.from(r.data,'base64'));},
   close
  };
 }catch(e){
  try{await close();}catch(cleanup){throw new AggregateError([e,cleanup],'隔离 Chrome 启动与清理均失败');}
  throw e;
 }
}
// CDP 产生可信输入；DOM 构造的 PointerEvent 默认 isPrimary=false，会被输入层拒绝。
// 点击前滚动、检查中心命中，避免把被遮住的按钮也算成可操作。
// 桌面和触摸都必须先通过罗盘展开，再用真实输入命中导航按钮。
async function revealNav(ev,selector,tap){
 if(selector.includes('[data-nav=') && await ev("document.querySelector('#nav')?.hidden"))await tap('#nav-toggle');
}
async function pressElement(send,ev,selector,{long=false,touch=true}={}){
 await revealNav(ev,selector,sel=>pressElement(send,ev,sel,{touch}));
 for(let i=0;i<100&&await ev("!!document.querySelector('#loading')");i++)await sleep(100);
 await sleep(400);
 const point=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('找不到控件：'+${JSON.stringify(selector)});e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(!r.width||!r.height||x<0||y<0||x>=innerWidth||y>=innerHeight||!e.contains(document.elementFromPoint(x,y)))throw Error('控件不可点击：'+${JSON.stringify(selector)}+' '+JSON.stringify({r:r.toJSON(),hit:document.elementFromPoint(x,y)?.outerHTML.slice(0,200)}));return {x,y};})()`);
 if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y))throw Error('输入坐标读取失败：'+JSON.stringify(point));
 if(touch)await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...point,id:1}]});
 else await send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});
 // 等待浏览器自身的长按计时器，避免后台节流时Node计时已过而页面计时尚未执行。
 if(long)await ev(`new Promise(resolve=>setTimeout(resolve,540))`);else await sleep(70);
 if(touch)await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 else await send('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});
 await sleep(400);
}
module.exports={openBrowser,waitForGame,navigateGame,pressElement,revealNav};
